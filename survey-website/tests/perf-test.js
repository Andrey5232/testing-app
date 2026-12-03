// Проверка на больших объёмах: 10 000 опросов, 30 000 вопросов, 50 000 ответов.
// Запуск: node survey-website/tests/perf-test.js
import { performance } from "node:perf_hooks";
import { mergeSort } from "../algorithms/sort.js";
import { binarySearch } from "../algorithms/search.js";
import * as repo from "../server/repository.js";
import { listSurveys } from "../survey/SurveyService.js";

const SURVEYS = 10_000;
const USERS = 2_000;
const WORDS = ["офис", "обучение", "питание", "отпуск", "команда", "проект", "курсы", "график", "здоровье", "транспорт"];

function time(label, fn) {
  const start = performance.now();
  const result = fn();
  const ms = performance.now() - start;
  console.log(`   ${label.padEnd(58)} ${ms.toFixed(1).padStart(9)} мс`);
  return result;
}

console.log(`=== Объём: ${SURVEYS} опросов, ${SURVEYS * 3} вопросов, ${SURVEYS * 5} ответов ===`);
time("Заполнение данными", () => {
  for (let i = 0; i < SURVEYS; i++) {
    const s = repo.insertSurvey({
      title: `${WORDS[i % 10]} ${WORDS[(i * 7) % 10]} ${i}`,
      description: `Опрос про ${WORDS[(i * 3) % 10]}`,
      created_by: 1 + (i % USERS)
    });
    for (let q = 1; q <= 3; q++) {
      repo.insertQuestion({ survey_id: s.id, text: `Вопрос ${q} про ${WORDS[(i + q) % 10]}`, type: "single", options: ["Да", "Нет"], order_index: q });
    }
    for (let r = 0; r < 5; r++) {
      repo.insertResponse({ survey_id: s.id, question_id: 1, user_id: 1 + ((i * 13 + r * 101) % USERS), answer: "Да" });
    }
  }
});

console.log("\n=== Операции сайта ===");
for (const sort of ["new", "old", "popular", "title"]) time(`Список опросов, сортировка «${sort}»`, () => listSurveys({ sort }));
time("Поиск «курсы» (первый: строится индекс)", () => listSurveys({ q: "курсы" }));
const found = time("Поиск «курсы» (повторный: индекс уже есть)", () => listSurveys({ q: "курсы" }));
time("Поиск «офис обучение» (два слова)", () => listSurveys({ q: "офис обучение" }));
time("10 000 раз findSurveyById (бинарный поиск)", () => {
  for (let i = 0; i < 10_000; i++) repo.findSurveyById(1 + ((i * 7919) % SURVEYS));
});
const rec = await import("../survey/RecommendService.js").catch(() => null);
if (rec) time("Рекомендации для пользователя", () => rec.getRecommendations(7));
console.log(`   (поиск «курсы» нашёл опросов: ${found.length})`);

console.log("\n=== Рост времени сортировки слиянием (случайные числа) ===");
let previous = null;
for (const n of [1_000, 10_000, 100_000]) {
  const data = Array.from({ length: n }, () => Math.random());
  const start = performance.now();
  mergeSort(data, (a, b) => a - b);
  const ms = performance.now() - start;
  console.log(`   n = ${String(n).padStart(7)}: ${ms.toFixed(1).padStart(8)} мс${previous ? `  (данных в 10 раз больше -> время в ${(ms / previous).toFixed(1)} раз больше)` : ""}`);
  previous = ms;
}

console.log("\n=== Бинарный поиск против перебора, 1 000 000 элементов ===");
const big = Array.from({ length: 1_000_000 }, (_, i) => i);
time("Перебор (Array.find), 100 поисков с конца", () => { for (let i = 0; i < 100; i++) big.find((x) => x === 999_999); });
time("Бинарный поиск, 100 поисков с конца", () => { for (let i = 0; i < 100; i++) binarySearch(big, 999_999); });
