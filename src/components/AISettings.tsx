import { useState, useEffect } from 'react';
import {
  type AIConfig,
  AI_PRESETS,
  loadAIConfig,
  saveAIConfig,
} from '../utils/aiService';
import styles from './AISettings.module.css';

interface AISettingsProps {
  open: boolean;
  onClose: () => void;
  onConfigChange: (config: AIConfig) => void;
}

export default function AISettings({ open, onClose, onConfigChange }: AISettingsProps) {
  const [config, setConfig] = useState<AIConfig>(loadAIConfig);
  const [presetIdx, setPresetIdx] = useState<number>(-1);
  const [customModel, setCustomModel] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'ok' | 'fail'>('idle');
  const [testMsg, setTestMsg] = useState('');

  // 根据 apiBase 匹配预设
  useEffect(() => {
    const idx = AI_PRESETS.findIndex(
      (p) => p.apiBase && config.apiBase === p.apiBase
    );
    setPresetIdx(idx >= 0 ? idx : AI_PRESETS.length - 1);
  }, [config.apiBase]);

  const currentPreset = AI_PRESETS[presetIdx] ?? AI_PRESETS[AI_PRESETS.length - 1];
  const isCustom = currentPreset.name === '自定义';

  function handlePresetChange(idx: number) {
    setPresetIdx(idx);
    const preset = AI_PRESETS[idx];
    const newConfig = {
      ...config,
      apiBase: preset.apiBase,
      model: preset.models[0] || '',
    };
    setConfig(newConfig);
    setCustomModel('');
    setTestStatus('idle');
  }

  function handleSave() {
    const finalConfig = {
      ...config,
      model: isCustom || !currentPreset.models.includes(config.model)
        ? customModel || config.model
        : config.model,
      enabled: true,
    };
    saveAIConfig(finalConfig);
    onConfigChange(finalConfig);
    onClose();
  }

  function handleDisable() {
    const finalConfig = { ...config, enabled: false };
    saveAIConfig(finalConfig);
    onConfigChange(finalConfig);
    onClose();
  }

  async function handleTest() {
    setTestStatus('testing');
    setTestMsg('');
    const testConfig = {
      ...config,
      model: isCustom ? customModel || config.model : config.model,
    };
    try {
      const url = `${testConfig.apiBase.replace(/\/+$/, '')}/models`;
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${testConfig.apiKey}` },
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        setTestStatus('ok');
        setTestMsg('连接成功 ✓');
      } else {
        setTestStatus('fail');
        const body = await res.text().catch(() => '');
        let msg = `HTTP ${res.status}`;
        try {
          const j = JSON.parse(body);
          msg = j.error?.message || j.message || msg;
        } catch { /* use default */ }
        setTestMsg(msg);
      }
    } catch (err) {
      setTestStatus('fail');
      setTestMsg(err instanceof Error ? err.message : '连接失败');
    }
  }

  if (!open) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3 className={styles.modalTitle}>⚙️ AI 接口设置</h3>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div className={styles.body}>
          {/* 平台选择 */}
          <div className={styles.field}>
            <label className={styles.fieldLabel}>平台</label>
            <div className={styles.presetGrid}>
              {AI_PRESETS.map((preset, idx) => (
                <button
                  key={preset.name}
                  className={`${styles.presetBtn} ${idx === presetIdx ? styles.presetActive : ''}`}
                  onClick={() => handlePresetChange(idx)}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* API Base URL */}
          <div className={styles.field}>
            <label className={styles.fieldLabel}>API Base URL</label>
            <input
              className={styles.input}
              value={config.apiBase}
              onChange={(e) => {
                setConfig({ ...config, apiBase: e.target.value });
                setTestStatus('idle');
              }}
              placeholder="https://api.example.com/v1"
              readOnly={!isCustom}
            />
            {!isCustom && (
              <span className={styles.hint}>已自动填入，如需修改请选「自定义」</span>
            )}
          </div>

          {/* API Key */}
          <div className={styles.field}>
            <label className={styles.fieldLabel}>API Key</label>
            <div className={styles.keyRow}>
              <input
                className={styles.input}
                type={showKey ? 'text' : 'password'}
                value={config.apiKey}
                onChange={(e) => {
                  setConfig({ ...config, apiKey: e.target.value });
                  setTestStatus('idle');
                }}
                placeholder={currentPreset.placeholder}
              />
              <button
                className={styles.eyeBtn}
                onClick={() => setShowKey(!showKey)}
                title={showKey ? '隐藏' : '显示'}
              >
                {showKey ? '🙈' : '👁️'}
              </button>
            </div>
            <span className={styles.hint}>密钥仅保存在浏览器本地，不会上传到任何服务器</span>
          </div>

          {/* 模型选择 */}
          <div className={styles.field}>
            <label className={styles.fieldLabel}>模型</label>
            {!isCustom && currentPreset.models.length > 0 ? (
              <div className={styles.modelGrid}>
                {currentPreset.models.map((m) => (
                  <button
                    key={m}
                    className={`${styles.modelBtn} ${config.model === m ? styles.modelActive : ''}`}
                    onClick={() => setConfig({ ...config, model: m })}
                  >
                    {m}
                  </button>
                ))}
              </div>
            ) : (
              <input
                className={styles.input}
                value={customModel || config.model}
                onChange={(e) => {
                  setCustomModel(e.target.value);
                  setConfig({ ...config, model: e.target.value });
                }}
                placeholder="输入模型名称，如 gpt-4o-mini"
              />
            )}
          </div>

          {/* 测试连接 */}
          <div className={styles.testRow}>
            <button
              className={styles.testBtn}
              onClick={handleTest}
              disabled={testStatus === 'testing' || !config.apiBase || !config.apiKey}
            >
              {testStatus === 'testing' ? '测试中...' : '🔌 测试连接'}
            </button>
            {testMsg && (
              <span className={`${styles.testMsg} ${testStatus === 'ok' ? styles.testOk : styles.testFail}`}>
                {testMsg}
              </span>
            )}
          </div>
        </div>

        <div className={styles.footer}>
          <button className={styles.disableBtn} onClick={handleDisable}>
            禁用 AI
          </button>
          <div className={styles.footerRight}>
            <button className={styles.cancelBtn} onClick={onClose}>取消</button>
            <button
              className={styles.saveBtn}
              onClick={handleSave}
              disabled={!config.apiBase || !config.apiKey || !config.model}
            >
              保存并启用
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
