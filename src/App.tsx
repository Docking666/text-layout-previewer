import { useState } from 'react';
import TextInput from './components/TextInput';
import PhonePreview from './components/PhonePreview';
import StatsBar from './components/StatsBar';
import AIOptimizer from './components/AIOptimizer';
import AISettings from './components/AISettings';
import { type AIConfig, loadAIConfig } from './utils/aiService';
import styles from './App.module.css';

const DEFAULT_TEXT = `分享几个提高工作效率的小技巧 💡

1️⃣ 早起第一件事做最难的任务
2️⃣ 善用番茄工作法 🍅
3️⃣ 每天写三件感恩的事
4️⃣ 保持桌面整洁

希望对大家有帮助 🙌
周末愉快！`;

export default function App() {
  const [text, setText] = useState(DEFAULT_TEXT);
  const [aiConfig, setAIConfig] = useState<AIConfig>(loadAIConfig);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>📐</span>
          排版预览器
          <span className={styles.subtitle}>
            朋友圈 & 企微 · 实时排版预览
          </span>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.editorPane}>
          <TextInput value={text} onChange={setText} />
          <StatsBar text={text} />
          <AIOptimizer
            text={text}
            aiConfig={aiConfig}
            onApply={setText}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </div>
        <div className={styles.previewPane}>
          <PhonePreview text={text} platformKey="moments" />
          <PhonePreview text={text} platformKey="wecom" />
        </div>
      </main>

      <AISettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onConfigChange={setAIConfig}
      />
    </div>
  );
}
