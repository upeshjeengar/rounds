import { email, website } from "./contacts";
import { keys } from "./data";
export default function Report({ n, clinic }) {
  const date = new Date(n.id);
  return (
    <div className="print report">
      <div className="mast">
        <div>
          <h1 className="clinicHeading">{clinic}</h1>
          <div className="reportLabel">Outpatient prescription</div>
        </div>
        <div className="visitID">
          OPD / {String(n.id).slice(-7)}
          <br />
          {date.toLocaleDateString("en-IN", { dateStyle: "long" })}
          <br />
          {date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>

      <table>
        <tbody>
          <tr>
            {[
              ["Patient name", n.name],
              ["Age", n.age],
              ["Gender", n.sex],
            ].map(([k, v]) => (
              <td key={k}>
                <strong>{k}</strong>
                {v || "—"}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <h2>Clinical summary</h2>
      <table>
        <tbody>
          {[
            ["Chief complaints", n.complaints],
            ["Vitals", n.vitals],
            ["Provisional diagnosis", n.diagnosis],
            ["Allergies", n.allergies],
          ].map(([k, v]) => (
            <tr key={k}>
              <th style={{ width: "33%" }}>{k}</th>
              <td>{v || "Not recorded"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Medication orders</h2>
      <table>
        <thead>
          <tr>
            {[
              "No.",
              "Medicine",
              "Strength",
              "Dose / frequency",
              "Timing",
              "Duration",
            ].map((x, i) => (
              <th key={x} style={{ width: [7, 25, 15, 20, 18, 15][i] + "%" }}>
                {x}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {n.meds.length ? (
            n.meds.map((m, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                {keys.map((k) => (
                  <td key={k}>{m[k]}</td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6}>No medicines recorded</td>
            </tr>
          )}
        </tbody>
      </table>
      <h2>Advice & follow-up</h2>
      <table>
        <tbody>
          {[
            [n.advice || "Not recorded", "English"],
            [n.hindi, "हिन्दी"],
          ]
            .filter(([v]) => v)
            .map(([v, k]) => (
              <tr key={k}>
                <th style={{ width: "20%" }}>{k}</th>
                <td>{v}</td>
              </tr>
            ))}
        </tbody>
      </table>
      <div className="sign">
        <div>
          Generated via <a href={website}>{website}</a>
          <br />
          <a href={"mailto:" + email}>{email}</a>
        </div>
      </div>
    </div>
  );
}
