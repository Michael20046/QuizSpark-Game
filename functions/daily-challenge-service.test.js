"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { challengeForDate, submitDailyChallengeAnswer } = require("./daily-challenge-service");
class HttpsError extends Error { constructor(code,message){super(message);this.code=code;} }
function makeDb(player) {
  const store = { ...player };
  const ref = { id:"u1", async get(){return {exists:true,data:()=>({...store})};} };
  const db = { collection(name){assert.equal(name,"players");return {doc(){return ref;}};},
    async runTransaction(fn){return fn({get:async()=>({exists:true,data:()=>({...store})}),update:(_ref,patch)=>Object.assign(store,patch)});} };
  return {db,store};
}
const date="2026-11-28", now=Date.parse(date+"T12:00:00Z");
test("challenge schedule returns a canonical answer",()=>{assert.equal(typeof challengeForDate(date).a,"string");});
test("rejects unauthenticated submissions",async()=>{const {db}=makeDb({});await assert.rejects(submitDailyChallengeAnswer({db,uid:null,data:{date,answer:"x"},HttpsError,now:()=>now}),e=>e.code==="unauthenticated");});
test("rejects incorrect answers without awarding points",async()=>{const {db,store}=makeDb({points:4,correctAnswers:1,dailyChallengeDates:[]});const correct=challengeForDate(date).a;await assert.rejects(submitDailyChallengeAnswer({db,uid:"u1",data:{date,answer:correct+"!"},HttpsError,now:()=>now}),e=>e.code==="invalid-argument");assert.equal(store.points,4);});
test("awards exactly ten points once",async()=>{const {db,store}=makeDb({points:4,correctAnswers:1,dailyChallengeDates:[]});const answer=challengeForDate(date).a;const first=await submitDailyChallengeAnswer({db,uid:"u1",data:{date,answer},HttpsError,now:()=>now});const second=await submitDailyChallengeAnswer({db,uid:"u1",data:{date,answer},HttpsError,now:()=>now});assert.equal(first.pointsAwarded,10);assert.equal(second.pointsAwarded,0);assert.equal(store.points,14);assert.equal(store.correctAnswers,2);assert.deepEqual(store.dailyChallengeDates,[date]);});
test("rejects an old challenge date",async()=>{const {db}=makeDb({});await assert.rejects(submitDailyChallengeAnswer({db,uid:"u1",data:{date:"2020-01-01",answer:"x"},HttpsError,now:()=>now}),e=>e.code==="invalid-argument");});

test("allows only one daily reward across adjacent local dates in the same UTC day", async () => {
  const { db, store } = makeDb({ points: 0, correctAnswers: 0, dailyChallengeDates: [] });
  const adjacentDate = "2026-11-29";
  const adjacentAnswer = challengeForDate(adjacentDate).a;
  const first = await submitDailyChallengeAnswer({
    db, uid: "u1", data: { date: adjacentDate, answer: adjacentAnswer }, HttpsError, now: () => now
  });
  const secondDate = "2026-11-28";
  const secondAnswer = challengeForDate(secondDate).a;
  const second = await submitDailyChallengeAnswer({
    db, uid: "u1", data: { date: secondDate, answer: secondAnswer }, HttpsError, now: () => now
  });
  assert.equal(first.pointsAwarded, 10);
  assert.equal(second.pointsAwarded, 0);
  assert.equal(store.points, 10);
  assert.equal(store.dailyChallengeClaimedUtcDate, date);
});
