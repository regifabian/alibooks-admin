import Link from "next/link";
import BookForm from "@/components/BookForm";
import PageHeader from "@/components/PageHeader";

export default function AddBookPage() {
  return (
    <div>
      <PageHeader
        title="Add Book"
        subtitle={
          <>
            <Link href="/books" className="hover:underline">
              Books
            </Link>
            {" / Add Book"}
          </>
        }
      />
      <BookForm />
    </div>
  );
}
