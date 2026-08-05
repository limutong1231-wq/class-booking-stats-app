import { memberIdentityRepository } from "@/repositories/member-identity.repository";

export const memberIdentityService = {
  diagnostics: () => memberIdentityRepository.diagnostics(),
};
