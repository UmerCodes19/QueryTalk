/**
 * ConnectionModal — Database connection dialog.
 * Green theme, onboarding tabs, and custom layout.
 */
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, Database, Zap, Loader2, AlertCircle } from 'lucide-react';
import { loadDemo, uploadSqlite, connectDatabase } from '../api/client';

const TABS = [
  { id: 'demo', label: 'Try Demo Schema', icon: Zap },
  { id: 'upload', label: 'SQLite File', icon: Upload },
  { id: 'connect', label: 'Database URI', icon: Database },
];

export default function ConnectionModal({ isOpen, onClose, onConnected }) {
  const [tab, setTab] = useState('demo');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [connString, setConnString] = useState('');
  const [dbType, setDbType] = useState('postgres');
  const fileRef = useRef(null);

  const handleDemo = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await loadDemo();
      onConnected(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load demo e-commerce schema.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await uploadSqlite(file);
      onConnected(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to parse database file.');
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async () => {
    if (!connString.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await connectDatabase(connString, dbType);
      onConnected(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.detail || 'Connection refused. Ensure server is reachable.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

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
              <h2 className="text-heading-lg text-text-primary">Connect Data Source</h2>
              <p className="text-caption text-text-tertiary mt-0.5">Select a database connection type to begin querying</p>
            </div>
            <button 
              onClick={onClose} 
              className="btn-ghost p-1.5 text-text-ghost hover:text-text-primary -mt-4 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-5">
            {/* Tabs */}
            <div className="flex gap-1 p-1 bg-bg-base border border-border-subtle rounded-xl select-none">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => { setTab(t.id); setError(null); }}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[0.8125rem] font-medium flex-1 
                               justify-center transition-all cursor-pointer ${
                      tab === t.id
                        ? 'bg-bg-elevated text-text-primary border border-border'
                        : 'text-text-tertiary hover:text-text-secondary border border-transparent'
                    }`}
                  >
                    <Icon size={13} />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* Container height */}
            <div className="min-h-[170px] flex flex-col justify-center">
              {/* Demo */}
              {tab === 'demo' && (
                <div className="text-center space-y-4 py-2">
                  <div className="w-11 h-11 rounded-xl bg-accent-primary-muted/20 flex items-center justify-center mx-auto border border-accent-primary/10">
                    <Zap size={20} className="text-accent-primary" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-body-sm text-text-secondary max-w-sm mx-auto leading-relaxed">
                      Instant e-commerce sandbox with preconfigured datasets: `customers`, `orders`, `products`, `line_items`.
                    </p>
                    <p className="text-caption text-text-ghost">No external host setup required.</p>
                  </div>
                  <button
                    onClick={handleDemo}
                    disabled={loading}
                    className="btn-primary py-2 px-5 text-[0.8125rem] mx-auto"
                  >
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <Zap size={14} />}
                    Initialize Demo Sandbox
                  </button>
                </div>
              )}

              {/* Upload */}
              {tab === 'upload' && (
                <div className="py-1">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".db,.sqlite,.sqlite3"
                    onChange={handleUpload}
                    className="hidden"
                  />
                  <div
                    onClick={() => !loading && fileRef.current?.click()}
                    className="border border-dashed border-border rounded-xl p-8 text-center
                             hover:border-accent-primary/45 hover:bg-accent-primary-subtle transition-all cursor-pointer select-none"
                  >
                    <div className="w-10 h-10 rounded-xl bg-bg-base flex items-center justify-center mx-auto mb-3 border border-border">
                      <Upload size={18} className="text-text-ghost" />
                    </div>
                    <p className="text-body-sm text-text-secondary font-medium">
                      {loading ? 'Uploading db...' : 'Drop or select SQLite file'}
                    </p>
                    <p className="text-caption text-text-ghost mt-1.5">Supports SQLite files (.db, .sqlite3) up to 100MB.</p>
                  </div>
                </div>
              )}

              {/* Connection string */}
              {tab === 'connect' && (
                <div className="space-y-4 py-1">
                  <div className="space-y-2">
                    <label className="text-overline block">Dialect</label>
                    <div className="flex gap-2">
                      {['postgres', 'mysql', 'sqlite'].map((t) => (
                        <button
                          key={t}
                          onClick={() => setDbType(t)}
                          className={`px-3.5 py-2 rounded-lg border text-[0.8125rem] font-medium 
                                     transition-all cursor-pointer ${
                            dbType === t
                              ? 'bg-accent-primary-muted/20 border-accent-primary/30 text-accent-primary'
                              : 'bg-bg-base border-border text-text-tertiary hover:text-text-secondary hover:border-border'
                          }`}
                        >
                          {t === 'postgres' ? 'PostgreSQL' : t === 'mysql' ? 'MySQL' : 'SQLite'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-overline block">Connection String</label>
                    <input
                      type="text"
                      value={connString}
                      onChange={(e) => setConnString(e.target.value)}
                      placeholder={
                        dbType === 'postgres'
                          ? 'postgresql://user:pass@host:5432/dbname'
                          : dbType === 'mysql'
                          ? 'mysql+pymysql://user:pass@host:3306/dbname'
                          : 'sqlite:///path/to/db.db'
                      }
                      className="input font-mono text-[0.8125rem] py-2.5"
                    />
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-bg-base border border-border-subtle select-none">
                    <AlertCircle size={13} className="text-accent-primary shrink-0 mt-0.5" />
                    <p className="text-caption text-text-ghost leading-relaxed">
                      Security alert: Ensure your URI points to a read-only credentials query line. Modifying database writes requires confirmation.
                    </p>
                  </div>

                  <button
                    onClick={handleConnect}
                    disabled={loading || !connString.trim()}
                    className="btn-primary w-full text-[0.8125rem] py-2.5"
                  >
                    {loading ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
                    Connect Source
                  </button>
                </div>
              )}
            </div>

            {/* Error notifications */}
            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-error-muted border border-error/15 text-body-sm text-error">
                <AlertCircle size={15} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
