import React, { useState } from 'react';
import type { Milestone, UpdateMilestoneParams } from '../hooks/useRoadmap';

const STATUS_COLORS: Record<string, string> = {
  planned: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  'in-progress': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  completed: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  blocked: 'bg-red-500/20 text-red-400 border-red-500/30',
};

const PROGRESS_COLORS: Record<string, string> = {
  planned: 'bg-slate-400',
  'in-progress': 'bg-cyan-500',
  completed: 'bg-emerald-500',
  blocked: 'bg-red-500',
};

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'planned', label: 'Planned' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'blocked', label: 'Blocked' },
];

interface MilestoneCardProps {
  milestone: Milestone;
  onUpdate: (id: string, params: UpdateMilestoneParams) => Promise<void>;
}

export function MilestoneCard({ milestone, onUpdate }: MilestoneCardProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false);
  const [editingStatus, setEditingStatus] = useState(false);
  const [editingProgress, setEditingProgress] = useState(false);
  const [progressValue, setProgressValue] = useState(String(milestone.progress ?? 0));

  const progress = milestone.progress ?? 0;

  const handleStatusChange = async (newStatus: string) => {
    setEditingStatus(false);
    await onUpdate(milestone.id, { status: newStatus as Milestone['status'] });
  };

  const handleProgressSave = async () => {
    setEditingProgress(false);
    const num = Math.max(0, Math.min(100, parseInt(progressValue, 10) || 0));
    await onUpdate(milestone.id, { progress: num });
  };

  return (
    <div className="relative flex gap-4">
      {/* Timeline connector */}
      <div className="flex flex-col items-center shrink-0">
        <div className={`w-4 h-4 rounded-full border-2 ${
          milestone.status === 'completed'
            ? 'bg-emerald-500 border-emerald-400'
            : milestone.status === 'in-progress'
              ? 'bg-cyan-500 border-cyan-400'
              : milestone.status === 'blocked'
                ? 'bg-red-500 border-red-400'
                : 'bg-slate-600 border-slate-500'
        }`} />
        <div className="w-0.5 flex-1 bg-slate-700 mt-1" />
      </div>

      {/* Card */}
      <div className="flex-1 bg-slate-800 rounded-xl border border-slate-700/50 p-4 mb-4 hover:border-slate-600 transition-colors">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <h3
              className="text-base font-mono font-semibold text-slate-100 cursor-pointer hover:text-cyan-400 transition-colors"
              onClick={() => setExpanded(!expanded)}
            >
              {milestone.title}
            </h3>
            {milestone.timeframe && (
              <p className="text-xs text-slate-500 mt-0.5">{milestone.timeframe}</p>
            )}
            {milestone.description && (
              <p className="text-sm text-slate-400 mt-1">{milestone.description}</p>
            )}
          </div>

          {/* Status badge */}
          {editingStatus ? (
            <select
              value={milestone.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              onBlur={() => setEditingStatus(false)}
              autoFocus
              className="text-xs font-medium rounded-full px-2.5 py-1 bg-slate-900 border border-slate-600 text-slate-100 focus:outline-none focus:border-cyan-500"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          ) : (
            <button
              onClick={() => setEditingStatus(true)}
              className={`text-xs font-medium rounded-full px-2.5 py-1 border cursor-pointer hover:opacity-80 transition-opacity shrink-0 ${STATUS_COLORS[milestone.status]}`}
            >
              {milestone.status}
            </button>
          )}
        </div>

        {/* Progress bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-slate-400">Progress</span>
            {editingProgress ? (
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={progressValue}
                  onChange={(e) => setProgressValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleProgressSave();
                    if (e.key === 'Escape') setEditingProgress(false);
                  }}
                  onBlur={handleProgressSave}
                  autoFocus
                  className="w-12 text-right bg-slate-900 border border-slate-600 rounded px-1 py-0.5 text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <span className="text-slate-400">%</span>
              </div>
            ) : (
              <button
                onClick={() => {
                  setProgressValue(String(progress));
                  setEditingProgress(true);
                }}
                className="text-slate-300 hover:text-cyan-400 transition-colors cursor-pointer"
              >
                {progress}%
              </button>
            )}
          </div>
          <div className="w-full bg-slate-700 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${PROGRESS_COLORS[milestone.status]}`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items (expandable) */}
        {milestone.items.length > 0 && (
          <div>
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              <svg
                className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-90' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              {milestone.items.length} item{milestone.items.length !== 1 ? 's' : ''}
            </button>

            {expanded && (
              <ul className="mt-2 space-y-1.5 pl-2">
                {milestone.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 text-sm">
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.completed ? 'bg-emerald-500' : 'bg-slate-500'}`} />
                    <span className={item.completed ? 'text-slate-500 line-through' : 'text-slate-300'}>
                      {item.title}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
