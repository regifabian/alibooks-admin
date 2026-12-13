"use client";

import { useState } from "react";
import { getInitials } from "@/lib/customers";

/** Foto profil customer. Kalau tidak ada atau gagal dimuat, tampil inisialnya. */
export default function CustomerAvatar({ src, name }: { src: string | null; name: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  return (
    <div
      className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center text-white text-base font-bold flex-shrink-0"
      style={{ backgroundColor: "#1a3a2a" }}
    >
      {src && failedSrc !== src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          className="w-full h-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}
