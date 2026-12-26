"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  AppendRippleResult,
  ExportHistoryItem,
  GuardrailRule,
  HiddenOpportunity,
  Project,
  ProjectVersion,
  SourceMaterial,
  ChatMessage,
} from "@/types/flowview";
import { SEED_EXPORT_HISTORY, SEED_PROJECTS } from "@/data/seed-projects";
import { buildProjectFromOpportunity } from "@/lib/sales-collab-kit";

function cloneData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

interface FlowViewState {
  projects: Project[];
  exportHistory: ExportHistoryItem[];
  customApiKey: string;
  tourDismissed: boolean;

  addProject: (project: Project) => void;
  deleteProject: (projectId: string) => void;
  toggleProjectCompleted: (projectId: string) => void;
  setActiveVersion: (projectId: string, versionId: string) => void;
  addVersion: (projectId: string, version: ProjectVersion) => void;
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

export const useFlowViewStore = create<FlowViewState>()(
  persist(
    (set) => ({
      projects: cloneData(SEED_PROJECTS),
      exportHistory: cloneData(SEED_EXPORT_HISTORY),
      customApiKey: "",
      tourDismissed: false,

      addProject: (project) =>
        set((state) => ({
          projects: [project, ...state.projects],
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

      updateVersion: (projectId, versionId, patch) =>
        set((state) => ({
          projects: updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => ({ ...v, ...patch })
          ),
        })),

      resolveIssue: (projectId, versionId, issueId) =>
        set((state) => ({
          projects: updateProjectVersion(
            state.projects,
            projectId,
            versionId,
            (v) => ({
              ...v,
              issues: v.issues.map((iss) =>
                iss.id === issueId ? { ...iss, resolved: true } : iss
              ),
            })
          ),
        })),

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
        set((state) => ({
          projects: state.projects.map((p) => {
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
              versions: nextVersions,
              gaps: [...updatedGaps, ...addedGaps],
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

      setCustomApiKey: (key) => set({ customApiKey: key.trim() }),

      setTourDismissed: (dismissed) => set({ tourDismissed: dismissed }),

      resetDemoData: () =>
        set({
          projects: cloneData(SEED_PROJECTS),
          exportHistory: cloneData(SEED_EXPORT_HISTORY),
          tourDismissed: false,
        }),
    }),
    {
      name: "flowview-workspace-v3",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        projects: state.projects,
        exportHistory: state.exportHistory,
        customApiKey: state.customApiKey,
        tourDismissed: state.tourDismissed,
      }),
    }
  )
);
