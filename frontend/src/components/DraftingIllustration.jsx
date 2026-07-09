import { motion } from 'framer-motion';

export default function DraftingIllustration({ className = 'w-44 h-44' }) {
  const lineVariants = {
    hidden: { pathLength: 0, opacity: 0 },
    visible: { 
      pathLength: 1, 
      opacity: 0.25,
      transition: { duration: 2.2, ease: 'easeInOut' }
    }
  };

  const gridVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 0.12,
      transition: { duration: 1.5, ease: 'easeOut' }
    }
  };

  const pulseVariants = {
    animate: {
      scale: [1, 1.1, 1],
      opacity: [0.4, 0.8, 0.4],
      transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' }
    }
  };

  return (
    <div className={`relative mx-auto select-none pointer-events-none ${className}`}>
      <svg viewBox="0 0 200 200" width="100%" height="100%" className="overflow-visible">
        {/* Drafting Grid Lines */}
        <motion.g initial="hidden" animate="visible" variants={gridVariants}>
          <line x1="0" y1="100" x2="200" y2="100" stroke="var(--qt-accent-primary)" strokeWidth="0.5" strokeDasharray="3 3" />
          <line x1="100" y1="0" x2="100" y2="200" stroke="var(--qt-accent-primary)" strokeWidth="0.5" strokeDasharray="3 3" />
          <circle cx="100" cy="100" r="80" fill="none" stroke="var(--qt-accent-primary)" strokeWidth="0.5" strokeDasharray="4 4" />
        </motion.g>

        {/* Compass Angles and Drawing Marks */}
        <motion.path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="var(--qt-accent-primary)"
          strokeWidth="0.75"
          initial="hidden"
          animate="visible"
          variants={lineVariants}
        />
        
        <motion.path
          d="M 50 50 L 150 150 M 50 150 L 150 50"
          fill="none"
          stroke="var(--qt-accent-primary)"
          strokeWidth="0.5"
          initial="hidden"
          animate="visible"
          variants={lineVariants}
        />

        {/* Concentric Architectural Rings */}
        <motion.circle
          cx="100"
          cy="100"
          r="45"
          fill="none"
          stroke="var(--qt-accent-primary)"
          strokeWidth="1"
          initial="hidden"
          animate="visible"
          variants={lineVariants}
        />

        <motion.circle
          cx="100"
          cy="100"
          r="25"
          fill="none"
          stroke="var(--qt-accent-primary)"
          strokeWidth="1.25"
          initial="hidden"
          animate="visible"
          variants={lineVariants}
        />

        {/* Botanical greenhouse framing vectors */}
        <motion.path
          d="M 60 100 Q 100 40 140 100 M 75 100 Q 100 55 125 100 M 90 100 Q 100 70 110 100"
          fill="none"
          stroke="var(--qt-accent-primary)"
          strokeWidth="0.75"
          initial="hidden"
          animate="visible"
          variants={lineVariants}
        />

        {/* Pulsing Core Focus Nodes */}
        <motion.circle
          cx="100"
          cy="100"
          r="4"
          fill="var(--qt-accent-primary)"
          variants={pulseVariants}
          animate="animate"
        />

        <motion.circle
          cx="100"
          cy="45"
          r="3"
          fill="var(--qt-accent-primary)"
          variants={pulseVariants}
          animate="animate"
        />

        <motion.circle
          cx="55"
          cy="100"
          r="3"
          fill="var(--qt-accent-primary)"
          variants={pulseVariants}
          animate="animate"
        />

        <motion.circle
          cx="145"
          cy="100"
          r="3"
          fill="var(--qt-accent-primary)"
          variants={pulseVariants}
          animate="animate"
        />
      </svg>
    </div>
  );
}
