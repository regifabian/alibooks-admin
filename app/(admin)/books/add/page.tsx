import Link from "next/link";
import BookForm from "@/components/BookForm";

export default function AddBookPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold" style={{ color: "#1a3a2a" }}>
          Add Book
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          <Link href="/books" className="hover:underline">
            Books
          </Link>
          {" / Add Book"}
        </p>
      </div>
      <BookForm />
    </div>
  );
}
