import {
  isAuthConfigured,
  getBaseUrl,
  createOAuthState,
  createOAuthCookie,
} from "../../../auth.mjs";

export const dynamic = "force-dynamic";

export async function GET(req) {
  if (!isAuthConfigured()) {
    return new Response(null, {
      status: 302,
      headers: { Location: "/?auth_error=not_configured" },
    });
  }
  const url = new URL(req.url);
  const returnTo = url.searchParams.get("next") || "/";
  const base = getBaseUrl(req);
  const redirectUri = `${base}/api/auth/google/callback`;
  const { state, challenge, token } = createOAuthState(returnTo);

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID.trim(),
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });

  return new Response(null, {
    status: 302,
    headers: {
      Location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      "Set-Cookie": createOAuthCookie(req, token),
      "Cache-Control": "no-store",
    },
  });
}
