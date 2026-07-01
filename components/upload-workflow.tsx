"use client";

import { ChangeEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ImagePlus, LoaderCircle } from "lucide-react";
import { UPLOAD_DRAFT_SESSION_KEY, type PendingClassUpload } from "@/features/uploads/draft";

type ApiError = { error: string; upload_id?: string };

export function UploadWorkflow() {
  const router = useRouter();
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function recognize(event: ChangeEvent<HTMLInputElement>) {
    const image = event.target.files?.[0];
    if (!image) return;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(image)); setBusy(true); setError("");
    const body = new FormData(); body.set("image", image);
    try {
      const response = await fetch("/api/upload", { method: "POST", body });
      const payload = await response.json() as PendingClassUpload | ApiError;
      if (!response.ok || "error" in payload) {
        if ("upload_id" in payload && payload.upload_id) { router.push(`/upload/result/${payload.upload_id}`); return; }
        throw new Error("error" in payload ? payload.error : "上传失败");
      }
      sessionStorage.setItem(UPLOAD_DRAFT_SESSION_KEY, JSON.stringify(payload));
      router.push(`/upload/result/${payload.upload_id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "上传失败，请稍后重试");
      setBusy(false); event.target.value = "";
    }
  }

  return <div className="space-y-5">
    <label className="card flex min-h-52 cursor-pointer flex-col items-center justify-center gap-3 border-dashed p-6 text-center transition hover:border-lime/50">
      {preview ? <img src={preview} alt="课程截图预览" className="max-h-80 rounded-xl object-contain"/> : <><span className="rounded-2xl bg-lime/10 p-4 text-lime"><ImagePlus/></span><div><p className="font-medium">选择一张课程截图</p><p className="mt-1 text-xs text-zinc-500">Mock 模式返回本地示例，最大 10MB</p></div></>}
      <input className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={recognize} disabled={busy}/>
    </label>
    {busy && <div className="card flex items-center gap-3 p-4 text-sm"><LoaderCircle className="animate-spin text-lime" size={18}/>正在上传并识别，完成后进入结果页…</div>}
    {error && <div className="card flex items-start gap-3 border-red-500/20 p-4 text-sm text-red-300"><AlertTriangle className="mt-0.5 shrink-0" size={18}/>{error}</div>}
  </div>;
}
