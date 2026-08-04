export default function StatisticsLoading() {
  return <div className="space-y-6" aria-label="正在加载统计数据"><div className="card h-32 animate-pulse bg-white/[.03]" /><div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{Array.from({ length: 5 }, (_, index) => <div className="card h-28 animate-pulse bg-white/[.03]" key={index} />)}</div><div className="card h-96 animate-pulse bg-white/[.03]" /></div>;
}
