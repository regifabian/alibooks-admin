"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const menuItems = [
  {
    label: "Dashboard",
    href: "/",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    label: "Books",
    href: "/books",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    label: "Orders",
    href: "/orders",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <polyline points="10 9 9 9 8 9" />
      </svg>
    ),
  },
  {
    label: "Customers",
    href: "/customers",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/books" || href === "/orders") {
      return pathname === href || pathname.startsWith(href + "/");
    }
    return pathname === href;
  };

  // Di bawah `lg` hanya ikon yang tampil; di bawah `md` panelnya pindah ke atas.
  return (
    <aside className="m-4 mb-0 flex shrink-0 items-center gap-2 rounded-panel bg-linear-to-b from-forest to-[#1e5232] p-2.5 shadow-float md:mb-4 md:w-19 md:flex-col md:items-stretch md:gap-8 md:py-6 lg:w-60 lg:px-4 lg:py-7">
      {/* Logo */}
      <div className="flex items-center gap-3 md:justify-center lg:justify-start lg:px-2">
        {/* Logo berwarna hijau, jadi diberi latar putih supaya terlihat di sidebar. */}
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white">
          <Image src="/alibooks/icon/logo.webp" alt="" width={34} height={34} preload />
        </div>
        <div className="max-lg:sr-only">
          <div className="font-display text-lg leading-tight font-bold text-white">Ali Books</div>
          <div className="text-xs text-white/70">Admin Panel</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 justify-end gap-1.5 md:flex-col md:justify-start">
        {menuItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-current={active ? "page" : undefined}
              className={`flex items-center justify-center gap-3 rounded-full p-3 text-sm font-semibold transition-colors duration-200 focus-visible:outline-white lg:justify-start lg:px-4 ${
                active ? "bg-mint text-forest" : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className={active ? "text-leaf" : undefined}>{item.icon}</span>
              <span className="max-lg:sr-only">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
