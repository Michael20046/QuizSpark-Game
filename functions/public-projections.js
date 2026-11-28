"use strict";

// Pure allowlist builders for a future public-data projection migration.
// These helpers are not wired to callable functions or production reads/writes.
// Public visibility and the exact fields still require product-owner approval.

function cleanDisplayName(value) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").slice(0, 40);
}

function buildPublicProfile(player) {
  const source = player && typeof player === "object" ? player : {};
  const displayName = cleanDisplayName(source.name || source.displayName);
  if (!displayName) return null;
  return { displayName };
}

function buildLeaderboardEntry(player) {
  const source = player && typeof player === "object" ? player : {};
  const profile = buildPublicProfile(source);
  if (!profile) return null;
  const points = Number(source.points);
  if (!Number.isSafeInteger(points) || points < 0) return null;
  return { displayName: profile.displayName, points };
}

function buildTournamentEntry(player) {
  const source = player && typeof player === "object" ? player : {};
  const profile = buildPublicProfile(source);
  const score = Number(source.dailyTournamentScore);
  const correct = Number(source.dailyTournamentCorrect);
  if (!profile || !Number.isSafeInteger(score) || score < 0
      || !Number.isSafeInteger(correct) || correct < 0) return null;
  return {
    displayName: profile.displayName,
    score,
    correct
  };
}

module.exports = {
  cleanDisplayName,
  buildPublicProfile,
  buildLeaderboardEntry,
  buildTournamentEntry
};
