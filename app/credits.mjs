import { createHash } from "node:crypto";
import { readJson, updateJson } from "./store.mjs";

const limit = 10;

export function deviceId(request) {
  const key = request.headers.get("x-rounds-device");
  if (!/^[0-9a-f-]{36}$/.test(key || "")) return null;
  return createHash("sha256").update(key).digest("hex").slice(0, 24);
}

export function orgUsageId(orgId) {
  if (!/^[a-f0-9]{24}$/.test(orgId || "")) throw Error("Invalid org ID");
  return orgId;
}

function path(id) {
  if (!/^[a-f0-9]{24}$/.test(id)) throw Error("Invalid usage ID");
  return "usage/" + id + ".json";
}

function view(id, { used = 0, paid = 0 }) {
  return {
    id,
    free: Math.max(0, limit - used),
    credits: paid - Math.max(0, used - limit),
    premium: paid > 0,
  };
}

export async function balance(id) {
  const res = await readJson(path(id));
  return view(id, res?.data || { used: 0, paid: 0, receipts: [] });
}

export async function debit(id) {
  const updated = await updateJson(
    path(id),
    (state) => {
      if (state.used >= limit + state.paid) return false;
      state.used++;
      return true;
    },
    () => ({ used: 0, paid: 0, receipts: [] }),
  );
  return updated ? view(id, updated) : null;
}

export async function grant(id, count, receipt) {
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    count > 10000 ||
    !/^[-a-zA-Z0-9_]{4,80}$/.test(receipt || "")
  )
    throw Error("Check credit amount and reference");
  const updated = await updateJson(
    path(id),
    (state) => {
      if (state.receipts.some((r) => r.receipt === receipt)) return false;
      state.receipts.push({ receipt, count, time: Date.now() });
      state.paid += count;
      return true;
    },
    () => ({ used: 0, paid: 0, receipts: [] }),
  );
  return updated ? view(id, updated) : null;
}
