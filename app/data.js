import { attribution } from "./contacts";
export const blank = () => ({
  id: Date.now(),
  name: "",
  age: "",
  sex: "",
  complaints: "",
  vitals: "",
  diagnosis: "",
  allergies: "",
  meds: [],
  advice: "",
  hindi: "",
  warnings: "",
  transcript: "",
});
export const keys = ["drug", "strength", "frequency", "timing", "duration"];
export const samples = [
  {
    title: "Viral fever",
    lang: "Hinglish",
    name: "Aarav Shah",
    age: "28",
    sex: "Male",
    complaints: "Fever × 3 days, body ache",
    vitals: "Temp 100.4 °F",
    diagnosis: "Viral fever (provisional)",
    allergies: "No known drug allergies",
    meds: [
      {
        drug: "Tab. Paracetamol",
        strength: "500 mg",
        frequency: "1-0-1",
        timing: "After food",
        duration: "2 days",
      },
    ],
    advice: "Rest and drink plenty of fluids.\nReview in 2 days.",
    hindi: "आराम करें और खूब पानी पिएँ।\nदो दिन बाद दोबारा दिखाएँ।",
    transcript:
      "Patient: Doctor, teen din se bukhar hai aur body ache bhi. Koi medicine allergy nahi hai.\nDoctor: Temperature is 100 point four Fahrenheit. Likely viral fever. Paracetamol five hundred milligrams, one tablet morning and night after food for two days. Aaram kijiye, paani khoob pijiye. Do din baad phir aaiye.",
  },
  {
    title: "Diabetes follow-up",
    lang: "English",
    name: "Meera Rao",
    age: "52",
    sex: "Female",
    complaints: "Routine diabetes follow-up",
    vitals: "BP 128/82 mmHg",
    diagnosis: "Type 2 diabetes",
    allergies: "Penicillin",
    meds: [
      {
        drug: "Tab. Metformin",
        strength: "500 mg",
        frequency: "0-0-1",
        timing: "After dinner",
        duration: "30 days",
      },
    ],
    advice: "Bring the glucose log to the next visit.\nFollow up in 30 days.",
    hindi: "अगली बार शुगर का रिकॉर्ड लाएँ।\n३० दिन बाद दोबारा दिखाएँ।",
    transcript:
      "Patient: I am here for my diabetes review. I have an allergy to penicillin.\nDoctor: Blood pressure is 128 over 82. For your type two diabetes, continue metformin five hundred milligrams, one tablet after dinner for thirty days. Come back in thirty days with your glucose log.",
  },
  {
    title: "Cough & cold",
    lang: "Hinglish",
    name: "Nisha Verma",
    age: "34",
    sex: "Female",
    complaints: "Dry cough, runny nose × 2 days",
    vitals: "SpO₂ 98%",
    diagnosis: "Possible URTI",
    allergies: "",
    meds: [],
    advice: "Rest. Review in 3 days.",
    hindi: "आराम करें। तीन दिन बाद दोबारा दिखाएँ।",
    transcript:
      "Patient: Do din se dry cough hai aur naak beh rahi hai.\nDoctor: Oxygen saturation is ninety eight percent. Possible upper respiratory tract infection. Aaram kijiye. Teen din baad review karenge.",
  },
];
export const day = () =>
  new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export function printText(n, clinic) {
  return [
    "*" + clinic + "*",
    "Outpatient prescription",
    day(),
    [n.name, n.age, n.sex].filter(Boolean).join(" · "),
    ...["complaints", "vitals", "diagnosis", "allergies"].map(
      (k) => n[k] && k.toUpperCase() + "\n" + n[k],
    ),
    n.meds.length
      ? "℞\n" +
        n.meds
          .map((m, i) => i + 1 + ". " + keys.map((k) => m[k]).join(" · "))
          .join("\n")
      : "",
    n.advice && "ADVICE & FOLLOW-UP\n" + n.advice,
    n.hindi,
    attribution,
  ]
    .filter(Boolean)
    .join("\n\n");
}
