# Cloud Ecosystem

Экосистема из двух независимых веб-сервисов:

- **baas-platform** — облачная платформа (BaaS): API для аутентификации и профилей.
- **survey-website** — сайт-опросник, клиент BaaS.

## Команда

- Андрей Иванов (Andrey5232) — survey-website
- Николай Вареников — baas-platform

## Взаимодействие

Сайт-опросник → API-запрос (JSON + JWT) → BaaS-платформа → БД

## Документация

- [Паспорт Survey Website](docs/survey-passport.md)
- [Паспорт BaaS Platform](docs/baas-passport.md)
- [Общая архитектура](docs/architecture.md)
- [Декомпозиция на модули](docs/modules-decomposition.md)
- [Контракт API](api-contracts.md)

## База данных (Лаба №3)

- [ER-модель Survey Website](docs/survey-db.md)
- [Общая схема БД экосистемы](docs/database-schema.md)
- [Форматы обмена данными (JSON)](docs/data-contracts.md)
- [DDL Survey Website](db/survey-schema.sql)

## Модули Survey Website (Лаба №4)

| Модуль | Назначение |
|--------|------------|
| [`api-client/`](survey-website/api-client) | Адаптер к BaaS Platform |
| [`mock-baas/`](survey-website/mock-baas) | Эмулятор BaaS Platform по контракту |
| [`server/`](survey-website/server) | HTTP-сервер и слой хранения данных |
| [`survey/`](survey-website/survey) | Опросы и ответы |
| [`stats/`](survey-website/stats) | Статистика |
| [`scenarios/`](survey-website/scenarios) | Сценарии объединения данных Survey + BaaS |
| [`ui/`](survey-website/ui) | Страницы сайта |

## Запуск Survey Website

Нужен Node.js 22+. Внешние библиотеки не требуются.

1. Окно 1 — BaaS (эмулятор, порт 5000):
   ```
   node survey-website/mock-baas/server.js
   ```
2. Окно 2 — сайт (порт 3000):
   ```
   node survey-website/server/server.js
   ```
3. Открыть в браузере: http://localhost:3000

Тестовые пользователи эмулятора: `andrey@example.com`, `nikolay@example.com`, `maria@example.com`, пароль `secret123`.

## Ветки и merge-стратегия

- `main` — стабильная версия.
- `feature/*` — отдельная ветка на каждый модуль; слияние в `main` через `--no-ff`.
