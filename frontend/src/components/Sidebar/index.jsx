/**
 * Sidebar Browser Index Component.
 * Composes section folders: Workspace, Current Thread, Database, Relationships, Recent.
 * Hoists hoveredTable state for visual coordination.
 */
import { useState } from 'react';
import { motion } from 'framer-motion';
import SidebarSection from './SidebarSection';
import SidebarItem from './SidebarItem';
import WorkspaceTree from './WorkspaceTree';
import SchemaGraph from './SchemaGraph';
import QueryHistory from '../QueryHistory';
import {
  IconCanvas, IconBookmark, IconDatabase, IconNodes, IconClock,
  IconTune, IconPlus, BrandMark, ToggleHandle,
} from './icons';

const RAIL_WIDTH = 56;
const FULL_WIDTH = 280;

export default function Sidebar({
  schema,
  isCollapsed,
  onToggle,
  savedQueries = [],
  onDeleteSavedQuery,
  history = [],
  onSelectQuery,
  onClearHistory,
  onOpenSettings,
  onOpenConnect
}) {
  const isConnected = !!schema && schema.tables && schema.tables.length > 0;
  const [activeThreadId, setActiveThreadId] = useState('main');
  const [hoveredTable, setHoveredTable] = useState(null);

  return (
    <motion.div
      initial={false}
      animate={{ width: isCollapsed ? RAIL_WIDTH : FULL_WIDTH }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative h-full shrink-0 border-r border-border flex flex-col select-none sidebar-shell"
      style={{ backgroundColor: 'var(--qt-bg-surface)', zIndex: 10 }}
    >
      {/* Docked collapse/expand handle — always visible, any state */}
      <button
        onClick={onToggle}
        title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="sidebar-toggle-handle"
      >
        <ToggleHandle collapsed={isCollapsed} width={11} height={11} />
      </button>

    

      {isCollapsed ? (
        /* ── Collapsed rail: icon-only, click any icon to expand ──── */
        <div className="flex-1 flex flex-col items-center gap-1.5 py-4">
          <button onClick={onToggle} title="Interactive Canvas" className="rail-icon-btn text-accent-primary">
            <IconCanvas width={15} height={15} />
          </button>
          <button onClick={onToggle} title="Database" className="rail-icon-btn text-accent-data">
            <IconDatabase width={15} height={15} />
          </button>
          <button onClick={onToggle} title="Recent Logs" className="rail-icon-btn text-accent-ai">
            <IconClock width={15} height={15} />
          </button>
          <div className="flex-1" />
          {isConnected && (
            <span className="relative flex h-2 w-2 mb-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success" />
            </span>
          )}
        </div>
      ) : (
        <>
          {/* ── Top Scrollable Sections ────────────────────────────── */}
          <div className="flex-1 px-3 py-4 space-y-6 overflow-y-auto">

            <SidebarSection
              title="Workspace"
              defaultExpanded={true}
              accent="primary"
              icon={IconCanvas}
              action={
                <button
                  onClick={onOpenConnect}
                  className="text-text-ghost hover:text-accent-primary cursor-pointer p-0.5"
                  title="New connection"
                >
                  <IconPlus width={12} height={12} />
                </button>
              }
            >
              <div className="space-y-0.5">
                <SidebarItem
                  label="Interactive Canvas"
                  icon={IconCanvas}
                  active={activeThreadId === 'main'}
                  onClick={() => setActiveThreadId('main')}
                  badge={history.length > 0 ? String(history.length) : null}
                  accent="primary"
                />
              </div>
            </SidebarSection>

            <SidebarSection title="Discoveries" defaultExpanded={false} accent="ai" icon={IconBookmark}>
              {savedQueries.length === 0 ? (
                <div className="px-3 py-4 text-center text-caption text-text-ghost">
                  No pinned insights yet.<br />Click bookmark icon to save.
                </div>
              ) : (
                <div className="space-y-0.5">
                  {savedQueries.map((sq, i) => (
                    <SidebarItem
                      key={i}
                      label={sq.question}
                      icon={IconBookmark}
                      accent="ai"
                      onClick={() => onSelectQuery(sq.question)}
                      action={
                        <button
                          onClick={(e) => { e.stopPropagation(); onDeleteSavedQuery(sq.question); }}
                          className="text-text-ghost hover:text-error transition-colors p-0.5 cursor-pointer"
                          title="Remove bookmark"
                        >
                          <span className="text-[0.625rem] font-bold">×</span>
                        </button>
                      }
                    />
                  ))}
                </div>
              )}
            </SidebarSection>

            <SidebarSection title="Database" defaultExpanded={true} accent="data" icon={IconDatabase}>
              {isConnected ? (
                <div className="space-y-2 px-1">
                  <div className="group/dbcard relative overflow-hidden flex items-center gap-3 p-3 rounded-xl bg-bg-base/75 border border-border/80 hover:border-accent-primary/20 hover:shadow-sm transition-all duration-300">
                    <div className="p-2 rounded-lg bg-accent-primary/5 text-accent-primary border border-accent-primary/10 transition-colors group-hover/dbcard:bg-accent-primary/10">
                      <IconDatabase width={15} height={15} />
                    </div>
                    <div className="truncate flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                        </span>
                        <p className="text-[13px] font-mono font-semibold text-text-primary truncate leading-none">
                          {schema.database_name || 'ecommerce.db'}
                        </p>
                      </div>
                      <span className="text-[9.5px] text-text-tertiary font-mono uppercase tracking-wider block mt-1.5 leading-none">
                        {schema.database_type || 'SQL'} · {schema.tables.length} tables
                      </span>
                    </div>
                  </div>

                  <WorkspaceTree tables={schema.tables} hoveredTable={hoveredTable} onHoverTable={setHoveredTable} />
                </div>
              ) : (
                <div className="px-3 py-4 text-center text-caption text-text-ghost">
                  No database connected.<br />
                  <button onClick={onOpenConnect} className="text-accent-primary hover:underline cursor-pointer font-medium mt-1 inline-block">
                    Connect source
                  </button>
                </div>
              )}
            </SidebarSection>

            {isConnected && (
              <SidebarSection title="Relationships" defaultExpanded={false} accent="data" icon={IconNodes}>
                <div className="px-1">
                  <SchemaGraph tables={schema.tables} hoveredTable={hoveredTable} onHoverTable={setHoveredTable} />
                </div>
              </SidebarSection>
            )}

            <SidebarSection title="Recent Logs" defaultExpanded={false} accent="ai" icon={IconClock}>
              <div className="px-1">
                <QueryHistory history={history} onSelectQuery={onSelectQuery} onClear={onClearHistory} />
              </div>
            </SidebarSection>

          </div>

          <div className="p-3 border-t border-border bg-bg-surface shrink-0 z-10">
            <button
              onClick={onOpenSettings}
              className="btn-ghost w-full justify-center text-text-tertiary hover:text-text-secondary py-1.5"
            >
              <IconTune width={13} height={13} />
              <span className="text-body-sm font-semibold">Preferences</span>
            </button>
          </div>
        </>
      )}
    </motion.div>
  );
}