import React, { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import { KanbanColumn } from './KanbanColumn';
import { TaskCard } from './TaskCard';
import { TaskModal } from './TaskModal';
import type { Task, TodoDocument, AddTaskParams, UpdateTaskParams, MoveTaskParams } from '../hooks/useTodos';

interface KanbanBoardProps {
  todos: TodoDocument;
  onAddTask: (params: AddTaskParams) => Promise<void>;
  onUpdateTask: (id: string, params: UpdateTaskParams) => Promise<void>;
  onMoveTask: (id: string, params: MoveTaskParams) => Promise<void>;
  onCompleteTask: (id: string) => Promise<void>;
  onRemoveTask: (id: string) => Promise<void>;
  onLaunchAgent?: (task: Task) => Promise<void>;
}

function findTaskInDocument(doc: TodoDocument, taskId: string): Task | null {
  for (const section of doc.sections) {
    for (const task of section.tasks) {
      if (task.id === taskId) return task;
    }
  }
  return null;
}

function findSectionForTask(doc: TodoDocument, taskId: string): string | null {
  for (const section of doc.sections) {
    for (const task of section.tasks) {
      if (task.id === taskId) return section.name;
    }
  }
  return null;
}

export function KanbanBoard({
  todos,
  onAddTask,
  onUpdateTask,
  onMoveTask,
  onCompleteTask,
  onRemoveTask,
  onLaunchAgent,
}: KanbanBoardProps): React.ReactElement {
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [modalTask, setModalTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
  );

  const handleDragStart = (event: DragStartEvent) => {
    const task = findTaskInDocument(todos, event.active.id as string);
    setActiveTask(task);
  };

  const handleDragOver = (_event: DragOverEvent) => {
    // Visual feedback handled by droppable isOver state
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);

    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const sourceSection = findSectionForTask(todos, taskId);

    // Determine target section from the droppable
    let targetSection: string | null = null;
    let position: number | undefined;

    if (typeof over.id === 'string' && over.id.startsWith('column-')) {
      targetSection = over.id.replace('column-', '');
    } else {
      // Dropped over another task - find that task's section
      targetSection = findSectionForTask(todos, over.id as string);
      if (targetSection) {
        const section = todos.sections.find((s) => s.name === targetSection);
        if (section) {
          position = section.tasks.findIndex((t) => t.id === over.id);
          if (position === -1) position = undefined;
        }
      }
    }

    if (!targetSection || !sourceSection) return;
    if (targetSection === sourceSection && position === undefined) return;

    onMoveTask(taskId, { section: targetSection, position });
  };

  const handleTaskClick = (task: Task) => {
    setModalTask(task);
  };

  const handleModalSave = async (id: string, params: UpdateTaskParams) => {
    await onUpdateTask(id, params);
  };

  const handleModalDelete = async (id: string) => {
    await onRemoveTask(id);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-cyan-900/40 shrink-0 bg-black/40 backdrop-blur-md">
        <h1 className="text-xl font-mono font-bold text-slate-100 tracking-wide">{todos.title || 'Tasks'}</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {todos.sections.reduce((sum, s) => sum + s.tasks.length, 0)} tasks across{' '}
          {todos.sections.length} columns
        </p>
      </div>

      {/* Board */}
      <div className="flex-1 overflow-x-auto p-4">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-4 h-full">
            {todos.sections.map((section) => (
              <KanbanColumn
                key={section.name}
                section={section}
                onComplete={onCompleteTask}
                onTaskClick={handleTaskClick}
                onAddTask={onAddTask}
                onLaunchAgent={onLaunchAgent}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={null}>
            {activeTask ? (
              <div className="rotate-2 opacity-90">
                <TaskCard task={activeTask} onComplete={() => { }} onClick={() => { }} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      {/* Modal */}
      {modalTask && (
        <TaskModal
          task={modalTask}
          onSave={handleModalSave}
          onDelete={handleModalDelete}
          onClose={() => setModalTask(null)}
        />
      )}
    </div>
  );
}
