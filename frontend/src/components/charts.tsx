"use client";

/**
 * Lightweight bar chart component using pure CSS.
 * No external chart library needed.
 */
export function BarChart({
  data,
  color = "bg-brand-500",
  height = 200,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {data.map((d, i) => {
        const h = (d.value / max) * 100;
        return (
          <div key={i} className="group relative flex flex-1 flex-col items-center justify-end">
            {/* Tooltip */}
            <div className="pointer-events-none absolute -top-8 hidden rounded bg-gray-900 px-2 py-1 text-xs text-white group-hover:block dark:bg-gray-700">
              {d.value}
            </div>
            {/* Bar */}
            <div
              className={`w-full min-w-[4px] rounded-t ${color} transition-all group-hover:opacity-80`}
              style={{ height: `${Math.max(h, 2)}%` }}
            />
            {/* Label */}
            <span className="mt-1 text-[9px] text-gray-400 dark:text-gray-500 truncate w-full text-center">
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Lightweight area/line chart using SVG. No dependencies.
 */
export function AreaChart({
  data,
  color = "#7c3aed",
  height = 200,
}: {
  data: { label: string; value: number }[];
  color?: string;
  height?: number;
}) {
  if (data.length === 0) return <div style={{ height }} className="flex items-center justify-center text-sm text-gray-400">No data</div>;

  const max = Math.max(...data.map((d) => d.value), 1);
  const w = 100;
  const h = height;
  const padding = 2;

  const points = data.map((d, i) => ({
    x: padding + (i / Math.max(data.length - 1, 1)) * (w - padding * 2),
    y: h - padding - (d.value / max) * (h - padding * 2),
  }));

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const area = `${line} L ${points[points.length - 1].x} ${h} L ${points[0].x} ${h} Z`;

  return (
    <div className="relative w-full" style={{ height }}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-full w-full">
        {/* Area fill */}
        <path d={area} fill={color} fillOpacity={0.1} />
        {/* Line */}
        <path d={line} fill="none" stroke={color} strokeWidth={0.5} strokeLinecap="round" strokeLinejoin="round" />
        {/* Dots */}
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={0.8} fill={color} />
        ))}
      </svg>
      {/* X-axis labels */}
      <div className="mt-1 flex justify-between">
        {data.length <= 15
          ? data.map((d, i) => (
              <span key={i} className="text-[9px] text-gray-400 dark:text-gray-500">
                {d.label.slice(5)}
              </span>
            ))
          : [0, Math.floor(data.length / 2), data.length - 1].map((i) => (
              <span key={i} className="text-[9px] text-gray-400 dark:text-gray-500">
                {data[i]?.label.slice(5)}
              </span>
            ))}
      </div>
    </div>
  );
}
