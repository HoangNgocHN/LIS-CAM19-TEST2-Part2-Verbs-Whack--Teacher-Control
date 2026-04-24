/**
 * DATA.JS - Verbs Whack
 * =================================
 * 12 verbs × 2 sentence variations each.
 * Mỗi lần chơi/replay, mỗi câu random pick 1 trong 2 sentences → variety.
 *
 * Schema:
 *   correct:     string — verb đúng
 *   meaning:     string — English definition (optional, empty nếu không có)
 *   sentences:   string[] — các câu có blank (_____) đều có cùng đáp án
 *   wrongs:      string[] — 3 đáp án nhiễu (lấy từ các verb khác trong pool)
 *
 * Nếu chỉ muốn dùng 1 sentence (không random), thay `sentences: [...]`
 * bằng `sentence: "..."` — DataAdapter tự detect và xử lý.
 */

const QUESTIONS = [
  {
    correct: "planned",
    meaning: "",
    sentences: [
      "He _____ a trip for next week.",
      "He _____ his study plan last night."
    ],
    wrongs: ["decided", "built", "found"]
  },
  {
    correct: "keen on",
    meaning: "",
    sentences: [
      "She is _____ playing football after school.",
      "She is _____ drawing pictures at home."
    ],
    wrongs: ["looking for", "pursue", "apply"]
  },
  {
    correct: "went",
    meaning: "",
    sentences: [
      "He _____ to the shop yesterday.",
      "They _____ to the park after school."
    ],
    wrongs: ["found", "built", "decided"]
  },
  {
    correct: "might be able to",
    meaning: "",
    sentences: [
      "I _____ help you later today.",
      "I _____ finish this work tonight."
    ],
    wrongs: ["keen on", "looking for", "pursue"]
  },
  {
    correct: "pursue",
    meaning: "",
    sentences: [
      "She wants to _____ her dream job.",
      "He wants to _____ a job in music."
    ],
    wrongs: ["apply", "decided", "planned"]
  },
  {
    correct: "found",
    meaning: "",
    sentences: [
      "He _____ his lost keys this morning.",
      "She _____ her lost pen under the desk."
    ],
    wrongs: ["looking for", "built", "provided"]
  },
  {
    correct: "looking for",
    meaning: "",
    sentences: [
      "She is _____ her phone in her bag.",
      "He is _____ his shoes in the room."
    ],
    wrongs: ["found", "keen on", "misses"]
  },
  {
    correct: "decided",
    meaning: "",
    sentences: [
      "He _____ to study harder this year.",
      "They _____ to wake up early tomorrow."
    ],
    wrongs: ["planned", "pursue", "apply"]
  },
  {
    correct: "apply",
    meaning: "",
    sentences: [
      "She wants to _____ for a new job.",
      "He wants to _____ for a school club."
    ],
    wrongs: ["pursue", "decided", "planned"]
  },
  {
    correct: "misses",
    meaning: "",
    sentences: [
      "He feels sad because he _____ his friend.",
      "She feels sad because she _____ her dog."
    ],
    wrongs: ["found", "looking for", "went"]
  },
  {
    correct: "built",
    meaning: "",
    sentences: [
      "They _____ a small house last year.",
      "They _____ a bridge near the school."
    ],
    wrongs: ["planned", "provided", "found"]
  },
  {
    correct: "provided",
    meaning: "",
    sentences: [
      "The teacher _____ free books to students.",
      "His parents _____ food for the party."
    ],
    wrongs: ["built", "found", "went"]
  }
];
