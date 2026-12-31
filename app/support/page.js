import { Activity, Mail, MessageCircle, ArrowLeft } from "lucide-react";
import { email, whatsapp } from "../contacts";
export const metadata = { title: "Support | Rounds" };
export default function Support() {
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="/">
            <span>
              <Activity />
            </span>
            Rounds
          </a>
          <div className="grow" />
          <a className="link" href="/documentation">
            Guide
          </a>
        </nav>
      </header>
      <main className="helpPage">
        <section>
          <h1>Rounds support</h1>
          <p>
            Get help with clinic setup, recordings, or Premium credits. Please
            leave patient information and recordings out of your message.
          </p>
          <a className="contactRow" href={"mailto:" + email}>
            <Mail />
            <span>
              Email support<em>{email}</em>
            </span>
          </a>
          <a
            className="contactRow"
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle />
            <span>
              WhatsApp support<em>+91 6367158437</em>
            </span>
          </a>
          <a href="/" className="link flex items-center gap-2 mt-5">
            <ArrowLeft />
            Back to Rounds
          </a>
        </section>
      </main>
    </>
  );
}
