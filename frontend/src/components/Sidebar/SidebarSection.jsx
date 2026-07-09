import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

export default function SidebarSection({ 
  title, 
  children, 
  defaultExpanded = true,
  action,
  icon: Icon,
  accent = 'primary'
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  // Determine colors based on design concepts
  const accentColors = {
    primary: 'text-accent-primary bg-accent-primary-subtle/50 border-accent-primary/10',
    ai: 'text-accent-ai bg-accent-ai-muted/10 border-accent-ai/10',
    data: 'text-accent-data bg-accent-data-muted/10 border-accent-data/10'
  };

  const borderFocusColors = {
    primary: 'border-accent-primary',
    ai: 'border-accent-ai',
    data: 'border-accent-data'
  };

  const accentColorClass = accentColors[accent] || accentColors.primary;
  const borderFocusColorClass = borderFocusColors[accent] || borderFocusColors.primary;

  return (
    <div className="space-y-1 select-none">
      {/* Section Header */}
      <div className="flex items-center justify-between group/sec px-1.5 py-1">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-2 text-eyebrow text-text-tertiary hover:text-text-primary cursor-pointer text-left font-bold"
        >
          <ChevronRight
            size={11}
            className={`text-text-ghost transition-transform duration-200 ${
              expanded ? 'rotate-90 text-accent-primary' : ''
            }`}
          />
          {Icon && (
            <div className={`p-1.5 rounded-lg border shrink-0 ${accentColorClass} flex items-center justify-center transition-all duration-200`}>
              <Icon size={12} />
            </div>
          )}
          <span className="font-mono tracking-wider text-[10px]">{title}</span>
        </button>
        
        {action && (
          <div className="opacity-0 group-hover/sec:opacity-100 transition-opacity">
            {action}
          </div>
        )}
      </div>

      {/* Section Content */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.34, 1.56, 0.64, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-1 pb-3 pl-3 border-l border-dashed border-border/50 ml-3">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
