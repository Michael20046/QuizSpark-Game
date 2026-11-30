"use strict";

const crypto = require("node:crypto");

const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;
const FRIEND_REQUEST_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_GROUP_NAME = 60;
const MAX_GROUP_DESCRIPTION = 240;

function friendRequestId(fromUid, toUid) {
  return fromUid + "_" + toUid;
}

function friendshipId(uidA, uidB) {
  return [uidA, uidB].sort().join("_");
}

function addNotification(tx, db, { recipientUid, actorUid, type, title, body, entityId, now }) {
  const ref = db.collection("notifications").doc();
  tx.create(ref, { recipientUid, actorUid, type, title, body, entityId: entityId || null, read: false, createdAt: now() });
}

function requireUid(uid, HttpsError) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
}

async function sendFriendRequest({ db, uid, data, now = Date.now, HttpsError }) {
  requireUid(uid, HttpsError);
  const toUid = data && data.toUid;
  if (typeof toUid !== "string" || !SAFE_ID.test(toUid) || toUid === uid) {
    throw new HttpsError("invalid-argument", "Choose a valid member to connect with.");
  }

  const targetRef = db.collection("players").doc(toUid);
  const requestRef = db.collection("friendRequests").doc(friendRequestId(uid, toUid));
  const reverseRef = db.collection("friendRequests").doc(friendRequestId(toUid, uid));
  const friendshipRef = db.collection("friendships").doc(friendshipId(uid, toUid));
  const blockRef = db.collection("userBlocks").doc(uid + "_" + toUid);
  const reverseBlockRef = db.collection("userBlocks").doc(toUid + "_" + uid);

  return db.runTransaction(async (tx) => {
    const target = await tx.get(targetRef);
    const existing = await tx.get(requestRef);
    const reverse = await tx.get(reverseRef);
    const friendship = await tx.get(friendshipRef);
    const block = await tx.get(blockRef);
    const reverseBlock = await tx.get(reverseBlockRef);
    if (!target.exists) throw new HttpsError("not-found", "That member could not be found.");
    if (existing.exists && (existing.data().fromUid !== uid || existing.data().toUid !== toUid)) {
      throw new HttpsError("already-exists", "This friend-request record conflicts with another connection.");
    }
    if (reverse.exists && (reverse.data().fromUid !== toUid || reverse.data().toUid !== uid)) {
      throw new HttpsError("already-exists", "This friend-request record conflicts with another connection.");
    }
    if (friendship.exists) {
      const members = friendship.data().memberUids;
      if (!Array.isArray(members) || members.length !== 2 || !members.includes(uid) || !members.includes(toUid)) {
        throw new HttpsError("already-exists", "This friendship record conflicts with another connection.");
      }
    }
    if (block.exists || reverseBlock.exists) throw new HttpsError("permission-denied", "This connection is unavailable.");
    if (friendship.exists) throw new HttpsError("already-exists", "You are already connected.");
    if (existing.exists && existing.data().status === "pending") {
      throw new HttpsError("already-exists", "Your friend request is already pending.");
    }
    if (reverse.exists && reverse.data().status === "pending") {
      throw new HttpsError("failed-precondition", "This member has already requested to connect. Check your requests.");
    }
    tx.set(requestRef, {
      fromUid: uid, toUid, status: "pending",
      createdAt: now(), expiresAt: now() + FRIEND_REQUEST_TTL_MS
    });
    addNotification(tx, db, { recipientUid: toUid, actorUid: uid, type: "friend_request", title: "New friend request", body: "Someone wants to connect with you on QuizSpark.", entityId: requestRef.id, now });
    return { success: true, status: "pending" };
  });
}

async function respondToFriendRequest({ db, uid, data, now = Date.now, HttpsError }) {
  requireUid(uid, HttpsError);
  const fromUid = data && data.fromUid;
  const decision = data && data.decision;
  if (typeof fromUid !== "string" || !SAFE_ID.test(fromUid) || fromUid === uid
      || !["accept", "decline"].includes(decision)) {
    throw new HttpsError("invalid-argument", "A valid request and decision are required.");
  }
  const requestRef = db.collection("friendRequests").doc(friendRequestId(fromUid, uid));
  const friendshipRef = db.collection("friendships").doc(friendshipId(fromUid, uid));
  const blockRef = db.collection("userBlocks").doc(uid + "_" + fromUid);
  const reverseBlockRef = db.collection("userBlocks").doc(fromUid + "_" + uid);
  return db.runTransaction(async (tx) => {
    const request = await tx.get(requestRef);
    const block = await tx.get(blockRef);
    const reverseBlock = await tx.get(reverseBlockRef);
    if (block.exists || reverseBlock.exists) throw new HttpsError("permission-denied", "This connection is unavailable.");
    if (request.exists && (request.data().fromUid !== fromUid || request.data().toUid !== uid)) {
      throw new HttpsError("already-exists", "This friend-request record conflicts with another connection.");
    }
    if (!request.exists || request.data().toUid !== uid || request.data().status !== "pending") {
      throw new HttpsError("not-found", "A pending request from this member was not found.");
    }
    const expiresAt = request.data().expiresAt;
    if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)) {
      throw new HttpsError("failed-precondition", "This friend request has invalid expiry data and cannot be accepted.");
    }
    if (expiresAt <= now()) {
      tx.update(requestRef, { status: "expired", updatedAt: now() });
      return { success: false, status: "expired" };
    }
    if (decision === "accept") {
      const existingFriendship = await tx.get(friendshipRef);
      if (existingFriendship.exists) {
        const members = existingFriendship.data().memberUids;
        if (!Array.isArray(members) || members.length !== 2
            || members[0] !== [fromUid, uid].sort()[0]
            || members[1] !== [fromUid, uid].sort()[1]) {
          throw new HttpsError("already-exists", "This friendship record conflicts with another connection.");
        }
        throw new HttpsError("already-exists", "You are already connected.");
      }
      tx.create(friendshipRef, {
        memberUids: [fromUid, uid].sort(), createdAt: now()
      });
      addNotification(tx, db, { recipientUid: fromUid, actorUid: uid, type: "friend_accepted", title: "Friend request accepted", body: "Your QuizSpark connection request was accepted.", entityId: friendshipRef.id, now });
    }
    tx.update(requestRef, { status: decision === "accept" ? "accepted" : "declined", updatedAt: now() });
    return { success: true, status: decision === "accept" ? "accepted" : "declined" };
  });
}

async function createConnectGroup({ db, uid, data, now = Date.now, randomUUID = crypto.randomUUID, HttpsError }) {
  requireUid(uid, HttpsError);
  const name = typeof (data && data.name) === "string" ? data.name.trim() : "";
  const description = typeof (data && data.description) === "string" ? data.description.trim() : "";
  if (!name || name.length > MAX_GROUP_NAME || description.length > MAX_GROUP_DESCRIPTION) {
    throw new HttpsError("invalid-argument", "Enter a group name (1–60 characters) and a description up to 240 characters.");
  }
  const groupId = randomUUID();
  const groupRef = db.collection("connectGroups").doc(groupId);
  const memberRef = groupRef.collection("members").doc(uid);
  await db.runTransaction(async (tx) => {
    tx.create(groupRef, {
      name, description, ownerUid: uid, visibility: "public",
      memberCount: 1, status: "active", createdAt: now()
    });
    tx.create(memberRef, { uid, role: "owner", joinedAt: now(), status: "active" });
  });
  return { success: true, groupId };
}

async function joinConnectGroup({ db, uid, data, now = Date.now, HttpsError }) {
  requireUid(uid, HttpsError);
  const groupId = data && data.groupId;
  if (typeof groupId !== "string" || !/^[0-9a-f-]{36}$/i.test(groupId)) {
    throw new HttpsError("invalid-argument", "A valid group is required.");
  }
  const groupRef = db.collection("connectGroups").doc(groupId);
  const memberRef = groupRef.collection("members").doc(uid);
  return db.runTransaction(async (tx) => {
    const group = await tx.get(groupRef);
    const member = await tx.get(memberRef);
    if (!group.exists || group.data().status !== "active") {
      throw new HttpsError("not-found", "This group is unavailable.");
    }
    if (group.data().visibility !== "public") {
      throw new HttpsError("permission-denied", "This group requires an invitation.");
    }
    const isRecordedOwner = typeof group.data().ownerUid === "string" && group.data().ownerUid === uid;
    if (member.exists && member.data().status === "active") {
      const memberData = member.data();
      if (memberData.uid !== uid
          || !["owner", "moderator", "member"].includes(memberData.role)) {
        throw new HttpsError("failed-precondition", "Your group membership record is invalid and cannot be used.");
      }
      if (isRecordedOwner && memberData.role !== "owner") {
        tx.update(memberRef, { role: "owner" });
        return { success: true, status: "owner-restored" };
      }
      return { success: true, status: "already-member" };
    }
    tx.set(memberRef, {
      uid,
      role: isRecordedOwner ? "owner" : "member",
      joinedAt: now(),
      status: "active"
    });
    tx.update(groupRef, { memberCount: (Number(group.data().memberCount) || 0) + 1 });
    return { success: true, status: isRecordedOwner ? "owner-restored" : "joined" };
  });
}


async function blockConnectMember({ db, uid, data, now = Date.now, HttpsError }) {
  requireUid(uid, HttpsError);
  const targetUid = data && data.targetUid;
  if (typeof targetUid !== "string" || !SAFE_ID.test(targetUid) || targetUid === uid) {
    throw new HttpsError("invalid-argument", "Choose a valid member to block.");
  }
  const targetRef = db.collection("players").doc(targetUid);
  const blockRef = db.collection("userBlocks").doc(uid + "_" + targetUid);
  await db.runTransaction(async tx => {
    const [target, existingBlock] = await Promise.all([tx.get(targetRef), tx.get(blockRef)]);
    if (!target.exists) throw new HttpsError("not-found", "That member could not be found.");
    if (existingBlock.exists) {
      const existing = existingBlock.data();
      if (existing.blockerUid !== uid || existing.blockedUid !== targetUid) {
        throw new HttpsError("already-exists", "This block record conflicts with another connection and cannot be changed.");
      }
      return;
    }
    tx.create(blockRef, { blockerUid: uid, blockedUid: targetUid, createdAt: now() });
  });
  return { success: true, status: "blocked" };
}

async function unblockConnectMember({ db, uid, data, HttpsError }) {
  requireUid(uid, HttpsError);
  const targetUid = data && data.targetUid;
  if (typeof targetUid !== "string" || !SAFE_ID.test(targetUid) || targetUid === uid) {
    throw new HttpsError("invalid-argument", "Choose a valid member to unblock.");
  }
  const blockRef = db.collection("userBlocks").doc(uid + "_" + targetUid);
  await db.runTransaction(async tx => {
    const block = await tx.get(blockRef);
    if (!block.exists) return;
    const record = block.data();
    if (record.blockerUid !== uid || record.blockedUid !== targetUid) {
      throw new HttpsError("permission-denied", "This block belongs to a different connection.");
    }
    tx.delete(blockRef);
  });
  return { success: true, status: "unblocked" };
}

async function reportConnectMember({ db, uid, data, now = Date.now, randomUUID = crypto.randomUUID, HttpsError }) {
  requireUid(uid, HttpsError);
  const targetUid = data && data.targetUid;
  const category = data && data.category;
  const rawDetails = data && data.details;
  const details = typeof rawDetails === "string" ? rawDetails.trim() : "";
  const allowed = ["harassment", "spam", "inappropriate-content", "impersonation", "other"];
  if (typeof targetUid !== "string" || !SAFE_ID.test(targetUid) || targetUid === uid
      || !allowed.includes(category)
      || (rawDetails !== undefined && rawDetails !== null && typeof rawDetails !== "string")
      || details.length > 500) {
    throw new HttpsError("invalid-argument", "A valid member, report category, and details up to 500 characters are required.");
  }
  const target = await db.collection("players").doc(targetUid).get();
  if (!target.exists) throw new HttpsError("not-found", "That member could not be found.");
  const reportId = randomUUID();
  if (typeof reportId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(reportId)) {
    throw new HttpsError("internal", "A report could not be created safely. Please try again.");
  }
  await db.collection("connectReports").doc(reportId).create({
    reporterUid: uid, targetUid, category, details, status: "open", createdAt: now()
  });
  return { success: true, reportId, status: "open" };
}

async function removeConnectGroupMember({ db, uid, data, now = Date.now, HttpsError }) {
  requireUid(uid, HttpsError);
  const groupId = data && data.groupId;
  const targetUid = data && data.targetUid;
  if (typeof groupId !== "string" || !/^[0-9a-f-]{36}$/i.test(groupId)
      || typeof targetUid !== "string" || !SAFE_ID.test(targetUid) || targetUid === uid) {
    throw new HttpsError("invalid-argument", "A valid group and member are required.");
  }
  const groupRef = db.collection("connectGroups").doc(groupId);
  const ownerRef = groupRef.collection("members").doc(uid);
  const targetRef = groupRef.collection("members").doc(targetUid);
  return db.runTransaction(async tx => {
    const group = await tx.get(groupRef);
    const owner = await tx.get(ownerRef);
    const target = await tx.get(targetRef);
    if (!group.exists || group.data().status !== "active") throw new HttpsError("not-found", "This group is unavailable.");
    const groupOwnerUid = group.data().ownerUid;
    const actorData = owner.exists ? owner.data() : null;
    const actorRole = actorData ? actorData.role : null;
    if (!actorData || actorData.uid !== uid || actorData.status !== "active"
        || !["owner", "moderator"].includes(actorRole)
        || (actorRole === "owner" && groupOwnerUid !== uid)
        || (actorRole === "moderator" && groupOwnerUid === uid)) {
      throw new HttpsError("permission-denied", "Only the recorded group owner or an active moderator can remove members.");
    }
    if (!target.exists || target.data().status !== "active") throw new HttpsError("not-found", "That active group member was not found.");
    const targetData = target.data();
    if (targetData.uid !== targetUid || !["owner", "moderator", "member"].includes(targetData.role)) {
      throw new HttpsError("failed-precondition", "This member record is invalid and cannot be moderated.");
    }
    if (targetUid === groupOwnerUid || targetData.role === "owner") {
      throw new HttpsError("failed-precondition", "The group owner cannot be removed.");
    }
    if (actorRole === "moderator" && target.data().role === "moderator") {
      throw new HttpsError("permission-denied", "Moderators cannot remove another moderator.");
    }
    tx.update(targetRef, { status: "removed", removedAt: now(), removedBy: uid });
    tx.update(groupRef, { memberCount: Math.max(1, (Number(group.data().memberCount) || 1) - 1) });
    return { success: true, status: "removed" };
  });
}


async function listPublicConnectGroups({ db, uid, data, HttpsError }) {
  requireUid(uid, HttpsError);
  const requestedLimit = Number(data && data.limit);
  const pageSize = Number.isInteger(requestedLimit) ? Math.max(1, Math.min(requestedLimit, 30)) : 20;
  const snapshot = await db.collection("connectGroups")
    .where("status", "==", "active")
    .where("visibility", "==", "public")
    .orderBy("createdAt", "desc")
    .limit(pageSize)
    .get();
  const groups = await Promise.all(snapshot.docs.map(async groupDoc => {
    const group = groupDoc.data();
    const membership = await groupDoc.ref.collection("members").doc(uid).get();
    return {
      groupId: groupDoc.id,
      name: group.name,
      description: group.description || "",
      ownerUid: group.ownerUid,
      memberCount: Number(group.memberCount) || 0,
      isMember: membership.exists
        && membership.data().uid === uid
        && membership.data().status === "active"
        && ["owner", "moderator", "member"].includes(membership.data().role),
      createdAt: group.createdAt || null
    };
  }));
  return { groups };
}

async function listConnectFriends({ db, uid, HttpsError }) {
  requireUid(uid, HttpsError);
  const snapshot = await db.collection("friendships")
    .where("memberUids", "array-contains", uid)
    .limit(100)
    .get();
  const friends = await Promise.all(snapshot.docs.map(async friendship => {
    const memberUids = friendship.data().memberUids;
    if (!Array.isArray(memberUids) || memberUids.length !== 2
        || memberUids[0] === memberUids[1] || !memberUids.includes(uid)
        || memberUids.some(memberUid => typeof memberUid !== "string" || !SAFE_ID.test(memberUid))) {
      return null;
    }
    const otherUid = memberUids.find(memberUid => memberUid !== uid);
    if (!otherUid) return null;
    const [profile, outgoingBlock, incomingBlock] = await Promise.all([
      db.collection("players").doc(otherUid).get(),
      db.collection("userBlocks").doc(uid + "_" + otherUid).get(),
      db.collection("userBlocks").doc(otherUid + "_" + uid).get()
    ]);
    if (!profile.exists || outgoingBlock.exists || incomingBlock.exists) return null;
    const data = profile.data();
    return {
      uid: otherUid,
      displayName: typeof data.displayName === "string" ? data.displayName.slice(0, 80) : "QuizSpark member",
      photoURL: typeof data.photoURL === "string" ? data.photoURL.slice(0, 500) : null
    };
  }));
  return { friends: friends.filter(Boolean) };
}

async function listConnectFriendRequests({ db, uid, HttpsError }) {
  requireUid(uid, HttpsError);
  const [incomingSnapshot, outgoingSnapshot] = await Promise.all([
    db.collection("friendRequests").where("toUid", "==", uid).where("status", "==", "pending").limit(50).get(),
    db.collection("friendRequests").where("fromUid", "==", uid).where("status", "==", "pending").limit(50).get()
  ]);
  const hydrate = async (requestDoc, direction) => {
    const request = requestDoc.data();
    const otherUid = direction === "incoming" ? request.fromUid : request.toUid;
    const expectedFrom = direction === "incoming" ? otherUid : uid;
    const expectedTo = direction === "incoming" ? uid : otherUid;
    if (typeof otherUid !== "string" || !SAFE_ID.test(otherUid) || otherUid === uid
        || request.fromUid !== expectedFrom || request.toUid !== expectedTo
        || typeof request.expiresAt !== "number" || !Number.isFinite(request.expiresAt)
        || request.expiresAt <= Date.now()) return null;
    const [profile, outgoingBlock, incomingBlock] = await Promise.all([
      db.collection("players").doc(otherUid).get(),
      db.collection("userBlocks").doc(uid + "_" + otherUid).get(),
      db.collection("userBlocks").doc(otherUid + "_" + uid).get()
    ]);
    if (!profile.exists || outgoingBlock.exists || incomingBlock.exists) return null;
    const data = profile.data();
    return {
      requestId: requestDoc.id,
      uid: otherUid,
      displayName: typeof data.displayName === "string" ? data.displayName.slice(0, 80) : "QuizSpark member",
      direction,
      createdAt: request.createdAt || null,
      expiresAt: request.expiresAt || null
    };
  };
  const [incoming, outgoing] = await Promise.all([
    Promise.all(incomingSnapshot.docs.map(doc => hydrate(doc, "incoming"))),
    Promise.all(outgoingSnapshot.docs.map(doc => hydrate(doc, "outgoing")))
  ]);
  return {
    incoming: incoming.filter(Boolean),
    outgoing: outgoing.filter(Boolean)
  };
}


async function listConnectNotifications({ db, uid, data, HttpsError }) {
  requireUid(uid, HttpsError);
  const requestedLimit = Number(data && data.limit);
  const pageSize = Number.isInteger(requestedLimit) ? Math.max(1, Math.min(requestedLimit, 50)) : 30;
  const snapshot = await db.collection("notifications")
    .where("recipientUid", "==", uid)
    .orderBy("createdAt", "desc")
    .limit(pageSize)
    .get();
  return {
    notifications: snapshot.docs.map(doc => {
      const item = doc.data();
      return {
        id: doc.id,
        type: typeof item.type === "string" ? item.type.slice(0, 40) : "notice",
        title: typeof item.title === "string" ? item.title.slice(0, 120) : "",
        body: typeof item.body === "string" ? item.body.slice(0, 500) : "",
        entityId: typeof item.entityId === "string" ? item.entityId.slice(0, 128) : null,
        read: item.read === true,
        createdAt: item.createdAt || null
      };
    })
  };
}

async function markConnectNotificationRead({ db, uid, data, now = Date.now, HttpsError }) {
  requireUid(uid, HttpsError);
  const notificationId = data && data.notificationId;
  if (typeof notificationId !== "string" || !SAFE_ID.test(notificationId)) {
    throw new HttpsError("invalid-argument", "A valid notification is required.");
  }
  const ref = db.collection("notifications").doc(notificationId);
  await db.runTransaction(async tx => {
    const notification = await tx.get(ref);
    if (!notification.exists || notification.data().recipientUid !== uid) {
      throw new HttpsError("not-found", "That notification could not be found.");
    }
    if (!notification.data().read) tx.update(ref, { read: true, readAt: now() });
  });
  return { success: true, status: "read" };
}

module.exports = {
  sendFriendRequest,
  respondToFriendRequest,
  createConnectGroup,
  joinConnectGroup,
  blockConnectMember,
  unblockConnectMember,
  reportConnectMember,
  removeConnectGroupMember,
  listPublicConnectGroups,
  listConnectFriends,
  listConnectFriendRequests,
  listConnectNotifications,
  markConnectNotificationRead,
  friendRequestId,
  friendshipId
};
