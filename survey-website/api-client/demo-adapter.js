// Демонстрация работы адаптера BaasApiClient.
// Сначала запусти BaaS (эмулятор): node survey-website/mock-baas/server.js
// Потом в другом окне:              node survey-website/api-client/demo-adapter.js
import { register, login, getProfile, updateProfile, getSession, logout } from "./BaasApiClient.js";
import { BaasApiError, toUserMessage } from "./errors.js";

const email = "demo@example.com";
const password = "secret123";

async function step(title, action) {
  try {
    const result = await action();
    console.log(`[OK]     ${title}:`, JSON.stringify(result));
  } catch (e) {
    if (!(e instanceof BaasApiError)) throw e;
    console.log(`[ОШИБКА] ${title}: ${toUserMessage(e)} (HTTP ${e.status})`);
  }
}

console.log("=== Адаптер Survey Website -> BaaS Platform ===");
await step("1. Регистрация", () => register(email, password));
await step("2. Повторная регистрация", () => register(email, password));
await step("3. Вход с неверным паролем", () => login(email, "wrong"));
await step("4. Вход", () => login(email, password));
const { userId } = getSession();
await step("5. Получение профиля", () => getProfile(userId));
await step("6. Смена имени", () => updateProfile(userId, "Андрей Иванов"));
await step("7. Профиль после смены", () => getProfile(userId));
await step("8. Несуществующий профиль", () => getProfile(999));
logout();
await step("9. Профиль после выхода (без токена)", () => getProfile(userId));
