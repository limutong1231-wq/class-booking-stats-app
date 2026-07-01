import { ConfirmationWorkflow } from "@/components/confirmation-workflow";

export default function ConfirmUploadPage() {
  return <div className="mx-auto max-w-2xl"><header className="mb-6"><p className="text-sm text-lime">第 2 步 / 2</p><h1 className="mt-1 text-3xl font-bold tracking-tight">确认课程信息</h1><p className="mt-2 text-sm text-zinc-500">请核对课程与用户名，确认后才会计入统计。</p></header><ConfirmationWorkflow/></div>;
}
