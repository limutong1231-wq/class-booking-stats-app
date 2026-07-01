import { memberService } from "@/services/member.service";

export const getMemberList = (search?: string) => memberService.list(search);
export const getMemberDetail = (username: string) => memberService.getDetail(username);
