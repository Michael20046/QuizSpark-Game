"use strict";

const STORY_PAGE_COUNTS = Object.freeze({
  "the-map-of-small-stars": 52,
  "the-last-train-to-london": 52,
  "the-colour-of-tomorrow": 52,
  "the-river-remembers": 52,
  "lanterns-over-kyoto": 52,
  "the-summer-we-started-again": 52,
  "the-road-to-mountain-view": 52,
  "the-blue-door-on-rue-des-lilas": 50,
  "the-river-of-a-thousand-stories": 50,
  "the-lantern-keeper-of-lamu": 50,
  "the-blue-door-of-fez": 3,
  "the-nile-lantern": 3,
  "the-olive-tree-promise": 3,
  "the-library-of-the-casbah": 3,
  "the-boy-who-dreamed-beyond-lagos": 38,
  "the-secret-of-the-forgotten-village": 38,
  "love-beyond-the-campus-gate": 38,
  "the-girl-who-built-her-own-empire": 38,
  "the-last-boat-from-the-coast": 38,
  "a-promise-beneath-the-rain": 8,
  "letters-from-the-mainland": 8,
  "when-harmattan-brings-you-home": 8,
  "the-wedding-we-didnt-plan": 8,
  "the-boy-in-lagos": 20,
  "the-kente-weavers-map": 3,
  "the-baobab-library": 3,
  "the-drum-that-crossed-the-hills": 3,
  "the-mountain-of-many-clouds": 3,
  "the-spice-market-secret": 3,
  "the-lake-that-connected-us": 3,
  "the-forest-of-singing-birds": 3,
  "the-rivers-hidden-path": 3,
  "the-mask-makers-promise": 3,
  "the-stars-over-the-kalahari": 3,
  "the-garden-of-the-first-rain": 3,
  "the-morabaraba-challenge": 3
});

const MIN_READING_TIME_MS = 20000;

function validatePage(storyId, pageIndex) {
  return typeof storyId === "string" &&
    Object.prototype.hasOwnProperty.call(STORY_PAGE_COUNTS, storyId) &&
    Number.isInteger(pageIndex) &&
    pageIndex >= 0 &&
    pageIndex < STORY_PAGE_COUNTS[storyId];
}

function sessionId(uid, storyId, pageIndex) {
  return uid + "_" + storyId + "_" + pageIndex;
}

async function startStoryPageRead({ db, uid, data, HttpsError, now = Date.now }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in before earning reading points.");
  const { storyId, pageIndex } = data || {};
  if (!validatePage(storyId, pageIndex)) {
    throw new HttpsError("invalid-argument", "That story page is not recognised.");
  }
  const ref = db.collection("storyReadingSessions").doc(sessionId(uid, storyId, pageIndex));
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) tx.create(ref, { uid, storyId, pageIndex, startedAt: now() });
  });
  return { success: true };
}

async function completeStoryPageRead({ db, uid, data, HttpsError, serverTimestamp, now = Date.now }) {
  if (!uid) throw new HttpsError("unauthenticated", "Please sign in before earning reading points.");
  const { storyId, pageIndex } = data || {};
  if (!validatePage(storyId, pageIndex)) {
    throw new HttpsError("invalid-argument", "That story page is not recognised.");
  }
  const playerRef = db.collection("players").doc(uid);
  const sessionRef = db.collection("storyReadingSessions").doc(sessionId(uid, storyId, pageIndex));
  const pageKey = storyId + ":page:" + pageIndex;
  const completionKey = storyId + ":completed";
  let pageAwarded = false;
  let completionAwarded = false;

  await db.runTransaction(async (tx) => {
    const session = await tx.get(sessionRef);
    if (!session.exists || session.data().uid !== uid) {
      throw new HttpsError("failed-precondition", "Please keep the story page open for 20 seconds before claiming its points.");
    }
    const started = session.data().startedAt;
    const startedMs = typeof started === "number" ? started :
      started && typeof started.toMillis === "function" ? started.toMillis() : NaN;
    if (!Number.isFinite(startedMs) || now() - startedMs < MIN_READING_TIME_MS) {
      throw new HttpsError("failed-precondition", "Please read this page for at least 20 seconds before claiming its points.");
    }

    const snap = await tx.get(playerRef);
    if (!snap.exists) throw new HttpsError("failed-precondition", "Your player profile is not ready yet.");
    const player = snap.data() || {};
    const lastRewardAt = typeof player.lastStoryRewardAt === "number" ? player.lastStoryRewardAt :
      player.lastStoryRewardAt && typeof player.lastStoryRewardAt.toMillis === "function" ?
        player.lastStoryRewardAt.toMillis() : null;
    const rewards = Array.isArray(player.storyReadingRewards) ? player.storyReadingRewards : [];
    pageAwarded = !rewards.includes(pageKey);
    completionAwarded = pageIndex === STORY_PAGE_COUNTS[storyId] - 1 && !rewards.includes(completionKey);
    // Prevent users from opening many pages at once and claiming all their
    // rewards together. Each newly rewarded page must be separated by the
    // same minimum interval as the reading-time check. Duplicate claims stay
    // idempotent and do not need to wait.
    if (pageAwarded && lastRewardAt !== null && now() - lastRewardAt < MIN_READING_TIME_MS) {
      throw new HttpsError("resource-exhausted", "Please spend more time reading before earning points for another page.");
    }

    if (pageAwarded || completionAwarded) {
      tx.update(playerRef, {
        points: (Number.isSafeInteger(player.points) && player.points >= 0 ? player.points : 0) +
          (pageAwarded ? 2 : 0) + (completionAwarded ? 10 : 0),
        storyReadingRewards: [
          ...rewards,
          ...(pageAwarded ? [pageKey] : []),
          ...(completionAwarded ? [completionKey] : [])
        ].slice(-5000),
        ...(pageAwarded ? { lastStoryRewardAt: now() } : {}),
        updatedAt: typeof serverTimestamp === "function" ? serverTimestamp() : new Date(now())
      });
    }
    tx.delete(sessionRef);
  });

  return {
    success: true,
    pageAwarded,
    completionAwarded,
    pointsAwarded: (pageAwarded ? 2 : 0) + (completionAwarded ? 10 : 0)
  };
}

module.exports = {
  STORY_PAGE_COUNTS,
  MIN_READING_TIME_MS,
  validatePage,
  startStoryPageRead,
  completeStoryPageRead
};
