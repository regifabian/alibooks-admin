"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeleteBookButton({
  id,
  title,
  className = "",
}: {
  id: string | number;
  title: string;
  className?: string;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleDelete = async () => {
    if (!confirm(`Yakin ingin menghapus buku "${title}"?`)) {
      return;
    }
    setIsDeleting(true);
    try {
      const { error } = await supabase.from("books").delete().eq("id", id);
      if (error) throw error;
      router.refresh();
    } catch (err) {
      alert("Gagal menghapus buku: " + (err instanceof Error ? err.message : "Error"));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={isDeleting}
      className={className}
    >
      {isDeleting ? "Deleting..." : "Delete"}
    </button>
  );
}
