"use strict";

const COMMUNITY_DAILY_QUESTIONS = [
  { q: "What helps you learn something new most effectively?", options: ["Reading and taking notes", "Practising with questions", "Watching or listening to lessons"] },
  { q: "If you had one free hour to learn, what would you choose?", options: ["Science or technology", "Languages or communication", "Business or creative skills"] },
  { q: "What makes a great story unforgettable?", options: ["A brave character", "A surprising adventure", "A meaningful lesson"] },
  { q: "Which skill would you most like to improve this year?", options: ["Problem solving", "Writing and speaking", "Digital skills"] },
  { q: "How do you prefer to challenge your brain?", options: ["Quick quizzes", "Puzzles and riddles", "Longer learning projects"] }
];

function isValidDate(value) {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function communityQuestionForDate(pollDate) {
  if (!isValidDate(pollDate)) return null;
  const key = pollDate.replaceAll("-", "");
  return COMMUNITY_DAILY_QUESTIONS[Number(key) % COMMUNITY_DAILY_QUESTIONS.length];
}

function dateWithinUtcWindow(pollDate, nowMs) {
  const requested = Date.parse(pollDate + "T00:00:00.000Z");
  const today = Date.parse(new Date(nowMs).toISOString().slice(0, 10) + "T00:00:00.000Z");
  const difference = Math.round((requested - today) / 86400000);
  return difference >= -1 && difference <= 1;
}

async function submitCommunityPollVote({ db, uid, data, HttpsError, serverTimestamp, now = () => Date.now() }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in before voting.");
  const pollDate = data && data.pollDate;
  const choice = data && data.choice;
  if (!isValidDate(pollDate) || !dateWithinUtcWindow(pollDate, now())) {
    throw new HttpsError("invalid-argument", "The poll date is invalid or no longer active.");
  }
  const question = communityQuestionForDate(pollDate);
  if (!question || !question.options.includes(choice)) {
    throw new HttpsError("invalid-argument", "Choose one of the available poll answers.");
  }

  const playerRef = db.collection("players").doc(uid);
  const voteRef = db.collection("communityPollVotes").doc(pollDate + "_" + uid);
  await db.runTransaction(async (transaction) => {
    const [playerSnap, voteSnap] = await Promise.all([
      transaction.get(playerRef),
      transaction.get(voteRef)
    ]);
    if (!playerSnap.exists) {
      throw new HttpsError("failed-precondition", "Your player profile is not ready yet.");
    }
    const player = playerSnap.data() || {};
    if (voteSnap.exists || player.communityPollDate === pollDate) {
      throw new HttpsError("already-exists", "You have already voted in this daily poll.");
    }
    transaction.create(voteRef, {
      pollDate,
      choice,
      createdAt: typeof serverTimestamp === "function" ? serverTimestamp() : new Date(now())
    });
    // Keep the existing profile fields temporarily compatible with the current website.
    transaction.update(playerRef, {
      communityPollDate: pollDate,
      communityPollChoice: choice
    });
  });

  return { success: true, pollDate };
}

module.exports = {
  COMMUNITY_DAILY_QUESTIONS,
  communityQuestionForDate,
  isValidDate,
  submitCommunityPollVote
};
