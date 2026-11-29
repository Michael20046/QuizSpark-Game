"use strict";

const DAILY_CHALLENGES = [
  { q: "Which planet is known as the Red Planet?", a: "Mars", o: ["Venus", "Jupiter", "Mercury"] },
  { q: "How many sides does a hexagon have?", a: "Six", o: ["Five", "Seven", "Eight"] },
  { q: "Which ocean is the largest?", a: "Pacific Ocean", o: ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean"] },
  { q: "What is the plural of 'child'?", a: "Children", o: ["Childs", "Childes", "Childrens"] },
  { q: "Which gas do plants absorb from the air?", a: "Carbon dioxide", o: ["Oxygen", "Hydrogen", "Nitrogen"] },
  { q: "What is 12 multiplied by 8?", a: "96", o: ["84", "88", "108"] },
  { q: "Which continent is the Sahara Desert in?", a: "Africa", o: ["Asia", "Australia", "South America"] }
];

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function challengeForDate(date) {
  if (!validDate(date)) return null;
  return DAILY_CHALLENGES[Number(date.replaceAll("-", "")) % DAILY_CHALLENGES.length];
}
function isCurrentOrAdjacentDate(date, nowMs) {
  const requested = Date.parse(date + "T00:00:00.000Z");
  const today = Date.parse(new Date(nowMs).toISOString().slice(0, 10) + "T00:00:00.000Z");
  const days = Math.round((requested - today) / 86400000);
  return days >= -1 && days <= 1;
}
async function submitDailyChallengeAnswer({ db, uid, data, HttpsError, serverTimestamp, now = () => Date.now() }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in before completing the challenge.");
  const date = data && data.date;
  const answer = data && data.answer;
  if (!validDate(date) || !isCurrentOrAdjacentDate(date, now())) {
    throw new HttpsError("invalid-argument", "The daily challenge date is invalid or expired.");
  }
  const challenge = challengeForDate(date);
  if (!challenge || answer !== challenge.a) {
    throw new HttpsError("invalid-argument", "That answer is not correct. Try again.");
  }
  const playerRef = db.collection("players").doc(uid);
  const utcClaimDate = new Date(now()).toISOString().slice(0, 10);
  let awarded = false;
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(playerRef);
    if (!snap.exists) throw new HttpsError("failed-precondition", "Your player profile is not ready yet.");
    const player = snap.data() || {};
    const completed = Array.isArray(player.dailyChallengeDates) ? player.dailyChallengeDates : [];
    // A client may use a local calendar date (which can differ from UTC by one day),
    // but it can still earn no more than one daily reward per server UTC day.
    if (player.dailyChallengeClaimedUtcDate === utcClaimDate || completed.includes(date)) return;
    tx.update(playerRef, {
      points: (Number.isSafeInteger(player.points) && player.points >= 0 ? player.points : 0) + 10,
      correctAnswers: (Number.isSafeInteger(player.correctAnswers) && player.correctAnswers >= 0 ? player.correctAnswers : 0) + 1,
      dailyChallengeDates: [...completed.slice(-59), date],
      dailyChallengeClaimedUtcDate: utcClaimDate,
      updatedAt: typeof serverTimestamp === "function" ? serverTimestamp() : new Date(now())
    });
    awarded = true;
  });
  return { success: true, awarded, pointsAwarded: awarded ? 10 : 0 };
}
module.exports = { DAILY_CHALLENGES, validDate, challengeForDate, submitDailyChallengeAnswer };
