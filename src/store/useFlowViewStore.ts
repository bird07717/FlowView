"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  AppendRippleResult,
  ExportHistoryItem,
  GuardrailRule,
  HiddenOpportunity,
  Project,
  ProjectGap,
  ProjectVersion,
  SourceMaterial,
  StickyNote,
  ChatMessage,
} from "@/types/flowview";
import { SEED_EXPORT_HISTORY, SEED_PROJECTS } from "@/data/seed-projects";
import { buildProjectFromOpportunity } from "@/lib/domain/sales-collab-kit";

function cloneData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

const SEED_STICKY_NOTES: StickyNote[] = [
  {
    id: "sticky-1",
    content: "刚接完客户电话：下周方案先不塞公司介绍，内部核价底价和对外报价记得拆两份发。",
    color: "amber",
    done: false,
    updatedAt: "今天",
  },
  {
    id: "sticky-2",
    content: "待向研发同事确认：接口开放范围和现场演示排期，没确认前对外文档先留白。",
    color: "blue",
    done: false,
    updatedAt: "今天",
  },
];

interface FlowViewState {
  projects: Project[];
  exportHistory: ExportHistoryItem[];
  stickyNotes: StickyNote[];
  customApiKey: string;
  tourDismissed: boolean;

  addProject: (project: Project) => void;
  updateProjectMeta: (
    projectId: string,
    patch: { name?: string; sceneTag?: string; deadline?: string }
  ) => void;
  deleteProject: (projectId: string) => void;
  toggleProjectCompleted: (projectId: string) => void;
  setActiveVersion: (projectId: string, versionId: string) => void;
  addVersion: (projectId: string, version: ProjectVersion) => void;
  deleteVersion: (projectId: string, versionId: string) => void;
  updateVersion: (
    projectId: string,
    versionId: string,
    patch: Partial<ProjectVersion>
  ) => void;
  resolveIssue: (projectId: string, versionId: string, issueId: string) => void;
  toggleRule: (projectId: string, versionId: string, ruleId: string) => void;
  addRule: (projectId: string, versionId: string, rule: GuardrailRule) => void;
  removeRule: (projectId: string, versionId: string, ruleId: string) => void;
  appendMaterial: (projectId: string, material: SourceMaterial) => void;
  applyCrossViewAppend: (
    projectId: string,
    material: SourceMaterial,
    ripple: AppendRippleResult
  ) => void;
  toggleGap: (projectId: string, gapId: string) => void;
  resolveGapsById: (projectId: string, gapIds: string[]) => void;
  restoreProjectSnapshot: (
    projectId: string,
    snapshot: {
      versions: ProjectVersion[];
      activeVersionId?: string;
      gaps?: ProjectGap[];
      materials?: SourceMaterial[];
    }
  ) => void;
  updateOpportunityStatus: (
    projectId: string,
    versionId: string,
    oppId: string,
    status: HiddenOpportunity["status"]
  ) => void;
  convertOpportunityToProject: (
    projectId: string,
    versionId: string,
    oppId: string
  ) => string | null;
  addChatMessage: (projectId: string, msg: ChatMessage) => void;
  addExportHistory: (item: ExportHistoryItem) => void;
  deleteExportHistory: (id: string) => void;
  addStickyNote: (color?: StickyNote["color"]) => void;
  updateStickyNote: (id: string, content: string) => void;
  toggleStickyNoteDone: (id: string) => void;
  deleteStickyNote: (id: string) => void;
  setCustomApiKey: (key: string) => void;
  setTourDismissed: (dismissed: boolean) => void;
  resetDemoData: () => void;
}

function nowStamp(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd} ${hh}:${min}`;
}

function updateProjectVersion(
  projects: Project[],
  projectId: string,
  versionId: string,
  updater: (version: ProjectVersion) => ProjectVersion
): Project[] {
  return projects.map((p) => {
    if (p.id !== projectId) return p;
    return {
      ...p,
      updatedAt: nowStamp(),
      versions: p.versions.map((v) => (v.id === versionId ? updater(v) : v)),
    };
  });
}

/**
 * 跨项目关联待办自动核销：
 * 当某项目（如 ct-26110）的排版溢出或风险被修复后，自动将其他项目中指向该项目的关联待办标为已解决。
 */
function syncCrossProjectLinkedGaps(
  projects: Project[],
  changedProjectId: string
): Project[] {
  const targetProject = projects.find((p) => p.id === changedProjectId);
  if (!targetProject) return projects;

  const hasOpenLayoutIssue = targetProject.versions.some((v) =>
    v.issues.some(
      (i) =>
        !i.resolved &&
        (i.category === "layout_overflow" ||
          i.suggestedFix === "SWITCH_LANDSCAPE")
    )
  );
  const hasAnyOpenIssue = targetProject.versions.some((v) =>
    v.issues.some((i) => !i.resolved)
  );

  let anyChanged = false;
  const nextProjects = projects.map((p) => {
    if (p.id === changedProjectId) return p;
    let projectTouched = false;
    const nextGaps = p.gaps.map((g) => {
      if (g.resolved || g.linkedProjectId !== changedProjectId) return g;
      const isPrintGap =
        g.linkedTargetBlock === "inspectionRows" ||
        /打印|右列|裁切|横向/.test(g.text);
      const shouldResolve = isPrintGap
        ? !hasOpenLayoutIssue
        : !hasAnyOpenIssue;
      if (!shouldResolve) return g;
      projectTouched = true;
      anyChanged = true;
      return { ...g, resolved: true };
    });
    return projectTouched
      ? { ...p, updatedAt: nowStamp(), gaps: nextGaps }
      : p;
  });

  return anyChanged ? nextProjects : projects;
}

export const useFlowViewStore = create<FlowViewState>()(
  persist(
    (set) => ({
      projects: cloneData(SEED_PROJECTS),
      exportHistory: cloneData(SEED_EXPORT_HISTORY),
      stickyNotes: cloneData(SEED_STICKY_NOTES),
      customApiKey: "",
      tourDismissed: false,

      addProject: (project) =>
        set((state) => ({
          projects: [project, ...state.projects],
        })),

      updateProjectMeta: (projectId, patch) =>
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              name:
                typeof patch.name === "string" && patch.name.trim()
                  ? patch.name.trim()
                  : p.name,
              sceneTag:
                patch.sceneTag !== undefined ? patch.sceneTag.trim() : p.sceneTag,
              deadline:
                patch.deadline !== undefined ? patch.deadline.trim() : p.deadline,
              updatedAt: nowStamp(),
            };
          }),
        })),

      deleteProject: (projectId) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== projectId),
        })),

      toggleProjectCompleted: (projectId) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  status: p.status === "completed" ? "active" : "completed",
                  updatedAt: nowStamp(),
                }
              : p
          ),
        })),

      setActiveVersion: (projectId, versionId) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId ? { ...p, activeVersionId: versionId } : p
          ),
        })),

      addVersion: (projectId, version) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updatedAt: nowStamp(),
                  versions: [...p.versions, version],
                  activeVersionId: version.id,
                }
              : p
          ),
        })),

      deleteVersion: (projectId, versionId) =>
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId || p.versions.length <= 1) return p;
            const remaining = p.versions.filter((v) => v.id !== versionId);
            if (remaining.length === p.versions.length) return p;
            const nextActiveId =
              p.activeVersionId === versionId
                ? remaining[0].id
                : p.activeVersionId;
            return {
              ...p,
              updatedAt: nowStamp(),
              versions: remaining,
              activeVersionId: nextActiveId,
            };
          }),
        })),

      updateVersion: (projectId, versionId, patch) =>
        set((state) => {
          const updated = updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => ({ ...v, ...patch })
          );
          return { projects: syncCrossProjectLinkedGaps(updated, projectId) };
        }),

      resolveIssue: (projectId, versionId, issueId) =>
        set((state) => {
          const updated = updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => ({
              ...v,
              issues: v.issues.map((iss) =>
                iss.id === issueId ? { ...iss, resolved: true } : iss
              ),
            })
          );
          return { projects: syncCrossProjectLinkedGaps(updated, projectId) };
        }),

      toggleRule: (projectId, versionId, ruleId) =>
        set((state) => ({
          projects: updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => ({
              ...v,
              rules: v.rules.map((r) =>
                r.id === ruleId ? { ...r, enabled: !r.enabled } : r
              ),
            })
          ),
        })),

      addRule: (projectId, versionId, rule) =>
        set((state) => ({
          projects: updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => ({
              ...v,
              rules: [...v.rules, rule],
            })
          ),
        })),

      removeRule: (projectId, versionId, ruleId) =>
        set((state) => ({
          projects: updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => ({
              ...v,
              rules: v.rules.filter((r) => r.id !== ruleId),
            })
          ),
        })),

      appendMaterial: (projectId, material) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updatedAt: nowStamp(),
                  materials: [...p.materials, material],
                }
              : p
          ),
        })),

      applyCrossViewAppend: (projectId, material, ripple) =>
        set((state) => {
          const updated = state.projects.map((p) => {
            if (p.id !== projectId) return p;

            const dispatchMap = new Map(
              ripple.versionDispatches.map((d) => [d.versionId, d])
            );

            const nextVersions = p.versions.map((ver) => {
              const dispatch = dispatchMap.get(ver.id);
              if (!dispatch || !dispatch.impacted) return ver;
              return {
                ...ver,
                ...(dispatch.patch ?? {}),
                rules:
                  dispatch.newRules.length > 0
                    ? [...ver.rules, ...dispatch.newRules]
                    : ver.rules,
              };
            });

            const appendedNewVersions = (ripple.createdVersions ?? []).filter(
              (nv) => !nextVersions.some((v) => v.id === nv.id)
            );
            const mergedVersions = [...nextVersions, ...appendedNewVersions];

            const resolvedSet = new Set(ripple.resolvedGapIds);
            const updatedGaps = p.gaps.map((g) =>
              resolvedSet.has(g.id) ? { ...g, resolved: true } : g
            );
            const addedGaps = ripple.newGaps.map((ng, idx) => ({
              id: `gap-app-${Date.now().toString(36)}-${idx}`,
              text: ng.text,
              sourceRef: ng.sourceRef,
              resolved: false,
            }));

            return {
              ...p,
              updatedAt: nowStamp(),
              materials: [...p.materials, material],
              versions: mergedVersions,
              activeVersionId:
                mergedVersions.some((v) => v.id === p.activeVersionId)
                  ? p.activeVersionId
                  : (mergedVersions[0]?.id ?? p.activeVersionId),
              gaps: [...updatedGaps, ...addedGaps],
            };
          });
          return { projects: syncCrossProjectLinkedGaps(updated, projectId) };
        }),

      restoreProjectSnapshot: (projectId, snapshot) =>
        set((state) => ({
          projects: state.projects.map((p) => {
            if (p.id !== projectId) return p;
            return {
              ...p,
              updatedAt: nowStamp(),
              versions: cloneData(snapshot.versions),
              activeVersionId:
                snapshot.activeVersionId &&
                snapshot.versions.some((v) => v.id === snapshot.activeVersionId)
                  ? snapshot.activeVersionId
                  : p.activeVersionId,
              gaps: snapshot.gaps ? cloneData(snapshot.gaps) : p.gaps,
              materials: snapshot.materials
                ? cloneData(snapshot.materials)
                : p.materials,
            };
          }),
        })),

      toggleGap: (projectId, gapId) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updatedAt: nowStamp(),
                  gaps: p.gaps.map((g) =>
                    g.id === gapId ? { ...g, resolved: !g.resolved } : g
                  ),
                }
              : p
          ),
        })),

      resolveGapsById: (projectId, gapIds) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  updatedAt: nowStamp(),
                  gaps: p.gaps.map((g) =>
                    gapIds.includes(g.id) ? { ...g, resolved: true } : g
                  ),
                }
              : p
          ),
        })),

      updateOpportunityStatus: (projectId, versionId, oppId, status) =>
        set((state) => ({
          projects: updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => {
              if (!v.internalDealBoard) return v;
              return {
                ...v,
                internalDealBoard: {
                  ...v.internalDealBoard,
                  hiddenOpportunities:
                    v.internalDealBoard.hiddenOpportunities.map((opp) =>
                      opp.id === oppId ? { ...opp, status } : opp
                    ),
                },
              };
            }
          ),
        })),

      convertOpportunityToProject: (projectId, versionId, oppId) => {
        let createdOrExistingId: string | null = null;
        set((state) => {
          const parent = state.projects.find((p) => p.id === projectId);
          const version = parent?.versions.find((v) => v.id === versionId);
          const opp = version?.internalDealBoard?.hiddenOpportunities.find(
            (o) => o.id === oppId
          );
          if (!parent || !version || !opp) return state;

          // Idempotent: reuse existing project if already created
          if (
            opp.convertedProjectId &&
            state.projects.some((p) => p.id === opp.convertedProjectId)
          ) {
            createdOrExistingId = opp.convertedProjectId;
            return state;
          }

          const existingIds = new Set(state.projects.map((p) => p.id));
          const newProject = buildProjectFromOpportunity(
            parent,
            opp,
            existingIds
          );
          createdOrExistingId = newProject.id;

          const updatedProjects = updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => {
              if (!v.internalDealBoard) return v;
              return {
                ...v,
                internalDealBoard: {
                  ...v.internalDealBoard,
                  hiddenOpportunities:
                    v.internalDealBoard.hiddenOpportunities.map((item) =>
                      item.id === oppId
                        ? {
                            ...item,
                            status: "converted",
                            convertedProjectId: newProject.id,
                          }
                        : item
                    ),
                },
              };
            }
          );

          return {
            projects: [newProject, ...updatedProjects],
          };
        });
        return createdOrExistingId;
      },

      addChatMessage: (projectId, msg) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId
              ? { ...p, chatHistory: [...p.chatHistory, msg] }
              : p
          ),
        })),

      addExportHistory: (item) =>
        set((state) => ({
          exportHistory: [item, ...state.exportHistory],
        })),

      deleteExportHistory: (id) =>
        set((state) => ({
          exportHistory: state.exportHistory.filter((item) => item.id !== id),
        })),

      addStickyNote: (color) =>
        set((state) => {
          const palette: StickyNote["color"][] = [
            "amber",
            "blue",
            "emerald",
            "violet",
          ];
          const nextColor =
            color ?? palette[state.stickyNotes.length % palette.length];
          const note: StickyNote = {
            id: `sticky-${Date.now().toString(36)}`,
            content: "",
            color: nextColor,
            done: false,
            updatedAt: nowStamp().slice(11),
          };
          return { stickyNotes: [note, ...state.stickyNotes] };
        }),

      updateStickyNote: (id, content) =>
        set((state) => ({
          stickyNotes: state.stickyNotes.map((n) =>
            n.id === id
              ? { ...n, content, updatedAt: nowStamp().slice(11) }
              : n
          ),
        })),

      toggleStickyNoteDone: (id) =>
        set((state) => ({
          stickyNotes: state.stickyNotes.map((n) =>
            n.id === id ? { ...n, done: !n.done } : n
          ),
        })),

      deleteStickyNote: (id) =>
        set((state) => ({
          stickyNotes: state.stickyNotes.filter((n) => n.id !== id),
        })),

      setCustomApiKey: (key) => set({ customApiKey: key.trim() }),

      setTourDismissed: (dismissed) => set({ tourDismissed: dismissed }),

      resetDemoData: () =>
        set({
          projects: cloneData(SEED_PROJECTS),
          exportHistory: cloneData(SEED_EXPORT_HISTORY),
          stickyNotes: cloneData(SEED_STICKY_NOTES),
          tourDismissed: false,
        }),
    }),
    {
      name: "flowview-workspace-v3",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        projects: state.projects,
        exportHistory: state.exportHistory,
        stickyNotes: state.stickyNotes,
        customApiKey: state.customApiKey,
        tourDismissed: state.tourDismissed,
      }),
    }
  )
);
