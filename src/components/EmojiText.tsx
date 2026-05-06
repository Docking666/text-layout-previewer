import { useMemo } from 'react';
import { parse as twemojiParse } from 'twemoji-parser';
import styles from './EmojiText.module.css';

interface EmojiTextProps {
  text: string;
  className?: string;
}

interface TextSegment {
  type: 'text' | 'emoji';
  value: string;
  url?: string;
}

/** 将文本拆分为普通文字和 emoji 片段 */
function segmentText(text: string): TextSegment[] {
  const entities = twemojiParse(text, { assetType: 'svg' });
  if (entities.length === 0) return [{ type: 'text', value: text }];

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const entity of entities) {
    if (entity.indices[0] > cursor) {
      segments.push({ type: 'text', value: text.slice(cursor, entity.indices[0]) });
    }
    segments.push({ type: 'emoji', value: entity.text, url: entity.url });
    cursor = entity.indices[1];
  }

  if (cursor < text.length) {
    segments.push({ type: 'text', value: text.slice(cursor) });
  }

  return segments;
}

/**
 * 将文本中的 emoji 渲染为 Twemoji SVG 图片
 * 确保跨平台显示一致
 */
export default function EmojiText({ text, className }: EmojiTextProps) {
  const segments = useMemo(() => segmentText(text), [text]);

  return (
    <span className={className}>
      {segments.map((seg, i) =>
        seg.type === 'emoji' ? (
          <img
            key={i}
            src={seg.url}
            alt={seg.value}
            className={styles.emoji}
            draggable={false}
          />
        ) : (
          <span key={i}>{seg.value}</span>
        )
      )}
    </span>
  );
}
