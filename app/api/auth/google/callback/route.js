import { timingSafeEqual } from "node:crypto";
import {
  isAuthConfigured,
  getBaseUrl,
  readOAuthCookie,
  clearOAuthCookie,
  createSessionCookie,
  normalizeEmail,
} from "../../../../auth.mjs";

export const dynamic = "force-dynamic";

function redirectWith(req, location, cookies = []) {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
  });
  for (const c of cookies) headers.append("Set-Cookie", c);
  return new Response(null, { status: 302, headers });
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""));
  const bufB = Buffer.from(String(b || ""));
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

export async function GET(req) {
  const clearOAuth = clearOAuthCookie(req);
  if (!isAuthConfigured()) {
    return redirectWith(req, "/?auth_error=not_configured", [clearOAuth]);
  }
  const url = new URL(req.url);
  if (url.searchParams.get("error")) {
    return redirectWith(req, "/?auth_error=cancelled", [clearOAuth]);
  }
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const pending = readOAuthCookie(req);

  if (!code || !state || !pending || !safeEqual(state, pending.state)) {
    return redirectWith(req, "/?auth_error=state_mismatch", [clearOAuth]);
  }

  try {
    const base = getBaseUrl(req);
    const redirectUri = `${base}/api/auth/google/callback`;
    const clientId = process.env.GOOGLE_CLIENT_ID.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET.trim();

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: pending.verifier,
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!tokenRes.ok) {
      return redirectWith(req, "/?auth_error=token_exchange", [clearOAuth]);
    }
    const tokens = await tokenRes.json();
    if (!tokens.id_token) {
      return redirectWith(req, "/?auth_error=missing_token", [clearOAuth]);
    }

    const infoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokens.id_token)}`,
      { signal: AbortSignal.timeout(10000) },
    );
    if (!infoRes.ok) {
      return redirectWith(req, "/?auth_error=invalid_token", [clearOAuth]);
    }
    const info = await infoRes.json();
    const email = normalizeEmail(info.email);
    const verified =
      info.email_verified === true || info.email_verified === "true";
    if (info.aud !== clientId || !email || !verified) {
      return redirectWith(req, "/?auth_error=unverified_email", [clearOAuth]);
    }

    const sessionCookie = createSessionCookie(req, {
      email,
      name: typeof info.name === "string" ? info.name : "",
      picture: typeof info.picture === "string" ? info.picture : "",
      sub: typeof info.sub === "string" ? info.sub : "",
    });
    const dest =
      typeof pending.returnTo === "string" &&
      pending.returnTo.startsWith("/") &&
      !pending.returnTo.startsWith("//")
        ? pending.returnTo
        : "/";
    return redirectWith(req, dest, [clearOAuth, sessionCookie]);
  } catch {
    return redirectWith(req, "/?auth_error=oauth_failed", [clearOAuth]);
  }
}
