import type { HubCommand } from "@/lib/ai/local-polish-fallback";

export type HubPromptRouteKey =
  | "schedule_todo"
  | "memos_follow"
  | "risk_audit_overview"
  | "cross_compare"
  | "deep_qa";

export const HUB_ROUTE_LABELS: Record<HubPromptRouteKey, string> = {
  schedule_todo: "日程与待办提示词",
  memos_follow: "备忘录管家提示词",
  risk_audit_overview: "发前风控总览提示词",
  cross_compare: "多项目对比提示词",
  deep_qa: "物料溯源问答提示词",
};

const TIME_PHRASE_GROUPS: Array<{ canonical: string; variants: string[] }> = [
  { canonical: "周一", variants: ["周一", "星期一", "礼拜一"] },
  { canonical: "周二", variants: ["周二", "星期二", "礼拜二"] },
  { canonical: "周三", variants: ["周三", "星期三", "礼拜三"] },
  { canonical: "周四", variants: ["周四", "星期四", "礼拜四"] },
  { canonical: "周五", variants: ["周五", "星期五", "礼拜五"] },
  { canonical: "周六", variants: ["周六", "星期六", "礼拜六"] },
  { canonical: "周日", variants: ["周日", "周天", "星期日", "星期天", "礼拜天"] },
  { canonical: "今天", variants: ["今天", "今日", "今晚"] },
  { canonical: "明天", variants: ["明天", "明日", "明早", "明晚"] },
  { canonical: "后天", variants: ["后天"] },
  { canonical: "本周", variants: ["本周", "这周", "本星期"] },
  { canonical: "下周", variants: ["下周", "下星期"] },
  { canonical: "月底", variants: ["月底", "月末"] },
  { canonical: "上午", variants: ["上午", "早上"] },
  { canonical: "中午", variants: ["中午", "午间"] },
  { canonical: "下午", variants: ["下午", "午后"] },
  { canonical: "晚间", variants: ["晚上", "晚间", "夜里"] },
];

const CJK_NOISE_PHRASES = [
  "有什么事情需要去做",
  "有什么需要去做",
  "有什么事情要做",
  "需要去做的事情",
  "需要做什么事情",
  "有什么要做的",
  "有什么事情",
  "有什么事",
  "需要去做",
  "需要做",
  "要去做",
  "做什么",
  "是不是",
  "有没有",
  "查一下",
  "帮我查",
  "帮我看",
  "告诉我",
  "帮我",
  "请问",
  "哪些",
  "什么",
  "事情",
  "怎么",
  "一下",
  "时候",
  "问题",
  "情况",
  "里面",
  "方面",
];

const STOP_BIGRAMS = new Set([
  "有什",
  "什么",
  "么事",
  "事情",
  "情需",
  "需要",
  "要去",
  "去做",
  "做的",
  "的事",
  "请问",
  "帮我",
  "一下",
  "没有",
  "是不是",
  "哪些",
  "怎么",
  "可以",
  "关于",
  "这个",
  "那个",
  "他们",
  "我们",
  "目前",
  "现在",
]);

export function detectHubRouteKey(
  query: string,
  command?: HubCommand,
  selectedCount = 0
): HubPromptRouteKey {
  if (command === "timeline") return "schedule_todo";
  if (command === "memos") return "memos_follow";
  if (command === "risks") return "risk_audit_overview";
  if (command === "compare") return "cross_compare";

  if (
    /(?:时间线|截止|死线|哪几个急|最急|排期|日程|周一|周二|周三|周四|周五|周六|周日|星期[一二三四五六日天]|礼拜[一二三四五六日天]|今天|今日|明天|明日|后天|本周|下周|这周|需要(?:去)?做|要做(?:什么|的事)|待办安排|什么时候发|何时交)/.test(
      query
    )
  ) {
    return "schedule_todo";
  }

  if (/备忘|便签|随手记/.test(query)) {
    return "memos_follow";
  }

  if (
    /(?:^|[\s，,])(?:风险|越界|没改|红线|漏洞|待修|检查情况)/.test(query) ||
    /(?:有几个风险|能不能发|可以发吗|还有什么没改)/.test(query)
  ) {
    return "risk_audit_overview";
  }

  if (selectedCount >= 2 || /对比|比较|差异|区别/.test(query)) {
    return "cross_compare";
  }

  return "deep_qa";
}

export function extractTimeKeywords(query: string): string[] {
  const matched: string[] = [];
  for (const group of TIME_PHRASE_GROUPS) {
    if (group.variants.some((v) => query.includes(v))) {
      for (const v of group.variants) {
        if (!matched.includes(v)) matched.push(v);
      }
    }
  }
  const clockMatches = query.match(/\d{1,2}(?::\d{2}|点半?|时)/g) ?? [];
  for (const cm of clockMatches) {
    if (!matched.includes(cm)) matched.push(cm);
  }
  return matched;
}

/**
 * 适配无空格中文问句的多粒度关键词提取：
 * - 先剥离常见疑问虚词与语气词；
 * - 保留完整数字/英文代号与时间词；
 * - 对连续汉字词块提取自身及有效 2 字滑动切片（规避单整句 split(" ") 匹配失败）。
 */
export function extractSearchTokens(query: string): string[] {
  const tokens = new Set<string>();

  for (const tk of extractTimeKeywords(query)) {
    tokens.add(tk);
  }

  let cleaned = query.trim();
  for (const phrase of CJK_NOISE_PHRASES) {
    cleaned = cleaned.replaceAll(phrase, " ");
  }

  const asciiMatches = cleaned.match(/[a-zA-Z0-9._-]{2,}/g) ?? [];
  for (const m of asciiMatches) {
    tokens.add(m.toLowerCase());
  }

  const parts = cleaned
    .replace(/[？?！!，。、：:；;（）()\[\]'"“”/\\@＠\s]+/g, " ")
    .split(" ")
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);

  for (const part of parts) {
    if (part.length <= 10) {
      tokens.add(part);
    }
    if (/^[\u4e00-\u9fa5]{3,}$/.test(part)) {
      for (let i = 0; i <= part.length - 2; i += 1) {
        const bg = part.slice(i, i + 2);
        if (!STOP_BIGRAMS.has(bg)) {
          tokens.add(bg);
        }
      }
    }
  }

  return Array.from(tokens).slice(0, 20);
}
