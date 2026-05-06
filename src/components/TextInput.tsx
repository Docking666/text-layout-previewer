import { splitGraphemes } from '../utils/layoutEngine';
import styles from './TextInput.module.css';

interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
}

const SAMPLE_TEXTS = [
  {
    label: '📝 长文案',
    text: '今天和团队完成了一个超棒的项目！🎉\n\n经过三个月的不懈努力，我们终于把这个产品打磨到了满意的状态。\n\n感谢每一位小伙伴的付出 💪\n特别是设计组加了无数个通宵\n产品同学反复打磨每一个细节\n开发小哥们 debug 到凌晨\n\n没有大家就没有这个成果！\n2024 继续加油 🚀',
  },
  {
    label: '🔗 带链接',
    text: '分享一篇好文章给大家 📖\n\n《如何高效管理时间？》\n\n1️⃣ 制定每日计划\n2️⃣ 使用番茄工作法\n3️⃣ 定期复盘总结\n4️⃣ 学会说不\n5️⃣ 保持充足睡眠\n\n你有什么好的时间管理技巧？\n欢迎评论区分享 ⬇️',
  },
  {
    label: '😊 Emoji',
    text: '今天心情超好！😄🌈✨\n\n早上跑了5公里 🏃‍♂️\n中午吃了超好吃的日料 🍣🍱\n下午和朋友喝了咖啡 ☕️\n晚上看了一部好电影 🎬\n\n完美的一天！💯❤️🥰',
  },
];

export default function TextInput({ value, onChange }: TextInputProps) {
  const charCount = splitGraphemes(value.replace(/\n/g, '')).length;

  return (
    <div className={styles.wrapper}>
      <div className={styles.label}>输入文案</div>
      <div className={styles.toolbar}>
        {SAMPLE_TEXTS.map((sample) => (
          <button
            key={sample.label}
            className={styles.toolBtn}
            onClick={() => onChange(sample.text)}
          >
            {sample.label}
          </button>
        ))}
        <button
          className={styles.toolBtn}
          onClick={() => onChange('')}
        >
          🗑️ 清空
        </button>
      </div>
      <div className={styles.textareaWrap}>
        <textarea
          className={styles.textarea}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="在这里输入你的文案，右侧会实时预览排版效果..."
          spellCheck={false}
        />
        <span className={styles.charCount}>{charCount} 字</span>
      </div>
    </div>
  );
}
