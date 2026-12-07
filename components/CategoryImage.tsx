"use client";

import { useState } from "react";
import { categoryColor, resolveImageSrc } from "@/lib/images";

/**
 * Gambar kategori. Kalau kosong / gagal dimuat → tampilkan gambar default
 * berupa huruf pertama nama kategori dengan warna sesuai abjad
 * (sama seperti yang tampil di app Flutter).
 */
export default function CategoryImage({
  src,
  name,
  size = 48,
}: {
  src?: string | null;
  name: string;
  size?: number;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imageSrc = resolveImageSrc(src);

  if (!imageSrc || failedSrc === imageSrc) {
    return (
      <div
        className="rounded-xl flex items-center justify-center text-white font-bold flex-shrink-0"
        style={{
          width: size,
          height: size,
          backgroundColor: categoryColor(name || "?"),
          fontSize: size * 0.42,
        }}
      >
        {(name.trim()[0] || "?").toUpperCase()}
      </div>
    );
  }

  return (
    <div
      className="rounded-xl bg-white border border-gray-200 flex items-center justify-center p-1.5 flex-shrink-0"
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageSrc}
        alt={name}
        className="w-full h-full object-contain"
        onError={() => setFailedSrc(imageSrc)}
      />
    </div>
  );
}
