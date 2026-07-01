"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, LoaderCircle, Plus, Trash2 } from "lucide-react";
import { visionExtractionSchema, type AttendanceStatus, type VisionConfirmationDraft } from "@/types/vision";
import { UPLOAD_DRAFT_SESSION_KEY, type PendingClassUpload } from "@/features/uploads/draft";

const statusLabels: Record<AttendanceStatus, string> = {
  checked_in: "已签到", booked: "已预约", absent: "缺席", cancelled: "已取消", unknown: "待确认",
};

export function ConfirmationWorkflow() {
  const router = useRouter();
  const [pending, setPending] = useState<PendingClassUpload | null>(null);
  const [draft, setDraft] = useState<VisionConfirmationDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(UPLOAD_DRAFT_SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PendingClassUpload;
      const extracted = visionExtractionSchema.parse(parsed.extracted);
      setPending({ ...parsed, extracted }); setDraft(extracted);
    } catch { sessionStorage.removeItem(UPLOAD_DRAFT_SESSION_KEY); }
    finally { setLoaded(true); }
  }, []);

  async function save() {
    if (!pending || !draft) return;
    const cleaned = { ...draft, course_name: draft.course_name.trim(), store_name: draft.store_name.trim(), coach_name: draft.coach_name.trim(), attendees: draft.attendees.map((item) => ({ ...item, username: item.username.trim() })).filter((item) => item.username) };
    const validation = visionExtractionSchema.safeParse(cleaned);
    if (!validation.success || !cleaned.course_name || !cleaned.class_time || cleaned.attendees.length === 0) {
      setError("请填写课程名称、日期时间，并保留至少一位有效用户"); return;
    }
    setSaving(true); setError("");
    try {
      const response = await fetch("/api/classes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source_image_url: pending.image_url, image_hash: pending.image_hash, vision: validation.data }) });
      const result = await response.json() as { id?: string; error?: string };
      if (!response.ok || !result.id) throw new Error(result.error || "保存失败");
      sessionStorage.removeItem(UPLOAD_DRAFT_SESSION_KEY);
      router.push(`/classes/${result.id}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "保存失败"); setSaving(false); }
  }

  if (!loaded) return <div className="card flex items-center gap-3 p-4 text-sm"><LoaderCircle className="animate-spin text-lime" size={18}/>正在读取识别结果…</div>;
  if (!pending || !draft) return <div className="card p-8 text-center"><p className="text-sm text-zinc-400">没有待确认的课程，请先上传截图。</p><Link className="btn-primary mt-5" href="/upload">返回上传</Link></div>;

  const patch = (field: "course_name" | "class_time" | "store_name" | "coach_name", value: string) => setDraft({ ...draft, [field]: value });
  return <div className="space-y-5">
    <section className="card space-y-5 p-4 md:p-6">
      <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3"><p className="font-semibold text-amber-200">识别结果待确认</p><p className="mt-1 text-xs text-amber-100/60">请重点核对用户名和签到状态，确认前不会计入统计。</p></div>
      <div className="flex items-start gap-4"><img src={pending.image_url} alt="已上传课程截图" className="h-20 w-16 rounded-lg object-cover"/><div><span className="rounded-full bg-lime/10 px-2 py-1 text-xs uppercase text-lime">{pending.provider} provider</span><h2 className="mt-2 text-xl font-semibold">人工确认</h2><p className="text-xs text-zinc-500">修改完成后保存，随后自动进入课程详情。</p></div></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="课程名称" value={draft.course_name} onChange={(value) => patch("course_name", value)}/>
        <Field label="日期时间" type="datetime-local" value={toLocalInput(draft.class_time)} onChange={(value) => patch("class_time", value ? new Date(value).toISOString() : "")}/>
        <Field label="门店" value={draft.store_name} onChange={(value) => patch("store_name", value)}/>
        <Field label="教练" value={draft.coach_name} onChange={(value) => patch("coach_name", value)}/>
      </div>
      <div className="space-y-2"><div className="flex items-center justify-between"><h3 className="font-medium">用户列表 <span className="text-zinc-500">({draft.attendees.length})</span></h3><button className="btn-ghost gap-1 !px-3 !py-2" type="button" onClick={() => setDraft({ ...draft, attendees: [...draft.attendees, { username: "", attendance_status: "checked_in" }] })}><Plus size={15}/>添加</button></div>
        {draft.attendees.map((attendee, index) => <div className="grid grid-cols-[1fr_auto_auto] items-center gap-2" key={index}><input className="field" aria-label={`用户 ${index + 1}`} value={attendee.username} onChange={(event) => { const attendees = [...draft.attendees]; attendees[index] = { ...attendee, username: event.target.value }; setDraft({ ...draft, attendees }); }}/><select className="field !w-auto" aria-label={`用户 ${index + 1}签到状态`} value={attendee.attendance_status} onChange={(event) => { const attendees = [...draft.attendees]; attendees[index] = { ...attendee, attendance_status: event.target.value as AttendanceStatus }; setDraft({ ...draft, attendees }); }}>{Object.entries(statusLabels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select><button className="rounded-lg p-2 text-zinc-500 hover:text-red-400" type="button" aria-label={`删除用户 ${index + 1}`} onClick={() => setDraft({ ...draft, attendees: draft.attendees.filter((_, i) => i !== index) })}><Trash2 size={17}/></button></div>)}
      </div>
      {error && <div className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-300"><AlertTriangle className="mt-0.5 shrink-0" size={17}/>{error}</div>}
      <button className="btn-primary sticky bottom-20 z-10 w-full gap-2 py-3.5 text-base shadow-xl shadow-lime/10 md:static" disabled={saving} onClick={save}>{saving ? <LoaderCircle className="animate-spin" size={18}/> : <Check size={18}/>}确认课程并保存</button>
    </section>
    <section className="card overflow-hidden"><div className="border-b border-white/10 px-4 py-3"><h2 className="font-medium">待保存 JSON</h2></div><pre className="max-h-80 overflow-auto p-4 text-xs leading-5 text-zinc-300">{JSON.stringify(draft, null, 2)}</pre></section>
  </div>;
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) { return <label><span className="label">{label}</span><input className="field" type={type} value={value} onChange={(event) => onChange(event.target.value)}/></label>; }
function toLocalInput(value: string) { if (!value) return ""; const date = new Date(value); return Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); }
