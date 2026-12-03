// Хранилище данных Survey Website.
// Повторяет таблицы из db/survey-schema.sql: surveys, questions, responses.
// Данные хранятся в оперативной памяти (эмуляция БД, разрешена методичкой).
// Чтобы перейти на PostgreSQL, достаточно переписать только этот файл.
import { seedSurveys, seedQuestions, seedResponses } from "./seed.js";
import { binarySearch } from "../algorithms/search.js";

const db = {
  surveys: structuredClone(seedSurveys),
  questions: structuredClone(seedQuestions),
  responses: structuredClone(seedResponses)
};

// Индексы «опрос -> его вопросы / ответы» (как INDEX по survey_id в настоящей БД).
// Без них каждый поиск вопросов опроса перебирал ВСЮ таблицу: O(S·Q) на список опросов.
const questionsBySurvey = new Map();
const responsesBySurvey = new Map();
function addTo(map, key, row) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(row);
}
db.questions.forEach((q) => addTo(questionsBySurvey, q.survey_id, q));
db.responses.forEach((r) => addTo(responsesBySurvey, r.survey_id, r));

// Номер версии данных опросов: растёт при каждом изменении.
// По нему поиск понимает, что индекс устарел и его надо перестроить.
let surveysVersion = 0;
export function getSurveysVersion() {
  return surveysVersion;
}

// Аналог SERIAL: последний выданный id в каждой таблице (раньше — перебор всей таблицы).
const lastId = {
  surveys: Math.max(0, ...db.surveys.map((r) => r.id)),
  questions: Math.max(0, ...db.questions.map((r) => r.id)),
  responses: Math.max(0, ...db.responses.map((r) => r.id))
};
const nextId = (table) => ++lastId[table];

// ---------- surveys ----------
export function findAllSurveys() {
  return db.surveys;
}

// id растут по порядку (как SERIAL), значит таблица отсортирована по id
// и можно искать бинарным поиском за O(log n) вместо перебора O(n).
export function findSurveyById(id) {
  const { index } = binarySearch(db.surveys, id, (s) => s.id);
  return index === -1 ? null : db.surveys[index];
}

export function insertSurvey({ title, description, created_by }) {
  const row = { id: nextId("surveys"), title, description, created_by, created_at: new Date().toISOString() };
  db.surveys.push(row);
  surveysVersion++;
  return row;
}

// ---------- questions ----------
export function findQuestionsBySurvey(surveyId) {
  return (questionsBySurvey.get(surveyId) ?? []).slice(); // копия: вызывающий может сортировать
}

export function insertQuestion({ survey_id, text, type, options, order_index }) {
  const row = { id: nextId("questions"), survey_id, text, type, options, order_index };
  db.questions.push(row);
  addTo(questionsBySurvey, survey_id, row);
  surveysVersion++;
  return row;
}

// ---------- responses ----------
export function findAllResponses() {
  return db.responses;
}

export function findResponsesBySurvey(surveyId) {
  return (responsesBySurvey.get(surveyId) ?? []).slice();
}

export function insertResponse({ survey_id, question_id, user_id, answer }) {
  const row = { id: nextId("responses"), survey_id, question_id, user_id, answer, created_at: new Date().toISOString() };
  db.responses.push(row);
  addTo(responsesBySurvey, survey_id, row);
  return row;
}
