import React, { useState, useCallback } from 'react';
import { Sidebar, type View } from './components/Sidebar';
import { KanbanBoard } from './components/KanbanBoard';
import { RoadmapTimeline } from './components/RoadmapTimeline';
import { useTodos, type TodoDocument, type Task } from './hooks/useTodos';
import { useRoadmap, type RoadmapDocument } from './hooks/useRoadmap';
import { useWebSocket, type WebSocketMessage } from './hooks/useWebSocket';

export function App(): React.ReactElement {
  const [activeView, setActiveView] = useState<View>('todos');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const {
    todos,
    loading: todosLoading,
    error: todosError,
    setTodos,
    addTask,
    updateTask,
    moveTask,
    completeTask,
    removeTask,
    launchAgent,
  } = useTodos();

  const {
    roadmap,
    loading: roadmapLoading,
    error: roadmapError,
    setRoadmap,
    updateMilestone,
  } = useRoadmap();

  const handleWebSocketMessage = useCallback(
    (message: WebSocketMessage) => {
      if (message.type === 'todos_updated') {
        setTodos(message.data as TodoDocument);
      } else if (message.type === 'roadmap_updated') {
        setRoadmap(message.data as RoadmapDocument);
      }
    },
    [setTodos, setRoadmap],
  );

  useWebSocket(handleWebSocketMessage);

  const handleLaunchAgent = useCallback(async (task: Task) => {
    await launchAgent(task.id);
  }, [launchAgent]);

  const loading = activeView === 'todos' ? todosLoading : roadmapLoading;
  const error = activeView === 'todos' ? todosError : roadmapError;

  return (
    <div className="flex h-screen bg-black">
      <Sidebar
        activeView={activeView}
        onViewChange={setActiveView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <main className="flex-1 flex flex-col overflow-hidden sci-fi-grid">
        {loading && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-cyan-400 text-sm flex items-center gap-2">
              <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Loading...
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="text-red-400 text-sm mb-2">Failed to load data</div>
              <div className="text-slate-500 text-xs">{error}</div>
            </div>
          </div>
        )}

        {!loading && !error && activeView === 'todos' && todos && (
          <KanbanBoard
            todos={todos}
            onAddTask={addTask}
            onUpdateTask={updateTask}
            onMoveTask={moveTask}
            onCompleteTask={completeTask}
            onRemoveTask={removeTask}
            onLaunchAgent={handleLaunchAgent}
          />
        )}

        {!loading && !error && activeView === 'roadmap' && roadmap && (
          <RoadmapTimeline roadmap={roadmap} onUpdateMilestone={updateMilestone} />
        )}
      </main>
    </div>
  );
}
