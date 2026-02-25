import type { Task, TodoDocument } from '@devplan/core';

export interface TaskMatch {
  task: Task;
  sectionName: string;
  displayIndex: number;
}

function flattenTasks(doc: TodoDocument): TaskMatch[] {
  const matches: TaskMatch[] = [];
  let index = 1;
  for (const section of doc.sections) {
    for (const task of section.tasks) {
      matches.push({ task, sectionName: section.name, displayIndex: index });
      index++;
    }
  }
  return matches;
}

const HEX_6_8 = /^[0-9a-f]{6,8}$/i;

export function findTask(doc: TodoDocument, query: string): TaskMatch[] {
  const all = flattenTasks(doc);

  // 1. Numeric: match by display index
  const numericVal = parseInt(query, 10);
  if (!isNaN(numericVal) && String(numericVal) === query.trim()) {
    const match = all.find((m) => m.displayIndex === numericVal);
    return match ? [match] : [];
  }

  // 2. Hex 6-8 chars: match by task ID prefix
  if (HEX_6_8.test(query)) {
    const lower = query.toLowerCase();
    const matches = all.filter((m) => m.task.id.startsWith(lower));
    if (matches.length > 0) return matches;
    // Fall through to title search if no ID matches
  }

  // 3. Fuzzy: case-insensitive substring match on title
  const lowerQuery = query.toLowerCase();
  return all.filter((m) => m.task.title.toLowerCase().includes(lowerQuery));
}

export function resolveSingleTask(
  doc: TodoDocument,
  query: string,
): TaskMatch | { ambiguous: TaskMatch[] } | null {
  const matches = findTask(doc, query);

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];
  return { ambiguous: matches };
}
