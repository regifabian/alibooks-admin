"use server";

import { refresh } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Tandai pesanan sebagai Completed. Hanya pesanan yang masih "processing"
 * (sudah dibayar) yang bisa diselesaikan. Pesanan yang belum dibayar tidak bisa
 * ditandai lunas dari admin; itu hanya dari konfirmasi Midtrans.
 */
export async function completeOrder(orderId: number): Promise<{ error?: string }> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("orders")
    .update({ status: "completed" })
    .eq("id", orderId)
    .eq("status", "processing")
    .select("id");

  if (error) return { error: error.message };
  if (!data || data.length === 0) {
    refresh();
    return { error: "Pesanan sudah tidak berstatus Processing." };
  }

  refresh();
  return {};
}
