// Алгоритм подбора: «Рекомендуем пройти» (коллаборативная фильтрация).
//
// Идея: «людям, похожим на вас, понравилось вот это».
//   1. Для каждого другого участника считаем, НАСКОЛЬКО он похож на пользователя —
//      по тому, какие опросы они оба проходили (коэффициент Жаккара):
//          сходство = |общие опросы| / |все опросы обоих|     (от 0 до 1)
//   2. Опросы, которые прошли похожие люди, а пользователь ещё нет, получают баллы:
//      сумма сходств всех, кто этот опрос проходил.
//   3. Если рекомендаций мало (новый пользователь, мало данных) —
//      добираем самыми популярными опросами («холодный старт»).
//
// Сложность: O(S + P), где S — число пар «участник–опрос» (ответов),
// P — число подходящих опросов (плюс сортировка кандидатов O(P log P)).
import { mergeSort } from "./sort.js";

// taken:   Map(user_id -> Set(survey_id)) — кто какие опросы прошёл
// surveys: [{ id, respondents_count, ... }] — все опросы (для холодного старта)
// Возвращает [{ survey_id, score, reason }] — не больше limit штук.
export function recommend({ userId, taken, surveys, limit = 5 }) {
  const mine = taken.get(userId) ?? new Set();
  const scores = new Map(); // survey_id -> баллы

  for (const [otherId, theirs] of taken) {
    if (otherId === userId) continue;
    // пересечение множеств: сколько опросов прошли оба
    let common = 0;
    for (const id of theirs) if (mine.has(id)) common++;
    if (common === 0) continue; // нет общего — не похож, пропускаем

    const similarity = common / (mine.size + theirs.size - common); // Жаккар
    for (const id of theirs) {
      if (!mine.has(id)) scores.set(id, (scores.get(id) ?? 0) + similarity);
    }
  }

  // Кандидаты по убыванию баллов; при равенстве — популярнее выше
  const popularity = new Map(surveys.map((s) => [s.id, s.respondents_count]));
  const candidates = [...scores]
    .filter(([id]) => popularity.has(id))
    .map(([survey_id, score]) => ({ survey_id, score: Math.round(score * 100) / 100, reason: "similar" }));
  const result = mergeSort(candidates, (a, b) => b.score - a.score || popularity.get(b.survey_id) - popularity.get(a.survey_id)).slice(0, limit);

  // Холодный старт: добираем популярными опросами, которые пользователь ещё не проходил
  if (result.length < limit) {
    const chosen = new Set(result.map((r) => r.survey_id));
    const popular = mergeSort(surveys, (a, b) => b.respondents_count - a.respondents_count);
    for (const s of popular) {
      if (result.length >= limit) break;
      if (!mine.has(s.id) && !chosen.has(s.id)) result.push({ survey_id: s.id, score: 0, reason: "popular" });
    }
  }
  return result;
}
