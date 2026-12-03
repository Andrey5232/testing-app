// Проверка пользователя через BaaS Platform.
// Survey Website не хранит пользователей, поэтому на каждый важный запрос
// спрашивает у BaaS: «кому принадлежит этот токен?» (GET /api/auth/me).
//
// ВАЖНО (безопасность): личность определяется ТОЛЬКО по токену.
// Заголовок X-User-Id не является доказательством: любой может написать в нём чужой номер.
// Если заголовок указан и не совпадает с владельцем токена — запрос отклоняется.
import { getMe, getProfile } from "../api-client/BaasApiClient.js";
import { BaasApiError } from "../api-client/errors.js";
import { ServiceError } from "../survey/ServiceError.js";

// Возвращает профиль пользователя из BaaS: { id, display_name, created_at }
export async function verifyUser(token, claimedUserId) {
  if (!token) throw new ServiceError(401, "Требуется вход в систему");
  try {
    const me = await getMe(token); // { user_id } — настоящий владелец токена
    if (Number.isInteger(claimedUserId) && claimedUserId !== me.user_id)
      throw new ServiceError(401, "Токен принадлежит другому пользователю");
    return await getProfile(me.user_id, token);
  } catch (e) {
    if (e instanceof ServiceError) throw e;
    if (!(e instanceof BaasApiError)) throw e;
    if (e.status === 0) throw new ServiceError(503, "Сервис авторизации (BaaS) недоступен");
    if (e.status === 404) throw new ServiceError(401, "Пользователь не найден в BaaS");
    throw new ServiceError(401, "Недействительный токен, войдите заново");
  }
}
