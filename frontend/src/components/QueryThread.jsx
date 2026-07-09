/**
 * QueryThread — Renders a single database exploration thread.
 * Parent user question or executed SQL script ➔ Indented children.
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, AlertCircle, Clock, XCircle, Bookmark, BookmarkCheck } from 'lucide-react';
import SequentialEntryRenderer from './SequentialEntryRenderer';
import { SkeletonTable } from './LoadingSkeleton';

export default function QueryThread({ entry, onExecute, isLoading, onSaveQuery, onSelectQuery }) {
  const [showSql, setShowSql] = useState(false);
  const [showReasoning, setShowReasoning] = useState(false);
  const [editedSql, setEditedSql] = useState(entry.sql);
  const [explanationDone, setExplanationDone] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Unified hover coordination states
  const [hoveredColumn, setHoveredColumn] = useState(null);
  const [hoveredRowIndex, setHoveredRowIndex] = useState(null);

  const isRefused = entry.sql === 'REFUSED';
  const isConfirmRequired = entry.error === 'CONFIRMATION_REQUIRED';
  const hasResult = entry.result && entry.result.columns;
  const hasError = !!entry.error && !isConfirmRequired;

  // Auto-reveal SQL block when AI text finishes streaming
  useEffect(() => {
    if (explanationDone && entry.sql && !isRefused) {
      setTimeout(() => {
        setShowSql(true);
      }, 200);
    }
  }, [explanationDone, entry.sql, isRefused]);

  useEffect(() => {
    setEditedSql(entry.sql);
  }, [entry.sql]);

  const handleRun = () => {
    if (onExecute) onExecute(editedSql);
  };

  const handleSave = () => {
    if (onSaveQuery) {
      onSaveQuery({ question: entry.question || entry.sql, sql: entry.sql });
      setIsBookmarked(true);
      setTimeout(() => setIsBookmarked(false), 2000);
    }
  };

  const isUserQuery = !!entry.question;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="space-y-4 text-left"
    >
      {/* Thread Parent: Question or SQL script name */}
      {(entry.question || entry.sql) && (
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="text-subheading font-bold text-text-primary">
              {isUserQuery ? entry.question : (
                <span className="font-mono text-[0.875rem] truncate block max-w-lg select-text text-text-primary">
                  {entry.sql}
                </span>
              )}
            </h3>
          </div>
        </div>
      )}

      {/* Thread Body: AI Indented Workspace */}
      <div className="pl-12 space-y-6 border-l border-border ml-4 py-2">
        {/* blocked warning */}
        {isRefused && (
          <div className="flex items-start gap-3 p-4 rounded-xl bg-error-muted border border-error/15">
            <ShieldAlert size={16} className="text-error shrink-0 mt-0.5" />
            <p className="text-body-sm text-error/90 leading-relaxed font-sans">
              {entry.explanation || entry.refusal_reason || 'Query blocked by database safety constraints.'}
            </p>
          </div>
        )}

        {/* Exploration outputs flow */}
        {!isRefused && (
          <div className="space-y-5">
            
            {/* Loader logs */}
            {isLoading && !hasResult && !hasError && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-caption text-text-tertiary">
                  <Clock size={12} className="animate-spin text-accent" />
                  <span>Executing statements on schema...</span>
                </div>
                <SkeletonTable rows={2} cols={4} />
              </div>
            )}

            {/* Confirm confirmation needed */}
            {isConfirmRequired && !isLoading && (
              <div className="p-4 rounded-xl bg-bg-surface border border-accent/15 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertCircle size={15} className="text-accent shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-body-sm font-semibold text-text-primary">Confirm execution plan</h4>
                    <p className="text-caption text-text-tertiary mt-0.5 leading-relaxed">
                      This query modifies columns or targets non-local indexes. Authorize:
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 pt-0.5">
                  <button onClick={handleRun} className="btn-primary text-[0.8125rem] py-1.5 px-3.5">
                    Confirm & Run
                  </button>
                </div>
              </div>
            )}

            {/* Error log details */}
            {hasError && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-error-muted border border-error/15 animate-fade-in">
                <XCircle size={16} className="text-error shrink-0 mt-0.5" />
                <div className="space-y-1 font-sans">
                  <p className="text-body-sm text-error font-semibold">Syntax error occurred</p>
                  <p className="text-caption text-error/80 font-mono leading-relaxed">{entry.error}</p>
                </div>
              </div>
            )}

            {/* Sequential Entry Renderer */}
            {!isLoading && !isConfirmRequired && !hasError && (
              <SequentialEntryRenderer
                entry={entry}
                onExecute={onExecute}
                isLoading={isLoading}
                onSaveQuery={onSaveQuery}
                onSelectQuery={onSelectQuery}
                isBookmarked={isBookmarked}
                handleSave={handleSave}
                showReasoning={showReasoning}
                setShowReasoning={setShowReasoning}
                hasError={hasError}
                hasResult={hasResult}
                isConfirmRequired={isConfirmRequired}
                handleRun={handleRun}
                hoveredColumn={hoveredColumn}
                setHoveredColumn={setHoveredColumn}
                hoveredRowIndex={hoveredRowIndex}
                setHoveredRowIndex={setHoveredRowIndex}
              />
            )}

          </div>
        )}
      </div>
    </motion.div>
  );
}
