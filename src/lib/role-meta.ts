import type { AudienceRole } from "@/types/flowview";

export interface RoleMeta {
  label: string;
  shortLabel: string;
  dotColor: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
}

export const ROLE_META: Record<AudienceRole, RoleMeta> = {
  client: {
    label: "业主白标版",
    shortLabel: "业主",
    dotColor: "bg-[#0284C7]",
    textColor: "text-[#0284C7]",
    bgColor: "bg-[#E0F2FE]",
    borderColor: "border-[#BAE6FD]",
  },
  partner: {
    label: "渠道报价版",
    shortLabel: "渠道",
    dotColor: "bg-[#D97706]",
    textColor: "text-[#D97706]",
    bgColor: "bg-[#FEF3C7]",
    borderColor: "border-[#FDE68A]",
  },
  internal: {
    label: "内部推进版",
    shortLabel: "内部",
    dotColor: "bg-[#7C3AED]",
    textColor: "text-[#7C3AED]",
    bgColor: "bg-[#EDE9FE]",
    borderColor: "border-[#DDD6FE]",
  },
};

export function getRoleMeta(role: AudienceRole): RoleMeta {
  return ROLE_META[role] ?? ROLE_META.client;
}
