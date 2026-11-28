"use strict";
const STORY_PAGE_COUNTS=Object.freeze({"the-map-of-small-stars":8,"the-last-train-to-london":8,"the-colour-of-tomorrow":8,"the-river-remembers":8,"lanterns-over-kyoto":8,"the-summer-we-started-again":8,"the-road-to-mountain-view":8});
const MIN_READING_TIME_MS=20000;
function validatePage(storyId,pageIndex){return typeof storyId==="string"&&Object.prototype.hasOwnProperty.call(STORY_PAGE_COUNTS,storyId)&&Number.isInteger(pageIndex)&&pageIndex>=0&&pageIndex<STORY_PAGE_COUNTS[storyId];}
function sessionId(uid,storyId,pageIndex){return uid+"_"+storyId+"_"+pageIndex;}
async function startStoryPageRead({db,uid,data,HttpsError,now=Date.now}){
 if(!uid)throw new HttpsError("unauthenticated","Please sign in before earning reading points.");
 const {storyId,pageIndex}=data||{};
 if(!validatePage(storyId,pageIndex))throw new HttpsError("invalid-argument","That story page is not recognised.");
 const ref=db.collection("storyReadingSessions").doc(sessionId(uid,storyId,pageIndex));
 await db.runTransaction(async tx=>{const snap=await tx.get(ref);if(!snap.exists)tx.create(ref,{uid,storyId,pageIndex,startedAt:now()});});
 return {success:true};
}
async function completeStoryPageRead({db,uid,data,HttpsError,serverTimestamp,now=Date.now}){
 if(!uid)throw new HttpsError("unauthenticated","Please sign in before earning reading points.");
 const {storyId,pageIndex}=data||{};
 if(!validatePage(storyId,pageIndex))throw new HttpsError("invalid-argument","That story page is not recognised.");
 const playerRef=db.collection("players").doc(uid),sessionRef=db.collection("storyReadingSessions").doc(sessionId(uid,storyId,pageIndex));
 const pageKey=storyId+":page:"+pageIndex,completionKey=storyId+":completed";
 let pageAwarded=false,completionAwarded=false;
 await db.runTransaction(async tx=>{
  const session=await tx.get(sessionRef);
  if(!session.exists||session.data().uid!==uid)throw new HttpsError("failed-precondition","Please keep the story page open for 20 seconds before claiming its points.");
  const started=session.data().startedAt,startedMs=typeof started==="number"?started:started&&typeof started.toMillis==="function"?started.toMillis():NaN;
  if(!Number.isFinite(startedMs)||now()-startedMs<MIN_READING_TIME_MS)throw new HttpsError("failed-precondition","Please read this page for at least 20 seconds before claiming its points.");
  const snap=await tx.get(playerRef);
  if(!snap.exists)throw new HttpsError("failed-precondition","Your player profile is not ready yet.");
  const player=snap.data()||{},rewards=Array.isArray(player.storyReadingRewards)?player.storyReadingRewards:[];
  pageAwarded=!rewards.includes(pageKey);completionAwarded=pageIndex===STORY_PAGE_COUNTS[storyId]-1&&!rewards.includes(completionKey);
  if(pageAwarded||completionAwarded)tx.update(playerRef,{points:(Number.isSafeInteger(player.points)&&player.points>=0?player.points:0)+(pageAwarded?2:0)+(completionAwarded?10:0),storyReadingRewards:[...rewards,...(pageAwarded?[pageKey]:[]),...(completionAwarded?[completionKey]:[])].slice(-5000),updatedAt:typeof serverTimestamp==="function"?serverTimestamp():new Date(now())});
  tx.delete(sessionRef);
 });
 return {success:true,pageAwarded,completionAwarded,pointsAwarded:(pageAwarded?2:0)+(completionAwarded?10:0)};
}
module.exports={STORY_PAGE_COUNTS,MIN_READING_TIME_MS,validatePage,startStoryPageRead,completeStoryPageRead};
