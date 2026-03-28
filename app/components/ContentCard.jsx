import PlatformBadge from "./PlatformBadge";

function metricToNumber(raw) {
  if (!raw) return 0;
  const cleaned = raw.toLowerCase().replace(/,/g, "").trim();
  const value = Number.parseFloat(cleaned);
  if (Number.isNaN(value)) return 0;
  if (cleaned.includes("w")) return value * 10000;
  if (cleaned.includes("k")) return value * 1000;
  return value;
}

export default function ContentCard({ item }) {
  const isHighMetric = metricToNumber(item.metricValue) > 10000;

  return (
    <article className="group flex gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="h-28 w-28 flex-shrink-0 rounded-md bg-gray-200" />

      <div className="min-w-0 flex-1">
        <div className="mb-2 flex items-center justify-between gap-2">
          <PlatformBadge platform={item.platform} />
          <span className="text-xs text-gray-500">热度 {item.heat}</span>
        </div>

        <h3 className="line-clamp-2 text-sm font-semibold text-gray-900 md:text-base">{item.title}</h3>
        <p className="mt-1 text-xs text-gray-500 md:text-sm">{item.author}</p>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {item.tags?.map((tag) => (
              <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500">
                {tag}
              </span>
            ))}
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500">{item.metricLabel}</div>
            <div className={`text-lg font-bold ${isHighMetric ? "text-orange-600" : "text-gray-800"}`}>
              {item.metricValue}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
