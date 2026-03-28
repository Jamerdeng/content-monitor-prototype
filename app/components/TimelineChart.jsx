function shortDateLabel(dateStr) {
  return dateStr.slice(5);
}

export default function TimelineChart({ points, selectedDate, onSelect, title, subtitle }) {
  const maxHeat = Math.max(...points.map((item) => item.heat), 1);

  return (
    <section className="rounded-xl border border-gray-200 bg-[#faf8f3] p-4">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {subtitle ? <p className="mt-1 text-xs text-gray-500">{subtitle}</p> : null}

      <div className="mt-4 overflow-x-auto">
        <div className="flex min-w-[720px] items-end gap-3">
          {points.map((point) => {
            const active = selectedDate === point.date;
            const height = Math.max(18, Math.round((point.heat / maxHeat) * 100));
            return (
              <button
                key={point.date}
                onClick={() => onSelect(point.date)}
                className="flex w-20 flex-col items-center gap-2"
              >
                <div className="flex h-28 items-end">
                  <span
                    className={`w-8 rounded-t-md transition-all ${active ? "bg-brand" : "bg-gray-300 hover:bg-gray-400"}`}
                    style={{ height: `${height}%` }}
                  />
                </div>
                <span className={`text-xs font-medium ${active ? "text-brand" : "text-gray-500"}`}>{shortDateLabel(point.date)}</span>
                <span className="text-[10px] text-gray-400">{point.count} 条</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
