/**
 * CommandPalette — ⌘K command palette with fuzzy search.
 * Arrow key navigation, Enter to execute, Escape to close.
 */
import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Database, Trash2, Settings, Sun, Moon, Unplug, Zap, History } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function CommandPalette({ isOpen, onClose, actions = [], savedQueries = [], onRunQuery }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const { theme, toggleTheme } = useTheme();

  // Build command list
  const commands = useMemo(() => {
    const cmds = [
      ...actions,
      { id: 'theme', label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode', icon: theme === 'dark' ? Sun : Moon, action: () => { toggleTheme(); onClose(); } },
    ];

    // Add saved queries
    savedQueries.forEach((sq, i) => {
      cmds.push({
        id: `saved-${i}`,
        label: sq.question,
        icon: History,
        group: 'Saved Queries',
        action: () => { onRunQuery?.(sq.question); onClose(); },
      });
    });

    return cmds;
  }, [actions, savedQueries, theme, toggleTheme, onClose, onRunQuery]);

  // Filter by query
  const filtered = useMemo(() => {
    if (!query.trim()) return commands;
    const q = query.toLowerCase();
    return commands.filter((c) => c.label.toLowerCase().includes(q));
  }, [commands, query]);

  // Reset selection when filter changes
  useEffect(() => { setSelectedIndex(0); }, [filtered]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action?.();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, filtered, selectedIndex, onClose]);

  if (!isOpen) return null;

  // Group commands
  const groups = {};
  filtered.forEach((c) => {
    const g = c.group || 'Actions';
    if (!groups[g]) groups[g] = [];
    groups[g].push(c);
  });

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh] bg-black/50 backdrop-blur-[2px]"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.15 }}
          className="w-full max-w-lg rounded-2xl border border-border overflow-hidden"
          style={{ backgroundColor: 'var(--qt-bg-elevated)' }}
        >
          {/* Search input */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle">
            <Search size={16} className="text-text-ghost shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search commands…"
              className="flex-1 bg-transparent text-text-primary text-[0.875rem] outline-none placeholder:text-text-ghost"
            />
            <span className="kbd">ESC</span>
          </div>

          {/* Results */}
          <div className="max-h-[300px] overflow-y-auto py-2">
            {Object.entries(groups).map(([groupName, items]) => {
              let globalIdx = 0;
              return (
                <div key={groupName}>
                  <div className="px-4 py-1">
                    <span className="text-overline">{groupName}</span>
                  </div>
                  {items.map((cmd) => {
                    const idx = filtered.indexOf(cmd);
                    const Icon = cmd.icon;
                    return (
                      <button
                        key={cmd.id}
                        onClick={() => cmd.action?.()}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-body cursor-pointer transition-all duration-150 ${
                          idx === selectedIndex
                            ? 'bg-accent-primary-muted/20 text-text-primary font-semibold border-l-2 border-accent-primary'
                            : 'text-text-secondary hover:bg-bg-hover border-l-2 border-transparent'
                        }`}
                        style={{ paddingLeft: idx === selectedIndex ? '14px' : '16px' }}
                      >
                        {Icon && <Icon size={14} className={idx === selectedIndex ? 'text-accent-primary' : 'text-text-ghost'} />}
                        <span className="truncate flex-1">{cmd.label}</span>
                        {cmd.shortcut && <span className="kbd">{cmd.shortcut}</span>}
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="px-4 py-8 text-center text-caption text-text-ghost">
                No commands found
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
