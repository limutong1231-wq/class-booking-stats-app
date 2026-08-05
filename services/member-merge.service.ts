import { memberIdentityRepository } from "@/repositories/member-identity.repository";
import type { MemberMergePreview, MemberMergeService, MergeMembersInput } from "@/types";

export const memberMergeService: MemberMergeService = {
  findPotentialDuplicates: () => memberIdentityRepository.potentialDuplicates(),
  async previewMerge(input: MergeMembersInput): Promise<MemberMergePreview> {
    if (input.source_member_id === input.target_member_id) throw new Error("源会员与目标会员不能相同");
    return { source_member_id: input.source_member_id, target_member_id: input.target_member_id, attendance_count: 0, alias_count: 0, warnings: ["Sprint 4 仅提供合并契约，不执行数据变更"] };
  },
  async mergeMembers(): Promise<never> {
    throw new Error("会员合并尚未启用，需要单独审批、审计记录和回滚方案");
  },
};
