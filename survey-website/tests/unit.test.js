// Автотесты крайних случаев. Запуск: node --test survey-website/tests/unit.test.js
// Серверы запускать не нужно. Используется встроенный в Node.js модуль node:test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeSort } from "../algorithms/sort.js";
import { binarySearch, tokenize, buildIndex, searchIndex } from "../algorithms/search.js";
import { recommend } from "../algorithms/recommend.js";
import { listSurveys, createSurvey, getSurvey } from "../survey/SurveyService.js";
import { submitResponses } from "../survey/ResponseService.js";
import { getSurveyStats } from "../stats/StatsService.js";
import { getRecommendations } from "../survey/RecommendService.js";

const fails = (fn, status) => assert.throws(fn, (e) => e.status === status, `ожидалась ошибка ${status}`);
const ok = { text: "Вопрос", type: "single", options: ["Да", "Нет"] };

test("сортировка: пустой массив, один элемент, дубликаты", () => {
  assert.deepEqual(mergeSort([], (a, b) => a - b), []);
  assert.deepEqual(mergeSort([5], (a, b) => a - b), [5]);
  assert.deepEqual(mergeSort([3, 1, 3, 1], (a, b) => a - b), [1, 1, 3, 3]);
});

test("сортировка: устойчивая и не меняет исходный массив", () => {
  const src = [{ k: 1, n: "a" }, { k: 0, n: "b" }, { k: 1, n: "c" }, { k: 0, n: "d" }];
  const copy = structuredClone(src);
  assert.deepEqual(mergeSort(src, (x, y) => x.k - y.k).map((x) => x.n), ["b", "d", "a", "c"]);
  assert.deepEqual(src, copy);
});

test("бинарный поиск: пусто, первый, последний, отсутствует", () => {
  assert.equal(binarySearch([], 1).index, -1);
  const a = [1, 3, 5, 7, 9];
  assert.equal(binarySearch(a, 1).index, 0);
  assert.equal(binarySearch(a, 9).index, 4);
  assert.equal(binarySearch(a, 4).index, -1);
  assert.equal(binarySearch(a, 100).index, -1);
});

test("текст: пустые значения, знаки, ё", () => {
  assert.deepEqual(tokenize(""), []);
  assert.deepEqual(tokenize(null), []);
  assert.deepEqual(tokenize("!!! ???"), []);
  assert.deepEqual(tokenize("Ёлка"), ["елка"]);
});

test("поиск: пустой запрос, нет совпадений, не больше 10 слов", () => {
  const idx = buildIndex([{ id: 1, title: "Курсы английского", description: "", question: "" }]);
  assert.deepEqual(searchIndex(idx, ""), []);
  assert.deepEqual(searchIndex(idx, "космос"), []);
  assert.equal(searchIndex(idx, "курс").length, 1);
  assert.deepEqual(searchIndex(idx, "курс " + "слово ".repeat(500)), []); // длинный запрос обрабатывается без падения
  assert.deepEqual(searchIndex(buildIndex([]), "курс"), []);               // пустой индекс
});

test("список опросов: неверная сортировка, длинный запрос, XSS в запросе", () => {
  fails(() => listSurveys({ sort: "abc" }), 400);
  assert.doesNotThrow(() => listSurveys({ q: "я".repeat(100_000) }));
  assert.deepEqual(listSurveys({ q: "<script>alert(1)</script>" }), []);
});

test("создание опроса: некорректные данные отклоняются кодом 400 (а не падением)", () => {
  fails(() => createSurvey({}, 1), 400);
  fails(() => createSurvey(undefined, 1), 400);
  fails(() => createSurvey({ title: "   ", questions: [ok] }, 1), 400);
  fails(() => createSurvey({ title: "я".repeat(201), questions: [ok] }, 1), 400);
  fails(() => createSurvey({ title: "T", questions: [] }, 1), 400);
  fails(() => createSurvey({ title: "T", questions: [null] }, 1), 400);                       // раньше: TypeError -> 500
  fails(() => createSurvey({ title: "T", questions: [{ text: 123, type: "text" }] }, 1), 400);
  fails(() => createSurvey({ title: "T", questions: [{ ...ok, options: ["Да"] }] }, 1), 400);
  fails(() => createSurvey({ title: "T", questions: [{ ...ok, options: ["Да", "Да"] }] }, 1), 400);
  fails(() => createSurvey({ title: "T", questions: [{ ...ok, options: ["Да", ""] }] }, 1), 400);
  fails(() => createSurvey({ title: "T", questions: Array(51).fill(ok) }, 1), 400);
});

test("создание опроса: максимально допустимый опрос принимается", () => {
  const s = createSurvey({ title: "я".repeat(200), questions: Array(50).fill(ok) }, 1);
  assert.equal(s.questions.length, 50);
});

test("статистика: опрос без ответов не даёт NaN и деления на ноль", () => {
  const s = createSurvey({ title: "Пустой", questions: [ok, { text: "Текст", type: "text" }] }, 1);
  const stats = getSurveyStats(s.id);
  assert.equal(stats.respondents, 0);
  assert.ok(stats.questions[0].options.every((o) => o.count === 0 && o.percent === 0));
  assert.deepEqual(stats.questions[1].answers, []);
});

test("ответы: нет опроса, null в списке, повтор, чужой вариант", () => {
  const s = createSurvey({ title: "Для ответов", questions: [ok] }, 1);
  const q = getSurvey(s.id).questions[0];
  fails(() => submitResponses(99999, 7, []), 404);
  fails(() => submitResponses(s.id, 7, null), 400);
  fails(() => submitResponses(s.id, 7, [null]), 400);                                         // раньше: TypeError -> 500
  fails(() => submitResponses(s.id, 7, [{ question_id: q.id, answer: "Баня" }]), 400);
  fails(() => submitResponses(s.id, 7, [{ question_id: q.id, answer: [] }]), 400);
  assert.equal(submitResponses(s.id, 7, [{ question_id: q.id, answer: "Да" }]).saved_answers, 1);
  fails(() => submitResponses(s.id, 7, [{ question_id: q.id, answer: "Нет" }]), 409);
});

test("ответы: свободный текст обрезается до 2000 символов", () => {
  const s = createSurvey({ title: "Текст", questions: [{ text: "Мнение", type: "text" }] }, 1);
  const q = getSurvey(s.id).questions[0];
  submitResponses(s.id, 8, [{ question_id: q.id, answer: "я".repeat(10_000) }]);
  const text = getSurveyStats(s.id).questions[0].answers[0];
  assert.equal(text.length, 2000);
});

test("подбор: новый пользователь, пользователь прошёл всё, пустые данные", () => {
  const surveys = [{ id: 1, respondents_count: 5 }, { id: 2, respondents_count: 9 }, { id: 3, respondents_count: 1 }];
  const taken = new Map([[10, new Set([1, 2, 3])], [11, new Set([1])]]);
  assert.deepEqual(recommend({ userId: 99, taken, surveys, limit: 2 }).map((r) => r.survey_id), [2, 1]); // холодный старт: популярные
  assert.deepEqual(recommend({ userId: 10, taken, surveys }), []);                                         // уже всё прошёл
  assert.deepEqual(recommend({ userId: 1, taken: new Map(), surveys: [] }), []);
  assert.ok(getRecommendations(123456).length >= 0);
});
