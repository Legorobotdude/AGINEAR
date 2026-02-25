import { completeTask } from '@devplan/core';
import { loadTodoContext, saveTodo } from '../utils/context.js';
import { resolveTaskOrExit } from '../utils/resolve.js';
import { success, dim, error } from '../display/colors.js';

export async function doneCommand(query: string): Promise<void> {
  const ctx = await loadTodoContext();
  const match = resolveTaskOrExit(ctx.doc, query);

  const ok = completeTask(ctx.cst, match.task.id);
  if (!ok) {
    console.error(error(`Failed to complete task "${match.task.title}".`));
    process.exit(1);
  }

  await saveTodo(ctx);

  console.log(success(`Completed: ${match.task.title}`));
  console.log(dim(`  ID: ${match.task.id.slice(0, 6)}  Section: ${match.sectionName}`));
}
