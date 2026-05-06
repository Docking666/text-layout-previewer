/**
 * 排版引擎 —— 模拟朋友圈/企业微信的文本换行与折叠逻辑
 *
 * 修正后的规则：
 * - 中文字符占 1 个单位宽度
 * - 数字占 1 个单位宽度
 * - 中文标点占 1 个单位宽度
 * - Emoji 占 1 个单位宽度
 * - 英文字母占 0.5 个单位宽度
 * - 英文标点（半角标点）占 0.5 个单位宽度
 *
 * 朋友圈：单行 21 个中文字符，超 6 行折叠
 * 企业微信聊天框：单行 17 个中文字符，超 6 行折叠
 */

// ── 字符宽度计算 ──────────────────────────────────────────

const emojiRegex =
  /\p{Emoji_Presentation}|\p{Extended_Pictographic}(?:\u{FE0F})?(?:\u{200D}\p{Extended_Pictographic}(?:\u{FE0F})?)*/u;

/** 判断单个字符（可能含 ZWJ 序列）是否为 emoji */
export function isEmoji(char: string): boolean {
  return emojiRegex.test(char);
}

/** 判断是否为 CJK 字符（中日韩统一表意文字） */
function isCJK(code: number): boolean {
  return (
    (code >= 0x4e00 && code <= 0x9fff) ||   // CJK Unified Ideographs
    (code >= 0x3400 && code <= 0x4dbf) ||   // CJK Extension A
    (code >= 0x20000 && code <= 0x2a6df) || // CJK Extension B
    (code >= 0x2a700 && code <= 0x2b73f) || // CJK Extension C
    (code >= 0x2b740 && code <= 0x2b81f) || // CJK Extension D
    (code >= 0xf900 && code <= 0xfaff)      // CJK Compatibility Ideographs
  );
}

/** 判断是否为中文标点 / 全角标点 */
function isFullwidthPunctuation(code: number): boolean {
  return (
    (code >= 0x3000 && code <= 0x303f) ||   // CJK Symbols and Punctuation（。、「」等）
    (code >= 0xff01 && code <= 0xff5e) ||   // Fullwidth ASCII variants（！～）
    (code >= 0xfe30 && code <= 0xfe4f) ||   // CJK Compatibility Forms
    (code >= 0xfe10 && code <= 0xfe1f) ||   // Vertical Forms
    code === 0x2018 || code === 0x2019 ||   // ' '
    code === 0x201c || code === 0x201d ||   // " "
    code === 0x2026 || code === 0x2014 ||   // … —
    code === 0x2013 || code === 0x00b7      // – ·
  );
}

/** 判断是否为数字 */
function isDigit(code: number): boolean {
  return code >= 0x30 && code <= 0x39; // 0-9
}

/** 将字符串拆分为视觉单元（处理 emoji ZWJ 序列） */
export function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter('zh', { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * 计算单个 grapheme 的显示宽度（单位：中文字符宽）
 *
 * emoji = 1, 中文 = 1, 数字 = 1, 中文标点 = 1, 英文/英文标点 = 0.5
 */
export function charWidth(grapheme: string): number {
  // Emoji → 1
  if (isEmoji(grapheme)) return 1;

  const code = grapheme.codePointAt(0) ?? 0;

  // Keycap sequences (e.g. 1️⃣) — Intl.Segmenter groups them as single grapheme
  // They look like emoji so treat as 1
  if (grapheme.length > 1 && grapheme.includes('\uFE0F')) return 1;

  // CJK → 1
  if (isCJK(code)) return 1;

  // 数字 → 1
  if (isDigit(code)) return 1;

  // 中文 / 全角标点 → 1
  if (isFullwidthPunctuation(code)) return 1;

  // 其余（英文字母、半角标点、空格等）→ 0.5
  return 0.5;
}

// ── 链接 & 粘贴检测 ──────────────────────────────────────

const URL_REGEX = /https?:\/\/\S+|www\.\S+/i;
// 常见粘贴特征：连续空格、制表符、零宽字符等
/** 零宽字符但不包括 emoji 组合用的 ZWJ (\u200d) 和变体选择符 (\uFE0F) */
const PASTE_HINT_REGEX = /[\t\u200b\u200c\ufeff]|  {2,}/;

export interface ContentWarning {
  type: 'link' | 'paste';
  message: string;
}

/** 检测文本中是否包含链接或疑似粘贴内容 */
export function detectWarnings(text: string): ContentWarning[] {
  const warnings: ContentWarning[] = [];
  if (URL_REGEX.test(text)) {
    warnings.push({
      type: 'link',
      message: '检测到链接，有概率触发平台折叠',
    });
  }
  if (PASTE_HINT_REGEX.test(text)) {
    warnings.push({
      type: 'paste',
      message: '检测到疑似粘贴内容（含特殊空白字符），有概率触发折叠',
    });
  }
  return warnings;
}

// ── 换行计算 ──────────────────────────────────────────────

export interface LayoutLine {
  text: string;
  width: number;
}

/**
 * 按给定的单行最大宽度对文本进行换行
 */
export function wrapText(text: string, maxWidth: number): LayoutLine[] {
  const paragraphs = text.split('\n');
  const lines: LayoutLine[] = [];

  for (const para of paragraphs) {
    if (para === '') {
      lines.push({ text: '', width: 0 });
      continue;
    }

    const graphemes = splitGraphemes(para);
    let currentLine = '';
    let currentWidth = 0;

    for (const g of graphemes) {
      const w = charWidth(g);
      if (currentWidth + w > maxWidth && currentLine.length > 0) {
        lines.push({ text: currentLine, width: currentWidth });
        currentLine = g;
        currentWidth = w;
      } else {
        currentLine += g;
        currentWidth += w;
      }
    }
    lines.push({ text: currentLine, width: currentWidth });
  }

  return lines;
}

// ── 平台规则 ──────────────────────────────────────────────

export interface PlatformRule {
  name: string;
  label: string;
  maxLineWidth: number;
  foldAfterLines: number;
  foldText: string;
}

export const PLATFORMS: Record<string, PlatformRule> = {
  moments: {
    name: 'moments',
    label: '朋友圈',
    maxLineWidth: 21,       // 朋友圈单行 21 个中文字符
    foldAfterLines: 6,      // 超 6 行折叠
    foldText: '全文',
  },
  wecom: {
    name: 'wecom',
    label: '企业微信',
    maxLineWidth: 17,       // 企微单行 17 个中文字符
    foldAfterLines: 6,      // 超 6 行折叠
    foldText: '展开',
  },
};

export interface LayoutResult {
  allLines: LayoutLine[];
  visibleLines: LayoutLine[];
  isFolded: boolean;
  totalLines: number;
  totalChars: number;
  platform: PlatformRule;
  warnings: ContentWarning[];
}

/**
 * 对文本应用指定平台的排版规则
 */
export function computeLayout(
  text: string,
  platformKey: string
): LayoutResult {
  const platform = PLATFORMS[platformKey] ?? PLATFORMS.moments;
  const allLines = wrapText(text, platform.maxLineWidth);
  const warnings = detectWarnings(text);

  const isFolded = allLines.length > platform.foldAfterLines;
  const visibleLines = isFolded
    ? allLines.slice(0, platform.foldAfterLines)
    : allLines;

  const graphemes = splitGraphemes(text.replace(/\n/g, ''));
  const totalChars = graphemes.length;

  return {
    allLines,
    visibleLines,
    isFolded,
    totalLines: allLines.length,
    totalChars,
    platform,
    warnings,
  };
}
