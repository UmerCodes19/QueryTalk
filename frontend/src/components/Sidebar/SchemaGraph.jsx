/**
 * SchemaGraph — SVG-based circular relationship nodes visualizer.
 * Highlights connected tables based on hoveredTable states.
 */

export default function SchemaGraph({ tables = [], hoveredTable, onHoverTable }) {
  const activeTable = hoveredTable;

  // Compute layout positions dynamically in a circle
  const nodes = tables.map((t, idx) => {
    const angle = (idx / tables.length) * Math.PI * 2;
    const r = 72; // radius
    return {
      name: t.name,
      x: 110 + r * Math.cos(angle),
      y: 100 + r * Math.sin(angle),
      foreignKeys: t.foreign_keys || [],
    };
  });

  // Calculate links between nodes
  const links = [];
  nodes.forEach((node) => {
    node.foreignKeys.forEach((fk) => {
      const target = nodes.find((n) => n.name === fk.referred_table);
      if (target) {
        links.push({
          source: node,
          target: target,
          label: `${fk.column} → ${fk.referred_column}`,
        });
      }
    });
  });

  return (
    <div className="border border-border rounded-xl p-3 bg-bg-surface space-y-3 select-none">
      <div className="flex items-center justify-between text-[0.6875rem] text-text-tertiary font-mono">
        <span>Circular Schema Graph</span>
        {activeTable && (
          <button
            onClick={() => onHoverTable?.(null)}
            className="text-accent-data hover:underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      <svg width="220" height="200" className="mx-auto overflow-visible">
        {/* Connection Link Paths */}
        {links.map((l, i) => {
          // Highlight link if the source or target is hovered or selected
          const isRelated = !activeTable || activeTable === l.source.name || activeTable === l.target.name;
          return (
            <g key={i}>
              <line
                x1={l.source.x}
                y1={l.source.y}
                x2={l.target.x}
                y2={l.target.y}
                stroke={isRelated ? 'var(--qt-accent-data)' : 'var(--qt-border)'}
                strokeWidth={isRelated ? 2 : 0.6}
                strokeOpacity={isRelated ? 0.9 : 0.12}
                className="transition-all duration-200"
                style={{
                  strokeDasharray: !isRelated ? '3 3' : 'none',
                }}
              />
            </g>
          );
        })}

        {/* Node Circles */}
        {nodes.map((n, i) => {
          const isSelected = activeTable === n.name;
          const isDimmed = activeTable && activeTable !== n.name && 
            !n.foreignKeys.some((fk) => fk.referred_table === activeTable) &&
            !nodes.find((nod) => nod.name === activeTable)?.foreignKeys.some((fk) => fk.referred_table === n.name);

          return (
            <g
              key={i}
              className="cursor-pointer"
              onClick={() => onHoverTable?.(n.name === activeTable ? null : n.name)}
              onMouseEnter={() => onHoverTable?.(n.name)}
              onMouseLeave={() => onHoverTable?.(null)}
            >
              <circle
                cx={n.x}
                cy={n.y}
                r={isSelected ? '8' : '6.5'}
                fill={isSelected ? 'var(--qt-accent-data)' : 'var(--qt-bg-elevated)'}
                stroke={isSelected ? 'var(--qt-accent-data)' : 'var(--qt-border)'}
                strokeWidth="1.5"
                opacity={isDimmed ? 0.35 : 1}
                className="transition-all duration-200 animate-pulse-slow"
              />
              <text
                x={n.x}
                y={n.y - 12}
                textAnchor="middle"
                fontSize="9"
                fontWeight={isSelected ? '700' : '500'}
                fill={isSelected ? 'var(--qt-text-primary)' : 'var(--qt-text-secondary)'}
                opacity={isDimmed ? 0.35 : 1}
                className="font-mono transition-all duration-200"
              >
                {n.name}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="text-caption text-text-ghost text-center leading-normal">
        {activeTable ? (
          <span>Connections for <strong className="text-text-secondary">{activeTable}</strong></span>
        ) : (
          <span>Hover a node or table to highlight links</span>
        )}
      </div>
    </div>
  );
}
