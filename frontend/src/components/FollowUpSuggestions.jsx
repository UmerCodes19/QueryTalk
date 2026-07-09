/**
 * FollowUpSuggestions — Contextual follow-up queries after a response.
 * Generates relevant suggestions based on the query's SQL/question.
 */
import { motion } from 'framer-motion';
import { ArrowRight, TrendingUp, Download, Search } from 'lucide-react';

function generateSuggestions(question, sql) {
  const suggestions = [];
  const q = (question || '').toLowerCase();
  const s = (sql || '').toLowerCase();

  if (s.includes('group by') || s.includes('count')) {
    suggestions.push({ text: 'Break this down by month', icon: TrendingUp });
  }
  if (s.includes('order by') || s.includes('top') || q.includes('top')) {
    suggestions.push({ text: 'Show the bottom performers instead', icon: Search });
  }
  if (s.includes('sum') || s.includes('total') || q.includes('revenue') || q.includes('spending')) {
    suggestions.push({ text: 'Compare this across time periods', icon: TrendingUp });
  }

  // Always offer export
  suggestions.push({ text: 'Export these results', icon: Download });

  // Generic drill-down
  if (suggestions.length < 3) {
    suggestions.unshift({ text: 'Drill into the top result', icon: Search });
  }

  return suggestions.slice(0, 3);
}

export default function FollowUpSuggestions({ question, sql, onSelect }) {
  const suggestions = generateSuggestions(question, sql);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.4 }}
      className="flex flex-wrap gap-2 pt-2"
    >
      {suggestions.map((s, i) => {
        const Icon = s.icon;
        return (
          <motion.button
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.2 }}
            onClick={() => onSelect(s.text)}
            className="flex items-center gap-2 px-4 py-2 text-caption text-text-secondary font-medium
                       bg-bg-surface border border-border rounded-full shadow-sm
                       hover:border-accent-primary hover:text-accent-primary hover:bg-accent-primary-muted/10
                       transition-all cursor-pointer group"
          >
            <Icon size={12} className="text-text-ghost group-hover:text-accent-primary transition-colors" />
            <span>{s.text}</span>
            <ArrowRight size={11} className="opacity-0 group-hover:opacity-100 text-accent-primary transition-all transform group-hover:translate-x-0.5" />
          </motion.button>
        );
      })}
    </motion.div>
  );
}
