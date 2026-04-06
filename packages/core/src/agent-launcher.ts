import { spawn, type ChildProcess } from 'child_process';

/**
 * Task context passed to the spawned agent process
 */
export interface TaskContext {
  id: string;
  title: string;
  notes?: string;
  assignee?: string;
  tags?: string[];
  priority?: string;
  dueDate?: string;
  completed?: boolean;
}

/**
 * Result of a successful agent spawn
 */
export interface AgentSpawnResult {
  taskId: string;
  agentPid: number;
  status: 'launched';
  launchedAt: string;
}

/**
 * Error thrown when the agent command is not found in PATH
 */
export class CommandNotFoundError extends Error {
  readonly code = 'COMMAND_NOT_FOUND';

  constructor(command: string) {
    super(`Command '${command}' not found. Please install it and ensure it's in your PATH.`);
    this.name = 'CommandNotFoundError';
  }
}

/**
 * Error thrown when spawning the agent fails for reasons other than command not found
 */
export class SpawnError extends Error {
  readonly code = 'SPAWN_FAILED';
  readonly cause?: Error;

  constructor(message: string, cause?: Error) {
    super(`Failed to spawn agent: ${message}`);
    this.name = 'SpawnError';
    this.cause = cause;
  }
}

/**
 * Spawn an agent process with the given task context
 * @param context - The task context to pass to the agent
 * @param command - The command to spawn (default: 'claude')
 * @returns Promise resolving to the spawn result
 * @throws CommandNotFoundError if the command is not in PATH
 * @throws SpawnError if spawning fails for other reasons
 */
export function spawnAgent(
  context: TaskContext,
  command: string = 'claude'
): Promise<AgentSpawnResult> {
  return new Promise((resolve, reject) => {
    // Serialize task context to environment variable
    const env = {
      ...process.env,
      CLAUDE_TASK_CONTEXT: JSON.stringify(context),
    };

    // Spawn the agent process detached so it continues running after this process exits
    const child = spawn(command, [], {
      detached: true,
      stdio: 'ignore',
      env,
    }) as ChildProcess;

    // Handle spawn errors
    child.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') {
        reject(new CommandNotFoundError(command));
      } else {
        reject(new SpawnError(error.message, error));
      }
    });

    // Handle successful spawn
    child.on('spawn', () => {
      if (child.pid) {
        // Unref so this process can exit without waiting for the child
        child.unref();

        resolve({
          taskId: context.id,
          agentPid: child.pid,
          status: 'launched',
          launchedAt: new Date().toISOString(),
        });
      }
    });
  });
}
