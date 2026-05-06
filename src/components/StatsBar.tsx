import { useMemo } from 'react';
import { computeLayout } from '../utils/layoutEngine';
import styles from './StatsBar.module.css';

interface StatsBarProps {
  text: string;
}

export default function StatsBar({ text }: StatsBarProps) {
  const momentLayout = useMemo(() => computeLayout(text, 'moments'), [text]);
  const wecomLayout = useMemo(() => computeLayout(text, 'wecom'), [text]);

  // 合并两个平台的 warnings（去重）
  const warnings = useMemo(() => {
    const seen = new Set<string>();
    const all = [...momentLayout.warnings, ...wecomLayout.warnings];
    return all.filter((w) => {
      if (seen.has(w.type)) return false;
      seen.add(w.type);
      return true;
    });
  }, [momentLayout.warnings, wecomLayout.warnings]);

  return (
    <div className={styles.statsBar}>
      <div className={styles.stat}>
        <span className={styles.statLabel}>字符</span>
        <span className={styles.statValue}>{momentLayout.totalChars}</span>
      </div>

      <div className={styles.divider} />

      <div className={styles.stat}>
        <span className={styles.statLabel}>朋友圈行数</span>
        <span className={styles.statValue}>{momentLayout.totalLines}</span>
      </div>
      <FoldBadge
        isFolded={momentLayout.isFolded}
        platform="朋友圈"
        maxLines={6}
      />

      <div className={styles.divider} />

      <div className={styles.stat}>
        <span className={styles.statLabel}>企微行数</span>
        <span className={styles.statValue}>{wecomLayout.totalLines}</span>
      </div>
      <FoldBadge
        isFolded={wecomLayout.isFolded}
        platform="企微"
        maxLines={6}
      />

      {/* 链接/粘贴警告 */}
      {warnings.length > 0 && (
        <>
          <div className={styles.divider} />
          {warnings.map((w) => (
            <span key={w.type} className={`${styles.badge} ${styles.badgeDanger}`}>
              ⚠️ {w.message}
            </span>
          ))}
        </>
      )}
    </div>
  );
}

function FoldBadge({
  isFolded,
  platform,
  maxLines,
}: {
  isFolded: boolean;
  platform: string;
  maxLines: number;
}) {
  if (isFolded) {
    return (
      <span className={`${styles.badge} ${styles.badgeWarn}`}>
        ⚠️ {platform}将折叠（超{maxLines}行）
      </span>
    );
  }
  return (
    <span className={`${styles.badge} ${styles.badgeOk}`}>
      ✓ {platform}不折叠
    </span>
  );
}
