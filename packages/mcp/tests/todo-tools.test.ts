import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync } from 'fs';
import { join } from 'path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { registerTodoTools } from '../src/tools/todo-tools.js';

const FIXTURES_DIR = join(import.meta.dirname, 'fixtures');
const TMP_DIR = join(import.meta.dirname, '.tmp-todo-tests');

function setupTmpDir(): string {
  rmSync(TMP_DIR, { recursive: true, force: true });
  mkdirSync(TMP_DIR, { recursive: true });
  const todoPath = join(TMP_DIR, 'todo.md');
  copyFileSync(join(FIXTURES_DIR, 'todo.md'), todoPath);
  return todoPath;
}

function readTmp(): string {
  return readFileSync(join(TMP_DIR, 'todo.md'), 'utf-8');
}

async function createTestHarness(todoPath: string) {
  const server = new McpServer({ name: 'test', version: '0.0.1' });
  registerTodoTools(server, todoPath);

  const client = new Client({ name: 'test-client', version: '0.0.1' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

  await server.connect(serverTransport);
  await client.connect(clientTransport);

  return {
    client,
    async cleanup() {
      await client.close();
      await server.close();
    },
  };
}

describe('todo-tools', () => {
  let todoPath: string;

  beforeEach(() => {
    todoPath = setupTmpDir();
  });

  afterEach(() => {
    rmSync(TMP_DIR, { recursive: true, force: true });
  });

  describe('get_todos', () => {
    it('returns all tasks when no filters provided', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({ name: 'get_todos', arguments: {} });

        expect(result.isError).toBeFalsy();
        const text = (result.content as Array<{ type: string; text: string }>)[0].text;
        const doc = JSON.parse(text);

        expect(doc.title).toBe('My Project');
        expect(doc.sections).toHaveLength(3);
        expect(doc.sections[0].name).toBe('Backlog');
        expect(doc.sections[0].tasks).toHaveLength(3);
        expect(doc.sections[1].name).toBe('In Progress');
        expect(doc.sections[1].tasks).toHaveLength(1);
        expect(doc.sections[2].name).toBe('Done');
        expect(doc.sections[2].tasks).toHaveLength(1);

        console.log('get_todos (no filter): returned', doc.sections.length, 'sections with',
          doc.sections.reduce((acc: number, s: { tasks: unknown[] }) => acc + s.tasks.length, 0), 'total tasks');
      } finally {
        await cleanup();
      }
    });

    it('filters by section name (case-insensitive)', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({ name: 'get_todos', arguments: { section: 'backlog' } });
        const doc = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);

        expect(doc.sections).toHaveLength(1);
        expect(doc.sections[0].name).toBe('Backlog');
        expect(doc.sections[0].tasks).toHaveLength(3);

        console.log('get_todos (section=backlog): returned', doc.sections[0].tasks.length, 'tasks');
      } finally {
        await cleanup();
      }
    });

    it('filters by tag', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({ name: 'get_todos', arguments: { tag: 'backend' } });
        const doc = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);

        const allTasks = doc.sections.flatMap((s: { tasks: unknown[] }) => s.tasks);
        expect(allTasks.length).toBe(3);
        for (const task of allTasks) {
          expect(task.tags).toContain('backend');
        }

        console.log('get_todos (tag=backend): returned', allTasks.length, 'tasks:',
          allTasks.map((t: { title: string }) => t.title));
      } finally {
        await cleanup();
      }
    });

    it('filters by assignee', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({ name: 'get_todos', arguments: { assignee: 'alice' } });
        const doc = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);

        const allTasks = doc.sections.flatMap((s: { tasks: unknown[] }) => s.tasks);
        expect(allTasks.length).toBe(2);
        for (const task of allTasks) {
          expect(task.assignee).toBe('alice');
        }

        console.log('get_todos (assignee=alice): returned', allTasks.length, 'tasks:',
          allTasks.map((t: { title: string }) => t.title));
      } finally {
        await cleanup();
      }
    });

    it('filters by priority', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({ name: 'get_todos', arguments: { priority: 'high' } });
        const doc = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);

        const allTasks = doc.sections.flatMap((s: { tasks: unknown[] }) => s.tasks);
        expect(allTasks.length).toBe(1);
        expect(allTasks[0].title).toBe('Set up database');
        expect(allTasks[0].priority).toBe('high');

        console.log('get_todos (priority=high): returned', allTasks.length, 'task:', allTasks[0].title);
      } finally {
        await cleanup();
      }
    });

    it('returns empty sections when no tasks match filters', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({ name: 'get_todos', arguments: { tag: 'nonexistent' } });
        const doc = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);

        expect(doc.sections).toHaveLength(0);
        console.log('get_todos (tag=nonexistent): returned', doc.sections.length, 'sections');
      } finally {
        await cleanup();
      }
    });

    it('combines section and tag filters', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({ name: 'get_todos', arguments: { section: 'Backlog', tag: 'backend' } });
        const doc = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);

        expect(doc.sections).toHaveLength(1);
        const tasks = doc.sections[0].tasks;
        expect(tasks).toHaveLength(2);
        for (const task of tasks) {
          expect(task.tags).toContain('backend');
        }

        console.log('get_todos (section=Backlog, tag=backend): returned', tasks.length, 'tasks');
      } finally {
        await cleanup();
      }
    });
  });

  describe('add_task', () => {
    it('adds a task to the default section (Backlog)', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'add_task',
          arguments: { title: 'New task from MCP' },
        });

        expect(result.isError).toBeFalsy();
        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.status).toBe('added');
        expect(response.task.title).toBe('New task from MCP');
        expect(response.task.section).toBe('Backlog');

        // Verify file was updated
        const content = readTmp();
        expect(content).toContain('New task from MCP');

        console.log('add_task (default section): added task with id', response.task.id);
      } finally {
        await cleanup();
      }
    });

    it('adds a task to a specified section', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'add_task',
          arguments: { title: 'Moving forward', section: 'In Progress' },
        });

        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.task.section).toBe('In Progress');

        console.log('add_task (In Progress): added task with id', response.task.id);
      } finally {
        await cleanup();
      }
    });

    it('adds a task with full metadata', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'add_task',
          arguments: {
            title: 'Deploy to staging',
            section: 'Backlog',
            assignee: 'charlie',
            tags: ['devops', 'urgent'],
            priority: 'critical',
            due: '2025-07-01',
          },
        });

        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.status).toBe('added');
        expect(response.task.title).toBe('Deploy to staging');
        expect(response.task.assignee).toBe('charlie');
        expect(response.task.tags).toEqual(['devops', 'urgent']);
        expect(response.task.priority).toBe('critical');
        expect(response.task.dueDate).toBe('2025-07-01');

        // Verify inline metadata in file
        const content = readTmp();
        expect(content).toContain('@charlie');
        expect(content).toContain('#devops');
        expect(content).toContain('#urgent');
        expect(content).toContain('!critical');
        expect(content).toContain('^2025-07-01');

        console.log('add_task (full metadata): task metadata verified in file');
      } finally {
        await cleanup();
      }
    });

    it('creates a new section if it does not exist', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'add_task',
          arguments: { title: 'Review PR', section: 'Review' },
        });

        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.task.section).toBe('Review');

        const content = readTmp();
        expect(content).toContain('## Review');
        expect(content).toContain('Review PR');

        console.log('add_task (new section): created "Review" section');
      } finally {
        await cleanup();
      }
    });
  });

  describe('update_task', () => {
    it('updates a task found by title substring', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'update_task',
          arguments: {
            search: 'Set up database',
            updates: { priority: 'critical', assignee: 'charlie' },
          },
        });

        expect(result.isError).toBeFalsy();
        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.status).toBe('updated');

        const content = readTmp();
        expect(content).toContain('@charlie');
        expect(content).toContain('!critical');

        console.log('update_task: updated priority and assignee for "Set up database"');
      } finally {
        await cleanup();
      }
    });

    it('marks a task completed via updates', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'update_task',
          arguments: {
            search: 'Write API docs',
            updates: { completed: true },
          },
        });

        expect(result.isError).toBeFalsy();
        const content = readTmp();
        expect(content).toContain('[x] Write API docs');

        console.log('update_task: marked "Write API docs" as completed');
      } finally {
        await cleanup();
      }
    });

    it('returns error when no task matches', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'update_task',
          arguments: {
            search: 'nonexistent task xyz',
            updates: { title: 'whatever' },
          },
        });

        expect(result.isError).toBe(true);
        const text = (result.content as Array<{ type: string; text: string }>)[0].text;
        expect(text).toContain('No task found');

        console.log('update_task (no match): correctly returned error:', text);
      } finally {
        await cleanup();
      }
    });

    it('returns error for ambiguous search', async () => {
      // "Add logging" and "Build auth module" -- let's search for a common substring
      // Actually, search for a term that matches multiple. In our fixture, "@alice" matches "Set up database" and "Build auth module"
      // But search is on title, not assignee. Let's use a title-based ambiguity.
      // We'll add a task first to create ambiguity.
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        // Add another task with overlapping title
        await client.callTool({
          name: 'add_task',
          arguments: { title: 'Add logging middleware' },
        });

        const result = await client.callTool({
          name: 'update_task',
          arguments: {
            search: 'Add logging',
            updates: { priority: 'low' },
          },
        });

        expect(result.isError).toBe(true);
        const text = (result.content as Array<{ type: string; text: string }>)[0].text;
        expect(text).toContain('Ambiguous');
        expect(text).toContain('Add logging');

        console.log('update_task (ambiguous): correctly returned ambiguous matches:', text);
      } finally {
        await cleanup();
      }
    });
  });

  describe('move_task', () => {
    it('moves a task to a different section', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'move_task',
          arguments: { search: 'Set up database', to_section: 'In Progress' },
        });

        expect(result.isError).toBeFalsy();
        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.status).toBe('moved');
        expect(response.to_section).toBe('In Progress');

        // Verify via get_todos
        const todosResult = await client.callTool({ name: 'get_todos', arguments: {} });
        const doc = JSON.parse((todosResult.content as Array<{ type: string; text: string }>)[0].text);

        const backlogTasks = doc.sections.find((s: { name: string }) => s.name === 'Backlog').tasks;
        const inProgressTasks = doc.sections.find((s: { name: string }) => s.name === 'In Progress').tasks;

        expect(backlogTasks.map((t: { title: string }) => t.title)).not.toContain('Set up database');
        expect(inProgressTasks.map((t: { title: string }) => t.title)).toContain('Set up database');

        console.log('move_task: moved "Set up database" from Backlog to In Progress');
        console.log('  Backlog tasks:', backlogTasks.map((t: { title: string }) => t.title));
        console.log('  In Progress tasks:', inProgressTasks.map((t: { title: string }) => t.title));
      } finally {
        await cleanup();
      }
    });

    it('creates target section if it does not exist', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'move_task',
          arguments: { search: 'Write API docs', to_section: 'Review' },
        });

        expect(result.isError).toBeFalsy();
        const content = readTmp();
        expect(content).toContain('## Review');

        console.log('move_task (new section): created "Review" section');
      } finally {
        await cleanup();
      }
    });
  });

  describe('complete_task', () => {
    it('marks a task as complete', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'complete_task',
          arguments: { search: 'Write API docs' },
        });

        expect(result.isError).toBeFalsy();
        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.status).toBe('completed');

        const content = readTmp();
        expect(content).toContain('[x] Write API docs');

        console.log('complete_task: marked "Write API docs" as completed');
      } finally {
        await cleanup();
      }
    });

    it('returns error for nonexistent task', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'complete_task',
          arguments: { search: 'does not exist' },
        });

        expect(result.isError).toBe(true);
        const text = (result.content as Array<{ type: string; text: string }>)[0].text;
        expect(text).toContain('No task found');

        console.log('complete_task (no match): correctly returned error');
      } finally {
        await cleanup();
      }
    });
  });

  describe('remove_task', () => {
    it('removes a task from the file', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'remove_task',
          arguments: { search: 'Add logging' },
        });

        expect(result.isError).toBeFalsy();
        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.status).toBe('removed');

        const content = readTmp();
        expect(content).not.toContain('Add logging');

        // Verify remaining tasks
        const todosResult = await client.callTool({ name: 'get_todos', arguments: {} });
        const doc = JSON.parse((todosResult.content as Array<{ type: string; text: string }>)[0].text);
        const backlogTasks = doc.sections.find((s: { name: string }) => s.name === 'Backlog').tasks;
        expect(backlogTasks).toHaveLength(2);

        console.log('remove_task: removed "Add logging", Backlog now has',
          backlogTasks.length, 'tasks:', backlogTasks.map((t: { title: string }) => t.title));
      } finally {
        await cleanup();
      }
    });

    it('returns error for nonexistent task', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'remove_task',
          arguments: { search: 'ghost task' },
        });

        expect(result.isError).toBe(true);

        console.log('remove_task (no match): correctly returned error');
      } finally {
        await cleanup();
      }
    });
  });

  describe('search behavior', () => {
    it('matches by task ID prefix', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        // First get all tasks to find an ID
        const todosResult = await client.callTool({ name: 'get_todos', arguments: {} });
        const doc = JSON.parse((todosResult.content as Array<{ type: string; text: string }>)[0].text);
        const firstTask = doc.sections[0].tasks[0];
        const idPrefix = firstTask.id.slice(0, 4);

        console.log('search by ID prefix: using prefix', idPrefix, 'from task', firstTask.title, '(full id:', firstTask.id + ')');

        const result = await client.callTool({
          name: 'complete_task',
          arguments: { search: idPrefix },
        });

        expect(result.isError).toBeFalsy();
        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.status).toBe('completed');
        expect(response.task.title).toBe(firstTask.title);

        console.log('search by ID prefix: completed task', response.task.title);
      } finally {
        await cleanup();
      }
    });

    it('matches by case-insensitive title substring', async () => {
      const { client, cleanup } = await createTestHarness(todoPath);
      try {
        const result = await client.callTool({
          name: 'complete_task',
          arguments: { search: 'AUTH MODULE' },
        });

        expect(result.isError).toBeFalsy();
        const response = JSON.parse((result.content as Array<{ type: string; text: string }>)[0].text);
        expect(response.task.title).toBe('Build auth module');

        console.log('search by case-insensitive title: matched', response.task.title);
      } finally {
        await cleanup();
      }
    });
  });
});
