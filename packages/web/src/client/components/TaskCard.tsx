import React, { useState, useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Task } from '../hooks/useTodos';
import { InlineMarkdown } from './InlineMarkdown';

const PRIORITY_COLORS: Record<string, string> = {
  critical: 'bg-red-500',
  high: 'bg-amber-500',
  medium: 'bg-blue-500',
  low: 'bg-slate-400',
};

const PRIORITY_TEXT: Record<string, string> = {
  critical: 'text-red-400',
  high: 'text-amber-400',
  medium: 'text-blue-400',
  low: 'text-slate-400',
};

const TAG_COLORS = [
  'bg-purple-500/20 text-purple-300',
  'bg-teal-500/20 text-teal-300',
  'bg-pink-500/20 text-pink-300',
  'bg-orange-500/20 text-orange-300',
  'bg-cyan-500/20 text-cyan-300',
  'bg-lime-500/20 text-lime-300',
];

function tagColor(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = ((hash << 5) - hash + tag.charCodeAt(i)) | 0;
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

interface TaskCardProps {
  task: Task;
  onComplete: (id: string) => void;
  onClick: (task: Task) => void;
  onLaunchAgent?: (task: Task) => Promise<void>;
}

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error';
}

export function TaskCard({ task, onComplete, onClick, onLaunchAgent }: TaskCardProps): React.ReactElement {
  const [copied, setCopied] = useState(false);
  const [launching, setLaunching] = useState(false);
  const launchingRef = useRef(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { task },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const handleCopyPrompt = (e: React.MouseEvent) => {
    e.stopPropagation();
    const prompt = `Lets work on this item from todo.md: ${task.title}\n\nWhen done, mark it as complete in todo.md.`;
    navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleLaunchAgent = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onLaunchAgent || launchingRef.current) return;

    // Set ref synchronously to prevent concurrent clicks from passing the check
    launchingRef.current = true;
    setLaunching(true);

    try {
      await onLaunchAgent(task);
      showToast(`Agent launched (PID: ${task.id.slice(0, 8)})`, 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to launch agent';
      showToast(message, 'error');
    } finally {
      launchingRef.current = false;
      setLaunching(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({ id, message, type });
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        {...attributes}
        {...listeners}
        className={`task-card group ${task.completed ? 'opacity-60' : ''}`}
        onClick={(e) => {
          // Don't open modal if clicking the checkbox or action buttons
          if ((e.target as HTMLElement).tagName === 'INPUT') return;
          if ((e.target as HTMLElement).closest('[data-copy-btn]')) return;
          if ((e.target as HTMLElement).closest('[data-launch-btn]')) return;
          onClick(task);
        }}
      >
        <div className="flex items-start gap-2.5">
          {/* Priority dot */}
          {task.priority && (
            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${PRIORITY_COLORS[task.priority]}`} />
          )}

          {/* Checkbox */}
          <input
            type="checkbox"
            checked={task.completed}
            onChange={(e) => {
              e.stopPropagation();
              onComplete(task.id);
            }}
            className="mt-1 w-4 h-4 rounded border-slate-600 bg-slate-700 text-cyan-500 focus:ring-cyan-500 focus:ring-offset-0 shrink-0 cursor-pointer"
          />

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-1">
              <p className={`flex-1 text-sm font-medium leading-snug ${task.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                <InlineMarkdown text={task.title} />
              </p>
              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                {/* Launch Agent button */}
                {onLaunchAgent && (
                  <div className="relative">
                    <button
                      data-launch-btn
                      onClick={handleLaunchAgent}
                      disabled={launching}
                      className={`peer p-1 rounded transition-colors hover:!text-cyan-400 hover:bg-slate-700/50 ${launching ? 'text-cyan-400' : 'text-transparent group-hover:text-slate-500'}`}
                      aria-label={launching ? 'Launching agent...' : 'Launch agent for this task'}
                    >
                      {launching ? (
                        <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      )}
                    </button>
                    <span className="pointer-events-none absolute right-0 top-full mt-1 whitespace-nowrap rounded bg-slate-700 px-2 py-1 text-xs text-slate-200 opacity-0 peer-hover:opacity-100 transition-opacity z-10">
                      {launching ? 'Launching...' : 'Launch agent'}
                    </span>
                  </div>
                )}
                {/* Copy Prompt button */}
                <div className="relative">
                  <button
                    data-copy-btn
                    onClick={handleCopyPrompt}
                    className="peer p-1 rounded text-transparent group-hover:text-slate-500 transition-colors hover:!text-cyan-400 hover:bg-slate-700/50"
                  >
                    {copied ? (
                      <svg className="w-3.5 h-3.5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                      </svg>
                    )}
                  </button>
                  <span className="pointer-events-none absolute right-0 top-full mt-1 whitespace-nowrap rounded bg-slate-700 px-2 py-1 text-xs text-slate-200 opacity-0 peer-hover:opacity-100 transition-opacity z-10">
                    {copied ? 'Copied!' : 'Copy prompt for agent'}
                  </span>
                </div>
              </div>
            </div>

            {/* Tags */}
            {task.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1.5">
                {task.tags.map((t) => (
                  <span key={t} className={`text-xs px-1.5 py-0.5 rounded-md font-medium ${tagColor(t)}`}>
                    {t}
                  </span>
                ))}
              </div>
            )}

            {/* Footer: assignee + due date + priority label */}
            <div className="flex items-center gap-3 mt-2 text-xs">
              {task.assignee && (
                <span className="text-slate-400 flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  {task.assignee}
                </span>
              )}
              {task.dueDate && (
                <span className="text-slate-400 flex items-center gap-1">
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {task.dueDate}
                </span>
              )}
              {task.priority && (
                <span className={`font-medium capitalize ${PRIORITY_TEXT[task.priority]}`}>
                  {task.priority}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className={`rounded-lg px-4 py-3 shadow-lg backdrop-blur-md border ${
            toast.type === 'success' 
              ? 'bg-emerald-950/90 border-emerald-500/30 text-emerald-100' 
              : 'bg-red-950/90 border-red-500/30 text-red-100'
          }`}>
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
              <span className="text-sm font-medium">{toast.message}</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
