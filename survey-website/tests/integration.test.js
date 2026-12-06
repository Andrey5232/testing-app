// Интеграционные тесты экосистемы: Survey Website + BaaS Platform.
//
// Запуск (эмулятор BaaS и сайт запускаются сами, свои серверы предварительно ЗАКРОЙТЕ):
//   node --test survey-website/tests/integration.test.js
//
// Запуск против НАСТОЯЩЕГО BaaS Николая (проверяется только контракт, тесты ТС-01 … ТС-10):
//   set BAAS_URL=http://localhost:5000/api
//   node --test survey-website/tests/integration.test.js
import { test, before, after } from "node:test";
import assert from "node:assert/strict";

process.env.QUIET = "1"; // серверы не печатают журнал запросов
const EXTERNAL = Boolean(process.env.BAAS_URL);          // настоящий BaaS вместо эмулятора
const BAAS = process.env.BAAS_URL || "http://localhost:5000/api";
const SITE = "http://localhost:3000";
const emulatorOnly = { skip: EXTERNAL ? "нужны данные эмулятора (при настоящем BaaS пропускается)" : false };

let baasServer, siteServer, repo;
const listening = (s) => new Promise((ok) => (s.listening ? ok() : s.once("listening", ok)));
const stop = (s) => new Promise((ok) => { s.closeAllConnections(); s.close(ok); });

before(async () => {
  if (EXTERNAL) (await import("../api-client/BaasApiClient.js")).setBaseUrl(BAAS);
  else baasServer = (await import("../mock-baas/server.js")).server;
  siteServer = (await import("../server/server.js")).server;
  repo = await import("../server/repository.js");
  await Promise.all([baasServer && listening(baasServer), listening(siteServer)]);
});

after(async () => {
  if (baasServer?.listening) await stop(baasServer);
  if (siteServer?.listening) await stop(siteServer);
});

// ---------- вспомогательные функции ----------
async function call(base, method, path, body, headers = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}
const baas = (m, p, b, h) => call(BAAS, m, p, b, h);
const site = (m, p, b, h) => call(SITE, m, p, b, h);
const bearer = (token, id) => ({ Authorization: `Bearer ${token}`, ...(id ? { "X-User-Id": String(id) } : {}) });

async function loginAs(email) {
  const r = await baas("POST", "/auth/login", { email, password: "secret123" });
  assert.equal(r.status, 200, `вход ${email}`);
  return { token: r.body.access_token, id: r.body.user_id };
}

// =====================================================================
// A. Контракт BaaS Platform (docs/data-contracts.md). Работает и с настоящим BaaS.
// =====================================================================
const email = `test${Date.now()}@example.com`;
let me = {}; // пользователь, созданный тестами

test("ТС-01 Регистрация: 201 и user_id", async () => {
  const r = await baas("POST", "/auth/register", { email, password: "secret123" });
  assert.equal(r.status, 201);
  assert.ok(Number.isInteger(r.body.user_id));
  assert.equal(r.body.email, email);
  me.id = r.body.user_id;
});

test("ТС-02 Повторная регистрация того же email: 409", async () => {
  const r = await baas("POST", "/auth/register", { email, password: "secret123" });
  assert.equal(r.status, 409);
  assert.ok(r.body.error);
});

test("ТС-03 Регистрация с неверным email или коротким паролем: 400", async () => {
  assert.equal((await baas("POST", "/auth/register", { email: "не-email", password: "secret123" })).status, 400);
  assert.equal((await baas("POST", "/auth/register", { email: `a${Date.now()}@b.ru`, password: "123" })).status, 400);
});

test("ТС-04 Вход: access_token, expires_in, user_id", async () => {
  const r = await baas("POST", "/auth/login", { email, password: "secret123" });
  assert.equal(r.status, 200);
  assert.equal(typeof r.body.access_token, "string");
  assert.equal(typeof r.body.expires_in, "number");
  assert.equal(r.body.user_id, me.id);
  me.token = r.body.access_token;
});

test("ТС-05 Вход с неверным паролем: 401", async () => {
  assert.equal((await baas("POST", "/auth/login", { email, password: "wrong-password" })).status, 401);
});

test("ТС-06 /auth/me возвращает владельца токена", async () => {
  const r = await baas("GET", "/auth/me", undefined, bearer(me.token));
  assert.equal(r.status, 200);
  assert.equal(r.body.user_id, me.id);
  assert.equal((await baas("GET", "/auth/me")).status, 401);
});

test("ТС-07 Профиль с токеном: id, display_name, created_at", async () => {
  const r = await baas("GET", `/profile/${me.id}`, undefined, bearer(me.token));
  assert.equal(r.status, 200);
  assert.equal(r.body.id, me.id);
  assert.equal(typeof r.body.display_name, "string");
  assert.ok(r.body.created_at);
});

test("ТС-08 Профиль без токена и с чужим токеном-выдумкой: 401", async () => {
  assert.equal((await baas("GET", `/profile/${me.id}`)).status, 401);
  assert.equal((await baas("GET", `/profile/${me.id}`, undefined, bearer("fake-token"))).status, 401);
});

test("ТС-09 Смена имени (PUT) сохраняется; без display_name — 400", async () => {
  const r = await baas("PUT", `/profile/${me.id}`, { display_name: "Тестовый Пользователь" }, bearer(me.token));
  assert.equal(r.status, 200);
  const check = await baas("GET", `/profile/${me.id}`, undefined, bearer(me.token));
  assert.equal(check.body.display_name, "Тестовый Пользователь");
  assert.equal((await baas("PUT", `/profile/${me.id}`, {}, bearer(me.token))).status, 400);
});

test("ТС-10 Несуществующий профиль: 404", async () => {
  assert.equal((await baas("GET", "/profile/99999999", undefined, bearer(me.token))).status, 404);
});

// =====================================================================
// Б. Сайт опросов: открытые функции
// =====================================================================
test("ТС-11 Список опросов: массив с полями и счётчиками", emulatorOnly, async () => {
  const r = await site("GET", "/api/surveys");
  assert.equal(r.status, 200);
  assert.ok(r.body.length >= 6);
  for (const s of r.body) {
    assert.ok(s.id && s.title);
    assert.equal(typeof s.questions_count, "number");
    assert.equal(typeof s.respondents_count, "number");
  }
});

test("ТС-12 Сортировка: popular по убыванию, title по алфавиту, неверная — 400", emulatorOnly, async () => {
  const pop = (await site("GET", "/api/surveys?sort=popular")).body.map((s) => s.respondents_count);
  assert.deepEqual(pop, [...pop].sort((a, b) => b - a));
  const titles = (await site("GET", "/api/surveys?sort=title")).body.map((s) => s.title);
  assert.deepEqual(titles, [...titles].sort(new Intl.Collator("ru", { sensitivity: "base" }).compare));
  assert.equal((await site("GET", "/api/surveys?sort=abc")).status, 400);
});

test("ТС-13 Поиск: «курс» находит нужные опросы, «космос» — ничего", emulatorOnly, async () => {
  const found = (await site("GET", "/api/surveys?q=" + encodeURIComponent("курс"))).body.map((s) => s.title);
  assert.equal(found[0], "Обучение и курсы"); // слово в названии важнее, чем в описании
  assert.ok(found.includes("Английский для сотрудников"));
  assert.deepEqual((await site("GET", "/api/surveys?q=" + encodeURIComponent("космос"))).body, []);
});

test("ТС-14 Опрос по id: вопросы с вариантами; несуществующий — 404", emulatorOnly, async () => {
  const r = await site("GET", "/api/surveys/2");
  assert.equal(r.status, 200);
  assert.ok(r.body.questions[0].options.includes("Квест"));
  assert.equal((await site("GET", "/api/surveys/99999")).status, 404);
});

// =====================================================================
// В. Сценарии объединения данных Survey Website + BaaS
// =====================================================================
test("ТС-15 Прохождение опроса: ответы сохранены с user_id из BaaS, статистика пересчитана", emulatorOnly, async () => {
  const { token, id } = await loginAs("andrey@example.com");
  const before = (await site("GET", "/api/surveys/5/stats")).body;
  const r = await site("POST", "/api/surveys/5/responses", { answers: [{ question_id: 7, answer: "Отлично" }] }, bearer(token, id));
  assert.equal(r.status, 200);
  assert.equal(r.body.respondent, "Андрей Иванов"); // имя пришло из BaaS
  assert.ok(repo.findResponsesBySurvey(5).some((x) => x.user_id === id && x.answer === "Отлично")); // запись в БД
  const after = (await site("GET", "/api/surveys/5/stats")).body;
  assert.equal(after.respondents, before.respondents + 1);
  assert.equal(after.questions[0].options.find((o) => o.option === "Отлично").count, 1);
});

test("ТС-16 Повторное прохождение того же опроса: 409", emulatorOnly, async () => {
  const { token, id } = await loginAs("andrey@example.com");
  const r = await site("POST", "/api/surveys/5/responses", { answers: [{ question_id: 7, answer: "Плохо" }] }, bearer(token, id));
  assert.equal(r.status, 409);
});

test("ТС-17 Неполные или недопустимые ответы: 400, в БД ничего не попадает", emulatorOnly, async () => {
  const { token, id } = await loginAs("olga@example.com");
  const count = repo.findAllResponses().length;
  assert.equal((await site("POST", "/api/surveys/1/responses", { answers: [{ question_id: 1, answer: "Недоволен" }] }, bearer(token, id))).status, 400);
  assert.equal((await site("POST", "/api/surveys/2/responses", { answers: [{ question_id: 4, answer: "Баня" }] }, bearer(token, id))).status, 400);
  assert.equal(repo.findAllResponses().length, count);
});

test("ТС-18 Подмена личности (токен Ольги, заголовок «я пользователь 2»): 401, ничего не сохранено", emulatorOnly, async () => {
  const { token } = await loginAs("olga@example.com");
  const count = repo.findAllResponses().length;
  const r = await site("POST", "/api/surveys/6/responses", { answers: [{ question_id: 8, answer: "Да" }] }, bearer(token, 2));
  assert.equal(r.status, 401);
  assert.equal(repo.findAllResponses().length, count);
});

test("ТС-19 Создание опроса: автор из BaaS, опрос виден в списке и находится поиском; без токена — 401", emulatorOnly, async () => {
  const { token, id } = await loginAs("nikolay@example.com");
  const body = { title: "Эмпирический опрос ТС-19", questions: [{ text: "Согласны?", type: "single", options: ["Да", "Нет"] }] };
  const r = await site("POST", "/api/surveys", body, bearer(token, id));
  assert.equal(r.status, 200);
  assert.equal(r.body.created_by, id);
  assert.equal(r.body.author, "Николай Вареников");
  assert.ok((await site("GET", "/api/surveys")).body.some((s) => s.id === r.body.id));
  assert.equal((await site("GET", "/api/surveys?q=" + encodeURIComponent("эмпирический"))).body[0].id, r.body.id);
  assert.equal((await site("POST", "/api/surveys", body)).status, 401);
  assert.equal((await site("POST", "/api/surveys", { title: "Без вопросов", questions: [] }, bearer(token, id))).status, 400);
});

test("ТС-20 Отчёт объединяет данные: статистика из Survey, имена из BaaS", emulatorOnly, async () => {
  const { token, id } = await loginAs("andrey@example.com");
  const r = await site("GET", "/api/surveys/1/report", undefined, bearer(token, id));
  assert.equal(r.status, 200);
  assert.equal(r.body.author.display_name, "Андрей Иванов");
  assert.deepEqual(r.body.respondents.map((p) => p.display_name).sort(), ["Мария Петрова", "Николай Вареников"]);
  assert.equal(r.body.baas_available, true);
  const sum = r.body.questions[0].options.reduce((acc, o) => acc + o.count, 0);
  assert.equal(sum, r.body.respondents_count); // single-вопрос: каждый респондент выбрал один вариант
  assert.equal((await site("GET", "/api/surveys/1/report")).status, 401);
});

test("ТС-21 Смена имени в BaaS сразу видна в отчёте Survey (данные не копируются)", emulatorOnly, async () => {
  const { token, id } = await loginAs("andrey@example.com");
  await baas("PUT", `/profile/${id}`, { display_name: "Андрей (новое имя)" }, bearer(token));
  const r = await site("GET", "/api/surveys/1/report", undefined, bearer(token, id));
  assert.equal(r.body.author.display_name, "Андрей (новое имя)");
  await baas("PUT", `/profile/${id}`, { display_name: "Андрей Иванов" }, bearer(token));
});

test("ТС-22 Рекомендации: только не пройденные опросы; без токена — 401", emulatorOnly, async () => {
  const { token, id } = await loginAs("olga@example.com");
  const r = await site("GET", "/api/recommendations", undefined, bearer(token, id));
  assert.equal(r.status, 200);
  assert.ok(r.body.length > 0);
  const taken = new Set(repo.findAllResponses().filter((x) => x.user_id === id).map((x) => x.survey_id));
  assert.ok(r.body.every((rec) => !taken.has(rec.id)));
  assert.equal((await site("GET", "/api/recommendations")).status, 401);
});

// =====================================================================
// Г. Отказ и восстановление BaaS
// =====================================================================
test("ТС-23 BaaS недоступен: защищённые функции — 503, открытые продолжают работать", emulatorOnly, async () => {
  const { token, id } = await loginAs("maria@example.com");
  await stop(baasServer);
  const r = await site("POST", "/api/surveys/6/responses", { answers: [{ question_id: 8, answer: "Да" }] }, bearer(token, id));
  assert.equal(r.status, 503);
  assert.equal((await site("GET", "/api/recommendations", undefined, bearer(token, id))).status, 503);
  assert.equal((await site("GET", "/api/surveys")).status, 200);
  assert.equal((await site("GET", "/api/surveys/1/stats")).status, 200);
});

test("ТС-24 BaaS снова доступен: сайт работает без перезапуска", emulatorOnly, async () => {
  baasServer.listen(5000);
  await listening(baasServer);
  const { token, id } = await loginAs("maria@example.com");
  const r = await site("POST", "/api/surveys/6/responses", { answers: [{ question_id: 8, answer: "Да" }] }, bearer(token, id));
  assert.equal(r.status, 200);
  assert.equal(r.body.respondent, "Мария Петрова");
});
