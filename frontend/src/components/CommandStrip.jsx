import { useMemo } from 'react';

const LINES = [
  'SELECT * FROM orders WHERE status = \'pending\'',
  '-- analyzing query plan',
  'SELECT c.id, c.name FROM customers c',
  'JOIN orders o ON o.customer_id = c.id',
  '✓ 214 rows returned in 42ms',
  'CREATE INDEX idx_orders_date ON orders(order_date)',
  'GROUP BY category ORDER BY total DESC',
  '$ connecting to production replica...',
  'WHERE lifetime_value > 1000',
  '✓ query validated, no destructive ops',
  'SELECT AVG(price), category FROM products',
  '-- 3 tables scanned, 1 index used',
  'ALTER TABLE products ADD COLUMN stock INT',
  'LIMIT 50 OFFSET 0;',
  'EXPLAIN ANALYZE SELECT * FROM orders',
  '> executing transaction...',
  'SELECT COUNT(*) FROM sessions',
  'ROLLBACK; -- safety check failed',
  'COMMIT;',
  'SELECT p.name, SUM(o.qty) FROM order_items o',
];

function shuffledDoubled(arr) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return [...shuffled, ...shuffled]; // duplicate for seamless loop
}

function TerminalColumn({ side, duration, delay, widthClass, opacityClass }) {
  const lines = useMemo(() => shuffledDoubled(LINES), []);

  return (
    <div
      className={`absolute top-0 ${side === 'left' ? 'left-0' : 'right-0'} h-full ${widthClass} overflow-hidden ${opacityClass} term-fade-${side}`}
    >
      <div
        className="term-track font-mono text-[11px] md:text-[12px] leading-[2.1] whitespace-nowrap"
        style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
      >
        {lines.map((line, i) => (
          <div key={i} className="term-line px-4">
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TerminalScroll() {
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-0">
      <TerminalColumn side="right" duration={38} delay={0} widthClass="w-[220px] md:w-[280px]" opacityClass="term-col-a" />
    </div>
  );
}