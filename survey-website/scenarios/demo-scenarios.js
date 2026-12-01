// Демонстрация сценариев объединения данных Survey Website + BaaS Platform.
// Сначала запусти BaaS (эмулятор): node survey-website/mock-baas/server.js
// Потом в другом окне:              node survey-website/scenarios/demo-scenarios.js
import { register, login, updateProfile } from "../api-client/BaasApiClient.js";
import { takeSurvey } from "./takeSurvey.js";
import { createSurvey } from "./createSurvey.js";
import { surveyReport } from "./surveyReport.js";

async function step(title, action) {
  try {
    const result = await action();
    console.log(`[OK]     ${title}:`);
    console.log(JSON.stringify(result, null, 2).split("\n").map((l) => "         " + l).join("\n"));
    return result;
  } catch (e) {
    if (!e.status && e.status !== 0) throw e;
    console.log(`[ОШИБКА] ${title}: ${e.message} (HTTP ${e.status})`);
  }
}

// --- Подготовка: в BaaS заводим трёх пользователей (id 1, 2, 3) ---
const people = [
  ["andrey@example.com", "Андрей Иванов"],
  ["nikolay@example.com", "Николай Вареников"],
  ["maria@example.com", "Мария Петрова"]
];
const tokens = {};
for (const [email, name] of people) {
  await register(email, "secret123").catch(() => {}); // если уже есть — не страшно
  const { access_token, user_id } = await login(email, "secret123");
  await updateProfile(user_id, name, access_token);
  tokens[user_id] = access_token;
}
console.log("Подготовка: в BaaS созданы пользователи 1, 2, 3\n");

const andrey = { id: 1, token: tokens[1] };

console.log("=== СЦЕНАРИЙ 1. Прохождение опроса (BaaS -> Survey) ===");
await step("1.1 Андрей проходит опрос 1", () =>
  takeSurvey(andrey.token, andrey.id, 1, [
    { question_id: 1, answer: "Очень доволен" },
    { question_id: 2, answer: ["Монитор", "Освещение"] },
    { question_id: 3, answer: "Всё отлично" }
  ]).then((r) => r));
await step("1.2 Поддельный токен", () => takeSurvey("fake-token", 1, 2, []));

console.log("\n=== СЦЕНАРИЙ 2. Создание опроса (BaaS -> Survey) ===");
await step("2.1 Андрей создаёт опрос", async () => {
  const s = await createSurvey(andrey.token, andrey.id, {
    title: "Обед в офисе",
    questions: [{ text: "Где обедаете?", type: "single", options: ["Столовая", "Кафе", "Беру с собой"] }]
  });
  return { id: s.id, title: s.title, created_by: s.created_by, author: s.author };
});

console.log("\n=== СЦЕНАРИЙ 3. Отчёт: данные Survey + имена из BaaS ===");
await step("3.1 Отчёт по опросу 1", async () => {
  const r = await surveyReport(andrey.token, andrey.id, 1);
  return {
    title: r.title,
    author: r.author,
    respondents_count: r.respondents_count,
    respondents: r.respondents.map((p) => `${p.user_id}: ${p.display_name}`),
    first_question: r.questions[0].options.map((o) => `${o.option}: ${o.count} (${o.percent}%)`)
  };
});
