import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseTodo } from '../src/parser/todo-parser.js';

const FIXTURES_DIR = join(import.meta.dirname, 'fixtures');

function readFixture(name: string): string {
  return readFileSync(join(FIXTURES_DIR, name), 'utf-8');
}

describe('Todo Parser', () => {
  it('parses simple todo with title and sections', () => {
    const doc = parseTodo(readFixture('simple-todo.md'));

    expect(doc.title).toBe('My Project');
    expect(doc.sections).toHaveLength(2);
    expect(doc.sections[0].name).toBe('Backlog');
    expect(doc.sections[0].tasks).toHaveLength(3);
    expect(doc.sections[1].name).toBe('Done');
    expect(doc.sections[1].tasks).toHaveLength(1);

    const firstTask = doc.sections[0].tasks[0];
    expect(firstTask.title).toBe('Set up database');
    expect(firstTask.completed).toBe(false);
    expect(firstTask.tags).toEqual([]);

    const doneTask = doc.sections[1].tasks[0];
    expect(doneTask.title).toBe('Initialize repo');
    expect(doneTask.completed).toBe(true);
  });

  it('parses nested subtasks with inline metadata', () => {
    const doc = parseTodo(readFixture('nested-subtasks.md'));

    expect(doc.title).toBe('Tasks');
    expect(doc.sections).toHaveLength(2);

    const authTask = doc.sections[0].tasks[0];
    expect(authTask.title).toBe('Build auth flow');
    expect(authTask.assignee).toBe('aditya');
    expect(authTask.tags).toEqual(['backend']);
    expect(authTask.priority).toBe('high');
    expect(authTask.completed).toBe(false);
    expect(authTask.subtasks).toHaveLength(3);

    expect(authTask.subtasks[0].title).toBe('Design token schema');
    expect(authTask.subtasks[0].completed).toBe(true);

    expect(authTask.subtasks[1].title).toBe('Implement JWT validation');
    expect(authTask.subtasks[1].completed).toBe(false);
    expect(authTask.subtasks[1].subtasks).toHaveLength(1);
    expect(authTask.subtasks[1].subtasks[0].title).toBe('Add RS256 support');

    const dashboardTask = doc.sections[1].tasks[0];
    expect(dashboardTask.title).toBe('Dashboard UI');
    expect(dashboardTask.tags).toEqual(['frontend']);
    expect(dashboardTask.priority).toBe('medium');
    expect(dashboardTask.dueDate).toBe('2025-06-01');
  });

  it('parses all inline metadata tokens from a single task line', () => {
    const doc = parseTodo(readFixture('all-metadata.md'));

    const task = doc.sections[0].tasks[0];
    expect(task.title).toBe('Implement search');
    expect(task.assignee).toBe('aditya');
    expect(task.tags).toEqual(['backend', 'search']);
    expect(task.priority).toBe('critical');
    expect(task.dueDate).toBe('2025-03-15');
  });

  it('handles empty sections', () => {
    const doc = parseTodo(readFixture('empty-sections.md'));

    expect(doc.sections).toHaveLength(3);
    expect(doc.sections[0].name).toBe('In Progress');
    expect(doc.sections[0].tasks).toHaveLength(0);
    expect(doc.sections[1].name).toBe('Backlog');
    expect(doc.sections[1].tasks).toHaveLength(1);
    expect(doc.sections[2].name).toBe('Done');
    expect(doc.sections[2].tasks).toHaveLength(0);
  });

  it('parses single-task file', () => {
    const doc = parseTodo(readFixture('single-task.md'));

    expect(doc.title).toBe('Todo');
    expect(doc.sections).toHaveLength(1);
    expect(doc.sections[0].tasks).toHaveLength(1);
    expect(doc.sections[0].tasks[0].title).toBe('The only task');
  });

  it('preserves prose but does not include it in tasks', () => {
    const doc = parseTodo(readFixture('prose-between-sections.md'));

    expect(doc.title).toBe('Project Plan');
    expect(doc.sections).toHaveLength(2);
    expect(doc.sections[0].name).toBe('Phase 1');
    expect(doc.sections[0].tasks).toHaveLength(2);
    expect(doc.sections[1].name).toBe('Phase 2');
    expect(doc.sections[1].tasks).toHaveLength(2);
  });

  it('generates stable IDs for tasks', () => {
    const doc1 = parseTodo(readFixture('simple-todo.md'));
    const doc2 = parseTodo(readFixture('simple-todo.md'));

    expect(doc1.sections[0].tasks[0].id).toBe(doc2.sections[0].tasks[0].id);
    expect(doc1.sections[0].tasks[0].id).toHaveLength(8);
  });

  it('generates unique IDs for different tasks', () => {
    const doc = parseTodo(readFixture('simple-todo.md'));
    const ids = doc.sections.flatMap(s => s.tasks.map(t => t.id));
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });
});
