import { useState, useRef } from 'react';
import {
  type AIConfig,
  type OptimizeMode,
  OPTIMIZE_MODES,
  optimizeText,
} from '../utils/aiService';
import styles from './AIOptimizer.module.css';

interface AIOptimizerProps {
  text: string;
  aiConfig: AIConfig;
  onApply: (text: string) => void;
  onOpenSettings: () => void;
}

export default function AIOptimizer({
  text,
  aiConfig,
  onApply,
  onOpenSettings,
}: AIOptimizerProps) {
  const [mode, setMode] = useState<OptimizeMode>('fit-moments');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const isConfigured = aiConfig.enabled && aiConfig.apiKey && aiConfig.apiBase && aiConfig.model;

  async function handleOptimize() {
    if (!text.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    setResult('');

    const res = await optimizeText(
      aiConfig,
      text,
      mode,
      (partial) => setResult(partial),
      controller.signal,
    );

    setLoading(false);
    if (res.error) {
      setError(res.error);
    }
  }

  function handleCancel() {
    abortRef.current?.abort();
    setLoading(false);
  }

  if (!isConfigured) {
    return (
      <div className={styles.wrapper}>
        <div className={styles.header}>
          <span className={styles.title}>✨ AI 文案优化</span>
        </div>
        <div className={styles.emptyState}>
          <span className={styles.emptyIcon}>🤖</span>
          <p className={styles.emptyText}>配置 AI 接口后即可使用智能优化</p>
          <p className={styles.emptyHint}>支持 OpenAI / 阶跃星辰 / DeepSeek / 通义千问 等</p>
          <button className={styles.configBtn} onClick={onOpenSettings}>
            ⚙️ 配置 AI 接口
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <span className={styles.title}>✨ AI 文案优化</span>
        <div className={styles.headerRight}>
          <span className={styles.modelTag}>{aiConfig.model}</span>
          <button className={styles.settingsBtn} onClick={onOpenSettings}>⚙️</button>
        </div>
      </div>

      {/* 优化模式选择 */}
      <div className={styles.modeGrid}>
        {OPTIMIZE_MODES.map((m) => (
          <button
            key={m.key}
            className={`${styles.modeBtn} ${mode === m.key ? styles.modeActive : ''}`}
            onClick={() => setMode(m.key)}
            title={m.desc}
          >
            <span className={styles.modeIcon}>{m.icon}</span>
            <span className={styles.modeLabel}>{m.label}</span>
          </button>
        ))}
      </div>

      {/* 操作按钮 */}
      <div className={styles.actions}>
        {loading ? (
          <button className={styles.cancelBtn} onClick={handleCancel}>
            ⏹ 停止
          </button>
        ) : (
          <button
            className={styles.optimizeBtn}
            onClick={handleOptimize}
            disabled={!text.trim()}
          >
            🚀 开始优化
          </button>
        )}
      </div>

      {/* 结果区域 */}
      {(result || error || loading) && (
        <div className={styles.resultArea}>
          {error && <div className={styles.errorMsg}>❌ {error}</div>}
          {(result || loading) && (
            <>
              <div className={styles.resultHeader}>
                <span className={styles.resultLabel}>优化结果</span>
                {loading && <span className={styles.streaming}>生成中...</span>}
              </div>
              <div className={styles.resultText}>
                {result || '...'}
                {loading && <span className={styles.cursor} />}
              </div>
              {result && !loading && (
                <div className={styles.resultActions}>
                  <button
                    className={styles.applyBtn}
                    onClick={() => onApply(result)}
                  >
                    ✅ 采用此文案
                  </button>
                  <button
                    className={styles.retryBtn}
                    onClick={handleOptimize}
                  >
                    🔄 重新生成
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
