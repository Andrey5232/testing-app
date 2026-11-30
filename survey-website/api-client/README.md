# Модуль api-client — адаптер к BaaS Platform

Через этот модуль Survey Website получает данные из BaaS Platform и отправляет их туда.
Форматы запросов и ответов описаны в [docs/data-contracts.md](../../docs/data-contracts.md).

## Файлы

| Файл | Назначение |
|------|------------|
| `BaasApiClient.js` | Адаптер: `register`, `login`, `getProfile`, `updateProfile`, `logout`, `getSession` |
| `errors.js` | Класс `BaasApiError` (HTTP-код ошибки) и перевод ошибок в понятный текст |
| `demo-adapter.js` | Демонстрация всех методов адаптера |

## Что умеет адаптер

- Единая функция `request()` для всех запросов к BaaS.
- Автоматически запоминает токен после входа и подставляет его в заголовок `Authorization: Bearer`.
- Различает ошибки BaaS: 400, 401, 404, 409, а также недоступность сервиса (status 0, таймаут 5 секунд).
- Работает и в браузере (сессия хранится в `localStorage`), и в Node.js.

## Запуск демонстрации

```
node survey-website/mock-baas/server.js
node survey-website/api-client/demo-adapter.js
```

Вторую команду запускать в отдельном окне.
