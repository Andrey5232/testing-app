// Общий код для всех страниц сайта.
import { getSession, getProfile, logout } from "../api-client/BaasApiClient.js";

// Если пользователь не вошёл — отправляем на страницу входа.
export function requireLogin() {
  const session = getSession();
  if (!session.token) {
    location.href = "login.html";
    throw new Error("Требуется вход");
  }
  return session;
}

// Запрос к API Survey Website (сервер localhost:3000).
// Токен и id из BaaS добавляются в заголовки автоматически.
export async function api(path, { method = "GET", body } = {}) {
  const { token, userId } = getSession();
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
    headers["X-User-Id"] = String(userId);
  }
  const res = await fetch("/api" + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

// Шапка: имя пользователя берём из BaaS (GET /api/profile/{id}).
export async function renderHeader() {
  const { userId } = requireLogin();
  const header = document.createElement("header");
  header.innerHTML = `<a href="surveys.html">📋 Survey Website</a><span><span id="who">...</span><button class="secondary" id="logout">Выйти</button></span>`;
  document.body.prepend(header);
  header.querySelector("#logout").onclick = () => { logout(); location.href = "login.html"; };
  try {
    const profile = await getProfile(userId);
    header.querySelector("#who").textContent = `👤 ${profile.display_name} (id ${profile.id})`;
  } catch (e) {
    if (e.status === 401) { logout(); location.href = "login.html"; return; } // токен устарел
    header.querySelector("#who").textContent = "⚠ BaaS недоступен";
  }
}

export function param(name) {
  return new URLSearchParams(location.search).get(name);
}

// Защита от HTML-инъекций при выводе текста.
export function esc(text) {
  return String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function showError(el, message) {
  el.innerHTML = `<div class="error">${esc(message)}</div>`;
}
