// Демонстрация подбора («Рекомендуем пройти»).
// Запуск: node survey-website/algorithms/demo-recommend.js
import { getRecommendations } from "../survey/RecommendService.js";
import { insertResponse } from "../server/repository.js";
import { listSurveys } from "../survey/SurveyService.js";

const titles = new Map(listSurveys().map((s) => [s.id, s.title]));

console.log("=== Кто какие опросы проходил (из таблицы ответов) ===");
const taken = new Map();
const { findAllResponses } = await import("../server/repository.js");
for (const r of findAllResponses()) taken.set(r.user_id, [...(taken.get(r.user_id) ?? new Set()), r.survey_id].filter((v, i, a) => a.indexOf(v) === i));
for (const [u, ids] of [...taken].sort((a, b) => a[0] - b[0])) console.log(`   пользователь ${u}: опросы ${ids.join(", ")}`);

function show(userId, note) {
  console.log(`\n=== Рекомендации для пользователя ${userId} ${note} ===`);
  const recs = getRecommendations(userId, 3);
  if (!recs.length) console.log("   (нечего рекомендовать)");
  recs.forEach((r, i) => console.log(`   ${i + 1}. ${r.title} — баллы ${r.score} — ${r.reason}`));
}

show(5, "(прошёл опросы 3 и 4)");
show(1, "(прошёл только опрос 2)");
show(99, "(новый, ничего не проходил — холодный старт)");

console.log("\n=== Пользователь 5 проходит опрос 1 — рекомендации обновляются ===");
insertResponse({ survey_id: 1, question_id: 1, user_id: 5, answer: "Недоволен" });
show(5, "(теперь прошёл ещё и опрос 1)");
