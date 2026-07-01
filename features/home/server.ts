import { systemService } from "@/services/system.service";
export const getHomeStatus = () => systemService.getStatus();
