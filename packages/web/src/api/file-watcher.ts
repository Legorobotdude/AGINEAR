import { watch, type FSWatcher } from 'chokidar';

export interface FileWatcherOptions {
  todoPath: string;
  roadmapPath: string;
  debounceMs?: number;
  onTodoChange: () => void;
  onRoadmapChange: () => void;
}

export interface FileWatcher {
  close: () => Promise<void>;
}

export function createFileWatcher(options: FileWatcherOptions): FileWatcher {
  const { todoPath, roadmapPath, debounceMs = 300, onTodoChange, onRoadmapChange } = options;

  let todoTimer: ReturnType<typeof setTimeout> | null = null;
  let roadmapTimer: ReturnType<typeof setTimeout> | null = null;

  const watcher: FSWatcher = watch([todoPath, roadmapPath], {
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 50 },
  });

  watcher.on('change', (changedPath: string) => {
    if (changedPath === todoPath) {
      if (todoTimer) clearTimeout(todoTimer);
      todoTimer = setTimeout(() => {
        todoTimer = null;
        onTodoChange();
      }, debounceMs);
    } else if (changedPath === roadmapPath) {
      if (roadmapTimer) clearTimeout(roadmapTimer);
      roadmapTimer = setTimeout(() => {
        roadmapTimer = null;
        onRoadmapChange();
      }, debounceMs);
    }
  });

  return {
    close: async () => {
      if (todoTimer) clearTimeout(todoTimer);
      if (roadmapTimer) clearTimeout(roadmapTimer);
      await watcher.close();
    },
  };
}
