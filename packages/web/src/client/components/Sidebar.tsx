import React from 'react';

export type View = 'todos' | 'roadmap';

interface SidebarProps {
  activeView: View;
  onViewChange: (view: View) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function Sidebar({ activeView, onViewChange, collapsed, onToggleCollapse }: SidebarProps): React.ReactElement {
  return (
    <aside
      className={`flex flex-col bg-black/40 backdrop-blur-xl border-r border-cyan-900/30 transition-all duration-300 z-10 ${collapsed ? 'w-16' : 'w-56'
        }`}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 h-14 border-b border-cyan-900/30 shrink-0 bg-black/20">
        <div className="w-8 h-8 rounded-sm bg-cyan-500 shadow-glow-cyan-lg flex items-center justify-center font-bold text-white text-sm shrink-0">
          A
        </div>
        {!collapsed && <span className="font-mono font-bold text-slate-100 text-lg tracking-wide">AGINEAR</span>}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-3 space-y-1">
        <button
          onClick={() => onViewChange('todos')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-all ${activeView === 'todos'
              ? 'bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-400 shadow-[inset_2px_0_10px_rgba(6,182,212,0.15)]'
              : 'border-l-2 border-transparent text-slate-400 hover:text-cyan-300 hover:bg-slate-800/50 hover:border-cyan-500/50'
            }`}
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          {!collapsed && <span>Tasks</span>}
        </button>

        <button
          onClick={() => onViewChange('roadmap')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-all ${activeView === 'roadmap'
              ? 'bg-cyan-500/10 text-cyan-400 border-l-2 border-cyan-400 shadow-[inset_2px_0_10px_rgba(6,182,212,0.15)]'
              : 'border-l-2 border-transparent text-slate-400 hover:text-cyan-300 hover:bg-slate-800/50 hover:border-cyan-500/50'
            }`}
        >
          <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          {!collapsed && <span>Roadmap</span>}
        </button>
      </nav>

      {/* Collapse toggle */}
      <div className="px-2 py-3 border-t border-cyan-900/30 bg-black/20">
        <button
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors text-sm"
        >
          <svg
            className={`w-5 h-5 shrink-0 transition-transform ${collapsed ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
