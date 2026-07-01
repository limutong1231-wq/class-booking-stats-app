"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CheckCircle2, Clock3, ExternalLink, Loader2, Save } from "lucide-react";
import type { ClassAttendeeView } from "@/types";

export function ClassAttendanceManager({ classId, attendees: initialAttendees }: { classId: string; attendees: ClassAttendeeView[] }) {
  const router = useRouter();
  const [attendees, setAttendees] = useState(initialAttendees);
  const [savedAttendees, setSavedAttendees] = useState(initialAttendees);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const dirty = useMemo(() => attendees.some((item, index) => item.checked_in !== savedAttendees[index]?.checked_in), [attendees, savedAttendees]);
  const checkedIn = attendees.filter((item) => item.checked_in);
  const absent = attendees.filter((item) => !item.checked_in);

  function toggle(id: string) {
    setAttendees((current) => current.map((item) => item.id === id ? { ...item, checked_in: !item.checked_in } : item));
    setState("idle");
    setMessage("");
  }

  async function save() {
    setState("saving");
    setMessage("");
    try {
      const response = await fetch(`/api/classes/${classId}/attendance`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attendees: attendees.map((item) => ({ attendee_id: item.id, checked_in: item.checked_in })) }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "保存签到失败");
      setSavedAttendees(attendees);
      setState("saved");
      setMessage("签到状态已保存，会员与统计数据已更新");
      router.refresh();
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "保存签到失败");
    }
  }

  return <>
    <div className="mb-3 flex items-end justify-between"><div><h2 className="font-semibold">签到管理</h2><p className="mt-1 text-xs text-zinc-500">点击会员切换状态，完成后统一保存</p></div><span className="text-sm text-zinc-500">共 {attendees.length} 人</span></div>
    <div className="space-y-5">
      <AttendanceGroup title="已签到会员" hint={`${checkedIn.length} 人 · 计入统计`} attendees={checkedIn} checkedIn onToggle={toggle}/>
      <AttendanceGroup title="未签到会员" hint={`${absent.length} 人 · 不计入统计`} attendees={absent} checkedIn={false} onToggle={toggle}/>
    </div>
    <div className="sticky bottom-4 mt-5 rounded-2xl border border-white/10 bg-zinc-950/95 p-3 shadow-2xl backdrop-blur">
      <button type="button" className="btn-primary w-full gap-2 disabled:cursor-not-allowed disabled:opacity-40" disabled={!dirty || state === "saving"} onClick={save}>
        {state === "saving" ? <Loader2 className="animate-spin" size={17}/> : <Save size={17}/>} {state === "saving" ? "正在保存…" : dirty ? "保存签到状态" : "签到状态已保存"}
      </button>
      {message && <p role="status" className={`mt-2 text-center text-xs ${state === "error" ? "text-red-300" : "text-lime"}`}>{message}</p>}
    </div>
  </>;
}

function AttendanceGroup({ title, hint, attendees, checkedIn, onToggle }: { title: string; hint: string; attendees: ClassAttendeeView[]; checkedIn: boolean; onToggle: (id: string) => void }) {
  return <section><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-medium">{title}</h3><span className="text-xs text-zinc-600">{hint}</span></div><div className="card divide-y divide-white/5">
    {!attendees.length && <p className="px-4 py-5 text-center text-sm text-zinc-600">暂无会员</p>}
    {attendees.map((attendee) => <div className="flex items-center gap-2 px-3 py-2.5" key={attendee.id}>
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left transition hover:bg-white/[.03]" aria-pressed={attendee.checked_in} onClick={() => onToggle(attendee.id)}>
        {checkedIn ? <CheckCircle2 className="shrink-0 text-lime" size={19}/> : <Clock3 className="shrink-0 text-amber-300" size={19}/>}<span className="min-w-0 flex-1 truncate">{attendee.username}</span><span className={`rounded-full px-2 py-1 text-xs ${checkedIn ? "bg-lime/10 text-lime" : "bg-amber-400/10 text-amber-200"}`}>{checkedIn ? "已签到" : "未签到"}</span>
      </button>
      <Link href={`/members/${encodeURIComponent(attendee.username)}`} aria-label={`查看${attendee.username}的会员详情`} className="rounded-lg p-2 text-zinc-600 transition hover:bg-white/5 hover:text-white"><ExternalLink size={16}/></Link>
    </div>)}
  </div></section>;
}
