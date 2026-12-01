// Ошибка бизнес-логики с HTTP-кодом, который сервер вернёт клиенту.
export class ServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ServiceError";
    this.status = status;
  }
}
