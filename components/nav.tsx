import Link from "next/link";
import { BarChart3, Dumbbell, Upload, UsersRound } from "lucide-react";

export function Nav() {
  return <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-ink/90 backdrop-blur md:static md:border-b md:border-t-0">
    <div className="mx-auto flex max-w-5xl items-center justify-around px-4 py-2 md:justify-start md:gap-2">
      <Link className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm hover:bg-white/5" href="/upload"><Upload size={17}/>上传</Link>
      <Link className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm hover:bg-white/5" href="/classes"><Dumbbell size={17}/>课程</Link>
      <Link className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/5 md:px-4" href="/members"><UsersRound size={17}/>会员</Link>
      <Link className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm hover:bg-white/5" href="/statistics"><BarChart3 size={17}/>统计</Link>
    </div>
  </nav>;
}
