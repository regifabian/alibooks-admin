import Link from "next/link";
import {
  ORDER_STATUSES,
  formatPrice,
  statusColor,
  statusLabel,
  type OrderStatus,
} from "@/lib/orders";

/** Ringkasan satu hari di Dashboard. */
export type DayStat = {
  key: string;
  label: string;
  date: string;
  count: number;
  value: number;
};

/** Garis kecil nilai pesanan per hari di kartu pendapatan. */
export function Sparkline({ days }: { days: DayStat[] }) {
  const width = 300;
  const height = 64;
  const max = Math.max(...days.map((d) => d.value), 1);
  const points = days.map((d, i) => ({
    x: (i / (days.length - 1)) * width,
    y: height - 4 - (d.value / max) * (height - 8),
  }));
  // Lengkung dengan titik kontrol di tengah, jadi garis tidak melewati nilai aslinya.
  const line = points
    .map((p, i) => {
      if (i === 0) return `M${p.x},${p.y}`;
      const prev = points[i - 1];
      const mid = (prev.x + p.x) / 2;
      return `C${mid},${prev.y} ${mid},${p.y} ${p.x},${p.y}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`Last 7 days: ${days.map((d) => `${d.date} ${formatPrice(d.value)}`).join(", ")}`}
      className="h-16 w-full overflow-visible"
    >
      <path d={`${line} L${width},${height} L0,${height} Z`} fill="white" fillOpacity="0.12" />
      <path d={line} fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Bagian tinggi grafik untuk bar tertinggi; sisanya ruang untuk angkanya. */
const BAR_AREA = 85;

export function OrdersBarChart({ days, todayKey }: { days: DayStat[]; todayKey: string }) {
  const maxDay = Math.max(...days.map((d) => d.count), 1);

  return (
    <div className="flex h-full flex-col">
      <div className="relative flex min-h-44 flex-1 items-end gap-3">
        {/* Garis bantu: 0, setengah, dan nilai tertinggi */}
        {[0, BAR_AREA / 2, BAR_AREA].map((bottom) => (
          <div
            key={bottom}
            aria-hidden="true"
            className="absolute inset-x-0 border-t border-dashed"
            style={{ bottom: `${bottom}%` }}
          />
        ))}
        {days.map((d) => {
          const isToday = d.key === todayKey;
          return (
            <div key={d.key} className="group relative flex h-full flex-1 flex-col items-center justify-end">
              {/* Tooltip */}
              <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-field bg-forest px-3 py-2 text-xs whitespace-nowrap text-white shadow-float group-hover:block">
                <div className="font-semibold">{d.date}</div>
                <div className="tabular-nums">{d.count} orders · {formatPrice(d.value)}</div>
              </div>
              {d.count > 0 && (
                <span className="mb-1.5 bg-surface px-1 text-xs font-bold text-forest">{d.count}</span>
              )}
              <div
                className={`w-full max-w-10 rounded-t-full transition-[filter] duration-200 group-hover:brightness-110 ${
                  d.count === 0 ? "bg-mint" : isToday ? "bg-brand" : "bg-linear-to-t from-leaf to-moss"
                }`}
                style={{ height: d.count > 0 ? `${(d.count / maxDay) * BAR_AREA}%` : 4 }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-3">
        {days.map((d) => (
          <div
            key={d.key}
            className={`flex-1 text-center text-xs ${d.key === todayKey ? "font-bold text-forest" : "text-sage"}`}
          >
            {d.key === todayKey ? "Today" : d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Donut status pesanan. Angka tiap status ada di daftar sebelahnya. */
export function OrderStatusDonut({
  counts,
  total,
}: {
  counts: Record<OrderStatus, number>;
  total: number;
}) {
  const shown = ORDER_STATUSES.filter((s) => counts[s] > 0);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const gap = shown.length > 1 ? 3 : 0;
  const segments = shown.map((s, i) => {
    const before = shown.slice(0, i).reduce((sum, prev) => sum + counts[prev], 0);
    return {
      status: s,
      start: (before / total) * circumference,
      length: Math.max((counts[s] / total) * circumference - gap, 1),
    };
  });

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-5">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" role="img" aria-label="Order Status">
          {segments.map((seg) => (
            <circle
              key={seg.status}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={statusColor[seg.status]}
              strokeWidth="16"
              strokeDasharray={`${seg.length} ${circumference - seg.length}`}
              strokeDashoffset={-seg.start}
            >
              <title>{`${statusLabel[seg.status]}: ${counts[seg.status]}`}</title>
            </circle>
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl leading-none font-bold text-forest">{total}</span>
          <span className="mt-1 text-xs text-sage">orders</span>
        </div>
      </div>

      <div className="flex min-w-52 flex-1 flex-col gap-1">
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/orders?status=${s}`}
            className="flex items-center justify-between gap-3 rounded-full px-3 py-2 text-sm transition-colors duration-200 hover:bg-mint"
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: statusColor[s] }} />
              {statusLabel[s]}
            </span>
            <span className="flex tabular-nums">
              <span className="font-bold">{counts[s]}</span>
              <span className="w-11 text-right text-sage">{Math.round((counts[s] / total) * 100)}%</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
