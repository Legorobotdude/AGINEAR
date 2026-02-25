export type Priority = 'critical' | 'high' | 'medium' | 'low';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  assignee?: string;
  tags: string[];
  priority?: Priority;
  dueDate?: string;
  subtasks: Task[];
  notes?: string;
}

export interface TodoSection {
  name: string;
  tasks: Task[];
}

export interface TodoDocument {
  title: string;
  sections: TodoSection[];
}

export interface MilestoneStatus {
  status: 'planned' | 'in-progress' | 'completed' | 'blocked';
}

export interface Milestone {
  id: string;
  title: string;
  timeframe?: string;
  status: MilestoneStatus['status'];
  progress?: number;
  items: Task[];
  description?: string;
}

export interface RoadmapDocument {
  title: string;
  milestones: Milestone[];
}

export interface DevPlanConfig {
  files: {
    todo: string;
    roadmap: string;
  };
  gui: {
    port: number;
  };
  columns: string[];
  tags: Record<string, string>;
}

export interface NewTask {
  title: string;
  assignee?: string;
  tags?: string[];
  priority?: Priority;
  dueDate?: string;
  completed?: boolean;
}

export interface NewMilestone {
  title: string;
  status?: MilestoneStatus['status'];
  progress?: number;
  description?: string;
}
