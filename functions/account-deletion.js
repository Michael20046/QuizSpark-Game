"use strict";

const DELETE_PAGE_SIZE = 400;

/**
 * Deletes matching documents in bounded Firestore batches. The same query is
 * repeated after each batch, making retries safe and avoiding offset scans.
 */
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

async function deleteAccountRecords(uid, { db, auth }) {
  if (typeof uid !== "string" || uid.length === 0) {
    throw new TypeError("A valid authenticated UID is required.");
  }
  if (!db || typeof db.batch !== "function" || typeof db.collection !== "function"
      || !auth || typeof auth.deleteUser !== "function") {
    throw new TypeError("Firestore and Auth dependencies are required.");
  }

  // Remove account-owned documents and relationship records that explicitly
  // reference this UID. Shared messages, groups and safety reports are
  // intentionally excluded pending documented retention/ownership policies.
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

  // Auth is deleted last. If any Firestore operation fails, the Auth account
  // remains available so the same authenticated user can retry the cleanup.
  await auth.deleteUser(uid);
  return { success: true };
}

module.exports = { deleteAccountRecords, deleteMatchingDocuments, DELETE_PAGE_SIZE };
