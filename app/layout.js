import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
export const metadata = {
  title: "Rounds · OPD Scribe",
  description: "A consultation scribe for Indian OPD workflows.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
import "./clinic.css";
