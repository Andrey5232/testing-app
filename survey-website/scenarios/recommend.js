// СЦЕНАРИЙ 4. Персональные рекомендации.
//   1) BaaS: определить, кто пользователь (по токену);
//   2) Survey: подобрать опросы по его истории прохождений.
import { verifyUser } from "./verifyUser.js";
import { getRecommendations } from "../survey/RecommendService.js";

export async function recommendSurveys(token, userId) {
  const profile = await verifyUser(token, userId);
  return getRecommendations(profile.id);
}
