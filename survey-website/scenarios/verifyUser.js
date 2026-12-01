// Проверка пользователя через BaaS Platform.
// Survey Website не хранит пользователей, поэтому на каждый важный запрос
// спрашивает у BaaS: «этот токен настоящий и такой пользователь есть?»
import { getProfile } from "../api-client/BaasApiClient.js";
import { BaasApiError } from "../api-client/errors.js";
import { ServiceError } from "../survey/ServiceError.js";

// Возвращает профиль пользователя из BaaS: { id, display_name, created_at }
export async function verifyUser(token, userId) {
  if (!token || !Number.isInteger(userId)) throw new ServiceError(401, "Требуется вход в систему");
  try {
    return await getProfile(userId, token);
  } catch (e) {
    if (!(e instanceof BaasApiError)) throw e;
    if (e.status === 0) throw new ServiceError(503, "Сервис авторизации (BaaS) недоступен");
    if (e.status === 404) throw new ServiceError(401, "Пользователь не найден в BaaS");
    throw new ServiceError(401, "Недействительный токен, войдите заново");
  }
}
