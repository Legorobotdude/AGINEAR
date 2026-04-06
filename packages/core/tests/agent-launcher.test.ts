import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { spawnAgent, CommandNotFoundError, SpawnError, TaskContext } from '../src/agent-launcher.js';
import { spawn } from 'child_process';
import type { ChildProcess } from 'child_process';

// Mock child_process
vi.mock('child_process', () => ({
  spawn: vi.fn(),
}));

describe('spawnAgent', () => {
  const mockSpawn = vi.mocked(spawn);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns process info on successful spawn', async () => {
    const mockProcess = {
      pid: 12345,
      unref: vi.fn(),
      on: vi.fn((event: string, callback: Function) => {
        if (event === 'spawn') {
          setTimeout(() => callback(), 0);
        }
      }),
    } as unknown as ChildProcess;

    mockSpawn.mockReturnValue(mockProcess);

    const context: TaskContext = {
      id: 'abc123',
      title: 'Test Task',
      notes: 'Some notes',
      assignee: 'developer',
      tags: ['backend', 'urgent'],
      priority: 'high',
    };

    const result = await spawnAgent(context, 'claude');

    expect(result).toEqual({
      taskId: 'abc123',
      agentPid: 12345,
      status: 'launched',
      launchedAt: expect.any(String),
    });

    expect(mockSpawn).toHaveBeenCalledWith(
      'claude',
      [],
      expect.objectContaining({
        detached: true,
        stdio: 'ignore',
        env: expect.objectContaining({
          CLAUDE_TASK_CONTEXT: JSON.stringify(context),
        }),
      })
    );
  });

  it('throws CommandNotFoundError when command is not found (ENOENT)', async () => {
    const mockProcess = {
      pid: undefined,
      on: vi.fn((event: string, callback: Function) => {
        if (event === 'error') {
          const error = new Error('spawn claude ENOENT');
          (error as NodeJS.ErrnoException).code = 'ENOENT';
          setTimeout(() => callback(error), 0);
        }
      }),
    } as unknown as ChildProcess;

    mockSpawn.mockReturnValue(mockProcess);

    const context: TaskContext = {
      id: 'abc123',
      title: 'Test Task',
    };

    await expect(spawnAgent(context, 'claude')).rejects.toThrow(CommandNotFoundError);
    await expect(spawnAgent(context, 'claude')).rejects.toThrow(
      "Command 'claude' not found. Please install it and ensure it's in your PATH."
    );
  });

  it('throws SpawnError for other spawn errors', async () => {
    const mockProcess = {
      pid: undefined,
      on: vi.fn((event: string, callback: Function) => {
        if (event === 'error') {
          const error = new Error('Permission denied');
          (error as NodeJS.ErrnoException).code = 'EACCES';
          setTimeout(() => callback(error), 0);
        }
      }),
    } as unknown as ChildProcess;

    mockSpawn.mockReturnValue(mockProcess);

    const context: TaskContext = {
      id: 'abc123',
      title: 'Test Task',
    };

    await expect(spawnAgent(context, 'claude')).rejects.toThrow(SpawnError);
    await expect(spawnAgent(context, 'claude')).rejects.toThrow('Failed to spawn agent: Permission denied');
  });

  it('uses custom command when provided', async () => {
    const mockProcess = {
      pid: 67890,
      unref: vi.fn(),
      on: vi.fn((event: string, callback: Function) => {
        if (event === 'spawn') {
          setTimeout(() => callback(), 0);
        }
      }),
    } as unknown as ChildProcess;

    mockSpawn.mockReturnValue(mockProcess);

    const context: TaskContext = {
      id: 'def456',
      title: 'Another Task',
    };

    await spawnAgent(context, 'custom-agent');

    expect(mockSpawn).toHaveBeenCalledWith(
      'custom-agent',
      [],
      expect.any(Object)
    );
  });

  it('passes all task context fields via environment variable', async () => {
    const mockProcess = {
      pid: 11111,
      unref: vi.fn(),
      on: vi.fn((event: string, callback: Function) => {
        if (event === 'spawn') {
          setTimeout(() => callback(), 0);
        }
      }),
    } as unknown as ChildProcess;

    mockSpawn.mockReturnValue(mockProcess);

    const context: TaskContext = {
      id: 'full-context',
      title: 'Complete Task',
      notes: 'These are detailed notes\nwith multiple lines',
      assignee: 'john.doe',
      tags: ['frontend', 'ui', 'responsive'],
      priority: 'critical',
      dueDate: '2024-12-31',
      completed: false,
    };

    await spawnAgent(context, 'claude');

    const spawnCall = mockSpawn.mock.calls[0];
    const envArg = spawnCall[2]?.env as Record<string, string>;

    expect(envArg.CLAUDE_TASK_CONTEXT).toBeDefined();
    const parsedContext = JSON.parse(envArg.CLAUDE_TASK_CONTEXT);
    expect(parsedContext).toEqual(context);
  });
});

describe('TaskContext type', () => {
  it('accepts minimal context with just id and title', () => {
    const minimal: TaskContext = {
      id: 'minimal-id',
      title: 'Minimal Task',
    };
    expect(minimal.id).toBe('minimal-id');
    expect(minimal.title).toBe('Minimal Task');
  });

  it('accepts full context with all fields', () => {
    const full: TaskContext = {
      id: 'full-id',
      title: 'Full Task',
      notes: 'Notes here',
      assignee: 'developer',
      tags: ['tag1', 'tag2'],
      priority: 'high',
      dueDate: '2024-06-15',
      completed: true,
    };
    expect(full.priority).toBe('high');
    expect(full.tags).toHaveLength(2);
  });
});
