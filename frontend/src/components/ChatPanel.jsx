/**
 * ChatPanel — Central conversational workspace.
 * Guided welcome states with custom animated vector illustrations, and text prompt input.
 */
import { useState, useRef, useEffect } from 'react';
import { Send, Loader2, Trash2, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ThreadTimeline from './ThreadTimeline';
import ThinkingIndicator from './ThinkingIndicator';
import CommandStrip from './CommandStrip';

export default function ChatPanel({ 
  queries, 
  onSubmit, 
  onExecute, 
  isGenerating, 
  isExecuting, 
  onClearHistory,
  isConnected,
  onSaveQuery,
  savedQueries = [],
  onSelectQuery
}) {
  const [input, setInput] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [lastQuery, setLastQuery] = useState('');
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll on new queries or during generation
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [queries, isGenerating]);

  // Dynamic textarea height adjustment
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [input]);

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!input.trim() || isGenerating || !isConnected) return;
    setLastQuery(input.trim());
    onSubmit(input.trim());
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const sampleQuestions = [
    "Show me the top 5 customers by total spending",
    "What are the most popular product categories?",
    "How many orders were placed each month?",
    "Which products are running low on stock?",
    "Show me customer revenue grouped by country",
  ];

  return (
    <div className="flex flex-col h-full bg-transparent relative select-none">
      
      {/* Workspace Header Panel */}
      {queries.length > 0 && (
        <div className="flex items-center justify-between h-[44px] px-6 border-b border-border-subtle shrink-0 z-10"
             style={{ backgroundColor: 'var(--qt-bg-surface)' }}>
          <div className="flex items-center gap-2">
            <span className="text-caption text-text-tertiary">
              {queries.length} active notebook thread{queries.length === 1 ? '' : 's'}
            </span>
          </div>
          <button
            onClick={onClearHistory}
            className="text-[0.725rem] text-text-ghost hover:text-text-secondary flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Trash2 size={12} />
            <span>Clear Threads</span>
          </button>
        </div>
      )}

      {/* Main scrolling workspace area (transparent to show contours/dust) */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto z-10 bg-transparent">
        
        {/* Welcome Empty State */}
        {queries.length === 0 && !isGenerating && (
          <div className="flex flex-col items-center justify-center min-h-full py-6 px-6 text-center bg-transparent">
            <div className="max-w-xl w-full space-y-4">
              
              {/* Scrolling marquee SQL commands strip */}
              <CommandStrip />

              <div className="space-y-2">
                <h2 className="text-display tracking-tight text-text-primary text-[28px] md:text-[36px]">
                  Query your database
                </h2>
                <p className="text-body text-text-secondary max-w-md mx-auto text-sm">
                  Translate plain English questions into verified SQL scripts, tables, and data diagrams.
                </p>
              </div>

              {/* Sample suggestions */}
              {isConnected ? (
                <div className="space-y-2.5 max-w-2xl mx-auto pt-3 text-left">
                  <span className="text-eyebrow block text-center mb-1">Suggested questions</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {sampleQuestions.slice(0, 4).map((q, i) => (
                      <button
                        key={i}
                        onClick={() => { setInput(q); textareaRef.current?.focus(); }}
                        className="w-full text-left px-4 py-3 text-body text-text-secondary
                                 hover:text-text-primary bg-bg-surface border border-border
                                 hover:border-accent-primary hover:bg-bg-hover hover:-translate-y-0.5 hover:shadow-md
                                 rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-between group"
                      >
                        <span className="truncate pr-3 font-medium text-xs">{q}</span>
                        <ArrowRight size={13} className="opacity-0 group-hover:opacity-100 text-accent-primary transition-all transform group-hover:translate-x-1 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="max-w-md mx-auto p-5 rounded-xl border border-border bg-bg-surface text-body text-text-secondary">
                  Connect database to begin.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Exploration timelines */}
        <div className="max-w-3xl mx-auto w-full px-6 py-8 space-y-12 bg-transparent">
          <ThreadTimeline
            queries={queries}
            onExecute={onExecute}
            isExecuting={isExecuting}
            onSaveQuery={onSaveQuery}
            onSelectQuery={onSelectQuery}
          />

          {/* Real-time progression loader */}
          {isGenerating && <ThinkingIndicator query={lastQuery} />}
        </div>
      </div>

      {/* Input container */}
      <div className="px-6 pb-6 pt-2 shrink-0 z-10 bg-transparent">
        <div className="max-w-3xl mx-auto w-full">
          <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="relative flex flex-col">
           <div className="relative rounded-2xl border border-border bg-bg-surface transition-all p-1 overflow-hidden">
  <div
    className={`absolute inset-0 flowing-glow-border pointer-events-none transition-opacity duration-500 ease-in-out ${
      isFocused ? 'opacity-100' : 'opacity-0'
    }`}
  />
  <div className="absolute inset-[1.5px] bg-bg-surface rounded-[14px] z-[1]" />

  {/* Input contents */}
  <div className="relative z-10">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  placeholder={isConnected ? "Ask a database question..." : "Connect a database to ask questions..."}
                  disabled={!isConnected || isGenerating}
                  className="w-full bg-transparent border-0 outline-none resize-none py-3 px-4 text-[0.875rem] text-text-primary placeholder:text-text-ghost max-h-[180px] min-h-[44px]"
                />
                
                <div className="flex items-center justify-between px-3 pb-2 pt-1 border-t border-border-subtle mt-1">
                  <span className="text-[0.625rem] text-text-ghost font-mono">
                    {isConnected ? 'Press ⌘↵ to execute' : 'Not connected'}
                  </span>
                  
                  <button
                    type="submit"
                    disabled={!input.trim() || isGenerating || !isConnected}
                    className="p-1.5 rounded-lg text-accent-primary bg-accent-primary-muted/20 hover:bg-accent-primary hover:text-white
                             disabled:bg-transparent disabled:text-text-ghost disabled:opacity-30
                             transition-all duration-200 cursor-pointer"
                  >
                    {isGenerating ? (
                      <Loader2 size={15} className="animate-spin text-accent-ai" />
                    ) : (
                      <Send size={15} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
