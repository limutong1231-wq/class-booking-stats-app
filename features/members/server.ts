import { memberService } from "@/services/member.service";
import type { MemberDetailQuery, MemberListQuery } from "@/types";

export const getMemberList = (query?: MemberListQuery) => memberService.list(query);
export const getMemberDetail = (id: string, query?: MemberDetailQuery) => memberService.getDetail(id, query);
