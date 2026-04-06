import { useState, useCallback, useEffect } from 'react';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  assignee?: string;
  tags: string[];
  priority?: 'critical' | 'high' | 'medium' | 'low';
  dueDate?: string;
  subtasks: Task[];
  notes?: string;
}

export interface TodoSection {
  name: string;
  tasks: Task[];
}

export interface TodoDocument {
  title: string;
  sections: TodoSection[];
}

export interface AddTaskParams {
  title: string;
  section?: string;
  assignee?: string;
  tags?: string[];
  priority?: Task['priority'];
  due?: string;
}

export interface UpdateTaskParams {
  title?: string;
  assignee?: string;
  tags?: string[];
  priority?: Task['priority'];
  dueDate?: string;
  completed?: boolean;
}

export interface MoveTaskParams {
  section: string;
  position?: number;
}

export interface AgentLaunchResult {
  taskId: string;
  agentPid: number;
  status: string;
  launchedAt: string;
}

export interface UseTodosReturn {
  todos: TodoDocument | null;
  loading: boolean;
  error: string | null;
  setTodos: (doc: TodoDocument) => void;
  fetchTodos: () => Promise<void>;
  addTask: (params: AddTaskParams) => Promise<void>;
  updateTask: (id: string, params: UpdateTaskParams) => Promise<void>;
  moveTask: (id: string, params: MoveTaskParams) => Promise<void>;
  completeTask: (id: string) => Promise<void>;
  removeTask: (id: string) => Promise<void>;
  launchAgent: (id: string, command?: string) => Promise<AgentLaunchResult>;
}

export function useTodos(): UseTodosReturn {
  const [todos, setTodos] = useState<TodoDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTodos = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/todos');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTodos(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTodos();
  }, [fetchTodos]);

  const addTask = useCallback(async (params: AddTaskParams) => {
    // Optimistic: no-op, server will push update via WebSocket
    const res = await fetch('/api/todos/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    setTodos(data.document);
  }, []);

  const updateTask = useCallback(async (id: string, params: UpdateTaskParams) => {
    const res = await fetch(`/api/todos/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    setTodos(data);
  }, []);

  const moveTask = useCallback(async (id: string, params: MoveTaskParams) => {
    const res = await fetch(`/api/todos/tasks/${encodeURIComponent(id)}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    setTodos(data);
  }, []);

  const completeTask = useCallback(async (id: string) => {
    const res = await fetch(`/api/todos/tasks/${encodeURIComponent(id)}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    setTodos(data);
  }, []);

  const removeTask = useCallback(async (id: string) => {
    const res = await fetch(`/api/todos/tasks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    setTodos(data);
  }, []);

  const launchAgent = useCallback(async (id: string, command?: string): Promise<AgentLaunchResult> => {
    const res = await fetch(`/api/todos/tasks/${encodeURIComponent(id)}/agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(command ? { command } : {}),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    const data = await res.json();
    return data;
  }, []);

  return { todos, loading, error, setTodos, fetchTodos, addTask, updateTask, moveTask, completeTask, removeTask, launchAgent };
}
