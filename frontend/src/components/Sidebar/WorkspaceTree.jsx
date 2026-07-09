import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Table2, Key, Link2, Hash } from 'lucide-react';

export default function WorkspaceTree({ tables = [], hoveredTable, onHoverTable }) {
  if (tables.length === 0) {
    return (
      <div className="px-3 py-4 text-center text-caption text-text-ghost">
        No schema columns found
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {tables.map((table) => (
        <TableTreeNode 
          key={table.name} 
          table={table} 
          tables={tables}
          hoveredTable={hoveredTable}
          onHover={onHoverTable}
        />
      ))}
    </div>
  );
}

function TableTreeNode({ table, tables, hoveredTable, onHover }) {
  const [expanded, setExpanded] = useState(false);

  const isHighlighted = hoveredTable === table.name;

  // Relation test: Check if this table refers to hoveredTable OR if hoveredTable refers to this table
  const isRelated = hoveredTable && hoveredTable !== table.name && (
    table.foreign_keys?.some((fk) => fk.referred_table === hoveredTable) ||
    tables.find((t) => t.name === hoveredTable)?.foreign_keys?.some((fk) => fk.referred_table === table.name)
  );

  return (
    <div 
      data-table-node={table.name}
      onMouseEnter={() => onHover?.(table.name)}
      onMouseLeave={() => onHover?.(null)}
      className="transition-all duration-200"
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className={`w-full flex items-center gap-2 px-3 py-2 text-[13px] text-left
                   hover:bg-bg-hover rounded-lg transition-all duration-200 cursor-pointer group ${
                     expanded || isHighlighted
                       ? 'bg-bg-elevated text-text-primary font-semibold' 
                       : isRelated
                         ? 'bg-accent-primary-muted/20 text-accent-primary font-medium'
                         : 'text-text-secondary'
                   }`}
        style={{
          borderLeft: isHighlighted 
            ? '3px solid var(--qt-accent-primary)' 
            : isRelated
              ? '3px dashed var(--qt-accent-primary)'
              : '3px solid transparent',
          paddingLeft: '12px'
        }}
      >
        <ChevronRight
          size={12}
          className={`text-text-ghost transition-transform duration-200 shrink-0 ${
            expanded ? 'rotate-90 text-accent-primary' : ''
          }`}
        />
        <Table2 size={13} className={`shrink-0 ${
          expanded || isHighlighted 
            ? 'text-accent-primary' 
            : isRelated
              ? 'text-accent-primary/80'
              : 'text-text-ghost group-hover:text-text-tertiary'
        }`} />
        <span className="truncate flex-1 font-mono">{table.name}</span>
        {table.row_count !== null && table.row_count !== undefined && (
          <span className="text-[10px] text-text-secondary font-mono bg-bg-base border border-border px-1.5 py-0.5 rounded">
            {table.row_count.toLocaleString()}
          </span>
        )}
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.34, 1.56, 0.64, 1] }}
            className="overflow-hidden"
          >
            <div className="ml-[18px] pl-3 border-l border-dashed border-accent-primary-muted/40 space-y-1 py-1">
              {table.columns.map((col) => (
                <div
                  key={col.name}
                  className="flex items-center gap-2 px-2 py-[3px] text-[11px] text-text-tertiary
                             hover:text-text-secondary transition-all duration-200 rounded-md hover:bg-bg-hover/40"
                >
                  {col.primary_key ? (
                    <Key size={11} className="text-warning shrink-0" title="Primary Key" />
                  ) : (
                    <Hash size={11} className="text-text-ghost shrink-0" />
                  )}
                  <span className="truncate font-mono">{col.name}</span>
                  <span className="ml-auto text-[9.5px] text-text-ghost font-mono lowercase">
                    {col.type.replace(/\(.*\)/, '')}
                  </span>
                </div>
              ))}
              
              {table.foreign_keys && table.foreign_keys.length > 0 && (
                <div className="pt-1.5 mt-1 border-t border-dashed border-border space-y-0.5">
                  {table.foreign_keys.map((fk, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-1.5 px-2 py-[2px] text-[10px] text-accent-primary/80 font-mono"
                    >
                      <Link2 size={10} className="shrink-0" />
                      <span className="truncate" title={`${fk.column} references ${fk.referred_table}.${fk.referred_column}`}>
                        {fk.column} → {fk.referred_table}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
