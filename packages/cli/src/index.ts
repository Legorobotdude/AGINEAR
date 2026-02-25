#!/usr/bin/env node

import { Command } from 'commander';
import { initCommand } from './commands/init.js';
import { listCommand } from './commands/list.js';
import { addCommand } from './commands/add.js';
import { doneCommand } from './commands/done.js';
import { moveCommand } from './commands/move.js';
import { editCommand } from './commands/edit.js';
import { removeCommand } from './commands/remove.js';
import { serveCommand } from './commands/serve.js';
import { mcpCommand } from './commands/mcp.js';
import { roadmapListCommand, roadmapAddCommand, roadmapUpdateCommand } from './commands/roadmap.js';

const program = new Command();

program
  .name('devplan')
  .description('A markdown-native project planning CLI')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize a new devplan project in the current directory')
  .action(initCommand);

program
  .command('list')
  .description('List all tasks grouped by section')
  .option('-s, --section <name>', 'Filter by section name')
  .option('-t, --tag <tag>', 'Filter by tag')
  .option('-a, --assignee <name>', 'Filter by assignee')
  .action(listCommand);

program
  .command('add')
  .description('Add a new task')
  .argument('<title>', 'Task title')
  .option('-s, --section <name>', 'Target section')
  .option('-a, --assign <name>', 'Assignee')
  .option('-p, --priority <priority>', 'Priority (critical, high, medium, low)')
  .option('-t, --tag <tag>', 'Tag (repeatable)', collectValues, [])
  .option('-d, --due <date>', 'Due date (YYYY-MM-DD)')
  .action(addCommand);

program
  .command('done')
  .description('Mark a task as completed')
  .argument('<query>', 'Task number, ID prefix, or title search')
  .action(doneCommand);

program
  .command('move')
  .description('Move a task to a different section')
  .argument('<query>', 'Task number, ID prefix, or title search')
  .requiredOption('--to <section>', 'Target section name')
  .action(moveCommand);

program
  .command('edit')
  .description('Edit task properties')
  .argument('<query>', 'Task number, ID prefix, or title search')
  .option('--title <title>', 'New title')
  .option('-a, --assign <name>', 'New assignee')
  .option('-p, --priority <priority>', 'New priority')
  .option('-d, --due <date>', 'New due date')
  .action(editCommand);

program
  .command('remove')
  .description('Remove a task')
  .argument('<query>', 'Task number, ID prefix, or title search')
  .action(removeCommand);

program
  .command('serve')
  .description('Start the web GUI')
  .option('-p, --port <port>', 'Port number')
  .action(serveCommand);

program
  .command('mcp')
  .description('Start the MCP server (for Claude Desktop / Cursor)')
  .option('--cwd <path>', 'Working directory (repo root)')
  .action(mcpCommand);

const roadmap = program
  .command('roadmap')
  .description('Manage roadmap milestones');

roadmap
  .command('list', { isDefault: true })
  .description('Display roadmap overview')
  .action(roadmapListCommand);

roadmap
  .command('add')
  .description('Add a new milestone')
  .argument('<title>', 'Milestone title')
  .option('-s, --status <status>', 'Status (planned, in-progress, completed, blocked)')
  .action(roadmapAddCommand);

roadmap
  .command('update')
  .description('Update a milestone')
  .argument('<title>', 'Milestone title to search for')
  .option('-s, --status <status>', 'New status')
  .option('-p, --progress <number>', 'Progress percentage (0-100)')
  .action(roadmapUpdateCommand);

function collectValues(value: string, previous: string[]): string[] {
  return previous.concat([value]);
}

program.parse();
