import {
  verifyFirebaseIdToken,
  createSessionCookie,
  sameOrigin,
} from "../../../auth.mjs";
import { resolveWorkspace } from "../../../org.mjs";

export const dynamic = "force-dynamic";

export async function POST(req) {
  if (!sameOrigin(req)) {
    return Response.json({ message: "Invalid origin" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const idToken = body?.idToken;
  if (!idToken || typeof idToken !== "string") {
    return Response.json({ message: "Missing Google sign-in token." }, { status: 400 });
  }
  try {
    const user = await verifyFirebaseIdToken(idToken);
    const workspace = await resolveWorkspace(user);
    return Response.json(
      { user: workspace.user, workspace },
      {
        headers: {
          "Set-Cookie": createSessionCookie(req, user),
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (err) {
    return Response.json(
      { message: err.message || "Google sign-in verification failed." },
      { status: 401 },
    );
  }
}
