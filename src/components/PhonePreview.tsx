import { useMemo } from 'react';
import { computeLayout, type PlatformRule } from '../utils/layoutEngine';
import EmojiText from './EmojiText';
import styles from './PhonePreview.module.css';

interface PhonePreviewProps {
  text: string;
  platformKey: string;
}

export default function PhonePreview({ text, platformKey }: PhonePreviewProps) {
  const layout = useMemo(
    () => computeLayout(text, platformKey),
    [text, platformKey]
  );

  const { visibleLines, isFolded, platform } = layout;
  const isMoments = platformKey === 'moments';

  return (
    <div className={styles.phoneFrame}>
      <div className={styles.platformLabel}>
        <span
          className={`${styles.platformDot} ${
            isMoments ? styles.dotMoments : styles.dotWecom
          }`}
        />
        {platform.label}
        <span className={styles.platformRule}>
          {platform.maxLineWidth}字/行 · {platform.foldAfterLines}行折叠
        </span>
      </div>
      <div className={styles.device}>
        <div className={styles.screen}>
          <StatusBar />
          <div
            className={`${styles.postContent} ${
              !isMoments ? styles.wecomStyle : ''
            }`}
          >
            <PostHeader platform={platform} />
            <div className={styles.textBody}>
              {visibleLines.map((line, i) => (
                <span key={i}>
                  <EmojiText text={line.text || '\u00A0'} />
                  {i < visibleLines.length - 1 && '\n'}
                </span>
              ))}
            </div>
            {isFolded && (
              <div className={styles.foldLink}>{platform.foldText}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBar() {
  return (
    <div className={styles.statusBar}>
      <span className={styles.statusTime}>9:41</span>
      <span className={styles.statusIcons}>⚡ 5G</span>
    </div>
  );
}

function PostHeader({ platform }: { platform: PlatformRule }) {
  return (
    <div className={styles.postHeader}>
      <div className={styles.avatar} />
      <div className={styles.postMeta}>
        <span className={styles.postName}>
          {platform.name === 'moments' ? '我的朋友圈' : '同事小王'}
        </span>
        <span className={styles.postTime}>刚刚</span>
      </div>
    </div>
  );
}
