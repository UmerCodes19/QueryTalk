/**
 * QueryHistory — Shows a timeline list of recent queries.
 */
import { Clock, Play, Trash2 } from 'lucide-react';

export default function QueryHistory({ history = [], onSelectQuery, onClear }) {
  if (history.length === 0) {
    return (
      <div className="py-4 text-center text-caption text-text-ghost">
        No recent queries
      </div>
    );
  }

  return (
    <div className="space-y-2 py-2">
      <div className="flex items-center justify-between px-2 pb-1 border-b border-border-subtle">
        <span className="text-overline">Recent History</span>
        {onClear && (
          <button
            onClick={onClear}
            className="text-[0.625rem] text-text-ghost hover:text-error transition-colors flex items-center gap-1 cursor-pointer"
            title="Clear history"
          >
            <Trash2 size={10} /> Clear
          </button>
        )}
      </div>

      <div className="space-y-1 max-h-[180px] overflow-y-auto pr-1">
        {history.map((item, i) => (
          <button
            key={i}
            onClick={() => onSelectQuery(item.question || item.sql)}
            className="w-full flex items-start gap-2 p-2 rounded-lg text-left text-body-sm hover:bg-bg-hover transition-colors group cursor-pointer"
          >
            <Clock size={12} className="text-text-ghost shrink-0 mt-0.5 group-hover:text-accent" />
            <div className="truncate flex-1">
              <p className="text-[0.75rem] font-medium text-text-secondary truncate group-hover:text-text-primary">
                {item.question || item.sql}
              </p>
              {item.timestamp && (
                <span className="text-[0.625rem] text-text-ghost font-mono block mt-0.5">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>
            <Play size={10} className="text-accent opacity-0 group-hover:opacity-100 transition-opacity shrink-0 self-center" />
          </button>
        ))}
      </div>
    </div>
  );
}
