/**
 * ThemeToggle — Animated sun/moon toggle with smooth Framer Motion transition.
 */
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      className="btn-ghost p-2 relative overflow-hidden"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label="Toggle theme"
    >
      <motion.div
        key={theme}
        initial={{ y: -16, opacity: 0, rotate: -30 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        exit={{ y: 16, opacity: 0, rotate: 30 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        {isDark ? <Moon size={15} /> : <Sun size={15} />}
      </motion.div>
    </button>
  );
}
