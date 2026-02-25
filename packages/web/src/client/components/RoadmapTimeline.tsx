import React from 'react';
import { MilestoneCard } from './MilestoneCard';
import type { RoadmapDocument, UpdateMilestoneParams } from '../hooks/useRoadmap';

interface RoadmapTimelineProps {
  roadmap: RoadmapDocument;
  onUpdateMilestone: (id: string, params: UpdateMilestoneParams) => Promise<void>;
}

export function RoadmapTimeline({ roadmap, onUpdateMilestone }: RoadmapTimelineProps): React.ReactElement {
  const completed = roadmap.milestones.filter((m) => m.status === 'completed').length;
  const total = roadmap.milestones.length;
  const overallProgress = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-700/50 shrink-0">
        <h1 className="text-xl font-mono font-bold text-slate-100 tracking-wide">{roadmap.title || 'Roadmap'}</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          {completed}/{total} milestones completed ({overallProgress}%)
        </p>
      </div>

      {/* Timeline */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto">
          {roadmap.milestones.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <svg className="w-12 h-12 mx-auto mb-3 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-sm">No milestones found in roadmap.md</p>
            </div>
          ) : (
            roadmap.milestones.map((milestone) => (
              <MilestoneCard
                key={milestone.id}
                milestone={milestone}
                onUpdate={onUpdateMilestone}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
