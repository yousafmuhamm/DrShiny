/**
 * Tiny dependency-free bar chart (inline SVG). Server-renderable.
 */
export default function MiniBarChart({
  data,
  height = 80,
}: {
  data: { date: string; count: number }[];
  height?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const gap = 4;
  const barWidth = 100 / data.length;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        className="h-20 w-full"
        role="img"
        aria-label="Bookings over the last 14 days"
      >
        {data.map((d, i) => {
          const h = (d.count / max) * (height - 4);
          const x = i * barWidth;
          return (
            <rect
              key={d.date}
              x={x + gap / 2}
              y={height - h}
              width={barWidth - gap}
              height={h || 1}
              rx={1.5}
              className="fill-teal-500"
            >
              <title>{`${d.date}: ${d.count}`}</title>
            </rect>
          );
        })}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{data[0]?.date.slice(5)}</span>
        <span>{data[data.length - 1]?.date.slice(5)}</span>
      </div>
    </div>
  );
}
