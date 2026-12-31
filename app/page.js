"use client";
import { useState, useEffect, useRef } from "react";
import {
  Activity,
  Mic,
  History,
  BookOpen,
  Plus,
  CalendarDays,
  ShieldCheck,
  Play,
  Square,
  Thermometer,
  HeartPulse,
  Wind,
  ClipboardList,
  Pill,
  Stethoscope,
  FileText,
  Printer,
  Copy,
  X,
  Trash2,
  ArrowUpRight,
  Volume2,
  Minus,
  TriangleAlert,
} from "lucide-react";
import { blank, keys, samples, day, printText } from "./data";
import {
  ClinicGate,
  ClinicBar,
  SendButton,
  useClinic,
  deviceHeaders,
} from "./clinic";
import Report from "./report";
import { Queue } from "./queue";
import { capture, CONSULT_SECONDS } from "./audio";
const storage = "rounds-v1";
const has = (n) =>
  n.meds.length ||
  [
    "name",
    "age",
    "sex",
    "vitals",
    "complaints",
    "diagnosis",
    "advice",
    "hindi",
    "allergies",
    "transcript",
  ].some((k) => n[k]);
const clock = (s) =>
  [Math.floor(s / 60), s % 60].map((v) => String(v).padStart(2, "0")).join(":");
export default function Page() {
  return (
    <ClinicGate>
      <Workspace />
    </ClinicGate>
  );
}
function Workspace() {
  const {
    profile,
    editing,
    usage,
    update: updateUsage,
    modal,
    display,
    refresh,
  } = useClinic();
  const exhausted = usage && usage.free + usage.credits === 0;

  const [reviewed, review] = useState(false);
  const [n, set] = useState(blank),
    [list, save] = useState([]),
    [panel, open] = useState(""),
    [date, today] = useState(""),
    [enabled, enable] = useState(null),
    [mode, state] = useState(""),
    [sec, tick] = useState(0),
    [level, volume] = useState(0),
    [url, audio] = useState(""),
    [msg, tell] = useState(""),
    [approved, approve] = useState(false),
    [hi, hindi] = useState(false),
    [speaking, speak] = useState(false),
    [local, stored] = useState(true);
  const stop = useRef(),
    blob = useRef(),
    utter = useRef();
  const busy = !!mode,
    recording = mode === "Recording";
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storage));
      if (data?.day === day() && data.rows.length) {
        save(data.rows);
        set(data.rows[0]);
      }
    } catch {
      stored(false);
    }
    today(day());
    fetch("/api/scribe")
      .then((r) => r.json())
      .then((v) => enable(v.enabled))
      .catch(() => enable(false));
    return () => window.speechSynthesis?.cancel();
  }, []);
  useEffect(() => {
    if (!date) return;
    save((prev) => [
      ...(has(n) ? [n] : []),
      ...prev.filter(
        (m) =>
          m.id !== n.id &&
          new Date(m.id).toDateString() === new Date().toDateString(),
      ),
    ]);
  }, [n, date]);
  useEffect(() => {
    if (date)
      try {
        localStorage.setItem(
          storage,
          JSON.stringify({ day: date, rows: list }),
        );
      } catch {
        stored(false);
      }
  }, [list, date]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  useEffect(() => {
    if (recording) {
      const start = performance.now();
      const t = setInterval(
        () =>
          tick(
            Math.min(
              CONSULT_SECONDS,
              Math.floor((performance.now() - start) / 1000),
            ),
          ),
        250,
      );
      return () => clearInterval(t);
    }
  }, [recording]);
  useEffect(() => {
    if (recording && sec >= CONSULT_SECONDS) finish();
  }, [sec, recording]);
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") open("");
      if (
        e.code === "Space" &&
        !e.repeat &&
        (e.target === document.body || e.target.closest?.(".start")) &&
        !editing &&
        !modal &&
        !panel
      ) {
        e.preventDefault();
        toggle();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function edit(p) {
    set({ ...n, ...p });
    review(false);
    approve(false);
    tell("");
  }
  function silence() {
    utter.current = null;
    window.speechSynthesis?.cancel();
    speak(false);
  }
  function load(note) {
    silence();
    set(note);
    tick(0);
    audio("");
    blob.current = null;
    review(false);
    approve(false);
    tell("");
    hindi(false);
    open("");
  }
  function read(note) {
    if (!window.speechSynthesis) {
      tell("Read-aloud unavailable. See the transcript below.");
      return;
    }
    const u = new SpeechSynthesisUtterance(
      note.transcript.replace(/Patient: |Doctor: /g, ""),
    );
    u.lang = "en-IN";
    utter.current = u;
    u.onend = () => {
      if (utter.current === u) speak(false);
    };
    u.onerror = () => {
      if (utter.current === u) {
        speak(false);
        tell("Voice unavailable. See transcript below.");
      }
    };
    speak(true);
    window.speechSynthesis.speak(u);
  }
  async function processAudio(b) {
    blob.current = b;
    if (!b) {
      state("");
      tell("Recording failed. Please try again.");
      return;
    }
    audio(URL.createObjectURL(b));
    if (enabled === false) {
      state("");
      tell("Replay your recording and fill the draft manually.");
      return;
    }
    state("Drafting…");
    tell("");
    try {
      const res = await fetch("/api/scribe", {
        method: "POST",
        headers: deviceHeaders(),
        body: b,
      });
      const { usage: remaining, ...data } = await res.json();
      if (res.status === 402) {
        display("limit");
        refresh();
      }
      if (remaining) updateUsage(remaining);
      if (!res.ok) throw Error(data.message);
      const next = { ...blank(), ...data };
      if (n.booking) {
        next.id = n.id;
        next.booking = n.booking;
        for (const k of ["name", "age", "sex"]) {
          if (data[k] && data[k].toLowerCase() !== n[k].toLowerCase())
            next.warnings +=
              "\nCheck " + k + " against reception. Heard " + data[k];
          next[k] = n[k];
        }
        next.complaints = [
          ...new Set([n.complaints, data.complaints].filter(Boolean)),
        ].join("\n");
      }
      set(next);
      review(false);
      approve(false);
    } catch (e) {
      tell(e.message || "Please retry.");
    } finally {
      state("");
    }
  }
  function finish() {
    state("Processing…");
    stop.current?.();
  }
  async function toggle() {
    if (recording) return finish();
    if (busy) return;
    if (exhausted) return display("limit");
    if (
      n.booking &&
      (n.transcript ||
        n.meds.length ||
        n.diagnosis ||
        n.advice ||
        n.vitals ||
        n.allergies) &&
      !confirm(
        "Replace clinical notes with a new recording for this booking? Reception details will be kept.",
      )
    )
      return;
    silence();
    state("Connecting…");
    try {
      stop.current = await capture(volume, processAudio);
      if (n.booking) {
        load(n);
      } else load(blank());
      state("Recording");
    } catch {
      state("");
      tell(
        "Microphone unavailable. Check browser permissions or try a sample.",
      );
    }
  }
  function update(i, p) {
    edit({ meds: n.meds.map((m, j) => (i === j ? { ...m, ...p } : m)) });
  }
  const missing = n.meds.some((m) => keys.some((k) => !m[k].trim()));
  const ready = !!(
    (!n.warnings || reviewed) &&
    n.name.trim() &&
    (n.complaints.trim() || n.diagnosis.trim()) &&
    n.allergies.trim() &&
    !missing &&
    !busy
  );
  const field = (k, label, ph, multi = false) => {
    const Tag = multi ? "textarea" : "input";
    return (
      <label>
        {label}
        <Tag
          placeholder={ph}
          value={n[k]}
          onChange={(e) =>
            edit({
              [k]: e.target.value,
              ...(k === "advice" ? { hindi: "" } : {}),
            })
          }
        />
      </label>
    );
  };
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <span>
              <Activity size={25} strokeWidth={2.6} />
            </span>
            Rounds
          </div>
          <span className="sub">OPD Scribe</span>
          <div className="grow" />
          <button disabled={busy} onClick={() => open("Today’s consultations")}>
            <History />
            Today <b>{list.length}</b>
          </button>
          <button
            aria-label="Assumptions and design notes"
            onClick={() => open("Assumptions & design notes")}
          >
            <BookOpen />
            <span className="wide">Design notes</span>
          </button>
          <a
            href="/documentation"
            className="link flex items-center gap-1 font-semibold text-sm"
            aria-label="Documentation"
          >
            <FileText />
            <span>Guide</span>
          </a>
        </nav>
      </header>
      <main>
        <ClinicBar busy={busy} />
        <div className="title">
          <h1>{has(n) ? "Consultation" : "New consultation"}</h1>
          <span className="date">
            <CalendarDays />
            {date}
          </span>
          <div className="grow" />
          {(has(n) || url) && (
            <button
              disabled={busy}
              className="outline"
              onClick={() => load(blank())}
            >
              <Plus />
              New visit
            </button>
          )}
        </div>
        <div className="workspace">
          <aside>
            <Queue
              busy={busy}
              choose={(r) =>
                load({
                  ...blank(),
                  booking: r.id,
                  name: r.name,
                  age: r.age,
                  sex: r.sex,
                  complaints: r.complaints,
                })
              }
            />
            <section className="rec">
              <div className="row">
                <h2>
                  <Mic />
                  Recorder
                </h2>
                <small className={recording ? "live" : ""}>
                  <i />
                  {mode || "Ready"}
                </small>
              </div>
              <div className="timer">{clock(sec)}</div>
              <div className="wave" aria-hidden>
                {Array.from({ length: 83 }, (_, i) => {
                  const x = (i - 41) / 41;
                  return (
                    <span
                      key={i}
                      style={{
                        height:
                          4 +
                          (recording ? level * 85 : 72) *
                            Math.pow(1 - Math.abs(x), 0.65) *
                            (0.15 + 0.85 * Math.pow(Math.cos(i * 0.31), 2)) *
                            (0.36 + 0.64 * Math.abs(Math.sin(i * 17.34))),
                        opacity: 0.35 + 0.65 * (1 - Math.abs(x)),
                      }}
                    />
                  );
                })}
              </div>
              <button
                className={"primary start " + (recording ? "stop" : "")}
                disabled={busy && !recording}
                onClick={toggle}
              >
                {recording ? <Square fill="currentColor" /> : <Mic />}
                {recording ? "Stop consultation" : mode || "Start consultation"}
                <kbd>Space</kbd>
              </button>
              <p className="hint">
                {enabled === false
                  ? "Manual mode · AI key not connected"
                  : `English & Hindi · Up to ${CONSULT_SECONDS / 60} minutes`}
                {" · "}
                <a
                  href="/privacy"
                  className="link"
                  target="_blank"
                  rel="noopener"
                >
                  Recording privacy
                </a>
              </p>

              {url && <audio controls src={url} />}
              {msg && <p role="status">{msg}</p>}
              {url && enabled && !n.transcript && !busy && (
                <button onClick={() => processAudio(blob.current)}>
                  Retry AI
                </button>
              )}
            </section>
            <section id="samples" className="samples">
              <h2>
                <Volume2 />
                Try sample audio
              </h2>
              {samples.map((s, i) => {
                const Icon = [Thermometer, HeartPulse, Wind][i],
                  active = n.title === s.title && speaking;
                return (
                  <button
                    key={i}
                    disabled={busy}
                    onClick={() => {
                      if (active) return silence();
                      if (n.title === s.title) return read(n);
                      load({ ...blank(), ...s });
                      read(s);
                    }}
                  >
                    <span className={"case c" + i}>
                      <Icon />
                    </span>
                    <span>
                      {s.title}
                      <em>{s.lang}</em>
                    </span>
                    <span className="play">
                      {active ? (
                        <Square fill="currentColor" />
                      ) : (
                        <Play fill="currentColor" />
                      )}
                    </span>
                  </button>
                );
              })}
            </section>
            {n.transcript && (
              <section>
                <h2>
                  <FileText />
                  Transcript
                </h2>
                {n.title && <p>Read-aloud sample · Prewritten draft</p>}
                <p>Check speaker labels against the audio.</p>
                {(
                  n.turns ||
                  n.transcript.split("\n").map((t) => ({
                    role: t.split(":")[0],
                    text: t.slice(t.indexOf(":") + 1),
                  }))
                ).map((t, i) => (
                  <div className="turn" key={i}>
                    <strong>{t.role}</strong>
                    {t.text}
                  </div>
                ))}
              </section>
            )}
            <p className="privacy">
              <ShieldCheck />
              <span>
                {local
                  ? "Notes saved in this browser for today. Clear session from Today."
                  : "Storage unavailable. Notes may be lost on refresh."}
              </span>
            </p>
          </aside>
          <section className="draft">
            <div className="row head">
              <h2>
                <ClipboardList />
                Prescription draft
              </h2>
              <div className="grow" />
              <small className="badge">
                {approved ? "Approved" : has(n) ? "In review" : "Draft"}
              </small>
            </div>
            <fieldset disabled={busy}>
              <div className="patient">
                {field("name", "Patient name", "Enter name")}
                {field("age", "Age", "Years")}
                <label>
                  Gender
                  <select
                    aria-label="Select sex"
                    value={n.sex}
                    onChange={(e) => edit({ sex: e.target.value })}
                  >
                    <option value="">Select</option>
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                    <option>Prefer not to say</option>
                  </select>
                </label>
              </div>
              <div className="block">
                <h3>
                  <Stethoscope />
                  Clinical notes
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {field(
                    "complaints",
                    "Chief complaints",
                    "Symptoms and duration",
                    true,
                  )}
                  {field("vitals", "Vitals", "BP, pulse, temp, SpO₂", true)}
                  {field("diagnosis", "Provisional diagnosis", "Add diagnosis")}
                  <div className={has(n) && !n.allergies.trim() ? "warn" : ""}>
                    {field(
                      "allergies",
                      "Allergies",
                      has(n) ? "Verify allergies" : "Add allergies",
                    )}
                  </div>
                </div>
              </div>
              <div className="block">
                <div className="row">
                  <h3>
                    <Pill />
                    Medications
                  </h3>
                  <button
                    className="link"
                    onClick={() =>
                      edit({
                        meds: [
                          ...n.meds,
                          Object.fromEntries(keys.map((k) => [k, ""])),
                        ],
                      })
                    }
                  >
                    <Plus />
                    Add medicine
                  </button>
                </div>
                {n.mentions && (
                  <div className="alert mb-3">
                    <div>
                      <strong>Discussed only · Not prescribed</strong>
                      <br />
                      {n.mentions}
                    </div>
                  </div>
                )}
                {n.turns &&
                  n.meds.map(
                    (m, i) =>
                      n.turns[m.source] && (
                        <p className="mb-3" key={i}>
                          <strong>Order {i + 1} · Doctor</strong> “
                          {n.turns[m.source].text}”
                        </p>
                      ),
                  )}
                {missing && (
                  <div className="alert mb-3">
                    <TriangleAlert />
                    Incomplete medication order. Check the highlighted fields
                    against the recording before approval.
                  </div>
                )}
                <div className="tablebox">
                  <div className="med headers">
                    {[
                      "Drug name",
                      "Strength",
                      "Dose / frequency",
                      "Timing",
                      "Duration",
                    ].map((x) => (
                      <span key={x}>{x}</span>
                    ))}
                  </div>
                  {!n.meds.length && (
                    <div className="empty">No medications added</div>
                  )}
                  {n.meds.map((m, i) => (
                    <div key={i} className="med entry">
                      {keys.map((k) => (
                        <div key={k} className={!m[k].trim() ? "warn" : ""}>
                          <textarea
                            rows={1}
                            aria-label={k}
                            placeholder={
                              k === "drug" ? "Verify name" : "Verify"
                            }
                            value={m[k]}
                            onChange={(e) => update(i, { [k]: e.target.value })}
                          />
                          {k === "frequency" && (
                            <div className="choices">
                              {["1-0-1", "0-0-1", "1-1-1", "SOS"].map((f) => (
                                <button
                                  key={f}
                                  onClick={() =>
                                    update(i, {
                                      frequency: m.frequency.includes(" · ")
                                        ? m.frequency.split(" · ")[0] +
                                          " · " +
                                          f
                                        : f,
                                    })
                                  }
                                >
                                  {f}
                                </button>
                              ))}
                            </div>
                          )}
                          {k === "duration" && (
                            <div className="choices">
                              {[-1, 1].map((d) => (
                                <button
                                  key={d}
                                  disabled={
                                    !!m.duration &&
                                    !/^\d+ days?$/i.test(m.duration)
                                  }
                                  onClick={() =>
                                    update(i, {
                                      duration:
                                        Math.max(
                                          1,
                                          (parseInt(m.duration) || 0) + d,
                                        ) + " days",
                                    })
                                  }
                                >
                                  {d === 1 ? <Plus /> : <Minus />}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      <button
                        aria-label="Remove medicine"
                        onClick={() =>
                          edit({ meds: n.meds.filter((_, j) => i !== j) })
                        }
                      >
                        <X />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="block">
                <div className="row">
                  <h3>
                    <FileText />
                    Advice & follow-up
                  </h3>
                  <button className="link" onClick={() => hindi(!hi)}>
                    {hi ? "English" : "हिन्दी"}
                  </button>
                </div>
                {field(
                  hi ? "hindi" : "advice",
                  "",
                  hi ? "हिन्दी में लिखें" : "Add instructions and next visit…",
                  true,
                )}
                {hi && (
                  <p>
                    Hindi is included alongside English. Editing English resets
                    Hindi.
                  </p>
                )}
                <div className="templates">
                  Quick templates{" "}
                  {["Viral fever", "URTI", "Follow-up"].map((x) => (
                    <button
                      key={x}
                      onClick={() =>
                        edit(
                          x === "Follow-up"
                            ? {
                                advice: [n.advice, "Follow-up: "]
                                  .filter(Boolean)
                                  .join("\n"),
                                hindi: "",
                              }
                            : {
                                diagnosis: [n.diagnosis, x]
                                  .filter(Boolean)
                                  .join(", "),
                              },
                        )
                      }
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </div>
            </fieldset>
            <footer>
              {(n.meds.length > 0 || n.warnings || n.allergies) && (
                <div className="alert">
                  <TriangleAlert />
                  {n.warnings ||
                    "Check drug names, doses and allergies against the source."}
                </div>
              )}
              {n.warnings && (
                <label className="confirm mb-3">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={reviewed}
                    onChange={(e) => {
                      review(e.target.checked);
                      approve(false);
                    }}
                  />
                  I checked the flagged details against the recording.
                </label>
              )}
              <label className="confirm">
                <input
                  type="checkbox"
                  checked={approved}
                  disabled={!ready}
                  onChange={(e) => approve(e.target.checked)}
                />
                I’ve verified the prescription and allergies.
              </label>
              {!ready && has(n) && (!n.warnings || reviewed) && (
                <p>
                  Enter patient name, complaints or diagnosis, allergies and all
                  medication fields.
                </p>
              )}
              <div className="actions">
                <button
                  className="primary"
                  disabled={!approved || !ready}
                  onClick={() => window.print()}
                >
                  <Printer />
                  Approve & print PDF
                </button>
                <button
                  className="outline"
                  disabled={!approved || !ready}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        printText(n, profile.name),
                      );
                      open("Copied for WhatsApp");
                    } catch {
                      open("Copy manually");
                    }
                  }}
                >
                  <Copy />
                  Copy for WhatsApp
                </button>
              </div>
              <SendButton
                approved={approved && ready}
                text={printText(n, profile.name)}
              />
            </footer>
          </section>
        </div>
      </main>
      {panel && (
        <div className="overlay" onClick={() => open("")}>
          <article onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2>{panel}</h2>
              <button onClick={() => open("")}>
                <X />
              </button>
            </div>
            {panel.startsWith("Today") ? (
              <>
                {!local && <p>Storage unavailable</p>}
                {!list.length && <p>No visits yet.</p>}
                {list.map((m) => (
                  <button className="visit" key={m.id} onClick={() => load(m)}>
                    {m.name || "Unnamed"} ·{" "}
                    {new Date(m.id).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    <ArrowUpRight />
                  </button>
                ))}
                <button
                  className="delete"
                  onClick={() => {
                    if (
                      confirm(
                        "Erase all local consultations and the current recording?",
                      )
                    ) {
                      save([]);
                      load(blank());
                      localStorage.removeItem(storage);
                    }
                  }}
                >
                  <Trash2 />
                  Clear session
                </button>
              </>
            ) : panel.startsWith("Assumptions") ? (
              <>
                <h3>Who it’s for</h3>
                <p>
                  A solo GP seeing 40–70 people a day in an Indian OPD, working
                  at a desktop or tablet. Visits are brief and often switch
                  between Hindi and English.
                </p>
                <h3>How to try it</h3>
                <p>
                  Samples pair browser narration with prepared drafts. Start a
                  new visit to try the microphone. Starting another visit keeps
                  today’s text here, but discards the previous recording.
                </p>
                <h3>Review before sharing</h3>
                <p>
                  The doctor makes every clinical decision. Check the
                  transcript, translations, allergies and each medicine. Amber
                  marks missing details or review prompts. The app cannot detect
                  every mistake or check interactions.
                </p>
                <h3>Data & limits</h3>
                <p>
                  Check-ins are temporarily cached on Vercel for up to 12 hours.
                  Anyone with the pairing link can access its queue. Picking a
                  booking removes it from the queue and loads it into the
                  current visit. Today’s notes persist in this browser until
                  cleared or reopened on another day. Clear the session on
                  shared devices.
                </p>
              </>
            ) : (
              <pre>{printText(n, profile.name)}</pre>
            )}
          </article>
        </div>
      )}
      {approved && ready ? (
        <Report n={n} clinic={profile.name} />
      ) : (
        <div className="print">Unapproved draft — printing locked</div>
      )}
    </>
  );
}
