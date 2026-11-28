"use strict";

// Server-only pilot catalogue. Never import this file into browser code.
// Expand only with reviewed questions before enabling additional categories.
const QUESTION_CATALOG = Object.freeze([
  { id: "gk-ocean-001", category: "General Knowledge", difficulty: "Beginner", q: "Which is the largest ocean on Earth?", options: ["Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean"], correctIndex: 0 },
  { id: "gk-continent-001", category: "General Knowledge", difficulty: "Beginner", q: "How many continents are there?", options: ["7", "5", "6", "8"], correctIndex: 0 },
  { id: "gk-uk-capital-001", category: "General Knowledge", difficulty: "Beginner", q: "What is the capital of the United Kingdom?", options: ["London", "Manchester", "Edinburgh", "Cardiff"], correctIndex: 0 },
  { id: "gk-canada-capital-001", category: "General Knowledge", difficulty: "Beginner", q: "What is the capital of Canada?", options: ["Ottawa", "Toronto", "Vancouver", "Montreal"], correctIndex: 0 },
  { id: "gk-red-planet-001", category: "General Knowledge", difficulty: "Beginner", q: "Which planet is known as the Red Planet?", options: ["Mars", "Venus", "Jupiter", "Mercury"], correctIndex: 0 }
]);

module.exports = { QUESTION_CATALOG };
