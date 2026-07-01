import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { DeleteClassButton } from "@/components/delete-class-button";
import { getClassList, isClassDataConfigured } from "@/features/classes/server";

export const dynamic = "force-dynamic";

export default async function ClassesPage() {
  if (!isClassDataConfigured()) return <ClassesShell><SetupNotice/></ClassesShell>;
  let data;
  try { data = await getClassList(); }
  catch (error) { return <ClassesShell><SetupNotice message={`读取课程失败：${error instanceof Error ? error.message : "未知错误"}`}/></ClassesShell>; }
  return <ClassesShell>
    <div className="space-y-3">{!data?.length && <div className="card p-10 text-center text-sm text-zinc-500">还没有课程，先去上传一张截图吧。</div>}
      {data.map((item) => <div className="card flex items-center gap-1 p-2 transition hover:border-white/20" key={item.id}>
        <Link href={`/classes/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2">
          <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="truncate font-semibold">{item.course_name}</h2><span className="flex shrink-0 items-center gap-1 text-xs text-zinc-500"><Users size={13}/>{item.attendee_count}</span></div>
            <p className="mt-1 text-sm text-zinc-400">{new Date(item.class_time).toLocaleString("zh-CN", { dateStyle: "medium", timeStyle: "short" })}</p><p className="mt-1 truncate text-xs text-zinc-600">{item.store_name || "未填写门店"} · {item.coach_name || "未填写教练"}</p></div>
          <ChevronRight className="text-zinc-600" size={18}/>
        </Link>
        <DeleteClassButton id={item.id}/>
      </div>)}</div>
  </ClassesShell>;
}

function ClassesShell({ children }: { children: React.ReactNode }) {
  return <div><header className="mb-6"><p className="text-sm text-lime">课程档案</p><h1 className="mt-1 text-3xl font-bold">已上传课程</h1></header>
    {children}</div>;
}

function SetupNotice({ message = "尚未配置 Supabase。请按 README 填写 .env.local 后重启开发服务器。" }: { message?: string }) {
  return <div className="card p-8 text-center"><p className="text-sm text-zinc-400">{message}</p><Link className="btn-primary mt-5" href="/upload">返回上传页</Link></div>;
}
