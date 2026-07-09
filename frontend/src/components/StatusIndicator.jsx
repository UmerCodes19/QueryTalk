/**
 * StatusIndicator — Compact status pill for the header.
 */
import { useState, useEffect } from 'react';
import { Cpu, Cloud, AlertTriangle, Settings } from 'lucide-react';
import { getHealth } from '../api/client';

export default function StatusIndicator({ onSettingsClick }) {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(checkStatus, 20000);
    return () => clearInterval(interval);
  }, []);

  const checkStatus = async () => {
    try {
      const { data } = await getHealth();
      setStatus(data);
    } catch {
      setStatus(null);
    }
  };

  const getStatusConfig = () => {
    if (!status) return { dot: 'status-dot-error', icon: AlertTriangle, label: 'Offline', color: 'text-error' };
    if (status.llm_provider === 'ollama' && status.ollama_available) {
      return { dot: 'status-dot-active', icon: Cpu, label: 'Ollama', color: 'text-success' };
    }
    if (['openai', 'anthropic', 'gemini'].includes(status.llm_provider)) {
      return { dot: 'status-dot-warning', icon: Cloud, label: status.llm_provider, color: 'text-accent' };
    }
    return { dot: 'status-dot-error', icon: AlertTriangle, label: 'Config needed', color: 'text-error' };
  };

  const cfg = getStatusConfig();
  const Icon = cfg.icon;

  return (
    <button
      onClick={onSettingsClick}
      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-bg-hover cursor-pointer text-[0.8125rem] group"
    >
      <span className={`status-dot ${cfg.dot}`} />
      <Icon size={13} className={cfg.color} />
      <span className="text-text-tertiary group-hover:text-text-secondary font-medium capitalize">{cfg.label}</span>
      <Settings size={12} className="text-text-ghost group-hover:text-text-tertiary ml-0.5" />
    </button>
  );
}
