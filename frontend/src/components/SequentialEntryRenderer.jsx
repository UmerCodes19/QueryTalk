import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SQLEditor from './SQLEditor';
import ResultsTable from './ResultsTable';
import ResultsChart from './ResultsChart';
import FollowUpSuggestions from './FollowUpSuggestions';
import StreamingText from './StreamingText';

export default function SequentialEntryRenderer({
  entry,
  onExecute,
  isLoading,
  onSaveQuery,
  onSelectQuery,
  isBookmarked,
  handleSave,
  showReasoning,
  setShowReasoning,
  hasError,
  hasResult,
  isConfirmRequired,
  handleRun,
  hoveredColumn,
  setHoveredColumn,
  hoveredRowIndex,
  setHoveredRowIndex,
}) {
  // Stages: 'explanation' -> 'line-grows' -> 'window-forms' -> 'typing-sql' -> 'revealing-results'
  const [stage, setStage] = useState('explanation');
  const [typedSql, setTypedSql] = useState('');
  
  const hasExplanation = !!entry.answer_explanation;
  const hasSql = !!entry.sql && entry.sql !== 'REFUSED';

  // 1. Initial stage mapping
  useEffect(() => {
    if (!hasExplanation) {
      setStage('line-grows');
    } else {
      setStage('explanation');
    }
  }, [entry.answer_explanation, hasExplanation]);

  // 2. Typing SQL logic
  useEffect(() => {
    if (stage !== 'typing-sql' || !entry.sql) return;
    
    let currentIdx = 0;
    const sqlText = entry.sql;
    
    // Type word-by-word or in small chunks for premium typing feel
    const words = sqlText.split(/(\s+)/);
    let wordIdx = 0;
    setTypedSql('');

    const interval = setInterval(() => {
      if (wordIdx >= words.length) {
        setTypedSql(sqlText);
        clearInterval(interval);
        setTimeout(() => {
          setStage('revealing-results');
        }, 300);
      } else {
        const nextPart = words.slice(0, wordIdx + 1).join('');
        setTypedSql(nextPart);
        wordIdx++;
      }
    }, 45); // elegant word-by-word speed

    return () => clearInterval(interval);
  }, [stage, entry.sql]);

  // Transition from line-grows to window-forms automatically
  useEffect(() => {
    if (stage === 'line-grows') {
      const timer = setTimeout(() => {
        setStage('window-forms');
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [stage]);

  // If this entry was previously loaded (e.g. from history/logs), skip animations to avoid annoying users
  const isPreviouslyLoaded = entry.isHistoryItem;
  const currentStage = isPreviouslyLoaded ? 'revealing-results' : stage;
  const displaySql = currentStage === 'revealing-results' ? entry.sql : typedSql;

  return (
    <div className="space-y-6">
      {/* Stage 1: Explanation */}
      {hasExplanation && (
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-eyebrow select-none">Explanation</span>
          </div>
          <p className="text-body leading-relaxed text-text-secondary select-text font-sans">
            {isPreviouslyLoaded ? (
              entry.answer_explanation
            ) : (
              <StreamingText
                text={entry.answer_explanation}
                onComplete={() => setStage('line-grows')}
              />
            )}
          </p>
        </div>
      )}

      {/* Stage 2: Line Grows */}
      {hasSql && (currentStage !== 'explanation') && (
        <div className="relative pl-1">
          {/* Vertical Connecting Line */}
          <div className="relative h-6 w-full flex items-center">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="h-[2px] w-24 bg-gradient-to-r from-accent-primary/80 to-accent-primary-muted/20 rounded-full"
            />
          </div>

          {/* Stage 3 & 4: Window Forms & Typing SQL */}
          {(currentStage === 'window-forms' || currentStage === 'typing-sql' || currentStage === 'revealing-results') && (
            <motion.div
              initial={{ opacity: 0, y: 15, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              onAnimationComplete={() => {
                if (currentStage === 'window-forms') {
                  setStage('typing-sql');
                }
              }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3 mt-2"
            >
              <div className="text-[11px] font-semibold text-text-tertiary uppercase tracking-wider select-none">
                SQL Query Editor
              </div>
              <div className="w-full relative">
                <SQLEditor
                  value={displaySql}
                  readOnly={hasResult || isLoading}
                  onChange={() => {}}
                  onRun={handleRun}
                  hoveredColumn={hoveredColumn}
                  isTyping={currentStage === 'typing-sql'}
                />
              </div>

              {!hasResult && !isLoading && currentStage === 'revealing-results' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-3 pt-1"
                >
                  <button
                    onClick={handleRun}
                    className="btn-primary py-2 px-5 text-xs font-semibold"
                  >
                    Execute Statement
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}
        </div>
      )}

      {/* Stage 5: Revealing Results */}
      {hasResult && !isLoading && currentStage === 'revealing-results' && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="space-y-5 pt-3"
        >
          <div className="text-[11px] font-semibold text-text-tertiary uppercase tracking-wider select-none">
            Query Execution Results
          </div>
          
          <ResultsTable
            columns={entry.result.columns}
            rows={entry.result.rows}
            truncated={entry.result.truncated}
            rowCount={entry.result.row_count}
            executionTime={entry.result.execution_time_ms}
            hoveredColumn={hoveredColumn}
            onHoverColumn={setHoveredColumn}
            hoveredRowIndex={hoveredRowIndex}
            onHoverRowIndex={setHoveredRowIndex}
          />
          
          <ResultsChart
            columns={entry.result.columns}
            rows={entry.result.rows}
            hoveredRowIndex={hoveredRowIndex}
            onHoverRowIndex={setHoveredRowIndex}
          />

          <FollowUpSuggestions
            question={entry.question || entry.sql}
            sql={entry.sql}
            onSelect={onSelectQuery}
          />
        </motion.div>
      )}
    </div>
  );
}
