"use strict";

const ADMIN_UID = "NtzGfpCFHFODJuZ5sl8GeyxK4Br2";

function requireAdmin(uid, HttpsError) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  if (uid !== ADMIN_UID) {
    throw new HttpsError("permission-denied", "Administrator access is required.");
  }
}

async function getAdminDashboardData({ db, uid, HttpsError }) {
  requireAdmin(uid, HttpsError);

  // This endpoint intentionally returns the same dashboard dataset that the
  // existing admin page currently reads directly. It is protected by the
  // verified callable auth context and is not exposed through Firestore rules.
  const [playersSnapshot, reviewsSnapshot] = await Promise.all([
    db.collection("players").get(),
    db.collection("reviews").get()
  ]);

  return {
    players: playersSnapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    })),
    reviews: reviewsSnapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }))
  };
}

module.exports = { ADMIN_UID, requireAdmin, getAdminDashboardData };
