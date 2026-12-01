// Сортировка слиянием (merge sort).
//
// Почему именно она:
//  - сложность O(n log n) всегда, даже в худшем случае
//    (у быстрой сортировки худший случай O(n²));
//  - она УСТОЙЧИВАЯ: элементы с одинаковым ключом сохраняют исходный порядок.
//    Это важно: отсортировали по дате, потом по популярности —
//    среди одинаково популярных опросов порядок по дате не сломается;
//  - не меняет исходный массив (возвращает новый).
//
// compare(a, b) < 0 — a раньше b;  > 0 — b раньше a;  0 — равны.
export function mergeSort(items, compare) {
  if (items.length <= 1) return items.slice();

  const middle = Math.floor(items.length / 2);
  const left = mergeSort(items.slice(0, middle), compare);   // сортируем левую половину
  const right = mergeSort(items.slice(middle), compare);     // сортируем правую половину
  return merge(left, right, compare);                        // сливаем две отсортированные
}

// Слияние двух отсортированных массивов в один за O(n).
function merge(left, right, compare) {
  const result = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    // "<=" делает сортировку устойчивой: при равенстве берём из левой половины
    if (compare(left[i], right[j]) <= 0) result.push(left[i++]);
    else result.push(right[j++]);
  }
  while (i < left.length) result.push(left[i++]);
  while (j < right.length) result.push(right[j++]);
  return result;
}

// Готовые функции сравнения для опросов.
const collator = new Intl.Collator("ru", { sensitivity: "base" }); // правильный русский алфавит, ё = е

export const comparators = {
  new: (a, b) => Date.parse(b.created_at) - Date.parse(a.created_at),     // сначала новые
  old: (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),     // сначала старые
  popular: (a, b) => b.respondents_count - a.respondents_count,           // сначала популярные
  title: (a, b) => collator.compare(a.title, b.title)                     // по алфавиту
};
