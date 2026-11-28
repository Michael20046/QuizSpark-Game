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

  return db.runTransaction(async (tx) => {
    const target = await tx.get(targetRef);
    const existing = await tx.get(requestRef);
    const reverse = await tx.get(reverseRef);
    const friendship = await tx.get(friendshipRef);
    if (!target.exists) throw new HttpsError("not-found", "That member could not be found.");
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
  return db.runTransaction(async (tx) => {
    const request = await tx.get(requestRef);
    if (!request.exists || request.data().toUid !== uid || request.data().status !== "pending") {
      throw new HttpsError("not-found", "A pending request from this member was not found.");
    }
    if (request.data().expiresAt <= now()) {
      tx.update(requestRef, { status: "expired", updatedAt: now() });
      return { success: false, status: "expired" };
    }
    if (decision === "accept") {
      tx.create(friendshipRef, {
        memberUids: [fromUid, uid].sort(), createdAt: now()
      });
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
    if (member.exists && member.data().status === "active") {
      return { success: true, status: "already-member" };
    }
    tx.set(memberRef, { uid, role: "member", joinedAt: now(), status: "active" });
    tx.update(groupRef, { memberCount: (Number(group.data().memberCount) || 0) + 1 });
    return { success: true, status: "joined" };
  });
}

module.exports = {
  sendFriendRequest,
  respondToFriendRequest,
  createConnectGroup,
  joinConnectGroup,
  friendRequestId,
  friendshipId
};
