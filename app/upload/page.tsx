import { UploadWorkflow } from "@/components/upload-workflow";

export default function UploadPage() {
  return <div className="mx-auto max-w-2xl"><header className="mb-6"><p className="text-sm text-lime">第 1 步 / 2</p><h1 className="mt-1 text-3xl font-bold tracking-tight">上传课程截图</h1><p className="mt-2 text-sm text-zinc-500">识别完成后将自动进入人工确认页面。</p></header><UploadWorkflow/></div>;
}
