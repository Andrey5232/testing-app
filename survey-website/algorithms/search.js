// Алгоритмы поиска: бинарный поиск и полнотекстовый поиск по инвертированному индексу.

// ---------- 1. Бинарный поиск ----------
// Ищет элемент в ОТСОРТИРОВАННОМ массиве, каждый раз отбрасывая половину.
// Сложность O(log n): среди 1 000 000 элементов — не больше 20 сравнений.
// getKey(item) — по какому полю искать (например, по id).
export function binarySearch(sorted, key, getKey = (x) => x) {
  let low = 0;
  let high = sorted.length - 1;
  let steps = 0;
  while (low <= high) {
    steps++;
    const mid = Math.floor((low + high) / 2);
    const midKey = getKey(sorted[mid]);
    if (midKey === key) return { index: mid, steps };
    if (midKey < key) low = mid + 1;  // искомое правее середины
    else high = mid - 1;              // искомое левее середины
  }
  return { index: -1, steps };
}

// Первая позиция, где элемент >= key (нужно для поиска по началу слова).
function lowerBound(sorted, key) {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (sorted[mid] < key) low = mid + 1;
    else high = mid;
  }
  return low;
}

// ---------- 2. Подготовка текста ----------
// "Ёлка в ОФИСЕ!" -> ["елка", "в", "офисе"]
export function tokenize(text) {
  return String(text ?? "")
    .toLowerCase()
    .replaceAll("ё", "е")
    .split(/[^a-zа-я0-9]+/)
    .filter(Boolean);
}

// Упрощённый стемминг: отрезаем окончание, чтобы
// "английский" находил "английского", а "курсы" — "курсов".
export function stem(word) {
  if (word.length >= 6) return word.slice(0, -2);
  if (word.length === 5) return word.slice(0, -1);
  return word;
}

// ---------- 3. Инвертированный индекс ----------
// Как предметный указатель в конце книги: слово -> где встречается.
//   "курсы"   -> { опрос 3: вес 3, опрос 6: вес 2 }
//   "обеды"   -> { опрос 5: вес 3 }
// Вес: слово в названии = 3, в описании = 2, в вопросах и вариантах = 1.
export const WEIGHTS = { title: 3, description: 2, question: 1 };

export function buildIndex(documents) {
  const postings = new Map(); // слово -> Map(id -> вес)
  for (const doc of documents) {
    for (const [field, weight] of Object.entries(WEIGHTS)) {
      for (const word of tokenize(doc[field])) {
        if (!postings.has(word)) postings.set(word, new Map());
        const ids = postings.get(word);
        ids.set(doc.id, Math.max(ids.get(doc.id) ?? 0, weight));
      }
    }
  }
  // Словарь в алфавитном порядке — по нему ищем бинарным поиском
  const vocabulary = [...postings.keys()].sort();
  return { postings, vocabulary, size: documents.length };
}

// Все слова словаря, начинающиеся с prefix: бинарный поиск + проход вправо.
// O(log V + k), где V — размер словаря, k — сколько слов подошло.
function wordsWithPrefix(index, prefix) {
  const words = [];
  for (let i = lowerBound(index.vocabulary, prefix); i < index.vocabulary.length; i++) {
    if (!index.vocabulary[i].startsWith(prefix)) break;
    words.push(index.vocabulary[i]);
  }
  return words;
}

// Поиск: опрос должен содержать ВСЕ слова запроса (логическое И).
// Релевантность = сумма весов найденных слов.
// Возвращает [{ id, score }], без сортировки.
export function searchIndex(index, query) {
  const terms = tokenize(query).slice(0, 10).map(stem); // не больше 10 слов
  if (terms.length === 0) return [];

  let result = null; // Map(id -> score)
  for (const term of terms) {
    const found = new Map();
    for (const word of wordsWithPrefix(index, term)) {
      for (const [id, weight] of index.postings.get(word)) {
        found.set(id, Math.max(found.get(id) ?? 0, weight));
      }
    }
    if (result === null) {
      result = found;
    } else {
      // пересечение: оставляем только опросы, где есть и прошлые слова, и это
      const next = new Map();
      for (const [id, score] of result) if (found.has(id)) next.set(id, score + found.get(id));
      result = next;
    }
    if (result.size === 0) break; // дальше искать бессмысленно
  }
  return [...result].map(([id, score]) => ({ id, score }));
}
