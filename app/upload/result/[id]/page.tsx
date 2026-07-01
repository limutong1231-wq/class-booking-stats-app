import { notFound } from "next/navigation";
import { CheckCircle2, Clock3, ImageIcon, TriangleAlert } from "lucide-react";
import { getScreenshotUpload } from "@/features/uploads/server";
import { UploadResultActions } from "@/components/upload-result-actions";

export const dynamic = "force-dynamic";

export default async function UploadResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const upload = await getScreenshotUpload(id).catch(() => null);
  if (!upload) notFound();
  const recognized = upload.upload_status === "recognized";

  return <div className="mx-auto max-w-2xl"><header className="mb-6"><p className="text-sm text-lime">上传结果</p><h1 className="mt-1 text-3xl font-bold">{recognized ? "截图上传成功" : "截图已保存"}</h1><p className="mt-2 text-sm text-zinc-500">图片已写入 Supabase Storage，并生成上传记录。</p></header>
    <section className="card overflow-hidden"><img src={upload.image_url} alt="已上传课程截图" className="max-h-[28rem] w-full bg-black/30 object-contain"/><div className="space-y-3 p-5">
      <div className="flex items-center gap-3">{recognized ? <CheckCircle2 className="text-lime" size={20}/> : <TriangleAlert className="text-amber-300" size={20}/>}<div><p className="font-medium">{recognized ? "上传和识别已完成" : "图片识别未完成"}</p><p className="mt-0.5 text-xs text-zinc-500">{recognized ? "请继续人工确认课程信息" : "图片已安全保存，可返回后重新上传识别"}</p></div></div>
      <p className="flex items-center gap-2 text-xs text-zinc-500"><Clock3 size={14}/>{new Date(upload.uploaded_at).toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}</p>
      <p className="flex items-center gap-2 text-xs text-zinc-500"><ImageIcon size={14}/>状态：{statusLabel(upload.upload_status)}</p>
    </div></section><UploadResultActions uploadId={upload.id} recognized={recognized}/>
  </div>;
}

function statusLabel(status: string) { return status === "recognized" ? "已识别" : status === "recognition_failed" ? "识别失败" : "已上传"; }
