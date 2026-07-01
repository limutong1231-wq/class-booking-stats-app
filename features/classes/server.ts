import { classService } from "@/services/class.service";
export const getClassList = () => classService.list();
export const getClassDetail = (id: string) => classService.getById(id);
export const isClassDataConfigured = () => classService.isConfigured();
