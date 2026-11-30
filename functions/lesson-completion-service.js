"use strict";

const { LESSON_QUESTION_BANK } = require("./lesson-quiz-service");

async function completeLesson({ db, uid, data, HttpsError, serverTimestamp }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in before completing a lesson.");
  const lessonId = data && data.lessonId;
  if (typeof lessonId !== "string" || !Object.prototype.hasOwnProperty.call(LESSON_QUESTION_BANK, lessonId)) {
    throw new HttpsError("invalid-argument", "That lesson is not recognised.");
  }
  const playerRef = db.collection("players").doc(uid);
  let completedNow = false;
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(playerRef);
    if (!snap.exists) throw new HttpsError("failed-precondition", "Your player profile is not ready yet.");
    const player = snap.data() || {};
    const completed = Array.isArray(player.lessonsCompleted) ? player.lessonsCompleted : [];
    if (completed.includes(lessonId)) return;
    tx.update(playerRef, {
      lessonsCompleted: [...completed, lessonId],
      updatedAt: typeof serverTimestamp === "function" ? serverTimestamp() : new Date()
    });
    completedNow = true;
  });
  return { success: true, completed: completedNow, lessonId };
}

module.exports = { completeLesson };
