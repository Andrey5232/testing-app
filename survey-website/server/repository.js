// Хранилище данных Survey Website.
// Повторяет таблицы из db/survey-schema.sql: surveys, questions, responses.
// Данные хранятся в оперативной памяти (эмуляция БД, разрешена методичкой).
// Чтобы перейти на PostgreSQL, достаточно переписать только этот файл.
import { seedSurveys, seedQuestions, seedResponses } from "./seed.js";

const db = {
  surveys: structuredClone(seedSurveys),
  questions: structuredClone(seedQuestions),
  responses: structuredClone(seedResponses)
};

// Аналог SERIAL: следующий свободный id в таблице.
function nextId(table) {
  return db[table].reduce((max, row) => Math.max(max, row.id), 0) + 1;
}

// ---------- surveys ----------
export function findAllSurveys() {
  return db.surveys;
}

export function findSurveyById(id) {
  return db.surveys.find((s) => s.id === id) || null;
}

export function insertSurvey({ title, description, created_by }) {
  const row = { id: nextId("surveys"), title, description, created_by, created_at: new Date().toISOString() };
  db.surveys.push(row);
  return row;
}

// ---------- questions ----------
export function findQuestionsBySurvey(surveyId) {
  return db.questions.filter((q) => q.survey_id === surveyId);
}

export function insertQuestion({ survey_id, text, type, options, order_index }) {
  const row = { id: nextId("questions"), survey_id, text, type, options, order_index };
  db.questions.push(row);
  return row;
}

// ---------- responses ----------
export function findAllResponses() {
  return db.responses;
}

export function findResponsesBySurvey(surveyId) {
  return db.responses.filter((r) => r.survey_id === surveyId);
}

export function insertResponse({ survey_id, question_id, user_id, answer }) {
  const row = { id: nextId("responses"), survey_id, question_id, user_id, answer, created_at: new Date().toISOString() };
  db.responses.push(row);
  return row;
}
