"use strict";

/*
 * QuizSpark backend foundation.
 * This scaffold is not deployed and the live website does not call these functions.
 */

const { getAdminDashboardData } = require("./admin-service");
const { getLeaderboard, getTournamentStandings } = require("./public-read-service");
const { submitCommunityPollVote } = require("./community-poll-service");
const { getCommunityPollResults } = require("./community-poll-results-service");
const { submitDailyChallengeAnswer } = require("./daily-challenge-service");
const { submitLessonQuiz } = require("./lesson-quiz-service");
const { startStoryPageRead, completeStoryPageRead } = require("./story-reading-service");
const { completeLesson } = require("./lesson-completion-service");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { deleteAccountRecords } = require("./account-deletion");
const { hasRecentAuthentication } = require("./account-deletion-policy");
const { createQuizAttempt, submitQuizAttempt } = require("./quiz-attempts");
const { startFullQuizAttempt, getFullQuizAttempt, recordFullQuizAnswer, submitFullQuizAttempt } = require("./full-quiz-service");
const { sendFriendRequest, respondToFriendRequest, createConnectGroup, joinConnectGroup, blockConnectMember, unblockConnectMember, reportConnectMember, removeConnectGroupMember, listPublicConnectGroups, listConnectFriends, listConnectFriendRequests, listConnectNotifications, markConnectNotificationRead } = require("./connect-service");

const { sendDirectMessage, sendGroupMessage, listDirectMessages, listGroupMessages } = require("./messaging-service");

initializeApp();
const db = getFirestore();
const auth = getAuth();

exports.submitDailyChallengeAnswer = onCall({ region: "us-central1" }, async (request) =>
  submitDailyChallengeAnswer({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError, serverTimestamp: () => require("firebase-admin/firestore").FieldValue.serverTimestamp() })
);

exports.submitLessonQuiz = onCall({ region: "us-central1" }, async (request) =>
  submitLessonQuiz({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError, serverTimestamp: () => require("firebase-admin/firestore").FieldValue.serverTimestamp() })
);

exports.completeLesson = onCall({ region: "us-central1" }, async (request) =>
  completeLesson({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError, serverTimestamp: () => require("firebase-admin/firestore").FieldValue.serverTimestamp() })
);
exports.startStoryPageRead = onCall({ region: "us-central1" }, async (request) => startStoryPageRead({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError }));
exports.completeStoryPageRead = onCall({ region: "us-central1" }, async (request) => completeStoryPageRead({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError, serverTimestamp: () => require("firebase-admin/firestore").FieldValue.serverTimestamp() }));

exports.getCommunityPollResults = onCall({ region: "us-central1" }, async (request) =>
  getCommunityPollResults({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.submitCommunityPollVote = onCall({ region: "us-central1" }, async (request) =>
  submitCommunityPollVote({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError, serverTimestamp: () => require("firebase-admin/firestore").FieldValue.serverTimestamp() })
);

exports.getAdminDashboardData = onCall({ region: "us-central1" }, async (request) =>
  getAdminDashboardData({ db, uid: request.auth && request.auth.uid, HttpsError })
);

// Account deletion is deliberately unavailable until the durable deletion job,
 // message/report retention policy, group ownership handling and end-to-end
 // cleanup tests are complete. Never perform partial erasure and then delete Auth.
exports.deleteMyAccount = onCall({ region: "us-central1" }, async () => {
  throw new HttpsError(
    "failed-precondition",
    "Account deletion is temporarily unavailable while complete and safe data removal is being prepared. Please contact QuizSpark support for assistance."
  );
});

exports.startFullQuizAttempt = onCall({ region: "us-central1" }, async (request) =>
  startFullQuizAttempt({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.submitFullQuizAttempt = onCall({ region: "us-central1" }, async (request) =>
  submitFullQuizAttempt({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.getFullQuizAttempt = onCall({ region: "us-central1" }, async (request) =>
  getFullQuizAttempt({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.recordFullQuizAnswer = onCall({ region: "us-central1" }, async (request) =>
  recordFullQuizAnswer({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.startQuizAttempt = onCall({ region: "us-central1" }, async (request) =>
  createQuizAttempt({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.submitQuizAttempt = onCall({ region: "us-central1" }, async (request) =>
  submitQuizAttempt({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);


exports.sendFriendRequest = onCall({ region: "us-central1" }, async (request) =>
  sendFriendRequest({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.respondToFriendRequest = onCall({ region: "us-central1" }, async (request) =>
  respondToFriendRequest({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.createConnectGroup = onCall({ region: "us-central1" }, async (request) =>
  createConnectGroup({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.joinConnectGroup = onCall({ region: "us-central1" }, async (request) =>
  joinConnectGroup({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.blockConnectMember = onCall({ region: "us-central1" }, async (request) =>
  blockConnectMember({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
exports.unblockConnectMember = onCall({ region: "us-central1" }, async (request) =>
  unblockConnectMember({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
exports.reportConnectMember = onCall({ region: "us-central1" }, async (request) =>
  reportConnectMember({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
exports.removeConnectGroupMember = onCall({ region: "us-central1" }, async (request) =>
  removeConnectGroupMember({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.sendDirectMessage = onCall({ region: "us-central1" }, async (request) =>
  sendDirectMessage({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
exports.sendGroupMessage = onCall({ region: "us-central1" }, async (request) =>
  sendGroupMessage({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.listDirectMessages = onCall({ region: "us-central1" }, async (request) =>
  listDirectMessages({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
exports.listGroupMessages = onCall({ region: "us-central1" }, async (request) =>
  listGroupMessages({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.listPublicConnectGroups = onCall({ region: "us-central1" }, async (request) =>
  listPublicConnectGroups({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
exports.listConnectFriends = onCall({ region: "us-central1" }, async (request) =>
  listConnectFriends({ db, uid: request.auth && request.auth.uid, HttpsError })
);
exports.listConnectFriendRequests = onCall({ region: "us-central1" }, async (request) =>
  listConnectFriendRequests({ db, uid: request.auth && request.auth.uid, HttpsError })
);

exports.listConnectNotifications = onCall({ region: "us-central1" }, async (request) =>
  listConnectNotifications({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
exports.markConnectNotificationRead = onCall({ region: "us-central1" }, async (request) =>
  markConnectNotificationRead({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);

exports.getLeaderboard = onCall({ region: "us-central1" }, async (request) =>
  getLeaderboard({ db, uid: request.auth && request.auth.uid, HttpsError })
);

exports.getTournamentStandings = onCall({ region: "us-central1" }, async (request) =>
  getTournamentStandings({ db, uid: request.auth && request.auth.uid, data: request.data, HttpsError })
);
