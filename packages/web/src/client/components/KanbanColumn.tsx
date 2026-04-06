import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { TaskCard } from './TaskCard';
import type { Task, TodoSection, AddTaskParams } from '../hooks/useTodos';

interface KanbanColumnProps {
  section: TodoSection;
  onComplete: (id: string) => void;
  onTaskClick: (task: Task) => void;
  onAddTask: (params: AddTaskParams) => Promise<void>;
  onLaunchAgent?: (task: Task) => Promise<void>;
}

export function KanbanColumn({ section, onComplete, onTaskClick, onAddTask, onLaunchAgent }: KanbanColumnProps): React.ReactElement {
  const [quickAddValue, setQuickAddValue] = useState('');
  const [adding, setAdding] = useState(false);

  const { setNodeRef, isOver } = useDroppable({
    id: `column-${section.name}`,
    data: { section: section.name },
  });

  const taskIds = section.tasks.map((t) => t.id);

  const handleQuickAdd = async () => {
    const title = quickAddValue.trim();
    if (!title) return;
    setAdding(true);
    try {
      await onAddTask({ title, section: section.name });
      setQuickAddValue('');
    } finally {
      setAdding(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleQuickAdd();
    }
  };

  return (
    <div className="kanban-column flex-shrink-0">
      {/* Header */}
      <div className="px-4 py-3 border-b border-cyan-900/30 bg-black/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="font-mono font-semibold text-sm text-slate-200 tracking-wide">{section.name}</h3>
          <span className="text-xs font-mono font-medium text-cyan-400/60 bg-cyan-500/10 px-1.5 py-0.5 rounded-full">
            {section.tasks.length}
          </span>
        </div>
      </div>

      {/* Task list */}
      <div
        ref={setNodeRef}
        className={`flex-1 overflow-y-auto p-2 space-y-2 min-h-[100px] transition-colors ${isOver ? 'bg-cyan-500/5 ring-1 ring-inset ring-cyan-500/20' : ''
          }`}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {section.tasks.map((task) => (
            <TaskCard key={task.id} task={task} onComplete={onComplete} onClick={onTaskClick} onLaunchAgent={onLaunchAgent} />
          ))}
        </SortableContext>

        {section.tasks.length === 0 && !isOver && (
          <div className="text-center py-8 text-slate-600 text-sm">No tasks</div>
        )}
      </div>

      {/* Quick add */}
      <div className="p-2 border-t border-cyan-900/30 bg-black/30">
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={quickAddValue}
            onChange={(e) => setQuickAddValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Add a task..."
            disabled={adding}
            className="flex-1 bg-transparent border-none text-sm text-slate-300 placeholder-slate-600 focus:outline-none px-2 py-1.5"
          />
          {quickAddValue.trim() && (
            <button
              onClick={handleQuickAdd}
              disabled={adding}
              className="px-2 py-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-50"
            >
              {adding ? '...' : 'Add'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
