import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const getDynamicSteps = (query) => {
  const q = (query || '').toLowerCase();
  
  if (q.includes('customer') || q.includes('user') || q.includes('who')) {
    return [
      { text: 'Scanning customer demographics and profile tables…', delay: 0 },
      { text: 'Summing total lifetime value metrics…', delay: 1600 },
      { text: 'Executing customer ledger transactions query…', delay: 3200 }
    ];
  }
  
  if (q.includes('product') || q.includes('stock') || q.includes('inventory') || q.includes('category')) {
    return [
      { text: 'Inspecting product stock indexes and catalog classifications…', delay: 0 },
      { text: 'Calculating category breakdown aggregates…', delay: 1600 },
      { text: 'Streaming categorized product details…', delay: 3200 }
    ];
  }

  if (q.includes('revenue') || q.includes('sales') || q.includes('month') || q.includes('spend')) {
    return [
      { text: 'Analyzing gross sales records and transactions ledger…', delay: 0 },
      { text: 'Aggregating total category revenue projections…', delay: 1600 },
      { text: 'Plotting sales ledger results matrix…', delay: 3200 }
    ];
  }

  return [
    { text: 'Inspecting catalog indexes and column keys…', delay: 0 },
    { text: 'Evaluating SQL query optimization cost…', delay: 1600 },
    { text: 'Streaming query results…', delay: 3200 }
  ];
};

export default function ThinkingIndicator({ query }) {
  const steps = getDynamicSteps(query);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    setStepIndex(0);
    const timers = steps.slice(1).map((step, i) =>
      setTimeout(() => setStepIndex(i + 1), step.delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [query]);

  const activeText = steps[stepIndex]?.text || '';

  return (
    <div className="max-w-3xl mx-auto w-full px-6 py-3">
      <div className="flex items-start gap-3">
        <div className="w-full">
          <AnimatePresence mode="wait">
            <motion.p
              key={stepIndex}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="text-[14px] md:text-[15px] font-medium text-text-primary font-mono tracking-normal"
            >
              {activeText.split('').map((char, index) => (
                <motion.span
                  key={index}
                  initial={{ color: 'var(--qt-text-secondary)', textShadow: '0 0 0px transparent' }}
                  animate={{ 
                    color: [
                      'var(--qt-text-secondary)',
                      'var(--qt-accent-primary)',
                      'var(--qt-text-secondary)'
                    ],
                    textShadow: [
                      '0 0 0px rgba(47, 169, 104, 0)',
                      '0 0 6px rgba(47, 169, 104, 0.35)',
                      '0 0 0px rgba(47, 169, 104, 0)'
                    ]
                  }}
                  transition={{
                    duration: 2.8,
                    repeat: Infinity,
                    delay: index * 0.05,
                    ease: 'easeInOut'
                  }}
                  className="inline-block"
                >
                  {char === ' ' ? '\u00A0' : char}
                </motion.span>
              ))}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
