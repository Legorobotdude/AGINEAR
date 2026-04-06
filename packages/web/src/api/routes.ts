import { Router, type Request, type Response } from 'express';
import {
  readMarkdownFile,
  writeMarkdownFile,
  parseTodoCST,
  todoDocumentFromCST,
  serializeTodo,
  addTask,
  removeTask,
  updateTask,
  moveTask,
  completeTask,
  parseRoadmapCST,
  roadmapDocumentFromCST,
  serializeRoadmap,
  updateMilestone,
  spawnAgent,
  CommandNotFoundError,
  SpawnError,
} from '@devplan/core';

export interface RouteOptions {
  todoPath: string;
  roadmapPath: string;
}

export function createRoutes(options: RouteOptions): Router {
  const { todoPath, roadmapPath } = options;
  const router = Router();

  // ---- Todo routes ----

  router.get('/api/todos', async (_req: Request, res: Response) => {
    try {
      const raw = await readMarkdownFile(todoPath);
      const cst = parseTodoCST(raw);
      const doc = todoDocumentFromCST(cst);
      res.json(doc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  router.post('/api/todos/tasks', async (req: Request, res: Response) => {
    try {
      const { title, section, assignee, tags, priority, due } = req.body;
      if (!title || typeof title !== 'string') {
        res.status(400).json({ error: 'title is required' });
        return;
      }
      const sectionName = section ?? 'Backlog';
      const raw = await readMarkdownFile(todoPath);
      const cst = parseTodoCST(raw);
      const taskNode = addTask(cst, sectionName, {
        title,
        assignee,
        tags: tags ?? [],
        priority,
        dueDate: due,
      });
      const serialized = serializeTodo(cst);
      await writeMarkdownFile(todoPath, serialized);
      const doc = todoDocumentFromCST(parseTodoCST(serialized));
      res.status(201).json({ task: { id: taskNode.id, title: taskNode.title }, document: doc });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  router.patch('/api/todos/tasks/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const raw = await readMarkdownFile(todoPath);
      const cst = parseTodoCST(raw);
      const ok = updateTask(cst, id, {
        title: updates.title,
        assignee: updates.assignee,
        tags: updates.tags,
        priority: updates.priority,
        dueDate: updates.due ?? updates.dueDate,
        completed: updates.completed,
      });
      if (!ok) {
        res.status(404).json({ error: `Task ${id} not found` });
        return;
      }
      const serialized = serializeTodo(cst);
      await writeMarkdownFile(todoPath, serialized);
      const doc = todoDocumentFromCST(parseTodoCST(serialized));
      res.json(doc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  router.delete('/api/todos/tasks/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const raw = await readMarkdownFile(todoPath);
      const cst = parseTodoCST(raw);
      const ok = removeTask(cst, id);
      if (!ok) {
        res.status(404).json({ error: `Task ${id} not found` });
        return;
      }
      const serialized = serializeTodo(cst);
      await writeMarkdownFile(todoPath, serialized);
      const doc = todoDocumentFromCST(parseTodoCST(serialized));
      res.json(doc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  router.post('/api/todos/tasks/:id/move', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { section, position } = req.body;
      if (!section || typeof section !== 'string') {
        res.status(400).json({ error: 'section is required' });
        return;
      }
      const raw = await readMarkdownFile(todoPath);
      const cst = parseTodoCST(raw);
      const ok = moveTask(cst, id, section, position);
      if (!ok) {
        res.status(404).json({ error: `Task ${id} not found` });
        return;
      }
      const serialized = serializeTodo(cst);
      await writeMarkdownFile(todoPath, serialized);
      const doc = todoDocumentFromCST(parseTodoCST(serialized));
      res.json(doc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  router.post('/api/todos/tasks/:id/complete', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const raw = await readMarkdownFile(todoPath);
      const cst = parseTodoCST(raw);
      // Find the task's current completion state to toggle it
      const doc = todoDocumentFromCST(cst);
      let currentCompleted = false;
      for (const section of doc.sections) {
        for (const task of section.tasks) {
          if (task.id === id) {
            currentCompleted = task.completed;
            break;
          }
          for (const sub of task.subtasks) {
            if (sub.id === id) {
              currentCompleted = sub.completed;
              break;
            }
          }
        }
      }
      // Re-parse since todoDocumentFromCST doesn't modify CST
      const freshCst = parseTodoCST(raw);
      const ok = updateTask(freshCst, id, { completed: !currentCompleted });
      if (!ok) {
        res.status(404).json({ error: `Task ${id} not found` });
        return;
      }
      const serialized = serializeTodo(freshCst);
      await writeMarkdownFile(todoPath, serialized);
      const updatedDoc = todoDocumentFromCST(parseTodoCST(serialized));
      res.json(updatedDoc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  // ---- Agent Launch route ----

  router.post('/api/todos/tasks/:id/agent', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { command } = req.body;
      const agentCommand = command || 'claude';

      // Read the todo file and find the task
      const raw = await readMarkdownFile(todoPath);
      const cst = parseTodoCST(raw);
      const doc = todoDocumentFromCST(cst);

      // Find the task by ID (including nested subtasks)
      let task = null;
      for (const section of doc.sections) {
        for (const t of section.tasks) {
          if (t.id === id) {
            task = t;
            break;
          }
          // Check subtasks
          for (const sub of t.subtasks) {
            if (sub.id === id) {
              task = sub;
              break;
            }
          }
          if (task) break;
        }
        if (task) break;
      }

      if (!task) {
        res.status(404).json({ error: `Task ${id} not found` });
        return;
      }

      // Build task context
      const taskContext = {
        id: task.id,
        title: task.title,
        notes: task.notes,
        assignee: task.assignee,
        tags: task.tags,
        priority: task.priority,
        dueDate: task.dueDate,
        completed: task.completed,
      };

      // Spawn the agent
      const result = await spawnAgent(taskContext, agentCommand);
      res.status(202).json(result);
    } catch (err) {
      if (err instanceof CommandNotFoundError) {
        res.status(502).json({ error: err.message });
        return;
      }
      if (err instanceof SpawnError) {
        res.status(500).json({ error: err.message });
        return;
      }
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  // ---- Roadmap routes ----

  router.get('/api/roadmap', async (_req: Request, res: Response) => {
    try {
      const raw = await readMarkdownFile(roadmapPath);
      const cst = parseRoadmapCST(raw);
      const doc = roadmapDocumentFromCST(cst);
      res.json(doc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  router.patch('/api/roadmap/milestones/:id', async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status, progress } = req.body;
      const raw = await readMarkdownFile(roadmapPath);
      const cst = parseRoadmapCST(raw);
      const ok = updateMilestone(cst, id, { status, progress });
      if (!ok) {
        res.status(404).json({ error: `Milestone ${id} not found` });
        return;
      }
      const serialized = serializeRoadmap(cst);
      await writeMarkdownFile(roadmapPath, serialized);
      const doc = roadmapDocumentFromCST(parseRoadmapCST(serialized));
      res.json(doc);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  return router;
}
