import {
  createHmac,
  randomBytes,
  createHash,
  timingSafeEqual,
  verify as cryptoVerify,
} from "node:crypto";

export const SESSION_COOKIE = "rounds_session";
export const OAUTH_COOKIE = "rounds_oauth";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days
const OAUTH_TTL_MS = 1000 * 60 * 10; // 10 minutes
const FIREBASE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

let devFallbackSecret = "";
let certCache = { certs: null, expiresAt: 0 };

function secret() {
  const configured = process.env.AUTH_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV === "production") {
    throw Error("AUTH_SECRET must be configured in production");
  }
  if (!devFallbackSecret) {
    devFallbackSecret = createHash("sha256")
      .update(process.env.GEMINI_API_KEY || "rounds-local-dev-secret")
      .digest("hex");
  }
  return devFallbackSecret;
}

export function getFirebaseClientConfig() {
  const apiKey = process.env.FIREBASE_API_KEY?.trim();
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const authDomain =
    process.env.FIREBASE_AUTH_DOMAIN?.trim() ||
    (projectId ? `${projectId}.firebaseapp.com` : "");
  const appId = process.env.FIREBASE_APP_ID?.trim() || "";
  if (!apiKey || !projectId || !authDomain) return null;
  return { apiKey, authDomain, projectId, ...(appId ? { appId } : {}) };
}

export function isOAuthConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export function isAuthConfigured() {
  return Boolean(getFirebaseClientConfig() || isOAuthConfigured());
}

export function authMode() {
  if (getFirebaseClientConfig()) return "firebase";
  if (isOAuthConfigured()) return "oauth";
  return "none";
}

async function getFirebaseCerts() {
  if (certCache.certs && Date.now() < certCache.expiresAt) {
    return certCache.certs;
  }
  const res = await fetch(FIREBASE_CERTS_URL, {
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("Could not fetch Google signing certificates");
  const cc = res.headers.get("cache-control") || "";
  const match = cc.match(/max-age=(\d+)/i);
  const maxAgeMs = match ? Number(match[1]) * 1000 : 3600 * 1000;
  const certs = await res.json();
  certCache = {
    certs,
    expiresAt: Date.now() + Math.max(60000, maxAgeMs - 60000),
  };
  return certs;
}

export async function verifyFirebaseIdToken(idToken) {
  const fb = getFirebaseClientConfig();
  if (!fb) throw Error("Firebase auth not configured");
  if (typeof idToken !== "string") throw Error("Missing ID token");
  const parts = idToken.split(".");
  if (parts.length !== 3) throw Error("Malformed ID token");
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(
    Buffer.from(headerB64, "base64url").toString("utf8"),
  );
  const payload = JSON.parse(
    Buffer.from(payloadB64, "base64url").toString("utf8"),
  );
  if (header.alg !== "RS256" || !header.kid) {
    throw Error("Unsupported token algorithm");
  }
  const certs = await getFirebaseCerts();
  const cert = certs[header.kid];
  if (!cert) throw Error("Unknown token signing key");

  const validSig = cryptoVerify(
    "RSA-SHA256",
    Buffer.from(`${headerB64}.${payloadB64}`),
    cert,
    Buffer.from(sigB64, "base64url"),
  );
  if (!validSig) throw Error("Invalid token signature");

  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== fb.projectId) throw Error("Token audience mismatch");
  if (payload.iss !== `https://securetoken.google.com/${fb.projectId}`) {
    throw Error("Token issuer mismatch");
  }
  if (typeof payload.exp !== "number" || payload.exp <= now) {
    throw Error("Token expired");
  }
  if (typeof payload.iat !== "number" || payload.iat > now + 60) {
    throw Error("Token issued in future");
  }
  if (typeof payload.sub !== "string" || !payload.sub) {
    throw Error("Missing token subject");
  }
  const email = normalizeEmail(payload.email);
  if (!isValidEmail(email) || payload.email_verified !== true) {
    throw Error("Verified Google email required");
  }
  return {
    email,
    name: typeof payload.name === "string" ? payload.name : "",
    picture: typeof payload.picture === "string" ? payload.picture : "",
    sub: payload.sub,
  };
}

export function getBaseUrl(req) {
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const proto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    new URL(req.url).protocol.replace(":", "");
  const host =
    req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    req.headers.get("host") ||
    new URL(req.url).host;
  return `${proto}://${host}`;
}

function isSecureRequest(req) {
  return getBaseUrl(req).startsWith("https://");
}

export function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidEmail(value) {
  const email = normalizeEmail(value);
  return (
    email.length > 3 &&
    email.length <= 160 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  );
}

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}

function sign(payloadB64) {
  return createHmac("sha256", secret()).update(payloadB64).digest("base64url");
}

export function encodeSigned(payload) {
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

export function decodeSigned(token) {
  if (!token || typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!body || !sig) return null;
  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const header = req.headers.get("cookie") || "";
  const map = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    map[key] = decodeURIComponent(val);
  }
  return map;
}

export function serializeCookie(name, value, { maxAge, secure }) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function getSession(req) {
  try {
    const cookies = parseCookies(req);
    const data = decodeSigned(cookies[SESSION_COOKIE]);
    if (!data?.email || !isValidEmail(data.email)) return null;
    return {
      email: normalizeEmail(data.email),
      name: typeof data.name === "string" ? data.name : "",
      picture: typeof data.picture === "string" ? data.picture : "",
      sub: typeof data.sub === "string" ? data.sub : "",
    };
  } catch {
    return null;
  }
}

export function createSessionCookie(req, user) {
  const token = encodeSigned({
    email: normalizeEmail(user.email),
    name: user.name || "",
    picture: user.picture || "",
    sub: user.sub || "",
    exp: Date.now() + SESSION_TTL_MS,
  });
  return serializeCookie(SESSION_COOKIE, token, {
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: isSecureRequest(req),
  });
}

export function clearSessionCookie(req) {
  return serializeCookie(SESSION_COOKIE, "", {
    maxAge: 0,
    secure: isSecureRequest(req),
  });
}

export function createOAuthState(returnTo = "/") {
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const safeReturn =
    typeof returnTo === "string" &&
    returnTo.startsWith("/") &&
    !returnTo.startsWith("//")
      ? returnTo
      : "/";
  const token = encodeSigned({
    state,
    verifier,
    returnTo: safeReturn,
    exp: Date.now() + OAUTH_TTL_MS,
  });
  return { state, challenge, token };
}

export function createOAuthCookie(req, token) {
  return serializeCookie(OAUTH_COOKIE, token, {
    maxAge: Math.floor(OAUTH_TTL_MS / 1000),
    secure: isSecureRequest(req),
  });
}

export function clearOAuthCookie(req) {
  return serializeCookie(OAUTH_COOKIE, "", {
    maxAge: 0,
    secure: isSecureRequest(req),
  });
}

export function readOAuthCookie(req) {
  const cookies = parseCookies(req);
  return decodeSigned(cookies[OAUTH_COOKIE]);
}

export function sameOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const reqHost =
      req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      req.headers.get("host");
    return new URL(origin).host === reqHost;
  } catch {
    return false;
  }
}
