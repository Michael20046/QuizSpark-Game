"use strict";

/*
 * QuizSpark backend foundation.
 * This scaffold is not deployed and the live website does not call these functions.
 */

const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { deleteAccountRecords } = require("./account-deletion");
const { hasRecentAuthentication } = require("./account-deletion-policy");
const { createQuizAttempt, submitQuizAttempt } = require("./quiz-attempts");

initializeApp();
const db = getFirestore();
const auth = getAuth();

exports.deleteMyAccount = onCall({ region: "us-central1" }, async (request) => {
  const uid = request.auth && request.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const authTime = request.auth.token.auth_time;
  if (!hasRecentAuthentication(authTime, Date.now() / 1000, 300)) {
    throw new HttpsError("failed-precondition", "Please sign in again before deleting your account.");
  }
  await deleteAccountRecords(uid, { db, auth });
  return { success: true };
});

exports.startQuizAttempt = onCall({ region: "us-central1" }, async (request) =>
  createQuizAttempt({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.submitQuizAttempt = onCall({ region: "us-central1" }, async (request) =>
  submitQuizAttempt({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
