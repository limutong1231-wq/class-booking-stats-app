"use client";

import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { UPLOAD_DRAFT_SESSION_KEY } from "@/features/uploads/draft";

export function UploadResultActions({ uploadId, recognized }: { uploadId: string; recognized: boolean }) {
  const [canConfirm, setCanConfirm] = useState(false);
  useEffect(() => { setCanConfirm(recognized && hasMatchingDraft(uploadId)); }, [recognized, uploadId]);
  return <div className="mt-5 grid gap-3 sm:grid-cols-2">
    <Link className="btn-ghost gap-2" href="/upload"><RotateCcw size={16}/>重新上传</Link>
    {canConfirm ? <Link className="btn-primary gap-2" href="/upload/confirm">继续人工确认<ArrowRight size={16}/></Link> : <span className="btn-primary cursor-not-allowed gap-2 opacity-40">无法继续确认</span>}
  </div>;
}

function hasMatchingDraft(uploadId: string) {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(UPLOAD_DRAFT_SESSION_KEY);
    return raw ? (JSON.parse(raw) as { upload_id?: string }).upload_id === uploadId : false;
  } catch { return false; }
}
