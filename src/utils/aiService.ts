/**
 * AI 文案优化服务
 *
 * 支持 OpenAI 兼容接口（覆盖 OpenAI / 阶跃星辰 / DeepSeek / 通义千问 / 智谱 / Moonshot 等）
 * 用户在设置面板配置 API Base URL、API Key、模型名即可接入
 */

// ── 配置类型 ──────────────────────────────────────────────

export interface AIConfig {
  apiBase: string;    // e.g. https://api.openai.com/v1
  apiKey: string;
  model: string;      // e.g. gpt-4o-mini
  enabled: boolean;
}

export interface AIPreset {
  name: string;
  apiBase: string;
  models: string[];
  placeholder: string; // API Key 输入框占位文字
}

/** 常见平台预设 */
export const AI_PRESETS: AIPreset[] = [
  {
    name: 'OpenAI',
    apiBase: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1-nano'],
    placeholder: 'sk-...',
  },
  {
    name: '阶跃星辰 (StepFun)',
    apiBase: 'https://api.stepfun.com/v1',
    models: ['step-2-16k', 'step-1-8k', 'step-1-flash'],
    placeholder: 'your-stepfun-api-key',
  },
  {
    name: 'DeepSeek',
    apiBase: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    placeholder: 'sk-...',
  },
  {
    name: '通义千问 (Qwen)',
    apiBase: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: ['qwen-plus', 'qwen-turbo', 'qwen-max'],
    placeholder: 'sk-...',
  },
  {
    name: '智谱 (Zhipu)',
    apiBase: 'https://open.bigmodel.cn/api/paas/v4',
    models: ['glm-4-flash', 'glm-4-plus'],
    placeholder: 'your-zhipu-api-key',
  },
  {
    name: 'Moonshot (Kimi)',
    apiBase: 'https://api.moonshot.cn/v1',
    models: ['moonshot-v1-8k', 'moonshot-v1-32k'],
    placeholder: 'sk-...',
  },
  {
    name: '自定义',
    apiBase: '',
    models: [],
    placeholder: 'your-api-key',
  },
];

// ── 本地存储 ──────────────────────────────────────────────

const STORAGE_KEY = 'text-layout-previewer-ai-config';

export function loadAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { apiBase: '', apiKey: '', model: '', enabled: false };
}

export function saveAIConfig(config: AIConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

// ── 优化模式 ──────────────────────────────────────────────

export type OptimizeMode =
  | 'fit-moments'   // 适配朋友圈（≤7行）
  | 'fit-wecom'     // 适配企微（≤6行）
  | 'polish'        // 润色文案
  | 'shorten'       // 精简缩短
  | 'rewrite';      // 重写

export const OPTIMIZE_MODES: { key: OptimizeMode; label: string; icon: string; desc: string }[] = [
  { key: 'fit-moments', label: '适配朋友圈', icon: '📱', desc: '压缩到7行以内不折叠' },
  { key: 'fit-wecom',   label: '适配企微',   icon: '💼', desc: '压缩到6行以内不折叠' },
  { key: 'polish',      label: '润色优化',   icon: '✨', desc: '提升文案表达质量' },
  { key: 'shorten',     label: '精简缩短',   icon: '✂️', desc: '保留核心信息，大幅缩短' },
  { key: 'rewrite',     label: '创意重写',   icon: '🔄', desc: '换个角度重新表达' },
];

function buildSystemPrompt(mode: OptimizeMode): string {
  const base = '你是一个专业的社交媒体文案优化助手。请根据用户提供的原始文案进行优化。只输出优化后的文案，不要解释。';

  switch (mode) {
    case 'fit-moments':
      return `${base}\n\n优化目标：让文案在微信朋友圈中不会被折叠。规则：每行最多显示约21个中文字符（emoji、数字、中文标点各占1字符，英文字母和英文标点占0.5字符），超过6行会触发"全文"折叠。请在保留核心信息的前提下，控制总行数不超过6行。适当使用emoji让内容更生动。避免包含链接，链接有概率触发折叠。`;
    case 'fit-wecom':
      return `${base}\n\n优化目标：让文案在企业微信聊天框中不会被折叠。规则：每行最多显示约17个中文字符（emoji、数字、中文标点各占1字符，英文字母和英文标点占0.5字符），超过6行会触发"展开"折叠。请在保留核心信息的前提下，控制总行数不超过6行。语气可以更职场化。避免包含链接，链接有概率触发折叠。`;
    case 'polish':
      return `${base}\n\n优化目标：润色文案，提升表达质量。保持原有风格和长度，改善用词、节奏、表达力。适当使用emoji增强表现力。`;
    case 'shorten':
      return `${base}\n\n优化目标：大幅精简文案，只保留最核心的信息。去除冗余，言简意赅。`;
    case 'rewrite':
      return `${base}\n\n优化目标：用全新的角度和表达方式重写这段文案，保留核心主题但换一种风格。可以更有创意、更吸引人。`;
  }
}

// ── API 调用 ──────────────────────────────────────────────

export interface OptimizeResult {
  text: string;
  error?: string;
}

/**
 * 调用 OpenAI 兼容接口优化文案（流式）
 */
export async function optimizeText(
  config: AIConfig,
  text: string,
  mode: OptimizeMode,
  onChunk: (partialText: string) => void,
  signal?: AbortSignal,
): Promise<OptimizeResult> {
  if (!config.apiKey || !config.apiBase || !config.model) {
    return { text: '', error: '请先在设置中配置 API 信息' };
  }

  const url = `${config.apiBase.replace(/\/+$/, '')}/chat/completions`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        stream: true,
        messages: [
          { role: 'system', content: buildSystemPrompt(mode) },
          { role: 'user', content: text },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      }),
      signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      let msg = `API 错误 ${res.status}`;
      try {
        const j = JSON.parse(errBody);
        msg = j.error?.message || j.message || msg;
      } catch { /* use default msg */ }
      return { text: '', error: msg };
    }

    // 解析 SSE 流
    const reader = res.body?.getReader();
    if (!reader) return { text: '', error: '无法读取响应流' };

    const decoder = new TextDecoder();
    let accumulated = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') break;

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            accumulated += delta;
            onChunk(accumulated);
          }
        } catch { /* skip malformed chunks */ }
      }
    }

    return { text: accumulated };
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { text: '', error: '已取消' };
    }
    return { text: '', error: `请求失败: ${err instanceof Error ? err.message : String(err)}` };
  }
}
