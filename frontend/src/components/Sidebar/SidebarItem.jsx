import { motion } from 'framer-motion';

export default function SidebarItem({ 
  label, 
  icon: Icon, 
  active = false, 
  onClick, 
  badge,
  action,
  className = '',
  accent = 'primary'
}) {
  const accentBorderColors = {
    primary: 'bg-accent-primary',
    ai: 'bg-accent-ai',
    data: 'bg-accent-data'
  };

  const accentTextColors = {
    primary: 'text-accent-primary',
    ai: 'text-accent-ai',
    data: 'text-accent-data'
  };

  const borderClass = accentBorderColors[accent] || accentBorderColors.primary;
  const textClass = accentTextColors[accent] || accentTextColors.primary;

  return (
    <div className="relative group/item my-0.5">
      {/* Active Indicator Bar (Animated Width/Position) */}
      {active && (
        <motion.div
          layoutId="activeSidebarBar"
          className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r ${borderClass}`}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        />
      )}

      <button
        onClick={onClick}
        className={`w-full flex items-center gap-3 px-3.5 py-2 text-[13px] text-left
                   rounded-lg transition-all duration-200 cursor-pointer select-none
                   ${
                     active 
                       ? 'bg-bg-hover text-text-primary font-semibold shadow-sm' 
                       : 'text-text-secondary hover:text-text-primary hover:bg-bg-hover/50'
                   } ${className}`}
      >
        {Icon && (
          <Icon 
            size={13} 
            className={`shrink-0 transition-all duration-200 group-hover/item:scale-105 ${
              active ? textClass : 'text-text-ghost group-hover/item:text-text-tertiary'
            }`} 
          />
        )}
        <span className="truncate flex-1 leading-none font-sans">{label}</span>
        
        {badge && (
          <span className="text-[10px] text-text-secondary font-mono bg-bg-base border border-border px-1.5 py-0.5 rounded-md leading-none">
            {badge}
          </span>
        )}

        {action && (
          <div className="opacity-0 group-hover/item:opacity-100 transition-opacity pl-1">
            {action}
          </div>
        )}
      </button>
    </div>
  );
}
