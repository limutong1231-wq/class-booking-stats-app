"use client";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useState } from "react";

export function DeleteClassButton({ id }: { id: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false);
  return <button className="rounded-lg p-2 text-zinc-500 hover:bg-red-500/10 hover:text-red-400" disabled={busy} aria-label="删除课程" onClick={async (event) => {
    event.stopPropagation(); if (!confirm("确认删除这节课？相关用户记录也会删除。")) return;
    setBusy(true); const response = await fetch(`/api/classes/${id}`, { method: "DELETE" }); setBusy(false);
    if (!response.ok) return alert("删除失败"); router.refresh();
  }}><Trash2 size={17}/></button>;
}
