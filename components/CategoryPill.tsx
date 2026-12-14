import { categoryColor } from "@/lib/images";

/** Pill kategori dengan warna dari palet kategori, dibuat lembut. */
export default function CategoryPill({ name }: { name: string }) {
  const color = categoryColor(name);
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{
        backgroundColor: `color-mix(in srgb, ${color} 13%, white)`,
        color: `color-mix(in srgb, ${color} 45%, #14341f)`,
      }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <span className="truncate">{name}</span>
    </span>
  );
}
