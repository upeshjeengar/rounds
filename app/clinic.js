"use client";
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  Activity,
  Stethoscope,
  ContactRound,
  ArrowRight,
  ArrowLeft,
  Check,
  Hospital,
  Crown,
  Settings2,
  MessageCircle,
  Users,
  X,
  Mail,
  ShieldCheck,
  LockKeyhole,
  RefreshCw,
  LogOut,
  Clock,
  UserCheck,
  UserX,
} from "lucide-react";
import { email as supportEmail, whatsapp } from "./contacts";

const Context = createContext(null);
export const useClinic = () => useContext(Context);
export const deviceHeaders = () => ({});

const AUTH_ERRORS = {
  not_configured:
    "Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your environment.",
  cancelled: "Google sign-in was cancelled. Please try again.",
  state_mismatch: "Sign-in session expired. Please try again.",
  token_exchange: "Could not complete Google sign-in. Please retry.",
  missing_token: "Google did not return an ID token. Please retry.",
  invalid_token: "Could not verify your Google account. Please retry.",
  unverified_email: "A verified Google email address is required.",
  oauth_failed: "Google sign-in failed. Please try again.",
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function SafeBadge({ text }) {
  return (
    <div className="safeBox">
      <ShieldCheck />
      <span>
        <strong>Your data is completely safe.</strong>{" "}
        {text ||
          "Protected with Google Sign-In, encrypted in transit, and isolated to your clinic organization."}
      </span>
    </div>
  );
}

function SignIn({ configured, authMode, firebaseConfig, authError, nextPath, onFirebaseLogin }) {
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");
  const href =
    "/api/auth/google?next=" + encodeURIComponent(nextPath || "/");

  async function handleFirebaseGoogle(e) {
    e.preventDefault();
    if (busy || !firebaseConfig) return;
    setLocalError("");
    setBusy(true);
    try {
      const [{ initializeApp, getApps }, { getAuth, GoogleAuthProvider, signInWithPopup }] =
        await Promise.all([import("firebase/app"), import("firebase/auth")]);
      const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
      const auth = getAuth(app);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const result = await signInWithPopup(auth, provider);
      const idToken = await result.user.getIdToken();
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.message || "Google sign-in failed.");
      onFirebaseLogin(data);
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user" || err?.code === "auth/cancelled-popup-request") {
        setLocalError("Google sign-in was cancelled. Please try again.");
      } else if (err?.code === "auth/unauthorized-domain") {
        setLocalError(
          "This domain is not yet authorized in Firebase Authentication. Add " +
            location.hostname +
            " under Authorized domains.",
        );
      } else {
        setLocalError(err?.message || "Google sign-in failed. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  const displayError =
    localError || (authError ? AUTH_ERRORS[authError] || "Sign-in failed. Please try again." : "");

  return (
    <div className="welcome">
      <div className="setupBox">
        <div className="row">
          <div className="brand">
            <span>
              <Activity />
            </span>
            Rounds
          </div>
          <a href="/support" className="link">
            Support
          </a>
        </div>
        <section>
          <div className="heroIcon">
            <Hospital />
          </div>
          <h1>Sign in to Rounds</h1>
          <p>
            Use your Google account to open your clinic workspace. Doctors and
            receptionists work together inside one private clinic organization.
          </p>
          <SafeBadge />
          {displayError && (
            <p role="alert" className="alert mt-4">
              {displayError}
            </p>
          )}
          {authMode === "firebase" ? (
            <button
              type="button"
              disabled={!configured || busy}
              className={"googleBtn" + (!configured || busy ? " disabled" : "")}
              onClick={handleFirebaseGoogle}
            >
              <GoogleIcon />
              {busy ? "Signing in…" : "Continue with Google"}
            </button>
          ) : (
            <a
              href={configured ? href : undefined}
              aria-disabled={!configured}
              className={"googleBtn" + (!configured ? " disabled" : "")}
              onClick={(e) => {
                if (!configured) e.preventDefault();
              }}
            >
              <GoogleIcon />
              Continue with Google
            </a>
          )}
          {!configured && (
            <p className="tiny">
              Configure Firebase Google Auth or <code>GOOGLE_CLIENT_ID</code> and{" "}
              <code>GOOGLE_CLIENT_SECRET</code> in <code>.env</code> to enable
              Sign in with Google.
            </p>
          )}
          <div className="tiny mt-4">
            <LockKeyhole />
            <span>
              Read our{" "}
              <a
                href="/privacy"
                className="link"
                target="_blank"
                rel="noopener"
              >
                privacy details
              </a>
              .
            </span>
          </div>
        </section>
        <div className="setupBottom">
          <span>10 free AI consultations per clinic</span>
          <a href="/documentation">Read the guide ↗</a>
        </div>
      </div>
    </div>
  );
}

function Setup({
  user,
  workspace,
  finish,
  decide,
  logout,
  close,
  premium,
}) {
  const existing = workspace?.profile;
  const org = workspace?.org;
  const [step, move] = useState(0);
  const [data, set] = useState(() => ({
    name: existing?.name || "",
    role: existing?.role || "",
    doctorEmail: existing?.role === "reception" ? existing.doctorEmail || "" : "",
    receptionEmail: (org?.receptionEmails || []).join(", "),
    doctors: (org?.extraDoctorEmails || []).join(", "),
  }));
  const [saving, setSaving] = useState(false);
  const [problem, tell] = useState("");
  const doctor = data.role === "doctor";
  const pendingRequests =
    doctor && workspace?.isOwner ? org?.pendingRequests || [] : [];
  const approvedReception =
    doctor && workspace?.isOwner ? org?.receptionEmails || [] : [];

  function field(key, label, placeholder, type = "text", optional = false) {
    return (
      <label>
        {label}
        <input
          type={type}
          autoFocus={key === "name"}
          maxLength={key === "receptionEmail" || key === "doctors" ? 500 : 160}
          required={!optional}
          value={data[key]}
          placeholder={placeholder}
          onChange={(e) => {
            tell("");
            set({ ...data, [key]: e.target.value });
          }}
        />
      </label>
    );
  }

  async function submit(e) {
    e.preventDefault();
    tell("");
    if (!data.name.trim()) return tell("Enter a doctor or clinic name.");
    if (step === 0) return move(1);
    if (step === 1) {
      if (!data.role) return tell("Choose Doctor or Receptionist.");
      return move(2);
    }
    if (data.role === "reception" && !data.doctorEmail.trim()) {
      return tell("Doctor's email is required for receptionists.");
    }
    setSaving(true);
    try {
      await finish({
        name: data.name.trim(),
        role: data.role,
        doctorEmail: data.role === "reception" ? data.doctorEmail.trim() : "",
        receptionists: data.role === "doctor" ? data.receptionEmail.trim() : "",
        doctors: data.role === "doctor" ? data.doctors.trim() : "",
      });
    } catch (err) {
      tell(err.message || "Could not save workspace settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDecision(targetEmail, decision) {
    tell("");
    setSaving(true);
    try {
      const updated = await decide(targetEmail, decision);
      set((prev) => ({
        ...prev,
        receptionEmail: (updated?.org?.receptionEmails || []).join(", "),
      }));
    } catch (err) {
      tell(err.message || "Could not update receptionist access.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="welcome">
      <div className="setupBox">
        <div className="row">
          <div className="brand">
            <span>
              <Activity />
            </span>
            Rounds
          </div>
          <button type="button" className="signOutMini" onClick={logout}>
            <LogOut />
            Sign out
          </button>
        </div>
        <section>
          <div className="accountChip">
            {user.picture ? (
              <img src={user.picture} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="initial">
                {(user.name || user.email || "U")[0].toUpperCase()}
              </span>
            )}
            <div>
              <strong>{user.name || "Signed in"}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <div className="row">
            <span className="setupStep">Step {step + 1} of 3</span>
            <span className="setupTime">
              {existing ? "Workspace settings" : "Under 1 minute"}
            </span>
          </div>
          <div className="progressLine">
            {[0, 1, 2].map((i) => (
              <span key={i} className={i <= step ? "filled" : ""} />
            ))}
          </div>
          <form onSubmit={submit}>
            {step === 0 && (
              <>
                <div className="heroIcon">
                  <Hospital />
                </div>
                <h1>{existing ? "Your clinic workspace" : "Set up your workspace"}</h1>
                <p>
                  Enter the clinic or doctor name shown on every prescription
                  and WhatsApp message.
                </p>
                {field(
                  "name",
                  "Doctor or clinic name",
                  "Dr Meera Shah or Sunrise Clinic",
                )}
                <SafeBadge text="Saved privately to your clinic organization." />
              </>
            )}
            {step === 1 && (
              <>
                <h1>What’s your role?</h1>
                <p>Choose your role at {data.name}.</p>
                {[
                  [
                    "doctor",
                    "Doctor",
                    "Own the clinic org, record consultations, and optionally add receptionists",
                    Stethoscope,
                  ],
                  [
                    "reception",
                    "Receptionist",
                    "Join a doctor’s clinic org to check in patients into the shared queue",
                    ContactRound,
                  ],
                ].map(([key, title, detail, Icon]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={data.role === key}
                    className="roleChoice"
                    onClick={() => {
                      tell("");
                      set({ ...data, role: key });
                      move(2);
                    }}
                  >
                    <Icon />
                    <span>
                      {title}
                      <em>{detail}</em>
                    </span>
                    <ArrowRight />
                  </button>
                ))}
              </>
            )}
            {step === 2 && (
              <>
                <h1>{doctor ? "Clinic organization" : "Link to doctor"}</h1>
                <p>
                  {data.name} · {doctor ? "Doctor" : "Receptionist"}
                </p>
                <label>
                  Your Google account email
                  <input type="email" value={user.email} readOnly disabled />
                </label>

                {doctor ? (
                  <>
                    {field(
                      "receptionEmail",
                      "Receptionist email(s) (optional)",
                      "reception@example.com (comma-separate for multiple)",
                      "text",
                      true,
                    )}
                    <p className="tiny">
                      Add your receptionist’s Google email to authorize them for
                      your shared clinic queue. They won’t have access until you
                      add or approve them.
                    </p>
                    {premium &&
                      field(
                        "doctors",
                        "Additional doctor emails (optional)",
                        "Separate addresses with commas",
                        "text",
                        true,
                      )}
                    {pendingRequests.length > 0 && (
                      <div className="teamBox">
                        <h3>Pending receptionist requests</h3>
                        {pendingRequests.map((req) => (
                          <div className="teamRow" key={req.email}>
                            <div>
                              <strong>{req.name || req.email}</strong>
                              <span>{req.email}</span>
                            </div>
                            <div className="teamActions">
                              <button
                                type="button"
                                className="approveBtn"
                                disabled={saving}
                                onClick={() =>
                                  handleDecision(req.email, "approve")
                                }
                              >
                                <UserCheck />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  handleDecision(req.email, "decline")
                                }
                                title="Decline request"
                              >
                                <UserX />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {approvedReception.length > 0 && (
                      <div className="teamBox">
                        <h3>Authorized receptionists</h3>
                        {approvedReception.map((addr) => (
                          <div className="teamRow" key={addr}>
                            <span>{addr}</span>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDecision(addr, "remove")}
                              aria-label={"Remove " + addr}
                            >
                              <X />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    {field(
                      "doctorEmail",
                      "Doctor’s Google email (required)",
                      "doctor@example.com",
                      "email",
                      false,
                    )}
                    <p className="tiny">
                      Required so you and your doctor work in the same clinic
                      organization. Queue access unlocks once the doctor adds or
                      approves your email ({user.email}).
                    </p>
                  </>
                )}
                <SafeBadge text="Only authorized members of your clinic org can view the patient queue." />
                <a
                  href="/privacy"
                  className="link"
                  target="_blank"
                  rel="noopener"
                >
                  Recording privacy
                </a>
              </>
            )}
            {problem && <p role="alert">{problem}</p>}
            <div className="setupButtons">
              {step > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => move(step - 1)}
                >
                  <ArrowLeft />
                  Back
                </button>
              )}
              {existing && step === 0 && (
                <button type="button" disabled={saving} onClick={close}>
                  Cancel
                </button>
              )}
              {step !== 1 && (
                <button className="primary" disabled={saving} key={step}>
                  {saving
                    ? "Saving…"
                    : step === 0
                      ? "Continue"
                      : existing
                        ? "Save changes"
                        : doctor
                          ? "Open doctor workspace"
                          : "Request access"}
                  <ArrowRight />
                </button>
              )}
            </div>
          </form>
        </section>
        <div className="setupBottom">
          <span>10 free AI consultations per clinic</span>
          <a href="/documentation">Read the guide ↗</a>
        </div>
      </div>
    </div>
  );
}

function PendingApproval({ user, workspace, onRefresh, onEdit, onLogout }) {
  const doctorEmail = workspace?.profile?.doctorEmail || "";
  return (
    <div className="welcome">
      <div className="setupBox">
        <div className="row">
          <div className="brand">
            <span>
              <Activity />
            </span>
            Rounds
          </div>
          <button type="button" className="signOutMini" onClick={onLogout}>
            <LogOut />
            Sign out
          </button>
        </div>
        <section>
          <div className="heroIcon">
            <Clock />
          </div>
          <h1>Waiting for doctor approval</h1>
          <p>
            You’re signed in as <strong>{user.email}</strong> and requested to
            join <strong>{doctorEmail}</strong>’s clinic organization.
          </p>
          <p>
            Ask the doctor to open <strong>Clinic Settings</strong> in Rounds
            and approve your email (or add <strong>{user.email}</strong> under
            Receptionist email).
          </p>
          <SafeBadge text="Patient queue access stays locked until the doctor approves your account." />
          <div className="setupButtons">
            <button type="button" onClick={onEdit}>
              <Settings2 />
              Edit settings
            </button>
            <button type="button" className="primary" onClick={onRefresh}>
              <RefreshCw />
              Check status
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export function ClinicGate({ children, reception = false }) {
  const [authState, setAuthState] = useState({
    loading: true,
    configured: true,
    authMode: "none",
    firebase: null,
    user: null,
    workspace: null,
    authError: "",
  });
  const [editing, edit] = useState(false);
  const [usage, update] = useState(null);
  const [modal, display] = useState("");
  const [issue, error] = useState("");

  const loadAuth = useCallback(async () => {
    try {
      const params = new URLSearchParams(location.search);
      const errCode = params.get("auth_error") || "";
      if (errCode) {
        params.delete("auth_error");
        const clean =
          location.pathname + (params.toString() ? "?" + params.toString() : "");
        history.replaceState(null, "", clean);
      }
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json();
      setAuthState({
        loading: false,
        configured: data.configured !== false,
        authMode: data.authMode || "none",
        firebase: data.firebase || null,
        user: data.user || null,
        workspace: data.workspace || null,
        authError: errCode,
      });
    } catch {
      setAuthState((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/scribe", { cache: "no-store" });
      if (response.status === 401) return;
      const result = await response.json();
      if (!result.usage) throw Error();
      update(result.usage);
      error("");
    } catch {
      error("Credit check failed");
    }
  }, []);

  useEffect(() => {
    loadAuth();
  }, [loadAuth]);

  const workspace = authState.workspace;
  const profile = workspace?.profile || null;
  const authorized = !!workspace?.authorized;

  useEffect(() => {
    if (!profile || !authorized) return;
    if (
      profile.role === "reception" &&
      !reception &&
      !location.search.includes("doctor")
    ) {
      location.replace("/reception");
      return;
    }
    refresh();
    if (location.hash === "#samples")
      document.getElementById("samples")?.scrollIntoView();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [profile, authorized, reception, refresh]);

  useEffect(() => {
    function esc(e) {
      if (e.key === "Escape") display("");
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  async function finish(payload) {
    const res = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const next = await res.json();
    if (!res.ok) throw Error(next.message || "Could not save settings.");
    setAuthState((prev) => ({ ...prev, workspace: next }));
    edit(false);
    if (next.authorized && next.profile?.role === "reception" && !reception) {
      location.replace("/reception");
      return;
    }
    if (next.authorized && next.profile?.role === "doctor" && reception) {
      location.replace("/");
      return;
    }
    if (next.authorized) refresh();
  }

  async function decide(targetEmail, decision) {
    const res = await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, decision }),
    });
    const next = await res.json();
    if (!res.ok) throw Error(next.message || "Could not update team access.");
    setAuthState((prev) => ({ ...prev, workspace: next }));
    return next;
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAuthState((prev) => ({ ...prev, user: null, workspace: null }));
    update(null);
    edit(false);
  }

  if (authState.loading) {
    return (
      <div className="welcome">
        <div className="brand">
          <span>
            <Activity />
          </span>
          Rounds
        </div>
      </div>
    );
  }

  if (!authState.user) {
    return (
      <SignIn
        configured={authState.configured}
        authMode={authState.authMode}
        firebaseConfig={authState.firebase}
        authError={authState.authError}
        nextPath={reception ? "/reception" : "/"}
        onFirebaseLogin={(data) =>
          setAuthState((prev) => ({
            ...prev,
            user: data.user,
            workspace: data.workspace,
            authError: "",
          }))
        }
      />
    );
  }

  if (!profile) {
    return (
      <Setup
        user={authState.user}
        workspace={workspace}
        finish={finish}
        decide={decide}
        logout={logout}
        close={() => edit(false)}
        premium={usage?.premium}
      />
    );
  }

  if (!authorized && !editing) {
    return (
      <PendingApproval
        user={authState.user}
        workspace={workspace}
        onRefresh={loadAuth}
        onEdit={() => edit(true)}
        onLogout={logout}
      />
    );
  }

  const value = {
    user: authState.user,
    workspace,
    profile,
    editing,
    usage,
    update,
    issue,
    modal,
    display,
    refresh,
    edit,
    logout,
  };

  return (
    <Context.Provider value={value}>
      {editing && (
        <Setup
          user={authState.user}
          workspace={workspace}
          finish={finish}
          decide={decide}
          logout={logout}
          close={() => edit(false)}
          premium={usage?.premium}
        />
      )}
      <div hidden={editing}>{children}</div>
      {modal && <Premium />}
    </Context.Provider>
  );
}

export function ClinicBar({ busy }) {
  const { user, workspace, profile, usage, issue, refresh, display, edit, logout } =
    useClinic();
  const pendingCount = workspace?.org?.pendingRequests?.length || 0;
  return (
    <div className="clinicBar">
      <button
        className="identity"
        disabled={busy}
        onClick={() => edit(true)}
        title="Edit clinic settings and team"
      >
        <Settings2 />
        <span>{profile.name}</span>
        {pendingCount > 0 && (
          <em className="pendingBadge">{pendingCount}</em>
        )}
      </button>
      <span className="roleTag">
        {profile.role === "doctor" ? "Doctor" : "Reception"} · {user.email}
      </span>
      <a href="/support" className="supportLink">
        Support
      </a>
      <div className="grow" />
      {issue ? (
        <button onClick={refresh}>
          <RefreshCw />
          Retry credit check
        </button>
      ) : (
        <span className="creditCount">
          {usage
            ? usage.free +
              " free calls left" +
              (usage.credits ? " · " + usage.credits + " credits" : "")
            : "Checking credits…"}
        </span>
      )}
      <button
        disabled={busy}
        className="gold"
        onClick={() => display("premium")}
      >
        <Crown />
        {usage?.premium ? "Premium" : "Go Premium"}
      </button>
      <button
        disabled={busy}
        className="signOutMini"
        onClick={logout}
        title="Sign out"
      >
        <LogOut />
        <span className="wide">Sign out</span>
      </button>
    </div>
  );
}

export function SendButton({ approved, text }) {
  const { usage, display } = useClinic();
  return (
    <button
      className="sendRx"
      type="button"
      disabled={usage?.premium && !approved}
      onClick={() => {
        if (!usage?.premium) return display("send");
        if (approved)
          window.open(
            "https://wa.me/?text=" + encodeURIComponent(text),
            "_blank",
            "noopener,noreferrer",
          );
      }}
    >
      <MessageCircle />
      Send on WhatsApp{" "}
      {!usage?.premium && (
        <span>
          <LockKeyhole />
          Premium
        </span>
      )}
    </button>
  );
}

function Premium() {
  const { usage, modal, display, refresh, issue } = useClinic();
  const [qty, count] = useState("50");
  const valid =
    Number.isInteger(Number(qty)) && Number(qty) > 0 && Number(qty) <= 10000;
  const request = encodeURIComponent(
    "Hi Upesh! I’d like to generate " +
      qty +
      " prescriptions with Rounds for ₹" +
      qty * 10 +
      ". Clinic ID " +
      usage?.id +
      ". Please share your UPI payment details.",
  );
  return (
    <div className="overlay payShade" onClick={() => display("")}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Rounds Premium"
        className="payBox"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row">
          <span className="gold">
            <Crown />
            Rounds Premium
          </span>
          <button aria-label="Close" onClick={() => display("")}>
            <X />
          </button>
        </div>
        <h1>
          {modal === "send"
            ? "Send on WhatsApp"
            : modal === "limit"
              ? "You’ve used your calls"
              : "Pay as you go"}
        </h1>
        <p>
          ₹10 per AI-generated slip after your 10 free calls. Manual notes,
          sample visits, copying and printing stay free.
        </p>
        <div className="benefits">
          <div>
            <Users />
            Share one clinic workspace across multiple doctors and receptionists.
          </div>
          <div>
            <MessageCircle />
            Open a paperless prescription in WhatsApp. Choose the recipient and
            confirm sending there.
          </div>
          <div>
            <Check />
            Buy credits as needed, with no subscription.
          </div>
        </div>
        <label>
          How many prescriptions do you want to generate?
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="10000"
            step="1"
            value={qty}
            onChange={(e) => count(e.target.value)}
            required
          />
          <div className="priceLine">
            {valid ? (
              <>
                <span>{Number(qty)} × ₹10</span>
                <strong>₹{Number(qty) * 10}</strong>
              </>
            ) : (
              "Enter a whole number from 1 to 10,000."
            )}
          </div>
        </label>
        {usage && valid && (
          <>
            <p>
              Ping Upesh for UPI details. After payment is verified, refresh the
              balance for your clinic.
            </p>
            <div className="buy">
              <a
                className="primary"
                href={whatsapp + "?text=" + request}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle />
                Ping Upesh on WhatsApp
              </a>
              <a
                className="outline"
                href={
                  "mailto:" +
                  supportEmail +
                  "?subject=Rounds%20credits&body=" +
                  request
                }
              >
                <Mail />
                Email
              </a>
            </div>
            <p className="fineId">Clinic ID {usage.id}</p>
          </>
        )}
        <button onClick={refresh}>
          <RefreshCw />
          {issue || "Refresh balance"}{" "}
          {usage && "· " + usage.credits + " credits"}
        </button>
      </section>
    </div>
  );
}
