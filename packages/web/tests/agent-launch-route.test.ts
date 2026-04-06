import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRoutes, RouteOptions } from '../src/api/routes.js';
import { Express } from 'express';
import * as core from '@devplan/core';

// Mock @devplan/core
vi.mock('@devplan/core', async () => {
  const actual = await vi.importActual<typeof core>('@devplan/core');
  return {
    ...actual,
    readMarkdownFile: vi.fn(),
    writeMarkdownFile: vi.fn(),
    spawnAgent: vi.fn(),
  };
});

const mockReadMarkdownFile = vi.mocked(core.readMarkdownFile);
const mockWriteMarkdownFile = vi.mocked(core.writeMarkdownFile);
const mockSpawnAgent = vi.mocked(core.spawnAgent);

describe('Agent Launch Endpoint', () => {
  let router: ReturnType<typeof createRoutes>;
  let mockReq: any;
  let mockRes: any;

  beforeEach(() => {
    vi.clearAllMocks();
    const options: RouteOptions = {
      todoPath: '/test/todo.md',
      roadmapPath: '/test/roadmap.md',
    };
    router = createRoutes(options);
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
    };
  });

  const findRouteHandler = (method: string, path: string) => {
    const stack = router.stack as Array<{ route: { methods: Record<string, boolean>; path: string }; handle: Function }>;
    const route = stack.find((layer) => {
      return layer.route && 
             layer.route.methods[method] && 
             layer.route.path === path;
    });
    return route?.route ? (route as any).route.stack[0].handle : undefined;
  };

  it('POST /api/todos/tasks/:id/agent returns 202 with process info on success', async () => {
    const handler = findRouteHandler('post', '/api/todos/tasks/:id/agent');
    expect(handler).toBeDefined();

    // Mock the todo file content
    const mockTodoContent = `# Todo

## Backlog

- [ ] Test Task @dev ~high #backend #urgent
  Some notes here
`;
    mockReadMarkdownFile.mockResolvedValue(mockTodoContent);
    mockSpawnAgent.mockResolvedValue({
      taskId: 'abc123',
      agentPid: 12345,
      status: 'launched',
      launchedAt: '2024-01-15T10:30:00.000Z',
    });

    mockReq = {
      params: { id: 'abc123' },
      body: {},
    };

    await handler(mockReq, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(202);
    expect(mockRes.json).toHaveBeenCalledWith({
      taskId: 'abc123',
      agentPid: 12345,
      status: 'launched',
      launchedAt: '2024-01-15T10:30:00.000Z',
    });

    expect(mockSpawnAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'abc123',
        title: 'Test Task',
        assignee: 'dev',
        tags: ['backend', 'urgent'],
        priority: 'high',
        notes: 'Some notes here',
      }),
      'claude'
    );
  });

  it('POST /api/todos/tasks/:id/agent returns 404 for non-existent task', async () => {
    const handler = findRouteHandler('post', '/api/todos/tasks/:id/agent');

    const mockTodoContent = `# Todo

## Backlog

- [ ] Different Task
`;
    mockReadMarkdownFile.mockResolvedValue(mockTodoContent);

    mockReq = {
      params: { id: 'nonexistent' },
      body: {},
    };

    await handler(mockReq, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(404);
    expect(mockRes.json).toHaveBeenCalledWith({
      error: 'Task nonexistent not found',
    });
  });

  it('POST /api/todos/tasks/:id/agent returns 502 when command not found', async () => {
    const handler = findRouteHandler('post', '/api/todos/tasks/:id/agent');

    const mockTodoContent = `# Todo

## Backlog

- [ ] Test Task
`;
    mockReadMarkdownFile.mockResolvedValue(mockTodoContent);
    
    const { CommandNotFoundError } = await import('@devplan/core');
    mockSpawnAgent.mockRejectedValue(
      new CommandNotFoundError('claude')
    );

    mockReq = {
      params: { id: 'abc123' },
      body: {},
    };

    await handler(mockReq, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(502);
    expect(mockRes.json).toHaveBeenCalledWith({
      error: "Command 'claude' not found. Please install it and ensure it's in your PATH.",
    });
  });

  it('POST /api/todos/tasks/:id/agent returns 500 on spawn failure', async () => {
    const handler = findRouteHandler('post', '/api/todos/tasks/:id/agent');

    const mockTodoContent = `# Todo

## Backlog

- [ ] Test Task
`;
    mockReadMarkdownFile.mockResolvedValue(mockTodoContent);
    
    const { SpawnError } = await import('@devplan/core');
    mockSpawnAgent.mockRejectedValue(
      new SpawnError('Permission denied')
    );

    mockReq = {
      params: { id: 'abc123' },
      body: {},
    };

    await handler(mockReq, mockRes);

    expect(mockRes.status).toHaveBeenCalledWith(500);
    expect(mockRes.json).toHaveBeenCalledWith({
      error: 'Failed to spawn agent: Permission denied',
    });
  });

  it('POST /api/todos/tasks/:id/agent uses custom command when provided', async () => {
    const handler = findRouteHandler('post', '/api/todos/tasks/:id/agent');

    const mockTodoContent = `# Todo

## Backlog

- [ ] Test Task
`;
    mockReadMarkdownFile.mockResolvedValue(mockTodoContent);
    mockSpawnAgent.mockResolvedValue({
      taskId: 'abc123',
      agentPid: 67890,
      status: 'launched',
      launchedAt: '2024-01-15T10:30:00.000Z',
    });

    mockReq = {
      params: { id: 'abc123' },
      body: { command: 'custom-agent' },
    };

    await handler(mockReq, mockRes);

    expect(mockSpawnAgent).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'abc123',
        title: 'Test Task',
      }),
      'custom-agent'
    );
  });
});
