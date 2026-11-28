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
    if (!friendship.exists) throw new HttpsError("permission-denied", "Private messages are available only between accepted friends.");
    if (block.exists || reverseBlock.exists) throw new HttpsError("permission-denied", "Messaging is unavailable for this connection.");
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
    if (!member.exists || member.data().status !== "active") {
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

module.exports = { sendDirectMessage, sendGroupMessage, directConversationId };
