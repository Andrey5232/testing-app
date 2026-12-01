// СЦЕНАРИЙ 2. Создание опроса.
//   1) BaaS: проверить, что автор вошёл в систему;
//   2) Survey: создать опрос, created_by = user_id из BaaS.
import { verifyUser } from "./verifyUser.js";
import { createSurvey as create } from "../survey/SurveyService.js";

export async function createSurvey(token, userId, data) {
  const profile = await verifyUser(token, userId);
  const survey = create(data, profile.id);
  return { ...survey, author: profile.display_name };
}
