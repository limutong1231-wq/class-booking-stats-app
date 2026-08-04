import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, BarChart3, Clock3, MapPin, UserRound } from "lucide-react";
import { getClassDetail } from "@/features/classes/server";
import { ClassAttendanceManager } from "@/components/class-attendance-manager";

export const dynamic = "force-dynamic";

export default async function ClassDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getClassDetail(id).catch(() => null);
  if (!data) notFound();
  return <div className="mx-auto max-w-2xl"><Link href="/classes" className="mb-5 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-white"><ArrowLeft size={16}/>返回课程列表</Link><header className="mb-6"><p className="text-sm text-lime">课程详情</p><h1 className="mt-1 text-3xl font-bold">{data.course_name}</h1><div className="mt-4 grid gap-2 text-sm text-zinc-400 sm:grid-cols-3"><span className="flex items-center gap-2"><Clock3 size={15}/>{new Date(data.class_time).toLocaleString("zh-CN", { dateStyle: "medium", timeStyle: "short" })}</span><span className="flex items-center gap-2"><MapPin size={15}/>{data.store_name || "未填写门店"}</span><span className="flex items-center gap-2"><UserRound size={15}/>{data.coach_name || "未填写教练"}</span></div></header>
    <ClassAttendanceManager classId={data.id} attendees={data.class_attendees}/>
    <div className="mt-5 grid grid-cols-2 gap-3"><Link className="btn-ghost gap-2" href="/classes"><ArrowLeft size={16}/>课程列表</Link><Link className="btn-primary gap-2" href="/statistics"><BarChart3 size={16}/>查看统计</Link></div>
  </div>;
}
