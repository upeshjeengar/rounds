import { Activity, ShieldCheck } from "lucide-react";
export const metadata = { title: "Recording privacy | Rounds" };
export default function Privacy() {
  return (
    <>
      <header>
        <nav>
          <a href="/" className="brand">
            <span>
              <Activity />
            </span>
            Rounds
          </a>
          <div className="grow" />
          <a className="link" href="/support">
            Support
          </a>
        </nav>
      </header>
      <main className="helpPage">
        <section>
          <h1>Recording privacy</h1>
          <div className="safeBox">
            <ShieldCheck />
            <span>
              <strong>Your data is completely safe.</strong> Rounds uses Google
              Sign-In, encrypted HTTPS connections, and strict organization-level
              access controls so only your clinic’s doctor and approved
              receptionists can access your shared queue.
            </span>
          </div>
          <p className="mt-5">
            Evaluation notice: Please review{" "}
            <a className="link" href="https://aistudio.google.com/docs/terms">
              Google’s API terms
            </a>{" "}
            before using free-tier AI API keys with real patient information,
            as free-tier API inputs may be processed by Google under those terms
            and exclude clinical practice unless you use a paid/enterprise
            agreement.
          </p>
          <h3 className="mt-6">Sign-in &amp; clinic organizations</h3>
          <p>
            Rounds verifies your identity through Sign in with Google. Doctor
            workspaces are owned by the doctor’s verified email, and
            receptionists must be pre-authorized or approved by the doctor
            before they can view or update the clinic’s patient queue.
          </p>
          <h3 className="mt-6">Audio processing</h3>
          <p>
            When you stop a recording, Rounds sends the audio securely over
            HTTPS to the configured Gemini model for transcription. Audio
            replays stay in your browser tab until you reload or start a new
            visit.
          </p>
          <h3 className="mt-6">Notes and check-ins</h3>
          <p>
            Consultation drafts stay in your browser for today. Use Today →
            Clear session to remove local notes. Shared reception check-ins are
            isolated to your clinic organization and automatically expire after
            12 hours.
          </p>
          <h3 className="mt-6">Credits</h3>
          <p>
            Rounds stores a clinic organization identifier, usage counts, and
            payment references separately from consultation notes.
          </p>
        </section>
      </main>
    </>
  );
}
