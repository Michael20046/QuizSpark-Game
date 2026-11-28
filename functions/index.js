"use strict";

/*
 * QuizSpark backend foundation.
 *
 * IMPORTANT:
 * - This file is a preparation scaffold and is NOT deployed.
 * - The current site does not yet call this function.
 * - Before deployment, audit every Firestore collection, subcollection,
 *   Storage object and external record associated with an account.
 * - This initial deletion routine only knows about players/{uid} and
 *   reviews/{uid}, based on the current client-code audit.
 */

const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { deleteAccountRecords } = require("./account-deletion");
const { hasRecentAuthentication } = require("./account-deletion-policy");

initializeApp();

const db = getFirestore();
const auth = getAuth();

exports.deleteMyAccount = onCall(
  { region: "us-central1" },
  async (request) => {
    const uid = request.auth && request.auth.uid;
    if (!uid) {
      throw new HttpsError("unauthenticated", "Please sign in first.");
    }

    // Require a recent sign-in. The client must reauthenticate immediately
    // before calling this function.
    const authTime = request.auth.token.auth_time;
    if (!hasRecentAuthentication(authTime, Date.now() / 1000, 300)) {
      throw new HttpsError(
        "failed-precondition",
        "Please sign in again before deleting your account."
      );
    }

    // Delete only records confirmed by the current code audit.
    await deleteAccountRecords(uid, { db, auth });

    return { success: true };
  }
);
