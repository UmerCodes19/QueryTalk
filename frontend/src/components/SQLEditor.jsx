/**
 * SQLEditor — IDE-style SQL editor using CodeMirror.
 * File tab toolbar, copy, download, and integrated metadata.
 * Displays focus indicators for hovered columns.
 */
import { useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { Copy, Check, Pencil, RotateCcw, Download } from 'lucide-react';
import ExecutionMetadata from './ExecutionMetadata';
import { useTheme } from '../context/ThemeContext';

export default function SQLEditor({ value, onChange, readOnly = false, onRun, executionMeta, hoveredColumn }) {
  const { theme } = useTheme();
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editedValue, setEditedValue] = useState(value);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editing ? editedValue : value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDownload = () => {
    const blob = new Blob([value], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'query.sql';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEdit = () => { setEditedValue(value); setEditing(true); };
  const handleRevert = () => { setEditedValue(value); setEditing(false); };
  const handleSave = () => { if (onChange) onChange(editedValue); setEditing(false); };

  return (
    <div className="rounded-xl border border-border overflow-hidden bg-bg-surface">
      {/* Editor Header Tab Bar */}
      <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-border-subtle select-none"
           style={{ backgroundColor: 'var(--qt-bg-base)' }}>
        <div className="flex items-center gap-3">
          <span className="text-lbl text-text-secondary">query.sql</span>
          {hoveredColumn && (
            <span className="text-[0.6875rem] font-mono text-accent bg-accent-muted border border-accent/15 px-1.5 py-0.2 rounded-md animate-pulse">
              column focus: {hoveredColumn}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {!editing && !readOnly && (
            <button onClick={handleEdit} className="btn-ghost text-[0.725rem] py-0.5 px-2">
              <Pencil size={11} />
              <span>Edit</span>
            </button>
          )}
          {editing && (
            <div className="flex items-center gap-1">
              <button onClick={handleRevert} className="btn-ghost text-[0.725rem] py-0.5 px-2">
                <RotateCcw size={11} />
                <span>Cancel</span>
              </button>
              <button onClick={handleSave}
                className="btn-ghost text-[0.725rem] py-0.5 px-2 !text-accent hover:!text-accent-hover font-semibold">
                Apply
              </button>
            </div>
          )}
          <div className="h-3 w-px bg-border-subtle mx-1" />
          <button onClick={handleDownload} className="btn-ghost text-[0.725rem] py-0.5 px-2" title="Download SQL script">
            <Download size={11} />
            <span>.sql</span>
          </button>
          <button onClick={handleCopy} className="btn-ghost text-[0.725rem] py-0.5 px-2" title="Copy SQL">
            {copied ? (
              <><Check size={11} className="text-success" /><span className="text-success">Copied</span></>
            ) : (
              <><Copy size={11} /><span>Copy</span></>
            )}
          </button>
        </div>
      </div>

      {/* CodeMirror Workspace Editor */}
      <div className="overflow-hidden p-2 bg-bg-surface">
        <CodeMirror
          value={editing ? editedValue : value}
          onChange={(val) => editing && setEditedValue(val)}
          extensions={[sql()]}
          readOnly={!editing}
          basicSetup={{
            lineNumbers: true,
            foldGutter: false,
            highlightActiveLine: editing,
            highlightSelectionMatches: true,
          }}
          theme={theme === 'dark' ? 'dark' : 'light'}
          minHeight="120px"
          maxHeight="320px"
        />
      </div>

      {/* Editor footer metadata - renders if present */}
      {executionMeta && (
        <div className="px-3.5 py-1.5 border-t border-border-subtle bg-bg-surface">
          {executionMeta}
        </div>
      )}
    </div>
  );
}
