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

const PORT = 3000;
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); // папка survey-website
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };

function sendJson(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body, null, 2));
}

// Маршруты API: [метод, шаблон пути, обработчик]
const routes = [
  ["GET", /^\/api\/surveys$/, () => listSurveys()],
  ["GET", /^\/api\/surveys\/(\d+)$/, (m) => getSurvey(Number(m[1]))],
  ["GET", /^\/api\/surveys\/(\d+)\/stats$/, (m) => getSurveyStats(Number(m[1]))]
];

// Отдаём файлы только из ui/ и api-client/ (остальные папки — закрыты).
function serveStatic(res, pathname) {
  if (pathname === "/") pathname = "/ui/login.html";
  const file = path.normalize(path.join(ROOT, pathname));
  const allowed = [path.join(ROOT, "ui"), path.join(ROOT, "api-client")];
  if (!allowed.some((dir) => file.startsWith(dir + path.sep)) || !fs.existsSync(file)) {
    return sendJson(res, 404, { error: "Страница не найдена" });
  }
  res.writeHead(200, { "Content-Type": (MIME[path.extname(file)] || "text/plain") + "; charset=utf-8" });
  fs.createReadStream(file).pipe(res);
}

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, `http://localhost:${PORT}`);
  console.log(req.method, pathname);

  if (!pathname.startsWith("/api/")) return serveStatic(res, pathname);

  for (const [method, pattern, handler] of routes) {
    const m = pathname.match(pattern);
    if (m && req.method === method) {
      try {
        return sendJson(res, 200, await handler(m, req));
      } catch (e) {
        if (e instanceof ServiceError) return sendJson(res, e.status, { error: e.message });
        console.error(e);
        return sendJson(res, 500, { error: "Внутренняя ошибка сервера" });
      }
    }
  }
  sendJson(res, 404, { error: "Нет такого endpoint" });
}).listen(PORT, () => console.log(`Survey Website запущен: http://localhost:${PORT}`));
