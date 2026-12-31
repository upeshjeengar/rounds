import { storageMode } from "../../store.mjs";
import { isAuthConfigured, authMode } from "../../auth.mjs";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(
    {
      ok: true,
      storage: storageMode(),
      authConfigured: isAuthConfigured(),
      authMode: authMode(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
