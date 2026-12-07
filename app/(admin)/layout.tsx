import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen bg-gray-200 overflow-hidden">
      <Suspense fallback={<aside className="w-64 bg-[#1a3a2a] h-screen" />}>
        <Sidebar />
      </Suspense>
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}
