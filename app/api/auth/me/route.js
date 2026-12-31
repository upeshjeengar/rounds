import {
  isAuthConfigured,
  authMode,
  getFirebaseClientConfig,
  getSession,
} from "../../../auth.mjs";
import { resolveWorkspace } from "../../../org.mjs";

export const dynamic = "force-dynamic";

export async function GET(req) {
  const configured = isAuthConfigured();
  const mode = authMode();
  const firebase = getFirebaseClientConfig();
  const session = getSession(req);
  if (!session) {
    return Response.json(
      { configured, authMode: mode, firebase, user: null, workspace: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  try {
    const workspace = await resolveWorkspace(session);
    return Response.json(
      { configured, authMode: mode, firebase, user: workspace.user, workspace },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      { message: "Unable to load workspace settings." },
      { status: 503 },
    );
  }
}
