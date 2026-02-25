import type { TodoDocument } from '@devplan/core';
import { resolveSingleTask, type TaskMatch } from './find-task.js';
import { dim, error } from '../display/colors.js';

export function resolveTaskOrExit(doc: TodoDocument, query: string): TaskMatch {
  const result = resolveSingleTask(doc, query);

  if (result === null) {
    console.error(error(`No task found matching "${query}".`));
    process.exit(1);
  }

  if ('ambiguous' in result) {
    console.error(error(`Multiple tasks match "${query}":`));
    for (const m of result.ambiguous) {
      console.error(
        `  ${m.displayIndex}  ${m.task.title}  ${dim(m.task.id.slice(0, 6))}  [${m.sectionName}]`,
      );
    }
    console.error('\nSpecify a more precise query or use the task number/ID.');
    process.exit(1);
  }

  return result;
}
