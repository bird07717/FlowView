import { TRIAL_RAW_FRAGMENT_SAMPLES } from "@/data/seed-projects";
import type { Project } from "@/types/flowview";

export type DetectedTextIntent = "append" | "edit" | "ask";

export interface ProjectMatchResult {
  project: Project;
  score: number;
  matchedKeywords: string[];
  recommendedIntent: DetectedTextIntent;
}

const COMMON_STOP_TERMS = new Set([
  "项目",
  "方案",
  "报价",
  "报价单",
  "客户",
  "业主",
  "渠道",
  "合作",
  "内部",
  "推进",
  "交付",
  "问题",
  "记录",
  "文档",
  "文件",
  "合同",
  "协议",
  "公司",
  "我们",
  "他们",
  "工作",
  "样例",
  "版本",
  "巡查",
  "检查",
  "清理",
  "设备",
  "硬件",
  "软件",
  "服务",
  "系统",
]);

export function getShortProjectName(name: string, maxLen = 12): string {
  const clean = name.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen)}…`;
}

export function detectTextIntent(text: string): DetectedTextIntent {
  const t = text.trim();
  if (!t) return "ask";

  if (
    /[？?]$/.test(t) ||
    /(?:^|[\s，,])(?:请问|帮我查|查一下|看看|有没有|是不是|是多少|怎么算|差在哪|什么问题|时间线|备忘录|待办|风险)/.test(
      t
    ) ||
    /(?:哪几个|哪些|多少|为何|为什么|差异|对比|情况如何|进度怎样)/.test(t)
  ) {
    return "ask";
  }

  if (
    /(?:改成|改为|改一下|润色|脱敏|去掉|删掉|移除|精简|缩短|换个口吻|换成|切换A4|横向打印|别提|禁提|不要出现)/.test(
      t
    )
  ) {
    return "edit";
  }

  if (
    t.includes("\n") ||
    t.length >= 24 ||
    /(?:刚确认|刚收到|刚才|补充|最新进展|客户反馈|客户说|对方回复|定下来|加上|加进|新需求|发来|通知|汇报)/.test(
      t
    )
  ) {
    return "append";
  }

  return "ask";
}

function buildProjectTokens(project: Project): Array<{ term: string; weight: number }> {
  const map = new Map<string, number>();

  const register = (raw: string, weight: number) => {
    const term = raw.trim();
    if (term.length < 2 || COMMON_STOP_TERMS.has(term)) return;
    const prev = map.get(term) ?? 0;
    if (weight > prev) map.set(term, weight);
  };

  if (project.code.trim()) {
    register(project.code.trim(), 14);
  }

  const cleanName = project.name.trim();
  if (cleanName.length >= 3) {
    register(cleanName, 14);
  }

  // Extract segments from project name
  const nameSegments = cleanName
    .split(/[\s·\-—_\/、()（）]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  for (const seg of nameSegments) {
    register(seg, seg.length >= 4 ? 10 : 7);
    // For longer Chinese names without delimiters, extract 3-char prefix & distinctive chunks
    if (seg.length >= 5) {
      register(seg.slice(0, 3), 8);
      register(seg.slice(0, 4), 9);
    }
  }

  // Extract stakeholder / recipient names from version names (e.g. "业主白标版 · 袁工")
  for (const v of project.versions) {
    const dotPart = v.name.split("·")[1]?.trim();
    if (dotPart && dotPart.length >= 2) {
      register(dotPart, 8);
    }
  }

  // Extract key domain entities from docTitles & material headers
  for (const v of project.versions) {
    const titleChunks = v.docTitle
      .split(/[\s·\-—_\/、()（）《》]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3 && s.length <= 10);
    for (const chunk of titleChunks) {
      register(chunk, 6);
    }
  }

  return Array.from(map.entries()).map(([term, weight]) => ({ term, weight }));
}

export function matchProjectFromText(
  rawText: string,
  projects: Project[],
  opts?: { activeOnly?: boolean }
): ProjectMatchResult | null {
  const trimmed = rawText.trim();
  if (trimmed.length < 3) return null;

  // Never trigger false matches for built-in new-project trial samples
  if (TRIAL_RAW_FRAGMENT_SAMPLES.some((s) => s.rawText.trim() === trimmed)) {
    return null;
  }

  const activeOnly = opts?.activeOnly ?? true;
  const candidates = activeOnly
    ? projects.filter((p) => p.status !== "completed")
    : projects;
  if (candidates.length === 0) return null;

  const lowerText = trimmed.toLowerCase();
  let best: ProjectMatchResult | null = null;

  for (const project of candidates) {
    const tokens = buildProjectTokens(project);
    let score = 0;
    const matchedKeywords: string[] = [];

    for (const { term, weight } of tokens) {
      if (lowerText.includes(term.toLowerCase())) {
        score += weight;
        if (!matchedKeywords.includes(term)) {
          matchedKeywords.push(term);
        }
      }
    }

    if (score >= 8 && (!best || score > best.score)) {
      best = {
        project,
        score,
        matchedKeywords: matchedKeywords.slice(0, 3),
        recommendedIntent: detectTextIntent(trimmed),
      };
    }
  }

  return best;
}
