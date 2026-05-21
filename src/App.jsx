// @ts-nocheck
import React, { useState, useEffect, useRef } from "react";

// ─── ZwitserLeven brand tokens ─────────────────────────────────────────────────
const Z = {
  red:      "#E30613",
  yellow:   "#F5A800",
  yellowL:  "#FFF8E7",
  navy:     "#1A2B3C",
  navyL:    "#2C3E50",
  gray50:   "#F8F8F8",
  gray100:  "#EEEEEE",
  gray200:  "#DDDDDD",
  gray400:  "#999999",
  gray600:  "#666666",
  white:    "#FFFFFF",
  text:     "#1A2B3C",
  textSub:  "#666666",
  green:    "#2E7D32",
  greenL:   "#E8F5E9",
  redL:     "#FFEBEE",
};

const F = {
  font: "'Arial', 'Helvetica Neue', sans-serif",
  radius: "4px",
  radiusMd: "8px",
  shadow: "0 1px 4px rgba(0,0,0,0.10)",
};

// ─── Shared constants ──────────────────────────────────────────────────────────
// Persona: Sophie van der Berg, 34, ASML software engineer, 6yr service
const P = {
  aow:          1113,
  employer:     1240,  // Zwitserleven + PME excedent, 6yr accrual
  needed:       5938,  // 75% of €95k salary
  salary:       95000,
  factorA:      1500,  // realistic for 34yo ASML
  aowFranchise: 19172,
  yearsToRetire: 33,   // age 34 → 67
};
P.baseTotal  = P.aow + P.employer;       // 2353
P.baseTekort = P.needed - P.baseTotal;    // 3585

const JR_MONTHLY = Math.round(
  Math.max(0, Math.round(0.30 * Math.min(Math.max(0, P.salary - P.aowFranchise), 137800) - 6.27 * P.factorA)) / 12
); // ~1478/mnd

function fvCalc(monthly, annualPct, years) {
  if (years <= 0 || monthly <= 0) return 0;
  const r = annualPct / 100 / 12;
  if (r === 0) return monthly * 12 * years;
  return monthly * ((Math.pow(1 + r, years * 12) - 1) / r);
}
function pmtCalc(pot, annualPct, payoutYears) {
  if (pot <= 0 || payoutYears <= 0) return 0;
  const r = annualPct / 100 / 12;
  const n = payoutYears * 12;
  if (r === 0) return pot / n;
  return pot * r / (1 - Math.pow(1 + r, -n));
}

const fmt    = n => Math.round(n).toLocaleString("nl-NL");
const fmtEur = n => "€ " + fmt(n);
const fmtM   = n => fmtEur(n) + ",-";

// ─── Mobile detection ─────────────────────────────────────────────────────────
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 640);
  useEffect(() => {
    const h = () => setIsMobile(window.innerWidth <= 640);
    window.addEventListener("resize", h);
    return () => window.removeEventListener("resize", h);
  }, []);
  return isMobile;
}

// ─── ZwitserLeven Logo ─────────────────────────────────────────────────────────
function ZLLogo({ size = 1 }) {
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ background: Z.red, padding: `${4*size}px ${10*size}px`, borderRadius: 2 }}>
        <span style={{ color: Z.white, fontWeight: 900, fontSize: 14*size, fontFamily: F.font, letterSpacing: "-0.5px" }}>Zwitserleven</span>
      </div>
    </div>
  );
}

// ─── Top Navigation (matching MijnZwitserleven) ────────────────────────────────
function TopNav({ activePage = "Overzicht", onNavigate }) {
  const pages = ["Overzicht", "Mijn pensioen", "PensioenPlanner", "Berichten", "Documenten", "Mijn profiel", "Zelf regelen"];
  return (
    <div style={{ position: "sticky", top: 0, zIndex: 100, boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}>
      {/* Top bar */}
      <div style={{ background: Z.white, padding: "10px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${Z.gray100}` }}>
        <ZLLogo size={1} />
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          {["Particulier", "Zakelijk", "Voor adviseurs"].map(l => (
            <span key={l} style={{ fontSize: 13, color: Z.textSub, cursor: "pointer", fontFamily: F.font }}>{l}</span>
          ))}
          <span style={{ fontSize: 13, color: Z.navy, fontWeight: 600, cursor: "pointer", fontFamily: F.font }}>👤 MijnZwitserleven</span>
          <span style={{ fontSize: 13, color: Z.textSub, cursor: "pointer", fontFamily: F.font }}>Uitloggen</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: Z.navy, border: `1px solid ${Z.navy}`, padding: "2px 8px", borderRadius: 2, fontFamily: F.font }}>NL</span>
        </div>
      </div>
      {/* Nav bar */}
      <div style={{ background: Z.yellowL, display: "flex", alignItems: "center", padding: "0 24px", borderBottom: `1px solid ${Z.gray200}` }}>
        {pages.map(p => (
          <div key={p} onClick={() => onNavigate && onNavigate(p)}
            style={{ padding: "12px 16px", fontSize: 14, fontWeight: p === activePage ? 700 : 400, color: Z.navy, cursor: "pointer", fontFamily: F.font, borderBottom: p === activePage ? `3px solid ${Z.red}` : "3px solid transparent", background: p === activePage ? Z.yellow : "transparent", whiteSpace: "nowrap" }}>
            {p}{p === "Berichten" && <span style={{ marginLeft: 4, background: Z.red, color: Z.white, borderRadius: 10, fontSize: 10, padding: "1px 5px", fontWeight: 700 }}>1</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Pie chart (matching ZwitserLeven style) ───────────────────────────────────
function PieChart({ slices }) {
  let cumulative = 0;
  const total = slices.reduce((s, sl) => s + sl.value, 0);
  const paths = slices.map(sl => {
    const start = cumulative / total * 2 * Math.PI - Math.PI / 2;
    cumulative += sl.value;
    const end = cumulative / total * 2 * Math.PI - Math.PI / 2;
    const x1 = Math.cos(start) * 50, y1 = Math.sin(start) * 50;
    const x2 = Math.cos(end) * 50, y2 = Math.sin(end) * 50;
    const large = (end - start) > Math.PI ? 1 : 0;
    return { path: `M0,0 L${x1},${y1} A50,50 0 ${large},1 ${x2},${y2} Z`, color: sl.color };
  });
  return (
    <svg viewBox="-60 -60 120 120" width="80" height="80">
      {paths.map((p, i) => <path key={i} d={p.path} fill={p.color} />)}
    </svg>
  );
}

// ─── INTRO SCREEN ──────────────────────────────────────────────────────────────
function IntroScreen({ onStart }) {
  return (
    <div style={{ minHeight: "100vh", background: Z.navy, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.font, padding: "24px 16px" }}>
      <div style={{ maxWidth: 520, width: "100%" }}>
        <div style={{ marginBottom: 36, display: "flex", justifyContent: "center" }}>
          <ZLLogo size={1.8} />
        </div>
        <div style={{ background: Z.white, borderRadius: F.radiusMd, padding: "32px 28px", boxShadow: "0 8px 40px rgba(0,0,0,0.2)" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: Z.yellowL, borderRadius: 20, padding: "5px 14px", marginBottom: 20, border: `1px solid ${Z.yellow}` }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: Z.navy, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ color: Z.white, fontSize: 11, fontWeight: 700 }}>AT</span>
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: Z.navy }}>Van Andrew Trythall</span>
          </div>
          <h1 style={{ margin: "0 0 14px", fontSize: 22, fontWeight: 700, color: Z.text, lineHeight: 1.3, fontFamily: F.font }}>
            Een visie op het aanvullende pensioenproduct van Zwitserleven
          </h1>
          <p style={{ margin: "0 0 14px", fontSize: 14, color: Z.textSub, lineHeight: 1.7 }}>
            Dit is een werkend prototype dat schetst hoe Zwitserleven deelnemers op een eenvoudige manier hun <strong style={{ color: Z.text }}>pensioengat kunnen dichten</strong> — ontstaan door de Wet toekomst pensioenen.
          </p>
          <p style={{ margin: "0 0 20px", fontSize: 14, color: Z.textSub, lineHeight: 1.7 }}>
            De persona is een ASML medewerker. Het concept is toepasbaar voor elke Zwitserleven werkgever.
          </p>
          <div style={{ background: Z.gray50, borderRadius: F.radius, padding: "14px", marginBottom: 24, border: `1px solid ${Z.gray100}` }}>
            {[
              "Werkgever betaalt de openingskosten — deelnemer hoeft alleen te activeren",
              "Fiscaal aantrekkelijk — geen Box 3, belasting pas bij uitkering",
              "Blijft van de deelnemer, ook na vertrek bij de werkgever",
              "Volledig binnen de bestaande MijnZwitserleven omgeving",
            ].map((t, i) => (
              <div key={i} style={{ display: "flex", gap: 10, marginBottom: i < 3 ? 8 : 0, alignItems: "flex-start" }}>
                <div style={{ width: 18, height: 18, borderRadius: "50%", background: Z.yellow, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                  <span style={{ color: Z.navy, fontSize: 10, fontWeight: 700 }}>✓</span>
                </div>
                <span style={{ fontSize: 13, color: Z.text, lineHeight: 1.5 }}>{t}</span>
              </div>
            ))}
          </div>
          <button onClick={onStart} style={{ width: "100%", padding: "14px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
            Bekijk het prototype →
          </button>
          <p style={{ margin: "12px 0 0", fontSize: 11, color: Z.gray400, textAlign: "center" }}>
            Uitsluitend bedoeld als visie-prototype · Geen financieel advies · Andrew Trythall · 2026
          </p>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 16 }}>
          <a href="https://www.linkedin.com/in/andrew-trythall" target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>LinkedIn →</a>
          <a href="https://pensioen-tool.vercel.app" target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>Pensioenadviseur tool →</a>
        </div>
      </div>
    </div>
  );
}

// ─── DASHBOARD (Overzicht) ─────────────────────────────────────────────────────
function Dashboard({ onActivate }) {
  const [xmlUploaded, setXmlUploaded] = useState(false);
  const tekort = P.baseTekort;
  const nettoPerMaand = Math.round(P.baseTotal * 0.72 / 12 * 12 / 12); // rough netto
  const nettoNodig    = Math.round(P.needed * 0.72 / 12 * 12 / 12);

  return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Overzicht" />
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 24px" }}>

        <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 700, color: Z.text }}>Goedemiddag, Sophie</h1>
        <p style={{ margin: "0 0 24px", fontSize: 14, color: Z.textSub }}>Jouw pensioensituatie nu · ASML · 6 jaar in dienst</p>

        {/* Two column layout matching ZwitserLeven */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>

          {/* Left: Jouw pensioen */}
          <div style={{ background: Z.white, borderRadius: F.radius, padding: "20px", boxShadow: F.shadow }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 16 }}>ℹ️</span>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: Z.text }}>Jouw pensioen</p>
            </div>
            <p style={{ margin: "0 0 2px", fontSize: 28, fontWeight: 700, color: Z.text }}>{fmtEur(Math.round(P.baseTotal * 0.72))}</p>
            <p style={{ margin: "0 0 16px", fontSize: 12, color: Z.textSub }}>Netto per maand</p>

            <p style={{ margin: "0 0 10px", fontSize: 13, color: Z.textSub }}>Jouw pensioen in bruto jaarbedragen:</p>

            <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14 }}>
              <PieChart slices={[
                { value: P.employer * 12, color: Z.navy },
                { value: P.aow * 12, color: Z.yellow },
              ]} />
              <div>
                {[
                  { label: "Zwitserleven ouderdomspensioen", amount: P.employer * 12, color: Z.navy },
                  { label: "AOW", amount: P.aow * 12, color: Z.yellow },
                ].map((r, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 12, height: 12, background: r.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 13, color: Z.text }}>{r.label}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: Z.text, marginLeft: "auto" }}>{fmtEur(r.amount)}</span>
                  </div>
                ))}
              </div>
            </div>

            <p style={{ margin: "0 0 8px", fontSize: 12, color: Z.textSub, lineHeight: 1.5 }}>
              Heb je in het buitenland gewoond of gewerkt? Dan krijg je mogelijk minder AOW.
              <span style={{ color: Z.red, cursor: "pointer" }}> Pas dat hier aan: gewerkte jaren in buitenland aanpassen</span>
            </p>

            {/* XML upload */}
            {!xmlUploaded ? (
              <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, cursor: "pointer", marginTop: 12 }}>
                <span style={{ fontSize: 14 }}>📄</span>
                <div>
                  <p style={{ margin: "0 0 1px", fontSize: 13, fontWeight: 700, color: Z.navy }}>Laad externe pensioenen in</p>
                  <p style={{ margin: 0, fontSize: 12, color: Z.textSub }}>Via MijnPensioenoverzicht XML voor compleet overzicht</p>
                </div>
                <input type="file" accept=".xml" style={{ display: "none" }} onChange={() => setXmlUploaded(true)} />
              </label>
            ) : (
              <div style={{ padding: "8px 12px", background: Z.greenL, borderRadius: F.radius, marginTop: 12, border: `1px solid ${Z.green}` }}>
                <span style={{ fontSize: 13, color: Z.green, fontWeight: 600 }}>✓ Externe pensioenen geladen</span>
              </div>
            )}
          </div>

          {/* Right: Hoeveel heb je nodig */}
          <div style={{ background: Z.navy, borderRadius: F.radius, padding: "20px", color: Z.white }}>
            <p style={{ margin: "0 0 4px", fontSize: 16, fontWeight: 700 }}>Hoeveel pensioen heb je nodig?</p>
            <p style={{ margin: "0 0 2px", fontSize: 28, fontWeight: 700 }}>{fmtEur(Math.round(P.needed * 0.72))}</p>
            <p style={{ margin: "0 0 16px", fontSize: 12, color: "rgba(255,255,255,0.65)" }}>Netto per maand</p>
            <span style={{ fontSize: 12, color: Z.yellow, cursor: "pointer" }}>Uitgaven aanpassen</span>

            <div style={{ margin: "20px 0", height: 1, background: "rgba(255,255,255,0.1)" }} />

            <p style={{ margin: "0 0 4px", fontSize: 14, color: "rgba(255,255,255,0.75)" }}>Je resultaat:</p>
            <p style={{ margin: "0 0 4px", fontSize: 26, fontWeight: 700, color: Z.yellow }}>
              {fmtEur(-Math.round(tekort * 0.72))}
            </p>
            <p style={{ margin: "0 0 20px", fontSize: 12, color: "rgba(255,255,255,0.65)" }}>
              Schatting van je verwachte pensioensituatie · Netto per maand
            </p>

            <button onClick={onActivate} style={{ width: "100%", padding: "13px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
              Wat kan ik doen? →
            </button>
          </div>
        </div>

        {/* Pensioenen bij andere uitvoerders */}
        <div style={{ background: Z.white, borderRadius: F.radius, padding: "20px", boxShadow: F.shadow, marginBottom: 20 }}>
          <p style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: Z.text }}>Jouw Zwitserleven pensioen</p>
          {[
            { label: "ASML — Zwitserleven NuPensioen", contract: "Excedent & netto pensioen", amount: P.employer * 12, age: 67, since: "01-01-2020" },
          ].map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", padding: "14px 0", borderBottom: `1px solid ${Z.gray100}` }}>
              <div style={{ width: 36, height: 36, background: Z.yellow, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, color: Z.navy, flexShrink: 0, marginRight: 14 }}>{r.age}</div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: "0 0 2px", fontSize: 14, fontWeight: 600, color: Z.text }}>{r.label}</p>
                <p style={{ margin: "0 0 2px", fontSize: 12, color: Z.textSub }}>{r.contract} · Vanaf {r.age} jaar</p>
                <p style={{ margin: 0, fontSize: 12, color: Z.textSub }}>Datum in dienst: {r.since}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 700, color: Z.text }}>{fmtEur(r.amount)}</p>
                <p style={{ margin: 0, fontSize: 12, color: Z.textSub }}>Bruto per jaar</p>
              </div>
              <span style={{ color: Z.textSub, fontSize: 18, marginLeft: 10 }}>∨</span>
            </div>
          ))}
        </div>

        {/* Zelf regelen CTA */}
        <div style={{ background: Z.white, borderRadius: F.radius, padding: "20px", boxShadow: F.shadow, display: "flex", gap: 20, alignItems: "flex-start" }}>
          <div style={{ width: 80, height: 80, background: Z.yellow, borderRadius: F.radiusMd, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, flexShrink: 0 }}>☂️</div>
          <div style={{ flex: 1 }}>
            <p style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 700, color: Z.text }}>Iets veranderen aan je pensioensituatie? Maak een nieuw plan!</p>
            <p style={{ margin: "0 0 14px", fontSize: 14, color: Z.textSub, lineHeight: 1.6 }}>
              ASML heeft een collectief aanvullend pensioenproduct voor je klaargezet. Vul je pensioengat van <strong style={{ color: Z.red }}>{fmtEur(Math.round(tekort * 0.72))}/mnd netto</strong> aan — fiscaal aantrekkelijk, openingskosten betaald door ASML.
            </p>
            <button onClick={onActivate} style={{ padding: "11px 28px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
              Pensioen aanvullen →
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── PROPOSITION ──────────────────────────────────────────────────────────────
function Proposition({ onStart }) {
  return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Zelf regelen" />
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "28px 24px" }}>

        <p style={{ margin: "0 0 4px", fontSize: 12, color: Z.red, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Zelf regelen · Pensioen aanvullen</p>
        <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 700, color: Z.text }}>ASML & Zwitserleven — uw aanvullende pensioenproduct staat klaar</h1>
        <p style={{ margin: "0 0 24px", fontSize: 15, color: Z.textSub, lineHeight: 1.65 }}>
          ASML heeft de openingskosten al betaald en een collectief Box 1 aanvullend pensioenproduct voor u klaargezet. U hoeft het alleen nog maar te activeren.
        </p>

        {/* Benefits */}
        <div style={{ background: Z.white, borderRadius: F.radius, padding: "20px", boxShadow: F.shadow, marginBottom: 20 }}>
          <p style={{ margin: "0 0 14px", fontSize: 15, fontWeight: 700, color: Z.text }}>Voordelen van dit product</p>
          {[
            { icon: "💰", title: "Fiscaal aantrekkelijk", body: "Geen Box 3 vermogensbelasting over de opbouw. Inkomstenbelasting pas bij uitkering — en dan vaak tegen een lager tarief." },
            { icon: "⚡", title: "ASML betaalt de openingskosten", body: "Uw werkgever heeft de openingskosten al voldaan en collectief gunstige voorwaarden bedongen. U stapt in zonder kosten." },
            { icon: "📊", title: "Alles in één overzicht", body: "AOW, werkgeverspensioen én uw aanvullende opbouw in één omgeving — altijd volledig inzicht in MijnZwitserleven." },
            { icon: "🔄", title: "Maandelijks aanpasbaar", body: "Pas uw inleg elke maand aan via MijnZwitserleven. Maximale flexibiliteit." },
            { icon: "🚀", title: "Blijft van u, ook na ASML", body: "Het product blijft actief als u van baan wisselt. U kunt gewoon blijven inleggen vanuit uw nieuwe salaris." },
          ].map((b, i) => (
            <div key={i} style={{ display: "flex", gap: 14, padding: "12px 0", borderBottom: i < 4 ? `1px solid ${Z.gray100}` : "none" }}>
              <span style={{ fontSize: 20, flexShrink: 0 }}>{b.icon}</span>
              <div>
                <p style={{ margin: "0 0 2px", fontSize: 14, fontWeight: 700, color: Z.text }}>{b.title}</p>
                <p style={{ margin: 0, fontSize: 13, color: Z.textSub, lineHeight: 1.5 }}>{b.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Steps */}
        <div style={{ background: Z.navy, borderRadius: F.radius, padding: "20px", marginBottom: 24 }}>
          <p style={{ margin: "0 0 14px", fontSize: 13, fontWeight: 700, color: "rgba(255,255,255,0.6)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Activeren in 4 stappen</p>
          {[
            { n: 1, label: "Jaarruimte check", sub: "Automatisch berekend op basis van uw ASML-salaris" },
            { n: 2, label: "Inleg kiezen", sub: "Schuif naar het bedrag dat uw pensioengat dicht" },
            { n: 3, label: "Kennis & ervaring", sub: "Twee snelle vragen — wettelijk verplicht" },
            { n: 4, label: "Bevestigen & activeren", sub: "Overzicht en akkoord geven" },
          ].map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < 3 ? "1px solid rgba(255,255,255,0.08)" : "none" }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: Z.yellow, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ color: Z.navy, fontWeight: 700, fontSize: 14 }}>{s.n}</span>
              </div>
              <div>
                <p style={{ margin: "0 0 1px", fontSize: 14, fontWeight: 600, color: Z.white }}>{s.label}</p>
                <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.55)" }}>{s.sub}</p>
              </div>
            </div>
          ))}
        </div>

        <button onClick={onStart} style={{ width: "100%", padding: "14px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
          Start activering →
        </button>
        <p style={{ textAlign: "center", margin: "10px 0 0", fontSize: 11, color: Z.textSub }}>
          Dit product is een fiscaal lijfrenteproduct (Box 1). Raadpleeg uw financieel adviseur voor persoonlijk advies.
        </p>
      </div>
    </div>
  );
}

// ─── Jaarruimte helper components (defined outside to avoid hook errors) ─────
function JrYN({ label, selected, onClick }) {
  return (
    <button onClick={onClick} style={{ flex: 1, padding: "10px", border: `2px solid ${selected ? Z.red : Z.gray200}`, borderRadius: F.radius, background: selected ? Z.redL : Z.white, fontWeight: selected ? 700 : 400, fontSize: 14, cursor: "pointer", color: Z.text, fontFamily: F.font }}>
      {label}
    </button>
  );
}
function JrQ({ label, sub, children }) {
  return (
    <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "14px 16px", marginBottom: 12 }}>
      <p style={{ margin: "0 0 2px", fontSize: 13, fontWeight: 700, color: Z.navy }}>{label}</p>
      {sub && <p style={{ margin: "0 0 10px", fontSize: 12, color: Z.textSub }}>{sub}</p>}
      {children}
    </div>
  );
}

// ─── JAARRUIMTE STEP COMPONENT ────────────────────────────────────────────────
function JaarruimteStep({ onNext }) {
  const [workedAtASML,    setWorkedAtASML]   = useState(null);
  const [fullYear,        setFullYear]       = useState(null);
  const [onlyASML,        setOnlyASML]       = useState(null);
  const [otherBox1,       setOtherBox1]      = useState(null);
  const [otherBox1Amt,    setOtherBox1Amt]   = useState("");
  const [calcIncome,      setCalcIncome]     = useState("");
  const [calcFactorA,     setCalcFactorA]    = useState("");
  const [calcOtherB1,     setCalcOtherB1]    = useState("");
  const [manualConfirmed, setManualConfirmed]= useState(false);

  const partFactor  = fullYear === "no" ? 0.75 : 1;
  const otherUsed   = otherBox1 === "yes" ? (parseFloat(otherBox1Amt) || 0) * 12 : 0;
  const canAutoCalc = workedAtASML === "yes" && fullYear !== null && onlyASML !== null && otherBox1 !== null;
  const autoJr      = canAutoCalc
    ? Math.max(0, Math.round(0.30 * Math.min(Math.max(0, P.salary - P.aowFranchise), 137800) * partFactor - 6.27 * P.factorA - otherUsed))
    : null;
  const autoJrMonth     = autoJr !== null ? Math.round(autoJr / 12) : null;
  const hasComplexity   = fullYear === "no" || onlyASML === "no" || otherBox1 === "yes";

  const calcGrondslag = calcIncome ? Math.min(Math.max(0, parseFloat(calcIncome) - 19172), 137800) : 0;
  const calcJr        = calcIncome && calcFactorA !== ""
    ? Math.max(0, Math.round(0.30 * calcGrondslag - 6.27 * (parseFloat(calcFactorA) || 0) - (parseFloat(calcOtherB1) || 0) * 12))
    : null;
  const calcJrMonth   = calcJr !== null ? Math.round(calcJr / 12) : null;

  const canProceed = canAutoCalc || manualConfirmed;

  return (
    <div style={{ background: Z.white, borderRadius: F.radius, padding: "24px", boxShadow: F.shadow }}>
      <p style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700, color: Z.text }}>Jaarruimte controleren</p>
      <p style={{ margin: "0 0 18px", fontSize: 14, color: Z.textSub, lineHeight: 1.5 }}>Uw fiscale ruimte voor extra pensioenopbouw. Drie korte vragen om dit automatisch te berekenen.</p>

      <JrQ label="1. Was ASML vorig jaar uw werkgever?" sub="We gebruiken uw ASML-salaris en Factor A voor de berekening.">
        <div style={{ display: "flex", gap: 10 }}>
          <JrYN label="Ja" selected={workedAtASML === "yes"} onClick={() => setWorkedAtASML("yes")} />
          <JrYN label="Nee / Niet meer" selected={workedAtASML === "no"} onClick={() => { setWorkedAtASML("no"); setFullYear(null); setOnlyASML(null); setOtherBox1(null); }} />
        </div>
      </JrQ>

      {workedAtASML === "yes" && (
        <JrQ label="2. Werkte u het hele jaar bij ASML?" sub="Dit bepaalt of we een volledig of gedeeltelijk jaarsalaris gebruiken.">
          <div style={{ display: "flex", gap: 10 }}>
            <JrYN label="Ja, heel jaar" selected={fullYear === "yes"} onClick={() => setFullYear("yes")} />
            <JrYN label="Nee, deel van het jaar" selected={fullYear === "no"} onClick={() => setFullYear("no")} />
          </div>
          {fullYear === "no" && <p style={{ margin: "8px 0 0", fontSize: 12, color: Z.navy }}>⚠ We passen de berekening aan op een geschat gedeeltelijk jaar.</p>}
        </JrQ>
      )}

      {workedAtASML === "yes" && fullYear !== null && (
        <JrQ label="3. Was ASML uw enige inkomstenbron?" sub="Geen freelance-inkomsten, tweede werkgever of uitkering.">
          <div style={{ display: "flex", gap: 10 }}>
            <JrYN label="Ja, alleen ASML" selected={onlyASML === "yes"} onClick={() => setOnlyASML("yes")} />
            <JrYN label="Nee, ook andere inkomsten" selected={onlyASML === "no"} onClick={() => setOnlyASML("no")} />
          </div>
          {onlyASML === "no" && <p style={{ margin: "8px 0 0", fontSize: 12, color: Z.navy }}>⚠ Andere inkomsten kunnen uw Jaarruimte beïnvloeden. We berekenen een indicatie.</p>}
        </JrQ>
      )}

      {workedAtASML === "yes" && fullYear !== null && onlyASML !== null && (
        <JrQ label="4. Heeft u dit jaar al ingelegd in een ander Box 1 product?" sub="Bijv. bij Brand New Day of Centraal Beheer.">
          <div style={{ display: "flex", gap: 10, marginBottom: otherBox1 === "yes" ? 10 : 0 }}>
            <JrYN label="Nee" selected={otherBox1 === "no"} onClick={() => { setOtherBox1("no"); setOtherBox1Amt(""); }} />
            <JrYN label="Ja" selected={otherBox1 === "yes"} onClick={() => setOtherBox1("yes")} />
          </div>
          {otherBox1 === "yes" && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: Z.white, border: `1px solid ${Z.gray200}`, borderRadius: F.radius, padding: "8px 12px", maxWidth: 200 }}>
              <span style={{ fontSize: 13, color: Z.textSub }}>€</span>
              <input type="number" value={otherBox1Amt} onChange={e => setOtherBox1Amt(e.target.value)} placeholder="bijv. 150" style={{ border: "none", outline: "none", fontSize: 14, color: Z.text, background: "transparent", width: "100%", fontFamily: F.font }} />
              <span style={{ fontSize: 12, color: Z.textSub }}>/mnd</span>
            </div>
          )}
        </JrQ>
      )}

      {canAutoCalc && autoJrMonth !== null && (
        <div style={{ marginBottom: 16 }}>
          {hasComplexity && (
            <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "10px 14px", marginBottom: 10 }}>
              <p style={{ margin: 0, fontSize: 12, color: Z.navy }}>⚠ Uw situatie wijkt af. De berekening hieronder is een indicatie.</p>
            </div>
          )}
          <div style={{ background: Z.yellowL, border: `2px solid ${Z.yellow}`, borderRadius: F.radius, padding: "18px", textAlign: "center" }}>
            <p style={{ margin: "0 0 4px", fontSize: 12, fontWeight: 700, color: Z.navy, textTransform: "uppercase", letterSpacing: "0.05em" }}>{hasComplexity ? "Indicatieve" : "Berekende"} Jaarruimte 2026</p>
            <p style={{ margin: "0 0 4px", fontSize: 40, fontWeight: 700, color: Z.navy }}>€ {autoJrMonth},-</p>
            <p style={{ margin: "0 0 10px", fontSize: 13, color: Z.textSub }}>per maand fiscaal aantrekkelijk</p>
            {autoJrMonth > 0
              ? <p style={{ margin: 0, fontSize: 13, color: Z.green, fontWeight: 600 }}>✓ Ruim voldoende Jaarruimte om uw pensioengat te dichten.</p>
              : <p style={{ margin: 0, fontSize: 13, color: Z.red, fontWeight: 600 }}>⚠ Jaarruimte volledig benut.</p>
            }
          </div>
        </div>
      )}

      {workedAtASML === "no" && (
        <div style={{ border: `1px solid ${Z.gray200}`, borderRadius: F.radius, overflow: "hidden", marginBottom: 16 }}>
          <div style={{ background: Z.navy, padding: "12px 16px" }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: Z.white }}>Bereken uw Jaarruimte 2026</p>
            <p style={{ margin: "2px 0 0", fontSize: 12, color: "rgba(255,255,255,0.6)" }}>Vul uw gegevens in voor een directe berekening</p>
          </div>
          <div style={{ padding: "14px 16px", background: Z.white, display: "grid", gap: 12 }}>
            {[["Bruto jaarsalaris", calcIncome, setCalcIncome, "bijv. 95.000", ""], ["Factor A (van uw UPO)", calcFactorA, setCalcFactorA, "bijv. 1.500", ""], ["Al ingelegd elders dit jaar (optioneel)", calcOtherB1, setCalcOtherB1, "0", "/mnd"]].map(([label, val, setter, ph, suffix]) => (
              <div key={label}>
                <p style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 600, color: Z.textSub, textTransform: "uppercase", letterSpacing: "0.04em" }}>{label}</p>
                <div style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${Z.gray200}`, borderRadius: F.radius, padding: "8px 12px" }}>
                  <span style={{ fontSize: 13, color: Z.textSub }}>€</span>
                  <input type="number" value={val} onChange={e => setter(e.target.value)} placeholder={ph} style={{ border: "none", outline: "none", fontSize: 14, color: Z.text, background: "transparent", width: "100%", fontFamily: F.font }} />
                  {suffix && <span style={{ fontSize: 12, color: Z.textSub }}>{suffix}</span>}
                </div>
              </div>
            ))}
            {calcJr !== null && (
              <div style={{ background: calcJr > 0 ? Z.yellowL : Z.redL, border: `1px solid ${calcJr > 0 ? Z.yellow : Z.red}`, borderRadius: F.radius, padding: "14px", textAlign: "center" }}>
                <p style={{ margin: "0 0 4px", fontSize: 12, fontWeight: 700, color: Z.navy }}>Uw Jaarruimte 2026</p>
                <p style={{ margin: "0 0 8px", fontSize: 30, fontWeight: 700, color: calcJr > 0 ? Z.navy : Z.red }}>€ {calcJrMonth},-/mnd</p>
                {calcJr > 0 && (
                  <button onClick={() => setManualConfirmed(true)} style={{ width: "100%", padding: "10px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
                    Gebruik deze Jaarruimte →
                  </button>
                )}
              </div>
            )}
            {calcJr === null && (
              <button onClick={() => setManualConfirmed(true)} style={{ padding: "10px", border: `1px solid ${Z.yellow}`, borderRadius: F.radius, fontSize: 13, color: Z.navy, cursor: "pointer", background: Z.yellowL, fontFamily: F.font }}>
                Ik bevestig dat ik voldoende Jaarruimte heb
              </button>
            )}
          </div>
        </div>
      )}

      {manualConfirmed && (
        <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "12px", marginBottom: 16, textAlign: "center" }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: Z.navy }}>✓ Jaarruimte bevestigd{calcJrMonth ? ` — € ${calcJrMonth},-/mnd` : ""}</p>
        </div>
      )}

      <button onClick={onNext} disabled={!canProceed}
        style={{ width: "100%", padding: "13px", background: canProceed ? Z.yellow : Z.gray100, color: canProceed ? Z.navy : Z.gray400, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: canProceed ? "pointer" : "default", fontFamily: F.font }}>
        Verder →
      </button>
    </div>
  );
}

// ─── ACTIVATION FLOW ──────────────────────────────────────────────────────────
function ActivationFlow({ onDone }) {
  const [step, setStep]             = useState(0);
  const [sliderVal, setSliderVal]   = useState(JR_MONTHLY);
  const [hadLijfrente, setHadLijfrente] = useState(null);
  const [knowsRestrict, setKnowsRestrict] = useState(null);
  const [xmlLoaded, setXmlLoaded]   = useState(false);
  const [agreed, setAgreed]         = useState(false);

  const contrib    = sliderVal || JR_MONTHLY;
  const taxSaving  = Math.round(contrib * 0.369);
  const netCost    = contrib - taxSaving;
  const box1Inc    = Math.round(pmtCalc(fvCalc(contrib, 4.5, P.yearsToRetire), 3.1, 20));
  const newTotal   = P.baseTotal + box1Inc;
  const remTekort  = Math.max(0, P.needed - newTotal);
  const gapPct     = Math.min(100, Math.round((box1Inc / P.baseTekort) * 100));
  const keAnswered = hadLijfrente !== null && knowsRestrict !== null;
  const keOk       = hadLijfrente !== null && knowsRestrict === "yes";

  const steps = ["Jaarruimte", "Inleg kiezen", "Kennis & ervaring", "Bevestigen"];

  function StepHeader() {
    return (
      <div style={{ background: Z.white, borderRadius: F.radius, padding: "16px 20px", marginBottom: 20, boxShadow: F.shadow }}>
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          {steps.map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", flex: i < steps.length - 1 ? 1 : "none" }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                <div style={{ width: 28, height: 28, borderRadius: "50%", background: i < step ? Z.yellow : i === step ? Z.red : Z.gray200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {i < step
                    ? <span style={{ color: Z.navy, fontSize: 13, fontWeight: 700 }}>✓</span>
                    : <span style={{ color: i === step ? Z.white : Z.gray400, fontSize: 12, fontWeight: 700 }}>{i + 1}</span>
                  }
                </div>
                <span style={{ fontSize: 10, color: i === step ? Z.red : i < step ? Z.navy : Z.gray400, fontWeight: i === step ? 700 : 400, whiteSpace: "nowrap" }}>{s}</span>
              </div>
              {i < steps.length - 1 && <div style={{ flex: 1, height: 1, background: i < step ? Z.yellow : Z.gray200, margin: "0 6px", marginBottom: 14 }} />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  function Card({ children }) {
    return <div style={{ background: Z.white, borderRadius: F.radius, padding: "24px", boxShadow: F.shadow }}>{children}</div>;
  }

  function YNBtn({ label, selected, onClick }) {
    return (
      <button onClick={onClick} style={{ flex: 1, padding: "12px", border: `2px solid ${selected ? Z.red : Z.gray200}`, borderRadius: F.radius, background: selected ? Z.redL : Z.white, fontWeight: selected ? 700 : 400, fontSize: 15, cursor: "pointer", color: Z.text, fontFamily: F.font }}>
        {label}
      </button>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Zelf regelen" />
      <div style={{ maxWidth: 620, margin: "0 auto", padding: "24px 24px 40px" }}>
        <StepHeader />

        {/* STEP 0 — JAARRUIMTE */}
        {step === 0 && <JaarruimteStep onNext={() => setStep(1)} />}

        {/* STEP 1 — INLEG */}
        {step === 1 && (
          <Card>
            <p style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700, color: Z.text }}>Kies uw maandelijkse inleg</p>
            <p style={{ margin: "0 0 18px", fontSize: 14, color: Z.textSub }}>Schuif om te zien hoeveel van uw pensioengat u dicht. Fiscaal aantrekkelijk tot <strong>€ {JR_MONTHLY},-/mnd</strong>.</p>

            {/* Big amount */}
            <div style={{ textAlign: "center", marginBottom: 8 }}>
              <p style={{ margin: 0, fontSize: 52, fontWeight: 700, color: Z.navy, lineHeight: 1 }}>€ {contrib}</p>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: Z.textSub }}>per maand bruto · netto <strong style={{ color: Z.green }}>€ {netCost},-</strong> na belastingteruggave</p>
            </div>

            {/* Slider */}
            <div style={{ padding: "16px 4px 4px" }}>
              <style>{`.zl-slider{-webkit-appearance:none!important;appearance:none!important;width:100%;height:8px;border-radius:4px;outline:none;cursor:pointer;display:block;}.zl-slider::-webkit-slider-thumb{-webkit-appearance:none!important;width:28px;height:28px;border-radius:50%;background:#E30613;cursor:pointer;box-shadow:0 2px 8px rgba(227,6,19,0.4);margin-top:-10px;}.zl-slider::-moz-range-thumb{width:28px;height:28px;border-radius:50%;background:#E30613;cursor:pointer;border:none;}.zl-slider::-moz-range-progress{background:#F5A800;height:8px;border-radius:4px;}`}</style>
              <input type="range" className="zl-slider" min={10} max={JR_MONTHLY} step={10} value={sliderVal}
                onChange={e => setSliderVal(parseInt(e.target.value))}
                style={{ background: `linear-gradient(to right, #F5A800 ${Math.round((sliderVal/JR_MONTHLY)*100)}%, #DDDDDD ${Math.round((sliderVal/JR_MONTHLY)*100)}%)` }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: Z.textSub, marginBottom: 16 }}>
                <span>€ 10,-</span><span style={{ color: Z.red, fontWeight: 700 }}>Max Jaarruimte · € {JR_MONTHLY},-</span>
              </div>
            </div>

            {/* Quick chips */}
            <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
              {[100, 250, 500, 750, JR_MONTHLY].map(amt => (
                <button key={amt} onClick={() => setSliderVal(amt)}
                  style={{ padding: "6px 14px", borderRadius: 20, border: `1.5px solid ${sliderVal === amt ? Z.red : Z.gray200}`, background: sliderVal === amt ? Z.redL : Z.white, cursor: "pointer", fontSize: 13, fontWeight: sliderVal === amt ? 700 : 400, color: sliderVal === amt ? Z.red : Z.text, fontFamily: F.font }}>
                  € {amt}{amt === JR_MONTHLY ? " ★" : ""}
                </button>
              ))}
            </div>

            {/* Gap progress */}
            <div style={{ background: Z.gray50, border: `1px solid ${Z.gray200}`, borderRadius: F.radius, padding: "16px", marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: Z.text }}>Pensioengat gedicht</span>
                <span style={{ fontSize: 15, fontWeight: 700, color: gapPct >= 100 ? Z.green : Z.red }}>{gapPct}%</span>
              </div>
              <div style={{ height: 10, background: Z.gray200, borderRadius: 5, overflow: "hidden", marginBottom: 10 }}>
                <div style={{ height: "100%", width: `${gapPct}%`, background: gapPct >= 100 ? Z.green : Z.yellow, borderRadius: 5, transition: "width 0.15s" }} />
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div style={{ flex: 1, background: Z.white, border: `1px solid ${Z.gray200}`, borderRadius: F.radius, padding: "10px", textAlign: "center" }}>
                  <p style={{ margin: "0 0 2px", fontSize: 11, color: Z.textSub }}>Huidig</p>
                  <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: Z.red }}>{fmtEur(P.baseTotal)}/mnd</p>
                </div>
                <span style={{ fontSize: 18, color: Z.navy }}>→</span>
                <div style={{ flex: 1, background: Z.white, border: `1px solid ${remTekort === 0 ? Z.green : Z.yellow}`, borderRadius: F.radius, padding: "10px", textAlign: "center" }}>
                  <p style={{ margin: "0 0 2px", fontSize: 11, color: Z.textSub }}>Met aanvulling</p>
                  <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: remTekort === 0 ? Z.green : Z.navy }}>{fmtEur(newTotal)}/mnd</p>
                </div>
              </div>
              <p style={{ margin: "8px 0 0", fontSize: 12, textAlign: "center", color: remTekort > 0 ? Z.red : Z.green, fontWeight: 600 }}>
                {remTekort > 0 ? `Resterend tekort: ${fmtEur(remTekort)}/mnd` : "✓ Uw pensioengat is gedicht!"}
              </p>
            </div>

            {/* Fiscal */}
            <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "12px", marginBottom: 18 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                {[["Bruto inleg", `€ ${contrib},-`], ["Belastingvoordeel", `≈ € ${taxSaving},-`], ["Netto kosten", `€ ${netCost},-`]].map(([l, v]) => (
                  <div key={l} style={{ textAlign: "center" }}>
                    <p style={{ margin: "0 0 2px", fontSize: 10, color: Z.textSub }}>{l}</p>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: Z.navy }}>{v}</p>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setStep(0)} style={{ padding: "12px 20px", border: `1px solid ${Z.gray200}`, borderRadius: F.radius, background: Z.white, color: Z.textSub, cursor: "pointer", fontFamily: F.font, fontSize: 14 }}>← Terug</button>
              <button onClick={() => setStep(2)} disabled={!contrib} style={{ flex: 1, padding: "12px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>Verder →</button>
            </div>
          </Card>
        )}

        {/* STEP 2 — K&E */}
        {step === 2 && (
          <Card>
            <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "14px 16px", marginBottom: 20, textAlign: "center" }}>
              <p style={{ margin: "0 0 2px", fontSize: 15, fontWeight: 700, color: Z.navy }}>Goed dat u dit wilt doen!</p>
              <p style={{ margin: 0, fontSize: 13, color: Z.textSub }}>Twee korte vragen om te bevestigen dat u begrijpt hoe dit product werkt.</p>
            </div>

            <div style={{ marginBottom: 20 }}>
              <p style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700, color: Z.text }}>Heeft u eerder een lijfrenteproduct geopend?</p>
              <div style={{ display: "flex", gap: 10 }}>
                <YNBtn label="Ja" selected={hadLijfrente === "yes"} onClick={() => setHadLijfrente("yes")} />
                <YNBtn label="Nee" selected={hadLijfrente === "no"} onClick={() => setHadLijfrente("no")} />
              </div>
              {hadLijfrente === "yes" && <p style={{ margin: "8px 0 0", fontSize: 12, color: Z.green }}>✓ U heeft al ervaring met dit type product.</p>}
              {hadLijfrente === "no" && <p style={{ margin: "8px 0 0", fontSize: 12, color: Z.textSub }}>Geen probleem — lees de productinformatie goed door.</p>}
            </div>

            <div style={{ marginBottom: 20 }}>
              <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 700, color: Z.text }}>Zijn er beperkingen aan het opnemen van geld?</p>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: Z.textSub }}>Het geld is gebonden tot uw pensioendatum.</p>
              <div style={{ display: "flex", gap: 10 }}>
                <YNBtn label="Ja" selected={knowsRestrict === "yes"} onClick={() => setKnowsRestrict("yes")} />
                <YNBtn label="Nee" selected={knowsRestrict === "no"} onClick={() => setKnowsRestrict("no")} />
              </div>
              {knowsRestrict === "yes" && <p style={{ margin: "8px 0 0", fontSize: 12, color: Z.green }}>✓ Correct — het geld is gebonden tot uw pensioendatum.</p>}
              {knowsRestrict === "no" && <div style={{ margin: "8px 0 0", padding: "10px 12px", background: Z.redL, border: `1px solid ${Z.red}`, borderRadius: F.radius }}>
                <p style={{ margin: 0, fontSize: 12, color: Z.red, lineHeight: 1.5 }}>⚠ Let op: een lijfrenteproduct is niet vrij opneembaar vóór uw pensioendatum.</p>
              </div>}
            </div>

            {keAnswered && (
              <div style={{ background: keOk ? Z.greenL : Z.yellowL, border: `1px solid ${keOk ? Z.green : Z.yellow}`, borderRadius: F.radius, padding: "12px", marginBottom: 20, textAlign: "center" }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: keOk ? Z.green : Z.navy }}>
                  {keOk ? "✓ Kennis & ervaring geslaagd" : "⚠ Aandachtspunten — u kunt toch doorgaan"}
                </p>
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setStep(1)} style={{ padding: "12px 20px", border: `1px solid ${Z.gray200}`, borderRadius: F.radius, background: Z.white, color: Z.textSub, cursor: "pointer", fontFamily: F.font, fontSize: 14 }}>← Terug</button>
              <button onClick={() => setStep(3)} disabled={!keAnswered} style={{ flex: 1, padding: "12px", background: keAnswered ? Z.yellow : Z.gray100, color: keAnswered ? Z.navy : Z.gray400, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: keAnswered ? "pointer" : "default", fontFamily: F.font }}>Verder →</button>
            </div>
          </Card>
        )}

        {/* STEP 3 — BEVESTIGEN */}
        {step === 3 && (
          <Card>
            <p style={{ margin: "0 0 18px", fontSize: 18, fontWeight: 700, color: Z.text }}>Bevestig en activeer</p>

            {/* Pension overview */}
            <div style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: Z.text }}>Pensioenoverzicht na activering</p>
                {!xmlLoaded && <button onClick={() => setXmlLoaded(true)} style={{ fontSize: 12, color: Z.red, background: "none", border: "none", cursor: "pointer", fontFamily: F.font, fontWeight: 600 }}>+ Laad MijnPensioenoverzicht XML</button>}
              </div>
              {[
                { label: "AOW (SVB)", amount: P.aow, tag: "Opgebouwd" },
                { label: "ASML — Zwitserleven NuPensioen", amount: P.employer, tag: "Via werkgever" },
                ...(xmlLoaded ? [{ label: "Eerder opgebouwd", amount: 420, tag: "Vorige werkgever" }] : []),
                { label: "Aanvullend Box 1 product", amount: box1Inc, tag: "Na activering", isNew: true },
              ].map((r, i, arr) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: i < arr.length - 1 ? `1px solid ${Z.gray100}` : "none" }}>
                  <div>
                    <p style={{ margin: "0 0 1px", fontSize: 14, color: r.isNew ? Z.red : Z.text, fontWeight: r.isNew ? 700 : 400 }}>{r.label}</p>
                    <span style={{ fontSize: 11, color: r.isNew ? Z.red : Z.textSub }}>{r.tag}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: r.isNew ? Z.red : Z.text }}>{r.isNew ? "+ " : ""}{fmtEur(r.amount)}/mnd</p>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 10, borderTop: `2px solid ${Z.gray200}` }}>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: Z.text }}>Totaal pensioeninkomen</p>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: Z.green }}>{fmtEur(P.aow + P.employer + (xmlLoaded ? 420 : 0) + box1Inc)}/mnd</p>
              </div>
            </div>

            {/* Summary */}
            <div style={{ background: Z.gray50, borderRadius: F.radius, padding: "14px", marginBottom: 18, border: `1px solid ${Z.gray100}` }}>
              {[["Product", "Collectief Box 1 Lijfrente"], ["Werkgever", "ASML"], ["Maandelijkse inleg", `€ ${contrib},- bruto`], ["Belastingvoordeel", `≈ € ${taxSaving},-/mnd`], ["Netto kosten", `€ ${netCost},-/mnd`], ["K&E resultaat", keOk ? "✓ Geslaagd" : "⚠ Met aandachtspunten"]].map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: `1px solid ${Z.gray200}` }}>
                  <span style={{ fontSize: 13, color: Z.textSub }}>{l}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: Z.text }}>{v}</span>
                </div>
              ))}
            </div>

            {/* Agree */}
            <div onClick={() => setAgreed(!agreed)} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "14px", border: `2px solid ${agreed ? Z.red : Z.gray200}`, borderRadius: F.radius, cursor: "pointer", background: agreed ? Z.redL : Z.white, marginBottom: 18 }}>
              <div style={{ width: 20, height: 20, borderRadius: 3, border: `2px solid ${agreed ? Z.red : Z.gray400}`, background: agreed ? Z.red : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                {agreed && <span style={{ color: Z.white, fontSize: 13 }}>✓</span>}
              </div>
              <p style={{ margin: 0, fontSize: 13, color: Z.text, lineHeight: 1.5 }}>
                Ik ga akkoord met de <span style={{ color: Z.red }}>algemene voorwaarden</span> en het <span style={{ color: Z.red }}>productinformatiedocument (PID)</span>.
              </p>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setStep(2)} style={{ padding: "12px 20px", border: `1px solid ${Z.gray200}`, borderRadius: F.radius, background: Z.white, color: Z.textSub, cursor: "pointer", fontFamily: F.font, fontSize: 14 }}>← Terug</button>
              <button onClick={() => onDone(contrib)} disabled={!agreed} style={{ flex: 1, padding: "13px", background: agreed ? Z.yellow : Z.gray100, color: agreed ? Z.navy : Z.gray400, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: agreed ? "pointer" : "default", fontFamily: F.font }}>
                Activeer product →
              </button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// ─── CONFIRMATION ──────────────────────────────────────────────────────────────
function Confirmation({ onOverview }) {
  return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Zelf regelen" />
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "48px 24px", textAlign: "center" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: Z.yellow, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", fontSize: 34 }}>✓</div>
        <h1 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 700, color: Z.text }}>Geactiveerd, Sophie!</h1>
        <p style={{ margin: "0 0 28px", fontSize: 15, color: Z.textSub, lineHeight: 1.6 }}>Uw aanvullende pensioenproduct is actief. ASML verwerkt uw eerste inleg volgende maand.</p>
        <div style={{ background: Z.white, borderRadius: F.radius, padding: "20px", marginBottom: 20, boxShadow: F.shadow, textAlign: "left" }}>
          {[["Rekening", "NL47 ZWIT 0312 4891 00"], ["Status", "Wacht op eerste storting"], ["Profiel", "Lifecyclefonds — Neutraal"]].map(([l, v]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${Z.gray100}` }}>
              <span style={{ fontSize: 13, color: Z.textSub }}>{l}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: Z.text }}>{v}</span>
            </div>
          ))}
        </div>
        <button onClick={onOverview} style={{ width: "100%", padding: "14px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
          Bekijk mijn pensioenoverzicht →
        </button>
      </div>
    </div>
  );
}

// ─── PRODUCT OVERVIEW ─────────────────────────────────────────────────────────
function ProductOverview({ activatedContrib, onDetail, onDashboard, onTransfer }) {
  const box1Pot    = fvCalc(activatedContrib || JR_MONTHLY, 4.5, P.yearsToRetire);
  const box1Income = Math.round(pmtCalc(box1Pot, 3.1, 20));
  const total      = P.aow + P.employer + box1Income;

  const products = [
    { id: "zl", label: "ASML — Zwitserleven NuPensioen", sub: "Via werkgever · excedent & netto", icon: "🏛️", amount: P.employer, status: "Actief", statusColor: Z.green },
    { id: "aow", label: "AOW", sub: "Sociale Verzekeringsbank", icon: "🏛️", amount: P.aow, status: "Actief", statusColor: Z.green },
    { id: "box1", label: "Aanvullend Box 1 Lijfrente", sub: "ASML & Zwitserleven · Geactiveerd", icon: "⭐", amount: box1Income, status: "Wacht op eerste storting", statusColor: Z.yellow, isNew: true },
  ];

  return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Mijn pensioen" />
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "28px 24px" }}>
        <button onClick={onDashboard} style={{ background: "none", border: "none", color: Z.red, fontSize: 14, cursor: "pointer", fontFamily: F.font, marginBottom: 16, padding: 0 }}>← Overzicht</button>

        <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 700, color: Z.text }}>Mijn pensioenproducten</h1>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: Z.textSub }}>Alle actieve pensioenregelingen op één plek.</p>

        {/* Total */}
        <div style={{ background: Z.navy, borderRadius: F.radius, padding: "20px", marginBottom: 20, color: Z.white }}>
          <p style={{ margin: "0 0 4px", fontSize: 12, color: "rgba(255,255,255,0.6)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Totaal verwacht pensioeninkomen</p>
          <p style={{ margin: "0 0 4px", fontSize: 32, fontWeight: 700 }}>{fmtEur(total)},- <span style={{ fontSize: 15, fontWeight: 400 }}>bruto/mnd</span></p>
          <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.6)" }}>Incl. aanvullend pensioenproduct (verwacht) · Tekort: {fmtEur(Math.max(0, P.needed - total))},-/mnd</p>
        </div>

        {/* Products */}
        {products.map((p) => (
          <div key={p.id} onClick={() => p.isNew && onDetail()} style={{ background: Z.white, borderRadius: F.radius, border: p.isNew ? `2px solid ${Z.yellow}` : `1px solid ${Z.gray200}`, padding: "16px 18px", marginBottom: 10, boxShadow: F.shadow, cursor: p.isNew ? "pointer" : "default" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <div style={{ width: 42, height: 42, borderRadius: F.radius, background: p.isNew ? Z.yellowL : Z.gray50, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{p.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <p style={{ margin: "0 0 2px", fontSize: 14, fontWeight: 700, color: Z.text }}>{p.label}</p>
                    <p style={{ margin: "0 0 6px", fontSize: 12, color: Z.textSub }}>{p.sub}</p>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: p.isNew ? Z.yellowL : Z.greenL, color: p.isNew ? Z.navy : Z.green, flexShrink: 0, marginLeft: 8 }}>{p.status}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <p style={{ margin: 0, fontSize: 17, fontWeight: 700, color: p.isNew ? Z.navy : Z.text }}>{fmtEur(p.amount)},-/mnd</p>
                  {p.isNew && <span style={{ color: Z.textSub, fontSize: 18 }}>›</span>}
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Transfer CTA */}
        <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "18px", marginTop: 10 }}>
          <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 700, color: Z.navy }}>🔄 Eerder Box 1 pensioen opgebouwd?</p>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: Z.textSub }}>Breng bestaande tegoeden over naar Zwitserleven. Geen belastinggevolgen, lagere kosten, alles in één overzicht.</p>
          <button onClick={() => onTransfer()} style={{ padding: "10px 20px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
            Start overdrachtsservice →
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── PRODUCT DETAIL ────────────────────────────────────────────────────────────
function ProductDetail({ activatedContrib, onBack, onTransfer }) {
  const MONTHLY = activatedContrib || JR_MONTHLY;
  const YEARS = P.yearsToRetire;
  const scenarios = [
    { label: "Pessimistisch", pct: 1.5, color: Z.red },
    { label: "Verwacht",      pct: 4.5, color: Z.navy },
    { label: "Optimistisch",  pct: 7.5, color: Z.green },
  ];

  return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Mijn pensioen" />
      <div style={{ maxWidth: 780, margin: "0 auto", padding: "28px 24px" }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: Z.red, fontSize: 14, cursor: "pointer", fontFamily: F.font, marginBottom: 16, padding: 0 }}>← Mijn producten</button>

        {/* Header */}
        <div style={{ background: Z.navy, borderRadius: F.radius, padding: "20px", marginBottom: 20, color: Z.white }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: 24 }}>⭐</span>
            <div>
              <p style={{ margin: "0 0 2px", fontSize: 16, fontWeight: 700, color: Z.white }}>Aanvullend Box 1 Lijfrente</p>
              <p style={{ margin: 0, fontSize: 12, color: "rgba(255,255,255,0.65)" }}>ASML & Zwitserleven · Geactiveerd</p>
            </div>
            <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20, background: Z.yellowL, color: Z.navy }}>Wacht op eerste storting</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[["Maandelijkse inleg", `€ ${MONTHLY},-`], ["Ingangsdatum", "1 aug 2026"], ["Profiel", "Lifecyclefonds"]].map(([l, v]) => (
              <div key={l} style={{ background: "rgba(255,255,255,0.1)", borderRadius: 4, padding: "10px" }}>
                <p style={{ margin: "0 0 2px", fontSize: 11, color: "rgba(255,255,255,0.6)" }}>{l}</p>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: Z.white }}>{v}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Scenario pot */}
        <div style={{ background: Z.white, borderRadius: F.radius, padding: "20px", marginBottom: 14, boxShadow: F.shadow }}>
          <p style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: Z.text }}>Verwacht opgebouwd vermogen</p>
          <p style={{ margin: "0 0 16px", fontSize: 12, color: Z.textSub }}>Bij pensionering (67) · inleg € {MONTHLY},-/mnd · looptijd {YEARS} jaar</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            {scenarios.map(sc => {
              const pot = fvCalc(MONTHLY, sc.pct, YEARS);
              return (
                <div key={sc.label} style={{ background: Z.gray50, borderRadius: F.radius, padding: "14px", textAlign: "center", border: `1px solid ${Z.gray100}` }}>
                  <p style={{ margin: "0 0 4px", fontSize: 11, color: Z.textSub }}>{sc.label}</p>
                  <p style={{ margin: "0 0 2px", fontSize: 18, fontWeight: 700, color: sc.color }}>{fmtEur(Math.round(pot))},-</p>
                  <p style={{ margin: 0, fontSize: 10, color: Z.gray400 }}>{sc.pct}%/jaar</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Scenario income */}
        <div style={{ background: Z.white, borderRadius: F.radius, padding: "20px", marginBottom: 14, boxShadow: F.shadow }}>
          <p style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: Z.text }}>Verwacht bruto maandinkomen</p>
          <p style={{ margin: "0 0 16px", fontSize: 12, color: Z.textSub }}>Bancaire lijfrente over 20 jaar · tarief 3,1%</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
            {scenarios.map(sc => {
              const pot    = fvCalc(MONTHLY, sc.pct, YEARS);
              const income = Math.round(pmtCalc(pot, 3.1, 20));
              return (
                <div key={sc.label} style={{ background: sc.label === "Verwacht" ? Z.yellowL : Z.gray50, borderRadius: F.radius, padding: "14px", textAlign: "center", border: `1px solid ${sc.label === "Verwacht" ? Z.yellow : Z.gray100}` }}>
                  <p style={{ margin: "0 0 4px", fontSize: 11, color: Z.textSub }}>{sc.label}</p>
                  <p style={{ margin: "0 0 2px", fontSize: 18, fontWeight: 700, color: sc.color }}>{fmtEur(income)},-</p>
                  <p style={{ margin: 0, fontSize: 10, color: Z.gray400 }}>/maand</p>
                </div>
              );
            })}
          </div>
          <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "10px 14px" }}>
            <p style={{ margin: 0, fontSize: 12, color: Z.navy, lineHeight: 1.5 }}>
              Bij het <strong>verwachte scenario</strong> ontvangt u <strong>{fmtEur(Math.round(pmtCalc(fvCalc(MONTHLY, 4.5, YEARS), 3.1, 20)))},-/mnd</strong> extra naast uw AOW en werkgeverspensioen.
            </p>
          </div>
        </div>

        {/* Transfer CTA */}
        <div style={{ background: Z.navy, borderRadius: F.radius, padding: "18px", color: Z.white }}>
          <p style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 700 }}>🔄 Eerder Box 1 pensioen opgebouwd bij een andere aanbieder?</p>
          <p style={{ margin: "0 0 14px", fontSize: 13, color: "rgba(255,255,255,0.7)", lineHeight: 1.5 }}>Breng tegoeden over naar Zwitserleven — fiscaal neutraal, lagere kosten, alles in één overzicht.</p>
          <button onClick={onTransfer} style={{ padding: "11px 24px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
            Start overdrachtsservice →
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── OVERDRACHT SCREEN ────────────────────────────────────────────────────────
function OvdrachtScreen({ onBack }) {
  const [step, setStep]       = useState(0);
  const [provider, setProvider] = useState("");
  const [amount, setAmount]   = useState("");
  const [agreed, setAgreed]   = useState(false);
  const [done, setDone]       = useState(false);

  const providers = ["Brand New Day", "Centraal Beheer", "ASR", "Nationale-Nederlanden", "Aegon", "Anders"];

  if (done) return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Mijn pensioen" />
      <div style={{ maxWidth: 540, margin: "0 auto", padding: "48px 24px", textAlign: "center" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: Z.yellow, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", fontSize: 34 }}>✓</div>
        <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 700, color: Z.text }}>Overdracht aangevraagd!</h1>
        <p style={{ margin: "0 0 24px", fontSize: 15, color: Z.textSub, lineHeight: 1.6 }}>
          Zwitserleven neemt contact op met {provider} om uw tegoed van {amount ? `€ ${parseInt(amount).toLocaleString("nl-NL")},-` : "uw tegoed"} over te dragen. Dit duurt gemiddeld 4–6 weken.
        </p>
        <div style={{ background: Z.white, borderRadius: F.radius, padding: "16px", marginBottom: 20, boxShadow: F.shadow, textAlign: "left" }}>
          {[["Aanbieder", provider], ["Geschat tegoed", amount ? `€ ${parseInt(amount).toLocaleString("nl-NL")},-` : "Onbekend"], ["Status", "In behandeling"], ["Verwachte duur", "4–6 weken"]].map(([l, v]) => (
            <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${Z.gray100}` }}>
              <span style={{ fontSize: 13, color: Z.textSub }}>{l}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: Z.text }}>{v}</span>
            </div>
          ))}
        </div>
        <button onClick={onBack} style={{ width: "100%", padding: "14px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>
          Terug naar mijn producten →
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: Z.gray50, fontFamily: F.font }}>
      <TopNav activePage="Mijn pensioen" />
      <div style={{ maxWidth: 580, margin: "0 auto", padding: "28px 24px" }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: Z.red, fontSize: 14, cursor: "pointer", fontFamily: F.font, marginBottom: 16, padding: 0 }}>← Mijn producten</button>

        <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 700, color: Z.text }}>Overdrachtsservice</h1>
        <p style={{ margin: "0 0 24px", fontSize: 14, color: Z.textSub }}>Breng eerder opgebouwd Box 1 pensioen over naar Zwitserleven — fiscaal neutraal, alles in één overzicht.</p>

        {/* Steps indicator */}
        <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
          {["Aanbieder", "Bedrag", "Bevestigen"].map((s, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ width: 28, height: 28, borderRadius: "50%", background: i < step ? Z.yellow : i === step ? Z.red : Z.gray200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ color: i === step ? Z.white : Z.navy, fontSize: 12, fontWeight: 700 }}>{i < step ? "✓" : i + 1}</span>
              </div>
              <span style={{ fontSize: 10, color: i === step ? Z.red : Z.gray400, fontWeight: i === step ? 700 : 400 }}>{s}</span>
            </div>
          ))}
        </div>

        <div style={{ background: Z.white, borderRadius: F.radius, padding: "24px", boxShadow: F.shadow }}>

          {/* Step 0 — provider */}
          {step === 0 && (
            <>
              <p style={{ margin: "0 0 14px", fontSize: 16, fontWeight: 700, color: Z.text }}>Bij welke aanbieder heeft u nog pensioen staan?</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
                {providers.map(p => (
                  <button key={p} onClick={() => setProvider(p)}
                    style={{ padding: "12px", border: `2px solid ${provider === p ? Z.red : Z.gray200}`, borderRadius: F.radius, background: provider === p ? Z.redL : Z.white, fontWeight: provider === p ? 700 : 400, fontSize: 14, cursor: "pointer", color: Z.text, fontFamily: F.font, textAlign: "left" }}>
                    {p}
                  </button>
                ))}
              </div>
              <button onClick={() => setStep(1)} disabled={!provider}
                style={{ width: "100%", padding: "13px", background: provider ? Z.yellow : Z.gray100, color: provider ? Z.navy : Z.gray400, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: provider ? "pointer" : "default", fontFamily: F.font }}>
                Verder →
              </button>
            </>
          )}

          {/* Step 1 — amount */}
          {step === 1 && (
            <>
              <p style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 700, color: Z.text }}>Wat is het geschatte saldo bij {provider}?</p>
              <p style={{ margin: "0 0 16px", fontSize: 13, color: Z.textSub }}>U vindt dit terug op uw jaaropgave of in het online portaal van {provider}. Een schatting is ook prima.</p>
              <div style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${Z.gray200}`, borderRadius: F.radius, padding: "12px 14px", marginBottom: 16, background: Z.gray50 }}>
                <span style={{ fontSize: 16, color: Z.textSub, fontWeight: 700 }}>€</span>
                <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="bijv. 15.000"
                  style={{ border: "none", outline: "none", fontSize: 18, color: Z.text, background: "transparent", width: "100%", fontFamily: F.font, fontWeight: 700 }} />
              </div>
              <div style={{ background: Z.yellowL, border: `1px solid ${Z.yellow}`, borderRadius: F.radius, padding: "12px 14px", marginBottom: 20 }}>
                <p style={{ margin: 0, fontSize: 13, color: Z.navy, lineHeight: 1.5 }}>
                  ✓ Fiscaal neutraal — geen belasting bij overdracht<br/>
                  ✓ Lagere kosten bij Zwitserleven<br/>
                  ✓ Alles in één MijnZwitserleven overzicht
                </p>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setStep(0)} style={{ padding: "12px 20px", border: `1px solid ${Z.gray200}`, borderRadius: F.radius, background: Z.white, color: Z.textSub, cursor: "pointer", fontFamily: F.font, fontSize: 14 }}>← Terug</button>
                <button onClick={() => setStep(2)} style={{ flex: 1, padding: "12px", background: Z.yellow, color: Z.navy, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: F.font }}>Verder →</button>
              </div>
            </>
          )}

          {/* Step 2 — confirm */}
          {step === 2 && (
            <>
              <p style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700, color: Z.text }}>Controleer en bevestig</p>
              {[["Van aanbieder", provider], ["Geschat tegoed", amount ? `€ ${parseInt(amount).toLocaleString("nl-NL")},-` : "Onbekend"], ["Naar", "Zwitserleven NuPensioen — Sophie van der Berg"], ["Fiscaal gevolg", "Geen — neutrale overdracht"]].map(([l, v]) => (
                <div key={l} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: `1px solid ${Z.gray100}` }}>
                  <span style={{ fontSize: 13, color: Z.textSub }}>{l}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: Z.text }}>{v}</span>
                </div>
              ))}
              <div onClick={() => setAgreed(!agreed)}
                style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "14px", border: `2px solid ${agreed ? Z.red : Z.gray200}`, borderRadius: F.radius, cursor: "pointer", background: agreed ? Z.redL : Z.white, margin: "16px 0" }}>
                <div style={{ width: 20, height: 20, borderRadius: 3, border: `2px solid ${agreed ? Z.red : Z.gray400}`, background: agreed ? Z.red : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {agreed && <span style={{ color: Z.white, fontSize: 13 }}>✓</span>}
                </div>
                <p style={{ margin: 0, fontSize: 13, color: Z.text, lineHeight: 1.5 }}>
                  Ik geef Zwitserleven toestemming om mijn pensioen over te dragen van {provider}.
                </p>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setStep(1)} style={{ padding: "12px 20px", border: `1px solid ${Z.gray200}`, borderRadius: F.radius, background: Z.white, color: Z.textSub, cursor: "pointer", fontFamily: F.font, fontSize: 14 }}>← Terug</button>
                <button onClick={() => setDone(true)} disabled={!agreed}
                  style={{ flex: 1, padding: "13px", background: agreed ? Z.yellow : Z.gray100, color: agreed ? Z.navy : Z.gray400, border: "none", borderRadius: F.radius, fontSize: 15, fontWeight: 700, cursor: agreed ? "pointer" : "default", fontFamily: F.font }}>
                  Overdracht aanvragen →
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── APP ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen, setScreen] = useState("intro");
  const [fromScreen, setFromScreen] = useState("product_overview");
  const [activatedContrib, setActivatedContrib] = useState(JR_MONTHLY);

  return (
    <div>
      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; font-family: Arial, 'Helvetica Neue', sans-serif; -webkit-text-size-adjust: 100%; }
        input[type=range] { -webkit-appearance: none; appearance: none; height: 8px; border-radius: 4px; outline: none; cursor: pointer; background: #DDDDDD; }
        input[type=range]::-webkit-slider-runnable-track { height: 8px; border-radius: 4px; background: #DDDDDD; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 28px; height: 28px; border-radius: 50%; background: #E30613; cursor: pointer; box-shadow: 0 2px 8px rgba(227,6,19,0.4); margin-top: -10px; }
        input[type=range]::-moz-range-track { height: 8px; border-radius: 4px; background: #DDDDDD; }
        input[type=range]::-moz-range-thumb { width: 28px; height: 28px; border-radius: 50%; background: #E30613; cursor: pointer; border: none; }
        input[type=range]::-moz-range-progress { height: 8px; border-radius: 4px; background: #F5A800; }
      `}</style>
      {screen === "intro"      && <IntroScreen      onStart={() => setScreen("dashboard")} />}
      {screen === "dashboard"  && <Dashboard        onActivate={() => setScreen("proposition")} />}
      {screen === "proposition"&& <Proposition      onStart={() => setScreen("activation")} />}
      {screen === "activation" && <ActivationFlow   onDone={(c) => { setActivatedContrib(c || JR_MONTHLY); setScreen("confirmation"); }} />}
      {screen === "confirmation"&&<Confirmation     onOverview={() => setScreen("product_overview")} />}
      {screen === "product_overview" && <ProductOverview activatedContrib={activatedContrib} onDetail={() => setScreen("product_detail")} onDashboard={() => setScreen("dashboard")} onTransfer={() => { setFromScreen("product_overview"); setScreen("overdracht"); }} />}
      {screen === "product_detail"   && <ProductDetail   activatedContrib={activatedContrib} onBack={() => setScreen("product_overview")} onTransfer={() => { setFromScreen("product_detail"); setScreen("overdracht"); }} />}
      {screen === "overdracht"          && <OvdrachtScreen  onBack={() => setScreen(fromScreen)} />}
    </div>
  );
}
