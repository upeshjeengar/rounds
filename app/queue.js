"use client";
import { useState, useEffect } from "react";
import { Users, ArrowRight, ShieldCheck } from "lucide-react";

export async function queue(action, item, id) {
  const res = await fetch("/api/queue", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, item, id }),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.message);
  return data.rows;
}

export function Queue({ busy, choose }) {
  const [rows, set] = useState([]);
  const [msg, tell] = useState("");
  const [pending, wait] = useState(false);

  useEffect(() => {
    if (pending) return;
    let closed = false;
    async function refresh() {
      if (document.hidden) return;
      try {
        const next = await queue("list");
        if (!closed) {
          set(next);
          tell("");
        }
      } catch (e) {
        if (!closed) tell(e.message || "Queue unavailable. Reconnecting…");
      }
    }
    refresh();
    const t = setInterval(refresh, 10000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      closed = true;
      clearInterval(t);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [pending]);

  return (
    <section className="queue">
      <div className="row">
        <h2>
          <Users />
          Upcoming bookings <b>{rows.length}</b>
        </h2>
        <a className="link" href="/reception" target="_blank" rel="noopener">
          Reception ↗
        </a>
      </div>
      {rows.length === 0 && !msg && (
        <p>No one waiting. Check in a patient at reception.</p>
      )}
      <div className="waiting">
        {rows.map((r) => (
          <button
            disabled={busy || pending}
            key={r.id}
            onClick={async () => {
              wait(true);
              try {
                set(await queue("take", null, r.id));
                choose(r);
              } catch (e) {
                tell(e.message);
              } finally {
                wait(false);
              }
            }}
          >
            <span>
              {r.name} · {r.age} · {r.sex}
              <em>{r.complaints}</em>
            </span>
            <span>
              {new Date(r.time).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
              <ArrowRight />
            </span>
          </button>
        ))}
      </div>
      {msg && <p role="alert">{msg}</p>}
      <p className="pairSync">
        <ShieldCheck size={14} /> Synced securely with your clinic organization.
      </p>
    </section>
  );
}
