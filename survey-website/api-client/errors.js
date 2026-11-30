// Ошибки при работе с BaaS API.
// status = HTTP-код ответа BaaS (400, 401, 404, 409...)
// status = 0 — BaaS вообще не ответил (выключен, нет сети, таймаут).
export class BaasApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "BaasApiError";
    this.status = status;
  }
}

// Переводит ошибку в понятный пользователю текст.
export function toUserMessage(error) {
  if (!(error instanceof BaasApiError)) return "Неизвестная ошибка: " + error.message;
  switch (error.status) {
    case 0:   return "Сервис авторизации недоступен. Попробуйте позже.";
    case 400: return "Проверьте введённые данные: " + error.message;
    case 401: return "Ошибка входа: " + error.message;
    case 404: return "Не найдено: " + error.message;
    case 409: return "Конфликт: " + error.message;
    default:  return `Ошибка BaaS (${error.status}): ${error.message}`;
  }
}

export function handleApiError(error) {
  console.error(toUserMessage(error));
}
