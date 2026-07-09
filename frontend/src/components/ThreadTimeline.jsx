/**
 * ThreadTimeline — Lists conversation threads sequentially.
 * Spatially groups exploration paths.
 */
import QueryThread from './QueryThread';

export default function ThreadTimeline({ queries = [], onExecute, isExecuting, onSaveQuery, onSelectQuery }) {
  return (
    <div className="space-y-12">
      {queries.map((entry, i) => (
        <QueryThread
          key={entry.id || `thread-${i}`}
          entry={entry}
          onExecute={onExecute}
          isLoading={isExecuting && i === queries.length - 1}
          onSaveQuery={onSaveQuery}
          onSelectQuery={onSelectQuery}
        />
      ))}
    </div>
  );
}
