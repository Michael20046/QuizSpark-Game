"use strict";

const crypto = require("node:crypto");
const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_MESSAGE_LENGTH = 2000;

function requireUid(uid, HttpsError) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
}
function validateText(value, HttpsError) {
  if (typeof value !== "string") throw new HttpsError("invalid-argument", "Message text is required.");
  const text = value.trim();
  if (!text || text.length > MAX_MESSAGE_LENGTH) {
    throw new HttpsError("invalid-argument", "Messages must contain 1–2,000 characters.");
  }
  return text;
}
function friendshipMatchesPair(friendshipData, uidA, uidB) {
  const members = friendshipData && friendshipData.memberUids;
  if (!Array.isArray(members) || members.length !== 2) return false;
  const expected = [uidA, uidB].sort();
  const actual = members.slice().sort();
  return actual[0] === expected[0] && actual[1] === expected[1];
}

function directConversationId(uidA, uidB) {
  return [uidA, uidB].sort().join("_");
}

async function sendDirectMessage({ db, uid, data, now = Date.now, randomUUID = crypto.randomUUID, HttpsError }) {
  requireUid(uid, HttpsError);
  const toUid = data && data.toUid;
  const text = validateText(data && data.text, HttpsError);
  if (typeof toUid !== "string" || !SAFE_ID.test(toUid) || toUid === uid) {
    throw new HttpsError("invalid-argument", "Choose a valid friend.");
  }
  const conversationId = directConversationId(uid, toUid);
  const friendshipRef = db.collection("friendships").doc(conversationId);
  const blockRef = db.collection("userBlocks").doc(uid + "_" + toUid);
  const reverseBlockRef = db.collection("userBlocks").doc(toUid + "_" + uid);
  const conversationRef = db.collection("directConversations").doc(conversationId);
  const messageRef = conversationRef.collection("messages").doc(randomUUID());
  await db.runTransaction(async tx => {
    const friendship = await tx.get(friendshipRef);
    const block = await tx.get(blockRef);
    const reverseBlock = await tx.get(reverseBlockRef);
    const conversation = await tx.get(conversationRef);
    if (!friendship.exists || !friendshipMatchesPair(friendship.data(), uid, toUid)) throw new HttpsError("permission-denied", "Private messages are available only between accepted friends.");
    if (block.exists || reverseBlock.exists) throw new HttpsError("permission-denied", "Messaging is unavailable for this connection.");
    if (conversation.exists && !friendshipMatchesPair(conversation.data(), uid, toUid)) {
      throw new HttpsError("permission-denied", "This conversation record does not belong to this friend pair.");
    }
    const sentAt = now();
    tx.create(messageRef, { senderUid: uid, text, createdAt: sentAt });
    tx.set(conversationRef, {
      memberUids: [uid, toUid].sort(),
      lastMessageAt: sentAt,
      lastMessageSenderUid: uid,
      lastMessagePreview: text.slice(0, 120),
      updatedAt: sentAt
    }, { merge: true });
  });
  return { success: true, conversationId, messageId: messageRef.id };
}

async function sendGroupMessage({ db, uid, data, now = Date.now, randomUUID = crypto.randomUUID, HttpsError }) {
  requireUid(uid, HttpsError);
  const groupId = data && data.groupId;
  const text = validateText(data && data.text, HttpsError);
  if (typeof groupId !== "string" || !/^[0-9a-f-]{36}$/i.test(groupId)) {
    throw new HttpsError("invalid-argument", "Choose a valid group.");
  }
  const groupRef = db.collection("connectGroups").doc(groupId);
  const memberRef = groupRef.collection("members").doc(uid);
  const messageRef = groupRef.collection("messages").doc(randomUUID());
  await db.runTransaction(async tx => {
    const group = await tx.get(groupRef);
    const member = await tx.get(memberRef);
    if (!group.exists || group.data().status !== "active") {
      throw new HttpsError("not-found", "This group is unavailable.");
    }
    const memberData = member.exists ? member.data() : null;
    if (!memberData || memberData.uid !== uid || memberData.status !== "active"
        || !["owner", "moderator", "member"].includes(memberData.role)) {
      throw new HttpsError("permission-denied", "Join this group before sending messages.");
    }
    const sentAt = now();
    tx.create(messageRef, { senderUid: uid, text, createdAt: sentAt });
    tx.update(groupRef, {
      lastMessageAt: sentAt,
      lastMessageSenderUid: uid,
      lastMessagePreview: text.slice(0, 120)
    });
  });
  return { success: true, groupId, messageId: messageRef.id };
}


async function listDirectMessages({ db, uid, data, HttpsError }) {
  requireUid(uid, HttpsError);
  const otherUid = data && data.otherUid;
  if (typeof otherUid !== "string" || !SAFE_ID.test(otherUid) || otherUid === uid) {
    throw new HttpsError("invalid-argument", "Choose a valid friend.");
  }
  const conversationId = directConversationId(uid, otherUid);
  const conversationRef = db.collection("directConversations").doc(conversationId);
  const [friendship, block, reverseBlock, conversation] = await Promise.all([
    db.collection("friendships").doc(conversationId).get(),
    db.collection("userBlocks").doc(uid + "_" + otherUid).get(),
    db.collection("userBlocks").doc(otherUid + "_" + uid).get(),
    conversationRef.get()
  ]);
  if (!friendship.exists || !friendshipMatchesPair(friendship.data(), uid, otherUid) || block.exists || reverseBlock.exists) {
    throw new HttpsError("permission-denied", "This conversation is unavailable.");
  }
  if (conversation.exists && !friendshipMatchesPair(conversation.data(), uid, otherUid)) {
    throw new HttpsError("permission-denied", "This conversation record does not belong to this friend pair.");
  }
  const snapshot = await conversationRef.collection("messages").orderBy("createdAt", "desc").limit(50).get();
  const allowedSenders = new Set([uid, otherUid]);
  const messages = snapshot.docs.map(doc => {
    const item = doc.data();
    if (!allowedSenders.has(item.senderUid) || typeof item.text !== "string"
        || !item.text.trim() || item.text.length > MAX_MESSAGE_LENGTH) return null;
    return { id: doc.id, senderUid: item.senderUid, text: item.text, createdAt: item.createdAt || null };
  }).filter(Boolean).reverse();
  return { conversationId, messages };
}

async function listGroupMessages({ db, uid, data, HttpsError }) {
  requireUid(uid, HttpsError);
  const groupId = data && data.groupId;
  if (typeof groupId !== "string" || !/^[0-9a-f-]{36}$/i.test(groupId)) {
    throw new HttpsError("invalid-argument", "Choose a valid group.");
  }
  const groupRef = db.collection("connectGroups").doc(groupId);
  const [group, member] = await Promise.all([
    groupRef.get(),
    groupRef.collection("members").doc(uid).get()
  ]);
  if (!group.exists || group.data().status !== "active") {
    throw new HttpsError("not-found", "This group is unavailable.");
  }
  const viewerMembership = member.exists ? member.data() : null;
  if (!viewerMembership || viewerMembership.uid !== uid || viewerMembership.status !== "active"
      || !["owner", "moderator", "member"].includes(viewerMembership.role)) {
    throw new HttpsError("permission-denied", "Join this group to view its messages.");
  }
  const snapshot = await groupRef.collection("messages").orderBy("createdAt", "desc").limit(50).get();
  const messages = await Promise.all(snapshot.docs.map(async doc => {
    const item = doc.data();
    if (typeof item.senderUid !== "string" || !SAFE_ID.test(item.senderUid)
        || typeof item.text !== "string" || !item.text.trim()
        || item.text.length > MAX_MESSAGE_LENGTH) return null;
    // Keep historical messages from removed members, but never expose a message
    // attributed to an account that has no membership record in this group.
    const senderMembership = await groupRef.collection("members").doc(item.senderUid).get();
    if (!senderMembership.exists) return null;
    const senderMemberData = senderMembership.data();
    if (senderMemberData.uid !== item.senderUid
        || !["owner", "moderator", "member"].includes(senderMemberData.role)
        || !["active", "removed"].includes(senderMemberData.status)) return null;
    return { id: doc.id, senderUid: item.senderUid, text: item.text, createdAt: item.createdAt || null };
  }));
  return { groupId, messages: messages.filter(Boolean).reverse() };
}

module.exports = { sendDirectMessage, sendGroupMessage, listDirectMessages, listGroupMessages, directConversationId };
