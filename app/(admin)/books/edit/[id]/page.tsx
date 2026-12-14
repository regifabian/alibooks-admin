import { Suspense } from "react";
import Link from "next/link";
import BookForm from "@/components/BookForm";
import PageHeader from "@/components/PageHeader";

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
      <PageHeader
        title="Edit Book"
        subtitle={
          <>
            <Link href="/books" className="hover:underline">
              Books
            </Link>
            {" / Edit Book"}
          </>
        }
      />

      <Suspense
        fallback={
          <div className="card card-message">
            Memuat form edit...
          </div>
        }
      >
        <EditBookContent params={params} />
      </Suspense>
    </div>
  );
}
