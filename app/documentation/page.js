import {
  Activity,
  ArrowRight,
  Download,
  FileText,
  MessagesSquare,
  Mic,
  Users,
  ClipboardCheck,
  Printer,
} from "lucide-react";
import "./guide.css";

export const metadata = {
  title: "Rounds | How to use OPD Scribe",
  description:
    "Follow a Hindi consultation from the first question to a bilingual prescription draft. Try a sample visit or download the sample PDF.",
};
const pdf = "/examples/rounds-opd-sample.pdf";
const steps = [
  [
    Users,
    "Check in or start directly",
    <>
      At <a href="/reception">Reception</a>, type the name, age, gender and
      reason for the visit. Or select <strong>Hear questions</strong>, then{" "}
      <strong>Record answers</strong>. Answer all four together, stop, correct
      the fields and select <strong>Join doctor’s queue</strong>. For a walk-in,
      you can start directly in the <a href="/">doctor workspace</a>.
    </>,
  ],
  [
    Mic,
    "Record the conversation",
    <>
      Select a name under <strong>Upcoming bookings</strong> to bring the intake
      details into the draft. Choose <strong>Start consultation</strong>, allow
      microphone access and speak naturally in Hindi, English or both. Select{" "}
      <strong>Stop consultation</strong> when finished. The recorder stops
      automatically at five minutes. You can also press Space while outside the
      form.
    </>,
  ],
  [
    ClipboardCheck,
    "Check what Rounds heard",
    <>
      Replay the recording and check who said what. Compare names, allergies,
      vitals and the stated diagnosis with the draft. Review existing medicines
      separately from new orders. Edit any field, including the dose, frequency,
      timing and duration. Amber fields need attention. If a name is missing,
      verify it before filling it in. Check unflagged details too.
    </>,
  ],
  [
    Printer,
    "Review both languages and export",
    <>
      Finish the English advice first. Select <strong>हिन्दी</strong> and check
      the translation. Editing English clears the Hindi version. Resolve flagged
      items and confirm the prescription and allergies. Choose{" "}
      <strong>Approve &amp; print PDF</strong> and select Save as PDF in the
      print dialog, or use <strong>Copy text for WhatsApp</strong> to copy the
      text. Nothing is sent automatically.
    </>,
  ],
];
const turns = [
  ["डॉक्टर", "क्या नाम है आपका और क्या उम्र है आपकी"],
  ["मरीज़", "रूपेश, उम्र 42 साल है"],
  ["डॉक्टर", "नमस्ते रूपेश जी, बैठिए। बताइए, क्या तकलीफ हो रही है?"],
  [
    "मरीज़",
    "नमस्ते डॉक्टर साहब । पिछले तीन दिनों से मुझे तेज़ बुखार आ रहा है, गले में बहुत दर्द है और सूखी खांसी हो रही है। पूरे शरीर में थकान और हल्का सिरदर्द भी है।",
  ],
  [
    "डॉक्टर",
    "ठीक है। क्या आपको कोई पुरानी बीमारी है, जैसे शुगर या बीपी? और क्या आप रोज़ कोई दवाई लेते हैं?",
  ],
  [
    "मरीज़",
    <>
      जी डॉक्टर साहब, मुझे तीन साल से टाइप-2 डायबिटीज़ है, जिसके लिए मैं रोज़ सुबह-शाम{" "}
      <strong>Metformin 500 mg</strong> लेता हूँ। और हल्के बीपी के लिए सुबह{" "}
      <strong>Amlodipine 5 mg</strong> खाता हूँ।
    </>,
  ],
  ["डॉक्टर", "क्या आपको किसी दवाई से कोई एलर्जी है?"],
  [
    "मरीज़",
    <>
      हाँ डॉक्टर, मुझे <strong>Penicillin</strong> और <strong>Amoxicillin</strong> से
      एलर्जी है। एक बार खाने से पूरे शरीर पर लाल दाने और खुजली हो गई थी।
    </>,
  ],
  [
    "डॉक्टर",
    <>
      बहुत अच्छा हुआ आपने पहले ही बता दिया। हम पेनिसिलिन ग्रुप की कोई दवाई नहीं देंगे। चलिए
      आपके वाइटल्स चेक कर लेते हैं। <em>(थोड़ा रुकें)</em> आपका तापमान{" "}
      <strong>101.4°F</strong> है, बीपी <strong>126/82 mmHg</strong> है, पल्स{" "}
      <strong>88 per minute</strong> और ऑक्सीजन सैचुरेशन <strong>98%</strong> है। गला
      अंदर से लाल और सूजा हुआ है। आपको <strong>Acute Viral Pharyngitis</strong> यानी
      गले का इन्फेक्शन और वायरल बुखार है।
    </>,
  ],
  [
    "डॉक्टर",
    <>
      मैं आपकी दवाइयाँ लिख देता हूँ
      <ol>
        <li>
          पहली दवाई है <strong>Paracetamol 650 mg</strong> — एक गोली सुबह और एक
          गोली शाम (1-0-1), खाने के बाद, तीन दिन तक। अगर बीच में तेज़ बुखार आए तो ज़रूरत
          के हिसाब से (SOS) भी ले सकते हैं।
        </li>
        <li>
          दूसरी दवाई है <strong>Azithromycin 500 mg</strong> — दिन में एक बार (OD),
          सुबह खाने के बाद, तीन दिन के लिए। यह आपके लिए सुरक्षित है क्योंकि इसमें पेनिसिलिन
          नहीं है।
        </li>
        <li>
          तीसरी दवाई है <strong>Cetirizine 10 mg</strong> — रोज़ रात को सोने से पहले
          (HS / 0-0-1), पाँच दिन के लिए, ताकि खांसी और गले की खराश कम हो।
        </li>
        <li>
          चौथी दवाई है <strong>Pantoprazole 40 mg</strong> — रोज़ सुबह खाली पेट
          (1-0-0), पाँच दिन के लिए, ताकि दवाइयों से एसिडिटी न हो।
        </li>
      </ol>
    </>,
  ],
  [
    "डॉक्टर",
    <>
      कुछ ज़रूरी हिदायतें ध्यान रखिए
      <ul>
        <li>दिन में तीन बार गुनगुने नमक वाले पानी से गरारे करें।</li>
        <li>खूब सारा पानी और गरम तरल पदार्थ पिएं, और पूरा आराम करें।</li>
        <li>ठंडा पानी, आइसक्रीम और तला-भुना खाना पाँच दिन तक बिल्कुल न खाएं।</li>
        <li>
          अपनी <strong>Metformin</strong> और <strong>Amlodipine</strong> पहले की
          तरह नियमित जारी रखें।
        </li>
        <li>
          अगर तीन दिन में बुखार न उतरे या सांस लेने में तकलीफ हो, तो तुरंत वापस आएं। वरना
          पाँच दिन बाद फॉलो-अप के लिए आइएगा।
        </li>
      </ul>
    </>,
  ],
  ["मरीज़", "ठीक है डॉक्टर साहब, धन्यवाद।"],
];
export default function Guide() {
  return (
    <div className="guide">
      <header>
        <nav>
          <a href="/" className="brand">
            <span>
              <Activity />
            </span>
            Rounds
          </a>
          <span className="sub">OPD Scribe</span>
          <div className="grow" />
          <a className="wide" href="#steps">
            How to use
          </a>
          <a className="wide" href="#example">
            Sample visit
          </a>
          <a className="primary" href="/">
            Open Rounds <ArrowRight />
          </a>
        </nav>
      </header>
      <main>
        <div className="intro">
          <div>
            <div className="eyebrow">
              OPD Scribe &nbsp; / &nbsp; Doctor’s guide
            </div>
            <h1>
              Talk to your patient.
              <br />
              Let Rounds take notes.
            </h1>
            <p>
              Speak in Hindi, English or both. Rounds turns the conversation
              into an editable prescription draft with symptoms, vitals,
              allergies, medicines and follow-up. Check it against the
              recording, then print or copy instructions in English and Hindi.
            </p>
            <div className="links">
              <a className="primary" href="/#samples">
                Try a sample visit <ArrowRight />
              </a>
              <a className="outline" href="#example">
                See the transcript &amp; PDF
              </a>
            </div>
            <p className="fine">Samples use no credits or microphone.</p>
          </div>
          <a
            className="paper"
            href="#example"
            aria-label="See the sample prescription"
          >
            <img
              src="/examples/prescription-1.png"
              alt="First page of the generated Rounds prescription"
            />
          </a>
        </div>
        <div id="steps" className="heading">
          <h2>From check-in to print</h2>
          <p>
            On your first visit, set the doctor or clinic name for the
            prescription header, choose a role and add a clinic email. Use the
            settings icon beside your clinic name to change these details. Setup
            is saved in this browser.
          </p>
          <p>
            Your first 10 successful AI consultation drafts are free per
            browser. Additional slips cost ₹10 each. Open Go Premium to request
            credits through <a href="/support">support</a>. Samples, reception,
            manual editing, printing and copying stay free. Premium opens
            WhatsApp with the text ready for you to review and send.
          </p>
          <p>
            To try it without recording, open{" "}
            <a href="/#samples">Try sample audio</a> and select a case. Each
            pairs browser narration with a prepared draft.
          </p>
        </div>
        <div className="steps">
          {steps.map(([Icon, title, body], i) => (
            <section key={i}>
              <h3>
                <Icon />
                {i + 1}. {title}
              </h3>
              <p>{body}</p>
            </section>
          ))}
        </div>
        <details>
          <summary>Using separate devices at reception and in the OPD</summary>
          <p>
            Under Upcoming bookings, select{" "}
            <strong>Pair another reception device</strong>. Open the copied link
            on the reception device. Keep it private because anyone with it can
            access the queue. On the same browser, the Reception link already
            uses your queue. Opening a booking removes it from the waiting list.
          </p>
        </details>
        <details>
          <summary>
            Recovering notes, retrying audio and clearing a session
          </summary>
          <p>
            Use <strong>Today</strong> to reopen a visit saved in this browser.
            If processing fails, use <strong>Retry AI</strong> when available or
            replay the audio and edit manually. Starting another visit or
            refreshing loses the recording. Select{" "}
            <strong>Today → Clear session</strong> to erase local notes on a
            shared device.
          </p>
          <p>
            <a href="/privacy" className="link" target="_blank" rel="noopener">
              Recording privacy
            </a>
          </p>
        </details>
        <div id="example" className="heading">
          <div className="eyebrow">Sample visit &nbsp; / &nbsp; Hindi</div>
          <h2>One conversation, four medication orders</h2>
          <p>
            Compare the patient’s words with the two-page draft. Look
            for the three-day symptom history, both reported allergies and the
            four medicines the doctor names.
          </p>
        </div>
        <div className="caution">
          <strong>Review before sharing.</strong> This sample conversation
          illustrates transcription only. It is not treatment guidance. AI can
          make mistakes. Check every detail before accepting a transcript or
          exporting a prescription. In this sample, the PDF spells Metformin as
          “Metamorphin” in the English advice and leaves out the spoken SOS
          instruction for paracetamol.
        </div>
        <div className="comparison">
          <section className="conversation">
            <h3>
              <MessagesSquare />
              Conversation transcript
            </h3>
            <div lang="hi">
              {turns.map(([who, words], i) => (
                <div className="speech" key={i}>
                  <strong>{who}</strong>
                  <div>{words}</div>
                </div>
              ))}
            </div>
          </section>
          <div className="output">
            <section>
              <h3>
                <FileText />
                Generated prescription
              </h3>
              <div className="links">
                <a download href={pdf} className="primary">
                  <Download />
                  Download PDF
                </a>
                <a
                  href={pdf}
                  target="_blank"
                  rel="noopener"
                  className="outline"
                >
                  Open PDF ↗
                </a>
              </div>
              {[1, 2].map((n) => (
                <a
                  key={n}
                  className="sheet"
                  href={pdf + "#page=" + n}
                  target="_blank"
                  rel="noopener"
                >
                  <img
                    src={"/examples/prescription-" + n + ".png"}
                    alt={"Sample prescription page " + n + " of 2"}
                  />
                </a>
              ))}
            </section>
          </div>
        </div>
        <div className="links ending">
          <a href="/#samples" className="primary">
            Try a sample visit <ArrowRight />
          </a>
          <a className="outline" href="/reception">
            Open reception
          </a>
        </div>
      </main>
    </div>
  );
}
