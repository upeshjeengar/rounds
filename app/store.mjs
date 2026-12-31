import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { createHash } from "node:crypto";

const SAFE_KEY = /^[a-z0-9/_-]+\.json$/i;
let gcpTokenCache = { token: "", expiresAt: 0 };

function assertKey(key) {
  if (!SAFE_KEY.test(key) || key.includes("..")) {
    throw Error("Invalid storage key");
  }
  return key;
}

function backend() {
  if (
    process.env.FIRESTORE_PROJECT_ID?.trim() &&
    process.env.FIRESTORE_DATABASE?.trim()
  ) {
    return "firestore";
  }
  if (process.env.GCS_BUCKET?.trim()) return "gcs";
  if (process.env.BLOB_READ_WRITE_TOKEN?.trim()) return "blob";
  return "local";
}

function localPath(key) {
  const base = resolve(process.env.DATA_DIR?.trim() || ".rounds-data");
  const full = resolve(base, assertKey(key));
  if (!full.startsWith(base)) throw Error("Invalid storage path");
  return full;
}

async function getGcpToken() {
  if (process.env.GCP_ACCESS_TOKEN?.trim()) {
    return process.env.GCP_ACCESS_TOKEN.trim();
  }
  if (process.env.GCS_ACCESS_TOKEN?.trim()) {
    return process.env.GCS_ACCESS_TOKEN.trim();
  }
  if (gcpTokenCache.token && Date.now() < gcpTokenCache.expiresAt - 60000) {
    return gcpTokenCache.token;
  }
  const res = await fetch(
    "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token",
    {
      headers: { "Metadata-Flavor": "Google" },
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!res.ok) {
    throw Error("Failed to obtain Google Cloud access token for storage");
  }
  const data = await res.json();
  gcpTokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
  return gcpTokenCache.token;
}

function firestoreDocUrl(key) {
  const project = encodeURIComponent(process.env.FIRESTORE_PROJECT_ID.trim());
  const db = encodeURIComponent(process.env.FIRESTORE_DATABASE.trim());
  const collection = encodeURIComponent(
    process.env.FIRESTORE_COLLECTION?.trim() || "rounds_store",
  );
  const docId = encodeURIComponent(assertKey(key).replaceAll("/", "__"));
  return `https://firestore.googleapis.com/v1/projects/${project}/databases/${db}/documents/${collection}/${docId}`;
}

async function firestoreRead(key) {
  const token = await getGcpToken();
  const res = await fetch(firestoreDocUrl(key), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw Error(`Firestore read failed (${res.status})`);
  const doc = await res.json();
  const raw = doc?.fields?.payload?.stringValue;
  if (typeof raw !== "string") return null;
  return {
    data: JSON.parse(raw),
    etag: doc.updateTime || null,
  };
}

async function firestoreWrite(key, value, etag) {
  const token = await getGcpToken();
  const url = new URL(firestoreDocUrl(key));
  if (etag) {
    url.searchParams.set("currentDocument.updateTime", etag);
  } else {
    url.searchParams.set("currentDocument.exists", "false");
  }
  const res = await fetch(url.toString(), {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: {
        payload: { stringValue: JSON.stringify(value) },
        updatedAt: { integerValue: String(Date.now()) },
      },
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 409 || res.status === 412 || res.status === 400) {
    const text = await res.text().catch(() => "");
    if (
      res.status === 409 ||
      res.status === 412 ||
      text.includes("ALREADY_EXISTS") ||
      text.includes("FAILED_PRECONDITION")
    ) {
      const err = Error("Storage write conflict");
      err.code = "CONFLICT";
      throw err;
    }
    throw Error(`Firestore write failed (${res.status})`);
  }
  if (!res.ok) throw Error(`Firestore write failed (${res.status})`);
}

async function gcsRead(key) {
  const bucket = encodeURIComponent(process.env.GCS_BUCKET.trim());
  const name = encodeURIComponent(assertKey(key));
  const token = await getGcpToken();
  const metaRes = await fetch(
    `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${name}`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  if (metaRes.status === 404) return null;
  if (!metaRes.ok) throw Error(`Storage metadata read failed (${metaRes.status})`);
  const meta = await metaRes.json();
  const dataRes = await fetch(
    `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${name}?alt=media`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  if (dataRes.status === 404) return null;
  if (!dataRes.ok) throw Error(`Storage read failed (${dataRes.status})`);
  return {
    data: await dataRes.json(),
    etag: String(meta.generation || ""),
  };
}

async function gcsWrite(key, value, etag) {
  const bucket = encodeURIComponent(process.env.GCS_BUCKET.trim());
  const name = encodeURIComponent(assertKey(key));
  const token = await getGcpToken();
  const match = etag ? encodeURIComponent(etag) : "0";
  const res = await fetch(
    `https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o?uploadType=media&name=${name}&ifGenerationMatch=${match}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(value),
    },
  );
  if (res.status === 412) {
    const err = Error("Storage write conflict");
    err.code = "CONFLICT";
    throw err;
  }
  if (!res.ok) throw Error(`Storage write failed (${res.status})`);
}

async function blobRead(key) {
  const { get } = await import("@vercel/blob");
  const result = await get(assertKey(key), { access: "private", useCache: false });
  if (!result) return null;
  return {
    data: await new Response(result.stream).json(),
    etag: result.blob.etag,
  };
}

async function blobWrite(key, value, etag) {
  const { put } = await import("@vercel/blob");
  await put(assertKey(key), JSON.stringify(value), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: !!etag,
    ...(etag ? { ifMatch: etag } : {}),
  });
}

function hashText(text) {
  return createHash("sha256").update(text).digest("hex");
}

async function localRead(key) {
  try {
    const raw = await readFile(localPath(key), "utf8");
    return {
      data: JSON.parse(raw),
      etag: hashText(raw),
    };
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

async function localWrite(key, value, etag) {
  const target = localPath(key);
  const current = await localRead(key);
  if ((current?.etag || null) !== (etag || null)) {
    const err = Error("Storage write conflict");
    err.code = "CONFLICT";
    throw err;
  }
  await mkdir(dirname(target), { recursive: true });
  const temp = join(
    dirname(target),
    `.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
  );
  await writeFile(temp, JSON.stringify(value), "utf8");
  await rename(temp, target);
}

export function storageMode() {
  return backend();
}

export async function readJson(key) {
  const mode = backend();
  if (mode === "firestore") return firestoreRead(key);
  if (mode === "gcs") return gcsRead(key);
  if (mode === "blob") return blobRead(key);
  return localRead(key);
}

export async function writeJson(key, value, etag = null) {
  const mode = backend();
  if (mode === "firestore") return firestoreWrite(key, value, etag);
  if (mode === "gcs") return gcsWrite(key, value, etag);
  if (mode === "blob") return blobWrite(key, value, etag);
  return localWrite(key, value, etag);
}

export async function updateJson(key, change, fallback) {
  for (let i = 0; i < 6; i++) {
    const current = await readJson(key);
    const state = current ? structuredClone(current.data) : fallback();
    const result = await change(state, !!current);
    if (result === false) return null;
    try {
      await writeJson(key, state, current?.etag || null);
      return state;
    } catch (err) {
      if (i === 5) throw err;
    }
  }
  throw Error("Storage update failed after retries");
}
