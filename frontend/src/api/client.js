/**
 * API client for the QueryTalk backend.
 * All calls go through the Vite dev proxy → FastAPI backend.
 */
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // 2min for LLM calls
  headers: { 'Content-Type': 'application/json' },
});

// ── Health ─────────────────────────────────────────────────────────────
export const getHealth = () => api.get('/health');
export const getOllamaHealth = () => api.get('/health/ollama');

// ── Database ──────────────────────────────────────────────────────────
export const connectDatabase = (connectionString, dbType = 'postgres') =>
  api.post('/database/connect', { connection_string: connectionString, db_type: dbType });

export const uploadSqlite = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/database/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const loadDemo = () => api.post('/database/demo');
export const getSchema = () => api.get('/database/schema');
export const disconnectDatabase = () => api.post('/database/disconnect');

// ── Query ─────────────────────────────────────────────────────────────
export const generateQuery = (question) =>
  api.post('/query/generate', { question });

export const processQuery = (question) =>
  api.post('/query/process', { question });

export const executeQuery = (sql, confirmed = true, question = '') =>
  api.post('/query/execute', { sql, confirmed, question });

export const validateQuery = (sql) =>
  api.post('/query/validate', { sql, confirmed: false });

export const getHistory = () => api.get('/query/history');
export const clearHistory = () => api.delete('/query/history');

// ── Settings ──────────────────────────────────────────────────────────
export const getLLMSettings = () => api.get('/settings/llm');

export const updateLLMSettings = ({ provider, model, apiKey, ollamaHost }) =>
  api.put('/settings/llm', {
    provider,
    model,
    api_key: apiKey,
    ollama_host: ollamaHost,
  });

export const testLLMConnection = () => api.post('/settings/llm/test');

export default api;
