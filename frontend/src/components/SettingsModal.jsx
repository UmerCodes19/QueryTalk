/**
 * SettingsModal — Provider selection and API credentials configuration.
 * Green theme layout.
 */
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Cpu, Cloud, CheckCircle2, XCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { getLLMSettings, updateLLMSettings, testLLMConnection } from '../api/client';

const PROVIDERS = [
  { id: 'ollama', label: 'Ollama', icon: Cpu, description: 'Local models (free, offline)' },
  { id: 'openai', label: 'OpenAI', icon: Cloud, description: 'GPT models (cloud API)' },
  { id: 'anthropic', label: 'Anthropic', icon: Cloud, description: 'Claude models (cloud API)' },
  { id: 'gemini', label: 'Gemini', icon: Cloud, description: 'Google Gemini (cloud API)' },
];

const DEFAULT_MODELS = {
  ollama: 'qwen2.5:7b',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-sonnet-4-20250514',
  gemini: 'gemini-2.0-flash',
};

export default function SettingsModal({ isOpen, onClose }) {
  const [provider, setProvider] = useState('ollama');
  const [model, setModel] = useState('qwen2.5:7b');
  const [apiKey, setApiKey] = useState('');
  const [ollamaHost, setOllamaHost] = useState('http://localhost:11434');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) loadSettings();
  }, [isOpen]);

  const loadSettings = async () => {
    try {
      const { data } = await getLLMSettings();
      setProvider(data.provider);
      setModel(data.model);
      if (data.ollama_host) setOllamaHost(data.ollama_host);
      setApiKey('');
      setTestResult(null);
    } catch {
      // fallback to defaults
    }
  };

  const handleProviderChange = (p) => {
    setProvider(p);
    setModel(DEFAULT_MODELS[p] || '');
    setApiKey('');
    setTestResult(null);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateLLMSettings({
        provider,
        model,
        apiKey: apiKey || undefined,
        ollamaHost: provider === 'ollama' ? ollamaHost : undefined,
      });
      onClose();
    } catch (err) {
      setTestResult({ success: false, message: err.response?.data?.detail || 'Failed to save configuration' });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      await updateLLMSettings({
        provider,
        model,
        apiKey: apiKey || undefined,
        ollamaHost: provider === 'ollama' ? ollamaHost : undefined,
      });
      const { data } = await testLLMConnection();
      setTestResult(data);
    } catch (err) {
      setTestResult({ success: false, message: err.response?.data?.detail || 'Connection failure' });
    } finally {
      setTesting(false);
    }
  };

  if (!isOpen) return null;

  const isCloud = provider !== 'ollama';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-lg rounded-2xl overflow-hidden border border-border"
          style={{ backgroundColor: 'var(--qt-bg-surface)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-6 pb-2">
            <div>
              <h2 className="text-heading-lg text-text-primary">Inference Settings</h2>
              <p className="text-caption text-text-tertiary mt-0.5">Configure your Large Language Model provider</p>
            </div>
            <button 
              onClick={onClose} 
              className="btn-ghost p-1.5 text-text-ghost hover:text-text-primary -mt-4 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-5">
            {/* Provider Grid */}
            <div className="space-y-2 select-none">
              <label className="text-overline block">Model Provider</label>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDERS.map((p) => {
                  const Icon = p.icon;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleProviderChange(p.id)}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        provider === p.id
                          ? 'bg-accent-primary-muted/20 border-accent-primary/30 text-accent-primary font-semibold'
                          : 'bg-bg-base border-border text-text-tertiary hover:bg-bg-hover hover:border-border'
                      }`}
                    >
                      <Icon size={14} className="shrink-0 mt-0.5" />
                      <div className="truncate">
                        <div className={`text-[0.8125rem] ${provider === p.id ? 'text-text-primary' : ''}`}>
                          {p.label}
                        </div>
                        <div className="text-[0.6875rem] text-text-ghost truncate mt-0.5">{p.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Model Name */}
            <div className="space-y-2">
              <label className="text-overline block">Model Identifier</label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={DEFAULT_MODELS[provider]}
                className="input py-2.5 text-[0.8125rem] font-mono"
              />
            </div>

            {/* Ollama host configuration */}
            {provider === 'ollama' && (
              <div className="space-y-2">
                <label className="text-overline block">Ollama Server Endpoint</label>
                <input
                  type="text"
                  value={ollamaHost}
                  onChange={(e) => setOllamaHost(e.target.value)}
                  placeholder="http://localhost:11434"
                  className="input py-2.5 text-[0.8125rem] font-mono"
                />
              </div>
            )}

            {/* Cloud provider token */}
            {isCloud && (
              <div className="space-y-2">
                <label className="text-overline block">Access Token / API Key</label>
                <div className="relative">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter API token key"
                    className="input py-2.5 pl-3 pr-10 text-[0.8125rem] font-mono"
                  />
                  <button
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-text-ghost hover:text-text-tertiary cursor-pointer transition-colors"
                  >
                    {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <p className="text-[0.6875rem] text-text-ghost select-none">
                  Keys are held securely in volatile browser application state memory.
                </p>
              </div>
            )}

            {/* Test result output */}
            {testResult && (
              <div className={`flex items-start gap-2.5 p-3.5 rounded-lg text-body-sm ${
                testResult.success
                  ? 'bg-success-muted border border-success/15 text-success'
                  : 'bg-error-muted border border-error/15 text-error'
              }`}>
                {testResult.success ? (
                  <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                ) : (
                  <XCircle size={15} className="shrink-0 mt-0.5" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}

            {/* Footer action buttons */}
            <div className="flex items-center gap-2.5 pt-1">
              <button onClick={handleTest} disabled={testing} className="btn-outline flex-1 text-[0.8125rem] py-2.5">
                {testing ? <Loader2 size={14} className="animate-spin" /> : null}
                Test Connection
              </button>
              <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 text-[0.8125rem] py-2.5">
                {saving ? <Loader2 size={14} className="animate-spin" /> : null}
                Save Configuration
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
