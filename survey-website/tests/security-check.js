// Проверка безопасности работающего сайта.
// Сначала запусти оба сервера (mock-baas и server), затем:
//   node survey-website/tests/security-check.js
import http from "node:http";

const BAAS = "http://localhost:5000/api";
const SITE = "http://localhost:3000";
let failed = 0;

function check(name, passed, details = "") {
  if (!passed) failed++;
  console.log(`[${passed ? "ЗАЩИЩЕНО" : "УЯЗВИМО "}] ${name}${details ? " — " + details : ""}`);
}

async function login(email) {
  const r = await fetch(`${BAAS}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "secret123" }) });
  return r.json();
}
async function post(path, body, headers = {}) {
  const r = await fetch(SITE + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})), headers: r.headers };
}
// Сырой запрос: fetch сам «чинит» адрес с ../, а нам нужно отправить как есть.
function raw(path) {
  return new Promise((resolve) => http.get({ host: "localhost", port: 3000, path }, (res) => { res.resume(); resolve(res.statusCode); }));
}

const andrey = await login("andrey@example.com");   // user_id 1
const auth = (t, id) => ({ Authorization: `Bearer ${t}`, "X-User-Id": String(id) });
const answers = { answers: [{ question_id: 6, answer: "0" }] };

console.log("=== Подделка личности ===");
let r = await post("/api/surveys/4/responses", answers, auth(andrey.access_token, 2)); // токен Андрея, а в заголовке «я — пользователь 2»
check("Токен пользователя 1 + заголовок «я пользователь 2»", r.status === 401, `HTTP ${r.status}: ${r.body.error}`);
r = await post("/api/surveys/4/responses", answers, { "X-User-Id": "2" });
check("Без токена", r.status === 401, `HTTP ${r.status}`);
r = await post("/api/surveys/4/responses", answers, auth("mock.fake-token-123", 1));
check("Выдуманный токен", r.status === 401, `HTTP ${r.status}`);

console.log("\n=== Некорректные запросы ===");
r = await post("/api/surveys", "это не JSON", auth(andrey.access_token, 1));
check("Тело не JSON", r.status === 400, `HTTP ${r.status}`);
r = await post("/api/surveys", "null", auth(andrey.access_token, 1));
check("Тело «null»", r.status === 400, `HTTP ${r.status}`);
r = await post("/api/surveys", { title: "T", questions: [null] }, auth(andrey.access_token, 1));
check("Вопрос «null» в списке", r.status === 400, `HTTP ${r.status}`);
r = await post("/api/surveys", { title: "x".repeat(2 * 1024 * 1024) }, auth(andrey.access_token, 1));
check("Тело 2 МБ", r.status === 413, `HTTP ${r.status}`);
r = await post("/api/surveys", { title: "Много", questions: Array(51).fill({ text: "В", type: "text" }) }, auth(andrey.access_token, 1));
check("51 вопрос в опросе", r.status === 400, `HTTP ${r.status}`);

console.log("\n=== Доступ к файлам сервера ===");
for (const p of ["/server/seed.js", "/ui/../server/seed.js", "/%2e%2e/server/seed.js", "/mock-baas/server.js", "/ui/..%2fserver/seed.js"]) {
  const code = await raw(p);
  check(`GET ${p}`, code === 404, `HTTP ${code}`);
}

console.log("\n=== Внедрение скрипта (XSS) ===");
const xss = `<img src=x onerror=alert(1)>`;
r = await post("/api/surveys", { title: xss, questions: [{ text: "В", type: "text" }] }, auth(andrey.access_token, 1));
check("Опрос с HTML в названии принят как текст", r.status === 200 && r.body.title === xss, "хранится как есть, экранируется при выводе функцией esc()");
check("Ответ API — JSON с запретом угадывания типа", (r.headers.get("content-type") || "").startsWith("application/json") && r.headers.get("x-content-type-options") === "nosniff");

console.log(failed ? `\nНайдено проблем: ${failed}` : "\nВсе проверки пройдены");
process.exitCode = failed ? 1 : 0;
