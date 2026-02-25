import { useState, useCallback, useEffect } from 'react';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  assignee?: string;
  tags: string[];
  priority?: 'critical' | 'high' | 'medium' | 'low';
  dueDate?: string;
  subtasks: Task[];
  notes?: string;
}

export interface Milestone {
  id: string;
  title: string;
  status: 'planned' | 'in-progress' | 'completed' | 'blocked';
  progress?: number;
  items: Task[];
  description?: string;
  timeframe?: string;
}

export interface RoadmapDocument {
  title: string;
  milestones: Milestone[];
}

export interface UpdateMilestoneParams {
  status?: Milestone['status'];
  progress?: number;
}

export interface UseRoadmapReturn {
  roadmap: RoadmapDocument | null;
  loading: boolean;
  error: string | null;
  setRoadmap: (doc: RoadmapDocument) => void;
  fetchRoadmap: () => Promise<void>;
  updateMilestone: (id: string, params: UpdateMilestoneParams) => Promise<void>;
}

export function useRoadmap(): UseRoadmapReturn {
  const [roadmap, setRoadmap] = useState<RoadmapDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRoadmap = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/roadmap');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRoadmap(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoadmap();
  }, [fetchRoadmap]);

  const updateMilestone = useCallback(async (id: string, params: UpdateMilestoneParams) => {
    const res = await fetch(`/api/roadmap/milestones/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    setRoadmap(data);
  }, []);

  return { roadmap, loading, error, setRoadmap, fetchRoadmap, updateMilestone };
}
