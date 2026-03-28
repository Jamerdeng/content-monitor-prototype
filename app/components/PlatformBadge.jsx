const PLATFORM_COLORS = {
  小红书: "bg-rose-100 text-rose-600",
  抖音: "bg-sky-100 text-sky-700",
  微博: "bg-amber-100 text-amber-700",
  B站: "bg-blue-100 text-blue-700",
  快手: "bg-orange-100 text-orange-700",
  知乎: "bg-indigo-100 text-indigo-700"
};

export default function PlatformBadge({ platform, className = "" }) {
  const color = PLATFORM_COLORS[platform] || "bg-gray-100 text-gray-600";
  return (
    <span className={`inline-flex items-center rounded-full border border-gray-200 px-2.5 py-1 text-xs font-medium ${className}`}>
      <span className={`mr-1 inline-flex h-4 w-4 items-center justify-center rounded-sm text-[10px] font-bold ${color}`}>
        {platform?.[0] || "P"}
      </span>
      {platform}
    </span>
  );
}
