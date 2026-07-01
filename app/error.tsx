"use client";
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return <div className="card mx-auto max-w-lg p-8 text-center"><h2 className="text-xl font-semibold">页面加载失败</h2><p className="mt-2 text-sm text-zinc-500">{error.message}</p><button className="btn-primary mt-5" onClick={reset}>重试</button></div>;
}
