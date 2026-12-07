"use client";

import { useState } from "react";
import { resolveImageSrc } from "@/lib/images";

export default function BookCover({
  src,
  alt,
  fit = "cover",
}: {
  src?: string;
  alt: string;
  fit?: "cover" | "contain";
}) {
  const imageSrc = resolveImageSrc(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!imageSrc || failedSrc === imageSrc) {
    return (
      <div className="w-full h-full bg-[#1a3a2a] flex items-center justify-center text-white text-xs font-bold p-1 text-center">
        {alt ? alt.slice(0, 2).toUpperCase() : "BK"}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageSrc}
      alt={alt}
      className={`w-full h-full ${fit === "contain" ? "object-contain" : "object-cover"}`}
      onError={() => setFailedSrc(imageSrc)}
    />
  );
}
