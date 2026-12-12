// Helper HTTP bersama: CORS, response JSON, dan penanganan error.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/** Error dengan pesan yang aman ditampilkan ke user (bahasa Indonesia). */
export class AppError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** Baca body JSON berbentuk object. */
export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new AppError(400, "Format permintaan tidak valid.");
  }
  return body as Record<string, unknown>;
}

/** Bungkus handler: tangani OPTIONS, batasi ke POST, dan ubah error jadi JSON. */
export function handle(fn: (req: Request) => Promise<Response>) {
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    if (req.method !== "POST") return json({ error: "Metode tidak didukung." }, 405);
    try {
      return await fn(req);
    } catch (e) {
      if (e instanceof AppError) return json({ error: e.message }, e.status);
      console.error("Error tidak terduga:", e);
      return json({ error: "Terjadi kesalahan di server. Coba lagi sebentar lagi." }, 500);
    }
  };
}
