/**
 * QueryTalk — Core Application Shell.
 * Integrates layout, sidebar browser, chat workspace, modal views, shortcut keys, and ambient environment.
 */
import { useState, useCallback, useEffect } from 'react';
import { Database, Unplug, PanelLeftClose, PanelLeftOpen, Terminal, Sparkles, Command } from 'lucide-react';
import Sidebar from './components/Sidebar';
import ChatPanel from './components/ChatPanel';
import StatusIndicator from './components/StatusIndicator';
import SettingsModal from './components/SettingsModal';
import ConnectionModal from './components/ConnectionModal';
import CommandPalette from './components/CommandPalette';
import AtmosphericBackground from './components/AtmosphericBackground';
import ThemeToggle from './components/ThemeToggle';
import useLocalStorage from './hooks/useLocalStorage';
import { processQuery, executeQuery, disconnectDatabase, getLLMSettings } from './api/client';

export default function App() {
  // ── State ─────────────────────────────────────────────────────────
  const [schema, setSchema] = useState(null);
  const [queries, setQueries] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [schemaCollapsed, setSchemaCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [activeModel, setActiveModel] = useState('qwen2.5:7b');

  // Persistent storage hooks
  const [savedQueries, setSavedQueries] = useLocalStorage('qt-saved-queries', []);
  const [queryHistory, setQueryHistory] = useLocalStorage('qt-query-history', []);

  const isConnected = !!schema;

  // Fetch active LLM settings to display in the header
  const fetchLLMSettings = useCallback(async () => {
    try {
      const { data } = await getLLMSettings();
      if (data && data.model) {
        setActiveModel(data.model);
      }
    } catch { /* fallback to default */ }
  }, []);

  useEffect(() => {
    fetchLLMSettings();
  }, [fetchLLMSettings, settingsOpen]); // Refetch when settings modal is closed/saved

  // ── Global Keyboard Shortcuts ─────────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Cmd/Ctrl + K -> Toggle Command Palette
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ── Handlers ──────────────────────────────────────────────────────
  const handleConnected = useCallback((schemaData) => {
    setSchema(schemaData);
    setQueries([]);
  }, []);

  const handleDisconnect = useCallback(async () => {
    try {
      await disconnectDatabase();
    } catch { /* ignore */ }
    setSchema(null);
    setQueries([]);
  }, []);

  const handleSubmitQuestion = useCallback(async (question) => {
    setIsGenerating(true);
    try {
      const { data } = await processQuery(question);
      setQueries((prev) => [...prev, data]);
      
      // Save query execution into local query history logs
      setQueryHistory((prev) => {
        const item = { question, sql: data.sql, timestamp: Date.now() };
        const filtered = prev.filter((q) => q.question !== question);
        return [item, ...filtered].slice(0, 20); // Keep top 20 queries
      });
    } catch (err) {
      const entry = {
        id: `q-${Date.now()}`,
        question,
        explanation: '',
        sql: '',
        result: null,
        error: err.response?.data?.detail || 'Failed to process question. Check your server or settings.',
      };
      setQueries((prev) => [...prev, entry]);
    } finally {
      setIsGenerating(false);
    }
  }, [setQueryHistory]);

  const handleExecute = useCallback(async (sql, question) => {
    setIsExecuting(true);
    try {
      const { data } = await executeQuery(sql, true, question);
      setQueries((prev) =>
        prev.map((q) =>
          q.question === question || (q.sql === sql && !q.result)
            ? { ...q, ...data, error: null }
            : q
        )
      );
    } catch (err) {
      setQueries((prev) =>
        prev.map((q) =>
          q.sql === sql && !q.result
            ? { ...q, error: err.response?.data?.detail || 'Execution failed' }
            : q
        )
      );
    } finally {
      setIsExecuting(false);
    }
  }, []);

  const handleClearHistory = useCallback(() => {
    setQueries([]);
  }, []);

  const handleClearHistoryTimeline = useCallback(() => {
    setQueryHistory([]);
  }, [setQueryHistory]);

  const handleSaveQuery = useCallback(({ question, sql }) => {
    setSavedQueries((prev) => {
      const exists = prev.some((q) => q.question === question);
      if (exists) return prev;
      return [...prev, { question, sql, timestamp: Date.now() }];
    });
  }, [setSavedQueries]);

  const handleDeleteSavedQuery = useCallback((question) => {
    setSavedQueries((prev) => prev.filter((q) => q.question !== question));
  }, [setSavedQueries]);

  // List of command palette commands
  const commandPaletteActions = [
    { id: 'connect', label: 'Connect Database', icon: Database, action: () => { setConnectionOpen(true); } },
    ...(isConnected ? [{ id: 'disconnect', label: 'Disconnect Database', icon: Unplug, action: handleDisconnect }] : []),
    { id: 'settings', label: 'Open LLM Settings', icon: Terminal, action: () => { setSettingsOpen(true); } },
    { id: 'clear-queries', label: 'Clear Active Chats', icon: Unplug, action: handleClearHistory },
  ];

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden relative select-none bg-bg-base">
      {/* Dynamic atmospheric background canvas, contours and mesh grids */}
      <AtmosphericBackground showContours={queries.length === 0} />

      {/* Top Header Navigation Bar */}
      <header className="flex items-center justify-between px-5 h-[52px] border-b border-border-subtle shrink-0 z-10"
              style={{ backgroundColor: 'var(--qt-bg-surface)' }}>
        <div className="flex items-center gap-3">
          

          {/* Core Branding wordmark */}
          <div className="flex items-center gap-2.5">
            <span className="text-brand text-text-primary">QueryTalk</span>
            {isConnected && (
              <span className="text-[0.6875rem] font-mono text-accent bg-accent-muted border border-accent/15 px-2 py-0.5 rounded-md">
                {schema.database_name || 'ecommerce.db'}
              </span>
            )}
            <span className="text-[0.6875rem] text-text-tertiary font-mono hidden md:inline">
              model: {activeModel}
            </span>
          </div>
        </div>

        {/* Header Right Action Area */}
        <div className="flex items-center gap-2">
          {/* Command Palette shortcut button */}
          <button 
            onClick={() => setCommandPaletteOpen(true)}
            className="btn-ghost flex items-center gap-2 text-caption text-text-ghost hover:text-text-tertiary select-none"
            title="Search commands (⌘K)"
          >
            <Command size={12} />
            <span>Search</span>
            <span className="kbd">⌘K</span>
          </button>

          <div className="h-4 w-px bg-border-subtle mx-1" />

          {/* Theme toggler */}
          <ThemeToggle />

          {/* Status Indicator indicator */}
          <StatusIndicator onSettingsClick={() => setSettingsOpen(true)} />

          {isConnected ? (
            <button
              onClick={handleDisconnect}
              className="btn-ghost text-text-tertiary hover:!text-error cursor-pointer"
            >
              <Unplug size={13} />
              <span>Disconnect</span>
            </button>
          ) : (
            <button
              onClick={() => setConnectionOpen(true)}
              className="btn-primary"
            >
              <Database size={13} />
              <span>Connect Database</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Container Workspace */}
      <div className="flex flex-1 overflow-hidden z-10">
        {/* Workspace Sidebar Browser */}
        <Sidebar
          schema={schema}
          isCollapsed={schemaCollapsed}
          onToggle={() => setSchemaCollapsed(!schemaCollapsed)}
          savedQueries={savedQueries}
          onDeleteSavedQuery={handleDeleteSavedQuery}
          history={queryHistory}
          onSelectQuery={handleSubmitQuestion}
          onClearHistory={handleClearHistoryTimeline}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenConnect={() => setConnectionOpen(true)}
        />

        {/* Workspace Chat Area Panel */}
        <div className="flex-1 min-w-0">
          <ChatPanel
            queries={queries}
            onSubmit={handleSubmitQuestion}
            onExecute={handleExecute}
            isGenerating={isGenerating}
            isExecuting={isExecuting}
            onClearHistory={handleClearHistory}
            isConnected={isConnected}
            onSaveQuery={handleSaveQuery}
            savedQueries={savedQueries}
            onSelectQuery={handleSubmitQuestion}
          />
        </div>
      </div>

      {/* ── Modals & Popover Screens ─────────────────────────────────── */}
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ConnectionModal
        isOpen={connectionOpen}
        onClose={() => setConnectionOpen(false)}
        onConnected={handleConnected}
      />
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        actions={commandPaletteActions}
        savedQueries={savedQueries}
        onRunQuery={handleSubmitQuestion}
      />
    </div>
  );
}
