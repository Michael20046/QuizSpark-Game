"use strict";

/**
 * Deletes the Firestore records currently confirmed by the account-data audit,
 * then deletes the same authenticated user's Auth record.
 *
 * Firestore batch deletion is atomic. Auth deletion deliberately happens
 * afterwards: if it fails, the caller can retry while the Auth account still
 * exists; deleting already-missing Firestore documents is safe.
 *
 * This is not a complete account-erasure workflow until every data store and
 * any durable deletion-request/retention requirements have been audited.
 */
async function deleteAccountRecords(uid, { db, auth }) {
  if (typeof uid !== "string" || uid.length === 0) {
    throw new TypeError("A valid authenticated UID is required.");
  }
  if (!db || typeof db.batch !== "function" || !auth || typeof auth.deleteUser !== "function") {
    throw new TypeError("Firestore and Auth dependencies are required.");
  }

  const batch = db.batch();
  batch.delete(db.collection("players").doc(uid));
  batch.delete(db.collection("reviews").doc(uid));
  await batch.commit();

  await auth.deleteUser(uid);
  return { success: true };
}

module.exports = { deleteAccountRecords };
