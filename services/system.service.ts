import { classService } from "@/services/class.service";
import { visionService } from "@/services/vision.service";

export const systemService = {
  async getStatus() { return { visionProvider: visionService.providerName(), supabaseConnected: await classService.healthCheck() }; },
};
