"use strict";

// Pure aggregation helper for the future community-poll migration.
// It returns counts only; voter identifiers and individual choices are never returned.
function buildCommunityPollAggregate(votes, pollDate, allowedOptions) {
  if (typeof pollDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(pollDate)) {
    throw new TypeError("A valid poll date is required.");
  }
  if (!Array.isArray(allowedOptions) || allowedOptions.length === 0
      || allowedOptions.some((option) => typeof option !== "string" || !option.trim())
      || new Set(allowedOptions).size !== allowedOptions.length) {
    throw new TypeError("Allowed poll options must be unique non-empty strings.");
  }

  const counts = Object.fromEntries(allowedOptions.map((option) => [option, 0]));
  let totalVotes = 0;
  for (const vote of Array.isArray(votes) ? votes : []) {
    if (!vote || vote.pollDate !== pollDate || !Object.hasOwn(counts, vote.choice)) continue;
    counts[vote.choice] += 1;
    totalVotes += 1;
  }

  return { pollDate, counts, totalVotes };
}

module.exports = { buildCommunityPollAggregate };
