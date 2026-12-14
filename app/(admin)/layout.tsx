import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-page md:flex-row">
      <Suspense
        fallback={
          <aside className="m-4 mb-0 h-16 shrink-0 rounded-panel bg-forest md:mb-4 md:h-auto md:w-19 lg:w-60" />
        }
      >
        <Sidebar />
      </Suspense>
      <main className="min-w-0 flex-1 overflow-y-auto px-4 py-6 md:px-6 md:py-8">{children}</main>
    </div>
  );
}
