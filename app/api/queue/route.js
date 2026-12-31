import { getSession, sameOrigin } from "../../auth.mjs";
import { resolveWorkspace } from "../../org.mjs";
import { readJson, updateJson } from "../../store.mjs";

export const dynamic = "force-dynamic";

const TTL_MS = 12 * 60 * 60 * 1000;
const fail = (message, status = 400) => Response.json({ message }, { status });

function queueKey(orgId) {
  const istDay = new Date()
    .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); // YYYY-MM-DD
  return `queues/${orgId}-${istDay}.json`;
}

function activeRows(rows, now) {
  return (Array.isArray(rows) ? rows : []).filter(
    (r) => r && typeof r.time === "number" && now - r.time <= TTL_MS,
  );
}

export async function POST(req) {
  if (!sameOrigin(req)) return fail("Invalid origin", 403);
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    Number(req.headers.get("content-length")) > 4096
  ) {
    return fail("Invalid request");
  }
  const session = getSession(req);
  if (!session) return fail("Sign in required.", 401);

  const { action, item, id } = (await req.json().catch(() => ({}))) || {};
  try {
    const ws = await resolveWorkspace(session);
    if (!ws.org?.id || !ws.authorized) {
      return fail(
        "Your account is waiting for approval from the clinic doctor.",
        403,
      );
    }
    const now = Date.now();
    const key = queueKey(ws.org.id);

    if (action === "list") {
      const current = await readJson(key);
      return Response.json(
        { rows: activeRows(current?.data, now) },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    let conflictMsg = "";
    const updated = await updateJson(
      key,
      (rows) => {
        const list = activeRows(rows, now);
        if (action === "add") {
          if (list.length >= 100) {
            conflictMsg = "Queue is full";
            return false;
          }
          const row = { id: crypto.randomUUID(), time: now, addedBy: session.email };
          for (const k of ["name", "age", "sex", "complaints"]) {
            if (
              typeof item?.[k] !== "string" ||
              !item[k].trim() ||
              item[k].length > (k === "complaints" ? 500 : 80)
            ) {
              conflictMsg = "Check intake details";
              return false;
            }
            row[k] = item[k].trim();
          }
          if (
            !/^\d{1,3}$/.test(row.age) ||
            Number(row.age) > 125 ||
            !["Male", "Female", "Other", "Prefer not to say"].includes(row.sex)
          ) {
            conflictMsg = "Check age and gender";
            return false;
          }
          rows.splice(0, rows.length, ...list, row);
          return true;
        }
        if (action === "take") {
          if (!list.some((r) => r.id === id)) {
            conflictMsg = "Booking already removed. Refresh the queue.";
            return false;
          }
          rows.splice(0, rows.length, ...list.filter((r) => r.id !== id));
          return true;
        }
        conflictMsg = "Unknown action";
        return false;
      },
      () => [],
    );

    if (!updated) {
      return fail(
        conflictMsg || "Queue update failed.",
        conflictMsg === "Unknown action" || conflictMsg.startsWith("Check")
          ? 400
          : 409,
      );
    }
    return Response.json(
      { rows: activeRows(updated, now) },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return fail("Queue unavailable. Try again.", 503);
  }
}
