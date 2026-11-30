"use strict";

const { communityQuestionForDate, isValidDate } = require("./community-poll-service");
const { buildCommunityPollAggregate } = require("./community-poll-aggregate");

function dateIsCurrentOrAdjacent(pollDate, nowMs) {
  const requested = Date.parse(pollDate + "T00:00:00.000Z");
  const today = Date.parse(new Date(nowMs).toISOString().slice(0, 10) + "T00:00:00.000Z");
  const days = Math.round((requested - today) / 86400000);
  return days >= -1 && days <= 1;
}

async function getCommunityPollResults({ db, uid, data, HttpsError, now = () => Date.now() }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in to view community poll results.");
  const pollDate = data && data.pollDate;
  if (!isValidDate(pollDate) || !dateIsCurrentOrAdjacent(pollDate, now())) {
    throw new HttpsError("invalid-argument", "The poll date is invalid or unavailable.");
  }
  const question = communityQuestionForDate(pollDate);
  if (!question) throw new HttpsError("invalid-argument", "This poll is unavailable.");

  // Read both the new private vote records and legacy player fields during migration.
  // Merge by user ID internally so each person contributes at most one result.
  const [newVotes, legacyPlayers] = await Promise.all([
    db.collection("communityPollVotes").where("pollDate", "==", pollDate).get(),
    db.collection("players").where("communityPollDate", "==", pollDate).get()
  ]);
  const byVoter = new Map();
  for (const doc of legacyPlayers.docs || []) {
    const value = doc.data() || {};
    byVoter.set(doc.id, { pollDate, choice: value.communityPollChoice });
  }
  for (const doc of newVotes.docs || []) {
    const value = doc.data() || {};
    byVoter.set(doc.id.slice((pollDate + "_").length), { pollDate: value.pollDate, choice: value.choice });
  }

  const aggregate = buildCommunityPollAggregate(Array.from(byVoter.values()), pollDate, question.options);
  return {
    pollDate: aggregate.pollDate,
    options: question.options,
    counts: aggregate.counts,
    totalVotes: aggregate.totalVotes
  };
}

module.exports = { getCommunityPollResults };
