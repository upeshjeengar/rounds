import { clearSessionCookie, sameOrigin } from "../../../auth.mjs";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!sameOrigin(req)) {
    return Response.json({ message: "Invalid origin" }, { status: 403 });
  }
  return Response.json(
    { ok: true },
    {
      headers: {
        "Set-Cookie": clearSessionCookie(req),
        "Cache-Control": "no-store",
      },
    },
  );
}
