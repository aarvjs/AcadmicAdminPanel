export default function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = "violet",
}) {
  const accentMap = {
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-sky-50 text-sky-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs hover:border-violet-200 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
            {label}
          </p>
          <p className="text-2xl font-semibold text-slate-900 mt-1.5 tracking-tight">
            {value}
          </p>
          {subtext && (
            <p className="text-xs text-slate-500 mt-1 truncate">{subtext}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              accentMap[accent] || accentMap.violet
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
