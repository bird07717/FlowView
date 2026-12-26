import type { Project } from "@/types/flowview";

export type ProjectUrgencyTier = "urgent" | "normal" | "completed";

export function isDeadlineUrgent(deadline?: string): boolean {
  if (!deadline) return false;
  return /今天|明天|今晚|本周|周一|周二|周三|周四|周五|周六|周日|明日|今日|加急|急/.test(
    deadline
  );
}

export function getProjectIssueCounts(project: Project): {
  highRisks: number;
  totalIssues: number;
  openGaps: number;
} {
  let highRisks = 0;
  let totalIssues = 0;
  for (const v of project.versions) {
    for (const iss of v.issues) {
      if (!iss.resolved) {
        totalIssues += 1;
        if (iss.severity === "high") highRisks += 1;
      }
    }
  }
  const openGaps = project.gaps.filter((g) => !g.resolved).length;
  return { highRisks, totalIssues, openGaps };
}

export function getProjectUrgencyTier(project: Project): ProjectUrgencyTier {
  if (project.status === "completed") return "completed";
  const { highRisks } = getProjectIssueCounts(project);
  if (isDeadlineUrgent(project.deadline) || highRisks > 0) return "urgent";
  return "normal";
}

function tierRank(tier: ProjectUrgencyTier): number {
  if (tier === "urgent") return 0;
  if (tier === "normal") return 1;
  return 2;
}

export function sortProjectsByUrgency(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    const tierDiff =
      tierRank(getProjectUrgencyTier(a)) - tierRank(getProjectUrgencyTier(b));
    if (tierDiff !== 0) return tierDiff;
    const riskDiff =
      getProjectIssueCounts(b).highRisks - getProjectIssueCounts(a).highRisks;
    if (riskDiff !== 0) return riskDiff;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}
