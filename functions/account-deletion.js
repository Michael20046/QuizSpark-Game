"use strict";

const DELETE_PAGE_SIZE = 400;

async function deleteMatchingDocuments(db, query) {
  let deleted = 0;
  while (true) {
    const snapshot = await query.limit(DELETE_PAGE_SIZE).get();
    if (snapshot.empty) return deleted;
    const batch = db.batch();
    for (const document of snapshot.docs) batch.delete(document.ref);
    await batch.commit();
    deleted += snapshot.docs.length;
    if (snapshot.docs.length < DELETE_PAGE_SIZE) return deleted;
  }
}

/**
 * Removes this account from groups it does not own. Ownership is checked
 * before any destructive cleanup; groups are never silently orphaned.
 */
async function removeGroupMemberships(uid, db, now = Date.now) {
  const ownedGroups = await db.collection("connectGroups")
    .where("ownerUid", "==", uid).limit(1).get();
  if (!ownedGroups.empty) {
    const error = new Error("Transfer or close groups owned by this account before deleting it.");
    error.code = "failed-precondition";
    throw error;
  }

  const memberships = await db.collectionGroup("members")
    .where("uid", "==", uid).get();

  for (const membershipDoc of memberships.docs) {
    const groupRef = membershipDoc.ref.parent.parent;
    if (!groupRef) {
      throw new Error("A group membership has an invalid parent path.");
    }
    await db.runTransaction(async (tx) => {
      const [group, membership] = await Promise.all([
        tx.get(groupRef),
        tx.get(membershipDoc.ref)
      ]);
      if (!group.exists || !membership.exists || membership.data().status !== "active") return;
      if (group.data().ownerUid === uid || membership.data().role === "owner") {
        const error = new Error("Transfer or close groups owned by this account before deleting it.");
        error.code = "failed-precondition";
        throw error;
      }
      tx.update(membershipDoc.ref, {
        status: "removed",
        removedAt: now(),
        removalReason: "account-deletion"
      });
      tx.update(groupRef, {
        memberCount: Math.max(0, (Number(group.data().memberCount) || 0) - 1)
      });
    });
  }
  return { membershipsProcessed: memberships.size };
}

async function deleteAccountRecords(uid, { db, auth }) {
  if (typeof uid !== "string" || uid.length === 0) {
    throw new TypeError("A valid authenticated UID is required.");
  }
  if (!db || typeof db.batch !== "function" || typeof db.collection !== "function"
      || typeof db.collectionGroup !== "function" || typeof db.runTransaction !== "function"
      || !auth || typeof auth.deleteUser !== "function") {
    throw new TypeError("Firestore and Auth dependencies are required.");
  }

  // This preflight happens before any account data is changed.
  await removeGroupMemberships(uid, db);

  const ownedQueries = [
    db.collection("quizAttempts").where("uid", "==", uid),
    db.collection("quizRewardLedger").where("uid", "==", uid),
    db.collection("friendRequests").where("fromUid", "==", uid),
    db.collection("friendRequests").where("toUid", "==", uid),
    db.collection("friendships").where("memberUids", "array-contains", uid),
    db.collection("userBlocks").where("blockerUid", "==", uid),
    db.collection("userBlocks").where("blockedUid", "==", uid),
    db.collection("notifications").where("recipientUid", "==", uid),
    db.collection("notifications").where("actorUid", "==", uid)
  ];

  for (const query of ownedQueries) {
    await deleteMatchingDocuments(db, query);
  }

  const profileBatch = db.batch();
  profileBatch.delete(db.collection("players").doc(uid));
  profileBatch.delete(db.collection("reviews").doc(uid));
  await profileBatch.commit();

  await auth.deleteUser(uid);
  return { success: true };
}

module.exports = {
  deleteAccountRecords,
  deleteMatchingDocuments,
  removeGroupMemberships,
  DELETE_PAGE_SIZE
};
