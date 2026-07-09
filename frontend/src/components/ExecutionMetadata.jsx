/**
 * ExecutionMetadata — Reusable workspace metrics bar.
 * Animates query execution time counting upward and lists key details (model, row count, database type).
 */
import { useEffect, useState } from 'react';
import { Database, Clock, Server, FileText } from 'lucide-react';

export default function ExecutionMetadata({ 
  executionTime = 0, 
  rowCount = 0, 
  modelName = '', 
  dbType = '' 
}) {
  const [displayTime, setDisplayTime] = useState(0);

  // Animate query execution time counting upward on load
  useEffect(() => {
    if (!executionTime || isNaN(executionTime)) {
      setDisplayTime(0);
      return;
    }

    const duration = 400; // 400ms count-up
    const start = 0;
    const end = Number(executionTime);
    const range = end - start;
    let startTime = null;

    const animateCount = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const progressRatio = Math.min(progress / duration, 1);
      const current = Math.floor(start + range * progressRatio);
      
      setDisplayTime(current);

      if (progress < duration) {
        requestAnimationFrame(animateCount);
      } else {
        setDisplayTime(end);
      }
    };

    requestAnimationFrame(animateCount);
  }, [executionTime]);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-meta py-1 select-none font-mono">
      {/* Time (animating) */}
      {executionTime > 0 && (
        <div className="flex items-center gap-1 text-accent" title="Execution latency">
          <Clock size={11} />
          <span>{displayTime} ms</span>
        </div>
      )}

      {/* Row count */}
      {rowCount > 0 && (
        <div className="flex items-center gap-1" title="Row count">
          <FileText size={11} className="text-text-ghost" />
          <span>{rowCount} row{rowCount !== 1 ? 's' : ''}</span>
        </div>
      )}

      {/* Model Name */}
      {modelName && (
        <div className="flex items-center gap-1" title="Inference model">
          <Server size={11} className="text-text-ghost" />
          <span className="capitalize">{modelName}</span>
        </div>
      )}

      {/* Database type */}
      {dbType && (
        <div className="flex items-center gap-1" title="Database dialtect">
          <Database size={11} className="text-text-ghost" />
          <span className="uppercase">{dbType}</span>
        </div>
      )}
    </div>
  );
}
