// Эмулятор BaaS Platform по контракту docs/data-contracts.md.
// Нужен, пока настоящий BaaS (ASP.NET Core, Николай) не готов.
// Запуск: node server.js  ->  http://localhost:5000
import http from "node:http";
import crypto from "node:crypto";

const PORT = 5000;
const users = [];      // { id, email, password, created_at }
const profiles = [];   // { id, display_name, created_at, updated_at }

// Тестовые пользователи (их id 1–5 уже встречаются в данных опросов).
// Пароль у всех: secret123
[
  ["andrey@example.com", "Андрей Иванов"],
  ["nikolay@example.com", "Николай Вареников"],
  ["maria@example.com", "Мария Петрова"],
  ["olga@example.com", "Ольга Смирнова"],
  ["dmitry@example.com", "Дмитрий Козлов"]
].forEach(([email, name], i) => {
  const now = new Date().toISOString();
  users.push({ id: i + 1, email, password: "secret123", created_at: now });
  profiles.push({ id: i + 1, display_name: name, created_at: now, updated_at: now });
});
const tokens = new Map(); // token -> user_id

function send(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS"
  });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => {
      try { resolve(JSON.parse(data || "{}")); } catch { resolve(null); }
    });
  });
}

function authUserId(req) {
  const h = req.headers["authorization"] || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : "";
  return tokens.get(token);
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (!process.env.QUIET) console.log(req.method, url.pathname);
  if (req.method === "OPTIONS") return send(res, 204);

  // POST /api/auth/register
  if (req.method === "POST" && url.pathname === "/api/auth/register") {
    const b = await readJson(req);
    if (!b || !/^\S+@\S+\.\S+$/.test(b.email || "") || (b.password || "").length < 6)
      return send(res, 400, { error: "Невалидный email или пароль короче 6 символов" });
    if (users.some((u) => u.email === b.email))
      return send(res, 409, { error: "Пользователь с таким email уже существует" });
    const now = new Date().toISOString();
    const user = { id: users.length + 1, email: b.email, password: b.password, created_at: now };
    users.push(user);
    profiles.push({ id: user.id, display_name: b.email.split("@")[0], created_at: now, updated_at: now });
    return send(res, 201, { user_id: user.id, email: user.email, created_at: now });
  }

  // POST /api/auth/login
  if (req.method === "POST" && url.pathname === "/api/auth/login") {
    const b = await readJson(req);
    const user = users.find((u) => b && u.email === b.email && u.password === b.password);
    if (!user) return send(res, 401, { error: "Неверный email или пароль" });
    const token = "mock." + crypto.randomUUID();
    tokens.set(token, user.id);
    return send(res, 200, { access_token: token, expires_in: 3600, user_id: user.id });
  }

  // GET /api/auth/me  (добавлено в Лабе №5: кому принадлежит токен)
  if (req.method === "GET" && url.pathname === "/api/auth/me") {
    const id = authUserId(req);
    if (!id) return send(res, 401, { error: "Нет или невалидный токен" });
    return send(res, 200, { user_id: id });
  }

  // GET / PUT /api/profile/{id}
  const m = url.pathname.match(/^\/api\/profile\/(\d+)$/);
  if (m) {
    if (!authUserId(req)) return send(res, 401, { error: "Нет или невалидный токен" });
    const profile = profiles.find((p) => p.id === Number(m[1]));
    if (!profile) return send(res, 404, { error: "Профиль не найден" });
    if (req.method === "GET")
      return send(res, 200, { id: profile.id, display_name: profile.display_name, created_at: profile.created_at });
    if (req.method === "PUT") {
      const b = await readJson(req);
      if (!b || !b.display_name) return send(res, 400, { error: "Нужно поле display_name" });
      profile.display_name = b.display_name;
      profile.updated_at = new Date().toISOString();
      return send(res, 200, { id: profile.id, display_name: profile.display_name, updated_at: profile.updated_at });
    }
  }

  send(res, 404, { error: "Нет такого endpoint" });
}).listen(PORT, () => { if (!process.env.QUIET) console.log(`Mock BaaS запущен: http://localhost:${PORT}`); });
