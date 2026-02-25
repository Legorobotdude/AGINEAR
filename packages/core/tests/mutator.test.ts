import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { parseTodoCST, todoDocumentFromCST } from '../src/parser/todo-parser.js';
import { parseRoadmapCST, roadmapDocumentFromCST } from '../src/parser/roadmap-parser.js';
import { serializeTodo } from '../src/serializer/todo-serializer.js';
import { serializeRoadmap } from '../src/serializer/roadmap-serializer.js';
import {
  addTask,
  removeTask,
  updateTask,
  moveTask,
  completeTask,
  addMilestone,
  updateMilestone,
  addMilestoneItem,
  removeMilestoneItem,
} from '../src/mutator/operations.js';

const FIXTURES_DIR = join(import.meta.dirname, 'fixtures');

function readFixture(name: string): string {
  return readFileSync(join(FIXTURES_DIR, name), 'utf-8');
}

describe('Todo Mutator', () => {
  describe('addTask', () => {
    it('adds a task to an existing section', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      addTask(cst, 'Backlog', { title: 'New task' });

      const doc = todoDocumentFromCST(cst);
      const backlog = doc.sections.find(s => s.name === 'Backlog')!;
      expect(backlog.tasks).toHaveLength(4);
      expect(backlog.tasks[3].title).toBe('New task');
      expect(backlog.tasks[3].completed).toBe(false);
    });

    it('adds a task with all metadata', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      addTask(cst, 'Backlog', {
        title: 'Complex task',
        assignee: 'aditya',
        tags: ['backend', 'urgent'],
        priority: 'high',
        dueDate: '2025-04-01',
      });

      const doc = todoDocumentFromCST(cst);
      const task = doc.sections[0].tasks[3];
      expect(task.title).toBe('Complex task');
      expect(task.assignee).toBe('aditya');
      expect(task.tags).toEqual(['backend', 'urgent']);
      expect(task.priority).toBe('high');
      expect(task.dueDate).toBe('2025-04-01');
    });

    it('creates a new section if it does not exist', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      addTask(cst, 'In Progress', { title: 'Working on it' });

      const doc = todoDocumentFromCST(cst);
      const section = doc.sections.find(s => s.name === 'In Progress');
      expect(section).toBeDefined();
      expect(section!.tasks).toHaveLength(1);
    });

    it('preserves unmodified parts of the file', () => {
      const input = readFixture('simple-todo.md');
      const cst = parseTodoCST(input);
      addTask(cst, 'Backlog', { title: 'New task' });

      const output = serializeTodo(cst);
      // The original content before the new task should still be present
      expect(output).toContain('# My Project');
      expect(output).toContain('- [ ] Set up database');
      expect(output).toContain('- [x] Initialize repo');
      expect(output).toContain('- [ ] New task');
    });
  });

  describe('removeTask', () => {
    it('removes a task by ID', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const doc1 = todoDocumentFromCST(cst);
      const taskId = doc1.sections[0].tasks[0].id;

      const result = removeTask(cst, taskId);
      expect(result).toBe(true);

      const doc2 = todoDocumentFromCST(cst);
      expect(doc2.sections[0].tasks).toHaveLength(2);
      expect(doc2.sections[0].tasks[0].title).toBe('Write API docs');
    });

    it('returns false for non-existent task', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const result = removeTask(cst, 'nonexistent');
      expect(result).toBe(false);
    });

    it('preserves surrounding content when removing', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const doc = todoDocumentFromCST(cst);
      const taskId = doc.sections[0].tasks[1].id; // "Write API docs"

      removeTask(cst, taskId);
      const output = serializeTodo(cst);

      expect(output).toContain('- [ ] Set up database');
      expect(output).toContain('- [ ] Add logging');
      expect(output).not.toContain('Write API docs');
    });
  });

  describe('updateTask', () => {
    it('updates task title', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const doc = todoDocumentFromCST(cst);
      const taskId = doc.sections[0].tasks[0].id;

      updateTask(cst, taskId, { title: 'Set up PostgreSQL' });

      const output = serializeTodo(cst);
      expect(output).toContain('Set up PostgreSQL');
      expect(output).not.toContain('Set up database');
    });

    it('updates task metadata', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const doc = todoDocumentFromCST(cst);
      const taskId = doc.sections[0].tasks[0].id;

      updateTask(cst, taskId, {
        assignee: 'aditya',
        priority: 'high',
        tags: ['db'],
      });

      const output = serializeTodo(cst);
      expect(output).toContain('@aditya');
      expect(output).toContain('!high');
      expect(output).toContain('#db');
    });

    it('returns false for non-existent task', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const result = updateTask(cst, 'nonexistent', { title: 'Nope' });
      expect(result).toBe(false);
    });
  });

  describe('moveTask', () => {
    it('moves a task between sections', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const doc = todoDocumentFromCST(cst);
      const taskId = doc.sections[0].tasks[0].id; // "Set up database" in Backlog

      moveTask(cst, taskId, 'Done');

      const doc2 = todoDocumentFromCST(cst);
      expect(doc2.sections[0].tasks).toHaveLength(2); // Backlog lost one
      const doneSection = doc2.sections.find(s => s.name === 'Done')!;
      expect(doneSection.tasks.some(t => t.title === 'Set up database')).toBe(true);
    });

    it('creates target section if it does not exist', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const doc = todoDocumentFromCST(cst);
      const taskId = doc.sections[0].tasks[0].id;

      moveTask(cst, taskId, 'Review');

      const doc2 = todoDocumentFromCST(cst);
      const review = doc2.sections.find(s => s.name === 'Review');
      expect(review).toBeDefined();
      expect(review!.tasks).toHaveLength(1);
    });
  });

  describe('completeTask', () => {
    it('marks a task as completed', () => {
      const cst = parseTodoCST(readFixture('simple-todo.md'));
      const doc = todoDocumentFromCST(cst);
      const taskId = doc.sections[0].tasks[0].id;

      completeTask(cst, taskId);

      const output = serializeTodo(cst);
      expect(output).toContain('- [x] Set up database');
    });
  });
});

describe('Roadmap Mutator', () => {
  describe('addMilestone', () => {
    it('adds a new milestone with status and description', () => {
      const cst = parseRoadmapCST(readFixture('simple-roadmap.md'));
      addMilestone(cst, {
        title: 'V3 Features',
        status: 'planned',
        description: 'Future ideas.',
      });

      const doc = roadmapDocumentFromCST(cst);
      expect(doc.milestones).toHaveLength(3);
      expect(doc.milestones[2].title).toBe('V3 Features');
      expect(doc.milestones[2].status).toBe('planned');
      expect(doc.milestones[2].description).toBe('Future ideas.');
    });

    it('preserves existing milestones when adding', () => {
      const cst = parseRoadmapCST(readFixture('simple-roadmap.md'));
      addMilestone(cst, { title: 'V3', status: 'planned' });

      const output = serializeRoadmap(cst);
      expect(output).toContain('## MVP Launch');
      expect(output).toContain('## V2 Features');
      expect(output).toContain('## V3');
    });
  });

  describe('updateMilestone', () => {
    it('updates milestone status and progress', () => {
      const cst = parseRoadmapCST(readFixture('simple-roadmap.md'));
      const doc = roadmapDocumentFromCST(cst);
      const milestoneId = doc.milestones[0].id;

      updateMilestone(cst, milestoneId, { status: 'completed', progress: 100 });

      const doc2 = roadmapDocumentFromCST(cst);
      expect(doc2.milestones[0].status).toBe('completed');
      expect(doc2.milestones[0].progress).toBe(100);
    });

    it('returns false for non-existent milestone', () => {
      const cst = parseRoadmapCST(readFixture('simple-roadmap.md'));
      const result = updateMilestone(cst, 'nonexistent', { status: 'completed' });
      expect(result).toBe(false);
    });

    it('adds status/progress metadata if they did not exist', () => {
      const input = `# Roadmap\n\n## Upcoming\n- [ ] Something`;
      const cst = parseRoadmapCST(input);
      const doc = roadmapDocumentFromCST(cst);
      const milestoneId = doc.milestones[0].id;

      updateMilestone(cst, milestoneId, { status: 'in-progress', progress: 25 });

      const doc2 = roadmapDocumentFromCST(cst);
      expect(doc2.milestones[0].status).toBe('in-progress');
      expect(doc2.milestones[0].progress).toBe(25);
    });
  });

  describe('addMilestoneItem', () => {
    it('adds a task item to a milestone', () => {
      const cst = parseRoadmapCST(readFixture('simple-roadmap.md'));
      const doc = roadmapDocumentFromCST(cst);
      const milestoneId = doc.milestones[0].id;

      addMilestoneItem(cst, milestoneId, { title: 'Email notifications' });

      const doc2 = roadmapDocumentFromCST(cst);
      expect(doc2.milestones[0].items).toHaveLength(4);
      expect(doc2.milestones[0].items[3].title).toBe('Email notifications');
    });
  });

  describe('removeMilestoneItem', () => {
    it('removes a task item from a milestone', () => {
      const cst = parseRoadmapCST(readFixture('simple-roadmap.md'));
      const doc = roadmapDocumentFromCST(cst);
      const milestoneId = doc.milestones[0].id;
      const itemId = doc.milestones[0].items[2].id; // "Payment integration"

      removeMilestoneItem(cst, milestoneId, itemId);

      const doc2 = roadmapDocumentFromCST(cst);
      expect(doc2.milestones[0].items).toHaveLength(2);
      expect(doc2.milestones[0].items.every(i => i.title !== 'Payment integration')).toBe(true);
    });

    it('returns false for non-existent item', () => {
      const cst = parseRoadmapCST(readFixture('simple-roadmap.md'));
      const doc = roadmapDocumentFromCST(cst);
      const milestoneId = doc.milestones[0].id;

      const result = removeMilestoneItem(cst, milestoneId, 'nonexistent');
      expect(result).toBe(false);
    });
  });
});
