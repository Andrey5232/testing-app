// Адаптер сайта-опросника к BaaS Platform.
// Все запросы к чужой системе идут ТОЛЬКО через этот модуль.
// Форматы запросов и ответов — см. docs/data-contracts.md.
// Работает и в браузере, и в Node.js (в обоих есть fetch).
import { BaasApiError } from "./errors.js";

let BASE_URL = "http://localhost:5000/api"; // адрес BaaS (эмулятор или настоящий)
const TIMEOUT_MS = 5000;                     // сколько ждём ответа BaaS

// Сессия: токен и id вошедшего пользователя.
const session = { token: null, userId: null };

export function setBaseUrl(url) { BASE_URL = url; }
export function getSession() { return { ...session }; }

export function logout() {
  session.token = null;
  session.userId = null;
  saveToBrowser();
}

// Общая функция для всех запросов к BaaS.
async function request(method, path, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
  } catch {
    throw new BaasApiError("BaaS не отвечает", 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new BaasApiError(data.error || response.statusText, response.status);
  }
  return data;
}

// POST /api/auth/register -> { user_id, email, created_at }
export function register(email, password) {
  return request("POST", "/auth/register", { email, password });
}

// POST /api/auth/login -> { access_token, expires_in, user_id }
// Токен запоминается, дальше подставляется автоматически.
export async function login(email, password) {
  const data = await request("POST", "/auth/login", { email, password });
  session.token = data.access_token;
  session.userId = data.user_id;
  saveToBrowser();
  return data;
}

// GET /api/auth/me -> { user_id }  (кому принадлежит токен; добавлено в Лабе №5)
export function getMe(token = session.token) {
  return request("GET", "/auth/me", null, token);
}

// GET /api/profile/{id} -> { id, display_name, created_at }
export function getProfile(userId, token = session.token) {
  return request("GET", `/profile/${userId}`, null, token);
}

// PUT /api/profile/{id} -> { id, display_name, updated_at }
export function updateProfile(userId, displayName, token = session.token) {
  return request("PUT", `/profile/${userId}`, { display_name: displayName }, token);
}

// В браузере сессия хранится в localStorage, чтобы пережить перезагрузку страницы.
// В Node.js (сервер, демо) localStorage не используем — сессия только в памяти.
const IN_BROWSER = typeof window !== "undefined";

function saveToBrowser() {
  if (!IN_BROWSER) return;
  try { localStorage.setItem("baas_session", JSON.stringify(session)); } catch {}
}
if (IN_BROWSER) {
  try {
    const saved = JSON.parse(localStorage.getItem("baas_session"));
    if (saved) Object.assign(session, saved);
  } catch {}
}
