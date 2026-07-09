/**
 * ResultsTable — High-end workspace spreadsheet grid.
 * Sticky headers, filter inputs, CSV downloads, row animations, and integrated metadata.
 * Manages hover states for cells, rows, and headers.
 */
import { useState, useMemo } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Download, Search, X } from 'lucide-react';
import { motion } from 'framer-motion';
import ExecutionMetadata from './ExecutionMetadata';

export default function ResultsTable({ 
  columns, 
  rows, 
  truncated, 
  rowCount, 
  executionTime,
  hoveredColumn,
  onHoverColumn,
  hoveredRowIndex,
  onHoverRowIndex
}) {
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const pageSize = 20;

  const handleSort = (colIndex) => {
    if (sortCol === colIndex) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else { setSortCol(colIndex); setSortDir('asc'); }
    setPage(0);
  };

  // Row filtering search
  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.toLowerCase();
    return rows.filter((row) =>
      row.some((cell) => cell !== null && String(cell).toLowerCase().includes(q))
    );
  }, [rows, searchQuery]);

  // Column sorting
  const sortedRows = useMemo(() => {
    if (sortCol === null) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const va = a[sortCol], vb = b[sortCol];
      if (va === null || va === undefined) return 1;
      if (vb === null || vb === undefined) return -1;
      const numA = Number(va), numB = Number(vb);
      if (!isNaN(numA) && !isNaN(numB)) return sortDir === 'asc' ? numA - numB : numB - numA;
      return sortDir === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }, [filteredRows, sortCol, sortDir]);

  const totalPages = Math.ceil(sortedRows.length / pageSize);
  const pageRows = sortedRows.slice(page * pageSize, (page + 1) * pageSize);

  // CSV export
  const exportCSV = () => {
    const header = columns.join(',');
    const body = rows.map((row) =>
      row.map((cell) => {
        const s = cell === null ? '' : String(cell);
        return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(',')
    ).join('\n');
    const blob = new Blob([header + '\n' + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'query_results.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3.5 select-none">
      {/* Spreadsheet Toolbar Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-0.5 border-b border-border-subtle pb-2">
        <ExecutionMetadata
          executionTime={executionTime}
          rowCount={rowCount}
          dbType={truncated ? 'truncated' : ''}
        />

        <div className="flex items-center gap-2">
          {/* Quick Search */}
          <div className="relative flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }}
              placeholder="Search rows..."
              className="input !w-36 !py-1 !px-2.5 !text-[0.725rem] !rounded-md font-mono"
            />
            {searchQuery ? (
              <button onClick={() => setSearchQuery('')}
                className="absolute right-2 text-text-ghost hover:text-text-secondary cursor-pointer">
                <X size={11} />
              </button>
            ) : (
              <Search size={11} className="absolute right-2.5 text-text-ghost pointer-events-none" />
            )}
          </div>

          {/* Export action */}
          <button onClick={exportCSV} className="btn-ghost text-[0.725rem] py-1 px-2.5 font-mono" title="Export to CSV sheet">
            <Download size={11} />
            <span>CSV</span>
          </button>

          {/* Table Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1 border-l border-border-subtle pl-2">
              <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}
                className="btn-ghost text-[0.725rem] py-0.5 px-1.5 font-mono disabled:opacity-25">←</button>
              <span className="text-text-tertiary text-[0.725rem] font-mono">{page + 1}/{totalPages}</span>
              <button onClick={() => setPage(Math.min(totalPages - 1, page + 1))} disabled={page >= totalPages - 1}
                className="btn-ghost text-[0.725rem] py-0.5 px-1.5 font-mono disabled:opacity-25">→</button>
            </div>
          )}
        </div>
      </div>

      {/* Spreadsheet Grid Wrapper */}
      <div className="overflow-x-auto rounded-xl border border-border bg-bg-surface">
        <div className="max-h-[380px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10" style={{ backgroundColor: 'var(--qt-bg-elevated)' }}>
              <tr className="border-b border-border">
                {columns.map((col, i) => (
                  <th 
                    key={i} 
                    onClick={() => handleSort(i)}
                    onMouseEnter={() => onHoverColumn?.(col)}
                    onMouseLeave={() => onHoverColumn?.(null)}
                    className={`px-4 py-2.5 text-[0.75rem] font-medium cursor-pointer
                               hover:text-text-secondary hover:bg-bg-hover font-mono select-none whitespace-nowrap transition-colors ${
                                 hoveredColumn === col ? 'text-accent-data bg-bg-hover' : 'text-text-tertiary'
                               }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{col}</span>
                      {sortCol === i ? (
                        sortDir === 'asc' ? <ArrowUp size={11} className="text-accent-data" /> : <ArrowDown size={11} className="text-accent-data" />
                      ) : (
                        <ArrowUpDown size={11} className="opacity-20" />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-[0.8125rem] divide-y divide-border-subtle">
              {pageRows.map((row, ri) => {
                const globalRowIndex = page * pageSize + ri;
                const isRowHovered = hoveredRowIndex === globalRowIndex;
                
                return (
                  <motion.tr
                    key={ri}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: ri * 0.03 }}
                    onMouseEnter={() => onHoverRowIndex?.(globalRowIndex)}
                    onMouseLeave={() => onHoverRowIndex?.(null)}
                    className={`transition-colors ${
                      isRowHovered ? 'bg-accent-data-muted/30' : 'hover:bg-accent-data-muted/10'
                    }`}
                  >
                    {row.map((cell, ci) => {
                      const isColHovered = hoveredColumn === columns[ci];
                      return (
                        <td 
                           key={ci} 
                           className={`px-4 py-2.5 max-w-[280px] truncate transition-colors ${
                             isColHovered ? 'text-text-primary bg-accent-data-muted/10' : 'text-text-secondary'
                           }`}
                        >
                          {cell === null || cell === undefined ? (
                            <span className="text-text-ghost italic text-[0.725rem] bg-bg-base border border-border/40 px-1.5 py-0.5 rounded font-mono select-none">
                              null
                            </span>
                          ) : String(cell)}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })}
              {pageRows.length === 0 && (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-caption text-text-ghost">
                    No results found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
