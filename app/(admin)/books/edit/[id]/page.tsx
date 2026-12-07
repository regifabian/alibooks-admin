import { Suspense } from "react";
import Link from "next/link";
import BookForm from "@/components/BookForm";

async function EditBookContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookForm bookId={id} />;
}

export default function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold" style={{ color: "#1a3a2a" }}>
          Edit Book
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          <Link href="/books" className="hover:underline">
            Books
          </Link>
          {" / Edit Book"}
        </p>
      </div>

      <Suspense
        fallback={
          <div className="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400 text-sm">
            Memuat form edit...
          </div>
        }
      >
        <EditBookContent params={params} />
      </Suspense>
    </div>
  );
}
