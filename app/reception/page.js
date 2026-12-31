"use client";
import { useState, useEffect, useRef } from "react";
import {
  Activity,
  Mic,
  Square,
  Check,
  UserRound,
  ArrowRight,
  Volume2,
} from "lucide-react";
import { ClinicGate, ClinicBar } from "../clinic";
import { capture } from "../audio";
import { queue } from "../queue";
const empty = { name: "", age: "", sex: "", complaints: "" };
const questions = {
  name: "What is your full name?",
  age: "How old are you in years?",
  sex: "What is your gender?",
  complaints: "What brings you in today?",
};
export default function Reception() {
  return (
    <ClinicGate reception>
      <Intake />
    </ClinicGate>
  );
}
function Intake() {
  const [form, set] = useState(empty),
    [mode, state] = useState(""),
    [msg, tell] = useState(""),
    [sent, done] = useState(false),
    [level, meter] = useState(0),
    [sec, tick] = useState(0),
    [url, audio] = useState("");
  const stop = useRef();
  const rec = mode === "Recording";
  const prompt = Object.keys(empty)
    .filter((k) => !form[k].trim())
    .map((k) => questions[k])
    .join(" ");
  useEffect(() => {
    queue("list").catch(() =>
      tell("Could not connect to the queue. Check your connection."),
    );
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  useEffect(() => {
    if (rec) {
      const t = setInterval(() => tick((v) => v + 1), 1000);
      return () => clearInterval(t);
    }
  }, [rec]);
  useEffect(() => {
    if (rec && sec >= 90) finish();
  }, [rec, sec]);
  function finish() {
    state("Filling details…");
    stop.current?.();
  }
  async function record() {
    if (rec) return finish();
    window.speechSynthesis?.cancel();
    tell("");
    state("Connecting…");
    tick(0);
    try {
      stop.current = await capture(meter, async (b) => {
        try {
          if (!b) throw Error("Recording failed, please try again.");
          audio(URL.createObjectURL(b));
          const res = await fetch("/api/scribe?intake=1", {
            method: "POST",
            body: b,
          });
          const data = await res.json();
          if (!res.ok) throw Error(data.message);
          const filled = { ...form };
          for (const k in empty)
            if (!form[k].trim() && data[k]) filled[k] = data[k];
          set(filled);
          tell("Check the details below before joining the queue.");
        } catch (e) {
          tell(e.message);
        } finally {
          state("");
        }
      });
      state("Recording");
    } catch {
      tell(
        "Microphone unavailable. Allow microphone access or type your answers.",
      );
      state("");
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (mode) return;
    state("Checking in…");
    tell("");
    try {
      await queue("add", form);
      set(empty);
      audio("");
      done(true);
    } catch (e) {
      tell(e.message);
    } finally {
      state("");
    }
  }
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <span>
              <Activity />
            </span>
            Rounds
          </div>
          <span className="sub">Reception</span>
          <div className="grow" />
          <a className="link" href="/?doctor=1">
            Doctor workspace →
          </a>
        </nav>
      </header>
      <main className="intake">
        <ClinicBar busy={!!mode} />
        <h1>Reception</h1>
        {sent ? (
          <section>
            <h2>
              <Check />
              You’re checked in
            </h2>
            <p>
              Your details have been sent to the doctor’s upcoming bookings.
            </p>
            <button className="primary mt-5" onClick={() => done(false)}>
              Next check-in
            </button>
          </section>
        ) : (
          <>
            <section className="voice">
              <div className="row">
                <h2>
                  <Mic />
                  Voice check-in
                </h2>
                <button
                  disabled={!!mode || !prompt}
                  onClick={() => {
                    if (!window.speechSynthesis)
                      return tell(
                        "Read-aloud unavailable. Follow the written questions.",
                      );
                    window.speechSynthesis.cancel();
                    const u = new SpeechSynthesisUtterance(prompt);
                    u.lang = "en-IN";
                    window.speechSynthesis.speak(u);
                  }}
                >
                  <Volume2 />
                  Hear questions
                </button>
              </div>
              <p>
                {prompt || "All four answers are filled in. Review them below."}
              </p>
              <button
                className={"primary " + (rec ? "stop" : "")}
                disabled={(!!mode && !rec) || !prompt}
                onClick={record}
              >
                {rec ? (
                  <>
                    <Square />
                    Stop recording · {sec}s
                  </>
                ) : (
                  <>
                    <Mic />
                    {mode || "Record answers"}
                  </>
                )}
              </button>
              {rec && <progress max="1" value={level} />}
              {url && <audio src={url} controls />}
              <p className="notice">
                Answer in English or Hindi, or type below.{" "}
                <a
                  href="/privacy"
                  className="link"
                  target="_blank"
                  rel="noopener"
                >
                  Recording privacy
                </a>
              </p>
            </section>
            <section>
              <h2>
                <UserRound />
                Patient details
              </h2>
              <form onSubmit={submit}>
                <fieldset disabled={!!mode}>
                  <label>
                    Full name
                    <input
                      required
                      maxLength={80}
                      placeholder="Patient name"
                      value={form.name}
                      onChange={(e) => set({ ...form, name: e.target.value })}
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <label>
                      Age in years
                      <input
                        required
                        type="number"
                        min="0"
                        max="125"
                        placeholder="Years"
                        value={form.age}
                        onChange={(e) => set({ ...form, age: e.target.value })}
                      />
                    </label>
                    <label>
                      Gender
                      <select
                        required
                        value={form.sex}
                        onChange={(e) => set({ ...form, sex: e.target.value })}
                      >
                        <option value="">Select</option>
                        {["Male", "Female", "Other", "Prefer not to say"].map(
                          (v) => (
                            <option key={v}>{v}</option>
                          ),
                        )}
                      </select>
                    </label>
                  </div>
                  <label>
                    Reason for visit
                    <textarea
                      required
                      maxLength={500}
                      placeholder="Briefly describe the problem and when it started"
                      value={form.complaints}
                      onChange={(e) =>
                        set({ ...form, complaints: e.target.value })
                      }
                    />
                  </label>
                  {msg && <p role="status">{msg}</p>}
                  <button className="primary">
                    Join doctor’s queue <ArrowRight />
                  </button>
                </fieldset>
              </form>
              <p className="notice">
                Your data is completely safe. Check-ins sync privately with your
                clinic organization for up to 12 hours.
              </p>
            </section>
          </>
        )}
      </main>
    </>
  );
}
