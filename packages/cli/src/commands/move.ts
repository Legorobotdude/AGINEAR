import { moveTask } from '@devplan/core';
import { loadTodoContext, saveTodo } from '../utils/context.js';
import { resolveTaskOrExit } from '../utils/resolve.js';
import { success, dim, error } from '../display/colors.js';

interface MoveOptions {
  to: string;
}

export async function moveCommand(query: string, options: MoveOptions): Promise<void> {
  const ctx = await loadTodoContext();
  const match = resolveTaskOrExit(ctx.doc, query);

  if (!options.to) {
    console.error(error('--to <section> is required.'));
    process.exit(1);
  }

  const ok = moveTask(ctx.cst, match.task.id, options.to);
  if (!ok) {
    console.error(error(`Failed to move task "${match.task.title}".`));
    process.exit(1);
  }

  await saveTodo(ctx);

  console.log(success(`Moved: ${match.task.title}`));
  console.log(dim(`  From: ${match.sectionName}  To: ${options.to}`));
}
