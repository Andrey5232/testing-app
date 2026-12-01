// Демонстрация модулей опросов, ответов и статистики (без сервера и без BaaS).
// Запуск: node survey-website/server/demo-services.js
import { listSurveys, getSurvey } from "../survey/SurveyService.js";
import { submitResponses } from "../survey/ResponseService.js";
import { getSurveyStats } from "../stats/StatsService.js";

function step(title, action) {
  try {
    console.log(`[OK]     ${title}:`, JSON.stringify(action()));
  } catch (e) {
    if (!e.status) throw e;
    console.log(`[ОШИБКА] ${title}: ${e.message} (HTTP ${e.status})`);
  }
}

console.log("=== Модули Survey Website ===");
step("1. Список опросов", () => listSurveys().map((s) => `${s.id}: ${s.title} (${s.questions_count} вопр.)`));
step("2. Вопросы опроса 2", () => getSurvey(2).questions.map((q) => q.text));
step("3. Несуществующий опрос", () => getSurvey(99));
step("4. Статистика опроса 2 ДО", () => getSurveyStats(2).questions[0].options.map((o) => `${o.option}: ${o.count}`));
step("5. Ответ пользователя 5", () => submitResponses(2, 5, [{ question_id: 4, answer: "Квест" }]));
step("6. Повторный ответ того же пользователя", () => submitResponses(2, 5, [{ question_id: 4, answer: "Ресторан" }]));
step("7. Вариант, которого нет", () => submitResponses(2, 6, [{ question_id: 4, answer: "Баня" }]));
step("8. Ответили не на все вопросы", () => submitResponses(1, 6, [{ question_id: 1, answer: "Недоволен" }]));
step("9. Статистика опроса 2 ПОСЛЕ", () => getSurveyStats(2).questions[0].options.map((o) => `${o.option}: ${o.count} (${o.percent}%)`));
