import type { AuditIssue, ProjectVersion } from "@/types/flowview";

/**
 * 纯函数：将单条审校问题的一键修复建议应用到当前版本内容并返回局部补丁。
 */
export function computeIssueFixPatch(
  version: ProjectVersion,
  issue: AuditIssue
): Partial<ProjectVersion> {
  if (
    issue.category === "layout_overflow" ||
    issue.suggestedFix === "SWITCH_LANDSCAPE"
  ) {
    return { printOrientation: "landscape" };
  }

  const matched = issue.matchedText?.trim();
  const replacement = issue.suggestedFix ?? "";
  if (!matched) return {};

  const replaceIn = (text: string): string =>
    text.includes(matched) ? text.replace(matched, replacement) : text;

  const target = issue.targetBlockId;
  const patch: Partial<ProjectVersion> = {};

  if (target === "docHeaderBrand" || (!target && version.docHeaderBrand.includes(matched))) {
    const next = replaceIn(version.docHeaderBrand);
    if (next !== version.docHeaderBrand) patch.docHeaderBrand = next;
  }
  if (target === "docTitle" || (!target && version.docTitle.includes(matched))) {
    const next = replaceIn(version.docTitle);
    if (next !== version.docTitle) patch.docTitle = next;
  }
  if (target === "docSubtitle" || (!target && version.docSubtitle.includes(matched))) {
    const next = replaceIn(version.docSubtitle);
    if (next !== version.docSubtitle) patch.docSubtitle = next;
  }
  if (target === "introText" || (!target && version.introText.includes(matched))) {
    const next = replaceIn(version.introText);
    if (next !== version.introText) patch.introText = next;
  }
  if (target === "footerNote" || (!target && version.footerNote.includes(matched))) {
    const next = replaceIn(version.footerNote);
    if (next !== version.footerNote) patch.footerNote = next;
  }
  if (
    version.quoteHeader &&
    (target === "quoteHeader" || (!target && version.quoteHeader.includes(matched)))
  ) {
    const next = replaceIn(version.quoteHeader);
    if (next !== version.quoteHeader) patch.quoteHeader = next;
  }

  const secChanged = version.sections.some(
    (s) =>
      target === s.id ||
      target === `section-${s.id}` ||
      s.body.includes(matched) ||
      s.heading.includes(matched)
  );
  if (secChanged) {
    const nextSections = version.sections.map((s) => ({
      ...s,
      heading: replaceIn(s.heading),
      body: replaceIn(s.body),
    }));
    const actuallyChanged = nextSections.some(
      (s, idx) =>
        s.heading !== version.sections[idx].heading ||
        s.body !== version.sections[idx].body
    );
    if (actuallyChanged) patch.sections = nextSections;
  }

  // Fallback sweep if targetBlockId didn't match exact field
  if (Object.keys(patch).length === 0) {
    if (version.docHeaderBrand.includes(matched)) {
      patch.docHeaderBrand = replaceIn(version.docHeaderBrand);
    } else if (version.introText.includes(matched)) {
      patch.introText = replaceIn(version.introText);
    } else if (version.footerNote.includes(matched)) {
      patch.footerNote = replaceIn(version.footerNote);
    } else if (version.docTitle.includes(matched)) {
      patch.docTitle = replaceIn(version.docTitle);
    } else if (version.docSubtitle.includes(matched)) {
      patch.docSubtitle = replaceIn(version.docSubtitle);
    }
  }

  return patch;
}

/**
 * 纯函数：一键应用全部未解决问题的建议修复，并返回更新后的版本字段补丁。
 */
export function computeAllFixesPatch(
  version: ProjectVersion
): Partial<ProjectVersion> {
  let working: ProjectVersion = {
    ...version,
    sections: version.sections.map((s) => ({ ...s })),
  };

  for (const issue of version.issues) {
    if (issue.resolved) continue;
    const step = computeIssueFixPatch(working, issue);
    working = { ...working, ...step };
  }

  return {
    docHeaderBrand: working.docHeaderBrand,
    docTitle: working.docTitle,
    docSubtitle: working.docSubtitle,
    introText: working.introText,
    footerNote: working.footerNote,
    quoteHeader: working.quoteHeader,
    sections: working.sections,
    printOrientation: working.printOrientation,
    issues: version.issues.map((i) => ({ ...i, resolved: true })),
  };
}
