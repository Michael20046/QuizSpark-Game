"use strict";

function cleanDisplayName(value) {
  if (typeof value !== "string") return "Player";
  const name = value.trim().replace(/\\s+/g, " ").slice(0, 40);
  return name || "Player";
}

async function getLeaderboard({ db, uid, HttpsError }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const snap = await db.collection("players").orderBy("points", "desc").limit(20).get();
  const entries = [];
  snap.forEach((doc) => {
    const player = doc.data() || {};
    const points = Number(player.points);
    if (!Number.isSafeInteger(points) || points < 0) return;
    entries.push({ displayName: cleanDisplayName(player.name || player.displayName), points });
  });
  return { entries };
}

async function getTournamentStandings({ db, uid, data, HttpsError }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in first.");
  const date = data && data.date;
  if (typeof date !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) {
    throw new HttpsError("invalid-argument", "A valid tournament date is required.");
  }
  const snap = await db.collection("players")
    .where("dailyTournamentDate", "==", date)
    .orderBy("dailyTournamentScore", "desc")
    .limit(10)
    .get();
  const entries = [];
  snap.forEach((doc) => {
    const player = doc.data() || {};
    const score = Number(player.dailyTournamentScore);
    const correct = Number(player.dailyTournamentCorrect);
    if (!Number.isSafeInteger(score) || score < 0 ||
        !Number.isSafeInteger(correct) || correct < 0) return;
    entries.push({
      displayName: cleanDisplayName(player.name || player.displayName),
      score,
      correct
    });
  });
  entries.sort((a, b) => b.score - a.score || b.correct - a.correct || a.displayName.localeCompare(b.displayName));
  return { entries };
}

module.exports = { cleanDisplayName, getLeaderboard, getTournamentStandings };
