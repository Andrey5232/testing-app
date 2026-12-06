// HTTP-сервер Survey Website.
// Запуск: node survey-website/server/server.js  ->  http://localhost:3000
// Раздаёт страницы (ui/) и REST API опросов (/api/surveys...).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listSurveys, getSurvey } from "../survey/SurveyService.js";
import { getSurveyStats } from "../stats/StatsService.js";
import { ServiceError } from "../survey/ServiceError.js";
import { takeSurvey } from "../scenarios/takeSurvey.js";
import { createSurvey } from "../scenarios/createSurvey.js";
import { surveyReport } from "../scenarios/surveyReport.js";
import { recommendSurveys } from "../scenarios/recommend.js";

const PORT = 3000;
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); // папка survey-website
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(body, null, 2));
}

// Читает JSON из тела запроса. Тело не больше 1 МБ, и это должен быть JSON-объект.
const MAX_BODY = 1024 * 1024;
function readJson(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    let tooBig = false;
    req.on("data", (chunk) => {
      if (tooBig) return;                       // лишнее просто выбрасываем
      data += chunk;
      if (data.length > MAX_BODY) { tooBig = true; data = ""; }
    });
    req.on("end", () => {
      if (tooBig) return reject(new ServiceError(413, "Тело запроса больше 1 МБ"));
      try {
        const body = JSON.parse(data || "{}");
        if (body === null || typeof body !== "object" || Array.isArray(body)) throw new Error();
        resolve(body);
      } catch {
        reject(new ServiceError(400, "Тело запроса должно быть JSON-объектом"));
      }
    });
  });
}

// Кто делает запрос: токен из BaaS и id пользователя.
// Заголовки: Authorization: Bearer <token>, X-User-Id: <id>
function who(req) {
  const h = req.headers["authorization"] || "";
  return {
    token: h.startsWith("Bearer ") ? h.slice(7) : null,
    userId: Number(req.headers["x-user-id"])
  };
}

// Маршруты API: [метод, шаблон пути, обработчик]
const routes = [
  // Открытые (только данные Survey)
  ["GET", /^\/api\/surveys$/, (m, req, url) => listSurveys({
    sort: url.searchParams.get("sort") || undefined,
    q: url.searchParams.get("q") || ""
  })],
  ["GET", /^\/api\/surveys\/(\d+)$/, (m) => getSurvey(Number(m[1]))],
  ["GET", /^\/api\/surveys\/(\d+)\/stats$/, (m) => getSurveyStats(Number(m[1]))],
  // Сценарии (Survey + BaaS)
  ["POST", /^\/api\/surveys$/, async (m, req) => {
    const { token, userId } = who(req);
    return createSurvey(token, userId, await readJson(req));
  }],
  ["POST", /^\/api\/surveys\/(\d+)\/responses$/, async (m, req) => {
    const { token, userId } = who(req);
    const body = await readJson(req);
    return takeSurvey(token, userId, Number(m[1]), body.answers);
  }],
  ["GET", /^\/api\/recommendations$/, (m, req) => {
    const { token, userId } = who(req);
    return recommendSurveys(token, userId);
  }],
  ["GET", /^\/api\/surveys\/(\d+)\/report$/, (m, req) => {
    const { token, userId } = who(req);
    return surveyReport(token, userId, Number(m[1]));
  }]
];

// Отдаём файлы только из ui/ и api-client/ (остальные папки — закрыты).
function serveStatic(res, pathname) {
  const file = path.normalize(path.join(ROOT, pathname));
  const allowed = [path.join(ROOT, "ui"), path.join(ROOT, "api-client")];
  if (!allowed.some((dir) => file.startsWith(dir + path.sep)) || !fs.existsSync(file)) {
    return sendJson(res, 404, { error: "Страница не найдена" });
  }
  res.writeHead(200, { "Content-Type": (MIME[path.extname(file)] || "text/plain") + "; charset=utf-8", "X-Content-Type-Options": "nosniff" });
  fs.createReadStream(file).pipe(res);
}

export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const { pathname } = url;
  if (!process.env.QUIET) console.log(req.method, pathname);

  // Главная страница -> страница входа
  if (pathname === "/") {
    res.writeHead(302, { Location: "/ui/login.html" });
    return res.end();
  }
  if (!pathname.startsWith("/api/")) return serveStatic(res, pathname);

  for (const [method, pattern, handler] of routes) {
    const m = pathname.match(pattern);
    if (m && req.method === method) {
      try {
        return sendJson(res, 200, await handler(m, req, url));
      } catch (e) {
        if (e instanceof ServiceError) return sendJson(res, e.status, { error: e.message });
        console.error(e);
        return sendJson(res, 500, { error: "Внутренняя ошибка сервера" });
      }
    }
  }
  sendJson(res, 404, { error: "Нет такого endpoint" });
}).listen(PORT, () => { if (!process.env.QUIET) console.log(`Survey Website запущен: http://localhost:${PORT}`); });
