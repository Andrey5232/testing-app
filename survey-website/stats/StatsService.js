// Модуль статистики: агрегация ответов по опросу.
import * as repo from "../server/repository.js";
import { getSurvey } from "../survey/SurveyService.js";

export function getSurveyStats(surveyId) {
  const survey = getSurvey(surveyId); // 404, если опроса нет
  const responses = repo.findResponsesBySurvey(surveyId);
  const respondents = new Set(responses.map((r) => r.user_id));

  const questions = survey.questions.map((q) => {
    const answers = responses.filter((r) => r.question_id === q.id).map((r) => r.answer);

    if (q.type === "text") {
      return { question_id: q.id, text: q.text, type: q.type, answers_count: answers.length, answers };
    }

    // single / multiple: считаем, сколько раз выбран каждый вариант
    const counts = Object.fromEntries(q.options.map((o) => [o, 0]));
    answers.forEach((a) => a.split("; ").forEach((v) => { if (v in counts) counts[v]++; }));
    const options = q.options.map((o) => ({
      option: o,
      count: counts[o],
      percent: respondents.size ? Math.round((counts[o] / respondents.size) * 100) : 0
    }));
    return { question_id: q.id, text: q.text, type: q.type, answers_count: answers.length, options };
  });

  return { survey_id: survey.id, title: survey.title, respondents: respondents.size, questions };
}
