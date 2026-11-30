"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateLessonSubmission, submitLessonQuiz } = require("./lesson-quiz-service");
class HttpsError extends Error { constructor(code,message){super(message);this.code=code;} }
function mockDb(player) {
  const state = { ...player };
  const ref = { id:"u1" };
  const db = {
    collection(name) { assert.equal(name,"players"); return { doc(uid) { assert.equal(uid,"u1"); return ref; } }; },
    async runTransaction(fn) {
      await fn({
        async get(r) { assert.equal(r,ref); return { exists:true, data:()=>({...state}) }; },
        update(r, patch) { assert.equal(r,ref); Object.assign(state,patch); }
      });
    }
  };
  return { db, state };
}
const answers = [
  { question:"What does addition do?", answer:"Combines quantities" },
  { question:"What does subtraction find?", answer:"The difference" },
  { question:"Multiplication can be described as what?", answer:"Repeated addition" },
  { question:"What does division do?", answer:"Shares quantities into equal groups" },
  { question:"Which is an example of addition?", answer:"4 + 3" }
];
test("validates the five server-defined questions and computes score",()=>{
  assert.deepEqual(validateLessonSubmission("math1",answers),{correct:5,points:50});
  assert.equal(validateLessonSubmission("unknown",answers),null);
  assert.equal(validateLessonSubmission("math1",answers.slice(0,4)),null);
  assert.equal(validateLessonSubmission("math1",[...answers.slice(0,4),answers[0]]),null);
});
test("rejects unknown questions and scores answers server-side",()=>{
  const changed=answers.map(x=>({...x})); changed[0]={question:"Made up question",answer:"Combines quantities"};
  assert.equal(validateLessonSubmission("math1",changed),null);
  const partlyWrong=answers.map(x=>({...x})); partlyWrong[0].answer="Finds a difference";
  assert.deepEqual(validateLessonSubmission("math1",partlyWrong),{correct:4,points:40});
});
test("requires authentication",async()=>{
  await assert.rejects(()=>submitLessonQuiz({db:{},uid:null,data:{lessonId:"math1",answers},HttpsError}),e=>e.code==="unauthenticated");
});
test("awards validated points and correct answers once only",async()=>{
  const {db,state}=mockDb({points:20,correctAnswers:3,lessonQuizzesCompleted:[]});
  const first=await submitLessonQuiz({db,uid:"u1",data:{lessonId:"math1",answers},HttpsError,serverTimestamp:()=> "now"});
  assert.deepEqual(first,{success:true,awarded:true,pointsAwarded:50,correctAnswers:5});
  assert.equal(state.points,70); assert.equal(state.correctAnswers,8);
  assert.deepEqual(state.lessonQuizzesCompleted,["math1"]); assert.equal(state.updatedAt,"now");
  const second=await submitLessonQuiz({db,uid:"u1",data:{lessonId:"math1",answers},HttpsError});
  assert.equal(second.awarded,false); assert.equal(second.pointsAwarded,0);
  assert.equal(state.points,70);
});
test("rejects invalid submissions",async()=>{
  await assert.rejects(()=>submitLessonQuiz({db:{},uid:"u1",data:{lessonId:"math1",answers:[]},HttpsError}),e=>e.code==="invalid-argument");
});
