/**
 * ResultsChart — Data visualization using Recharts.
 * Ambient green colors, grid alignments, tooltips, and delayed legend entrance.
 * Synchronizes hover states with the spreadsheet rows.
 */
import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';

const CHART_COLORS = ['#14b8a6', '#2dd4bf', '#0f766e', '#0d9488', '#047857'];

export default function ResultsChart({ columns, rows, hoveredRowIndex, onHoverRowIndex }) {
  const [chartType, setChartType] = useState('bar');
  const [showLegend, setShowLegend] = useState(false);

  // Soft delay on the Recharts legend block for cinematic feel
  useEffect(() => {
    setShowLegend(false);
    const t = setTimeout(() => setShowLegend(true), 600);
    return () => clearTimeout(t);
  }, [chartType]);

  const chartData = useMemo(() => {
    if (!columns || !rows || rows.length === 0) return null;
    const numericCols = [], labelCols = [];
    columns.forEach((col, i) => {
      const sampleValues = rows.slice(0, 10).map((r) => r[i]);
      const numericCount = sampleValues.filter((v) => v !== null && !isNaN(Number(v))).length;
      if (numericCount > sampleValues.length * 0.7) numericCols.push({ name: col, index: i });
      else labelCols.push({ name: col, index: i });
    });
    if (numericCols.length === 0 || labelCols.length === 0) return null;
    if (rows.length > 50) return null;
    const labelCol = labelCols[0];
    const valueCols = numericCols.slice(0, 4);
    const data = rows.map((row) => {
      const point = { label: String(row[labelCol.index] ?? '') };
      valueCols.forEach((vc) => { point[vc.name] = Number(row[vc.index]) || 0; });
      return point;
    });
    return { data, valueCols };
  }, [columns, rows]);

  if (!chartData) return null;
  const { data, valueCols } = chartData;
  const ChartComponent = chartType === 'bar' ? BarChart : LineChart;

  const handleMouseMove = (state) => {
    if (state && state.activeTooltipIndex !== undefined) {
      onHoverRowIndex?.(state.activeTooltipIndex);
    }
  };

  const handleMouseLeave = () => {
    onHoverRowIndex?.(null);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: 0.1 }}
      className="space-y-2.5 mt-1 select-none"
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="text-lbl text-text-tertiary">Visualization</span>
        <div className="flex items-center gap-0.5 bg-bg-surface border border-border rounded-lg p-0.5">
          <button onClick={() => setChartType('bar')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              chartType === 'bar' ? 'bg-accent-muted text-accent' : 'text-text-ghost hover:text-text-tertiary'
            }`}>
            <BarChart3 size={12} />
          </button>
          <button onClick={() => setChartType('line')}
            className={`p-1.5 rounded-md cursor-pointer transition-colors ${
              chartType === 'line' ? 'bg-accent-muted text-accent' : 'text-text-ghost hover:text-text-tertiary'
            }`}>
            <TrendingUp size={12} />
          </button>
        </div>
      </div>

      <div className="border border-border rounded-xl p-5 bg-bg-surface" style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <ChartComponent 
            data={data} 
            margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="var(--qt-border-subtle)" vertical={false} />
            <XAxis dataKey="label"
              tick={{ fill: 'var(--qt-text-tertiary)', fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}
              tickLine={{ stroke: 'var(--qt-border-subtle)' }} axisLine={{ stroke: 'var(--qt-border-subtle)' }} />
            <YAxis tick={{ fill: 'var(--qt-text-tertiary)', fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}
              tickLine={{ stroke: 'var(--qt-border-subtle)' }} axisLine={{ stroke: 'var(--qt-border-subtle)' }} />
            <Tooltip 
              contentStyle={{
                background: 'var(--qt-bg-elevated)', border: '1px solid var(--qt-border)',
                borderRadius: '8px', fontSize: '11px', fontFamily: "'JetBrains Mono', monospace",
                color: 'var(--qt-text-primary)', padding: '6px 10px',
              }} 
              cursor={{ fill: 'var(--qt-accent-primary-subtle)' }} 
            />
            {valueCols.length > 1 && showLegend && (
              <Legend wrapperStyle={{
                fontSize: 11, fontFamily: "'JetBrains Mono', monospace", paddingTop: 12, color: 'var(--qt-text-secondary)',
                animation: 'fadeIn 0.4s ease-out forwards'
              }} />
            )}
            {valueCols.map((vc, i) =>
              chartType === 'bar' ? (
                <Bar 
                  key={vc.name} 
                  dataKey={vc.name} 
                  radius={[4, 4, 0, 0]} 
                  maxBarSize={36}
                >
                  {data.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={index === hoveredRowIndex ? '#2dd4bf' : CHART_COLORS[i % CHART_COLORS.length]} 
                      fillOpacity={hoveredRowIndex !== null && index !== hoveredRowIndex ? 0.35 : 1}
                    />
                  ))}
                </Bar>
              ) : (
                <Line 
                  key={vc.name} 
                  type="monotone" 
                  dataKey={vc.name}
                  stroke={CHART_COLORS[i % CHART_COLORS.length]} 
                  strokeWidth={1.5}
                  dot={(props) => {
                    const isDotHovered = hoveredRowIndex === props.index;
                    return (
                      <circle
                        key={props.key}
                        cx={props.cx}
                        cy={props.cy}
                        r={isDotHovered ? 4.5 : 2}
                        fill={CHART_COLORS[i % CHART_COLORS.length]}
                        stroke="none"
                      />
                    );
                  }}
                />
              )
            )}
          </ChartComponent>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
