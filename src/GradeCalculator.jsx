import { useEffect, useMemo, useState } from "react";
import "./GradeCalculator.css";

const MODULES = [
  { id: "ai", name: "AI", coef: 3, parts: ["Cours", "TP"] },
  { id: "ds", name: "DS", coef: 2, parts: ["Cours", "TD"] },
  { id: "archi", name: "Archi", coef: 3, parts: ["Cours", "TD", "TP"] },
  { id: "image", name: "Image", coef: 2, parts: ["Cours", "TP"] },
  { id: "dss", name: "DSS", coef: 1, parts: ["Cours", "TD"] },
  { id: "reseau", name: "Réseau", coef: 2, parts: ["Cours", "TP"] },
  { id: "securite", name: "Sécurité", coef: 2, parts: ["Cours", "TD"] },
  { id: "co", name: "CO", coef: 2, parts: ["Cours", "TD"] },
  { id: "multimedia", name: "Multimédia", coef: 2, parts: ["Cours", "TP"] },
];

const PASS_MARK = 10;

// Poids par défaut : Cours 60 %, le reste réparti entre TD/TP
function defaultWeight(count, index) {
  if (count === 1) return 100;
  return index === 0 ? 60 : 40 / (count - 1);
}

function loadState() {
  try {
    return JSON.parse(localStorage.getItem("isii-grades")) || {};
  } catch {
    return {};
  }
}

export default function GradeCalculator() {
  const [state, setState] = useState(loadState);

  useEffect(() => {
    try {
      localStorage.setItem("isii-grades", JSON.stringify(state));
    } catch {
      /* stockage indisponible : on ignore */
    }
  }, [state]);

  const setField = (key, value) =>
    setState((prev) => ({ ...prev, [key]: value }));

  const setNote = (key, value) => {
    if (value === "") {
      setField(key, value);
      return;
    }

    const note = Number(value);
    if (Number.isFinite(note)) {
      setField(key, String(Math.min(20, Math.max(0, note))));
    }
  };

  const results = useMemo(() => {
    const modules = MODULES.map((m) => {
      let sum = 0;
      let weightSum = 0;

      m.parts.forEach((_, i) => {
        const note = parseFloat(state[`n_${m.id}_${i}`]);
        const raw = state[`w_${m.id}_${i}`];
        const weight =
          raw === undefined || raw === ""
            ? defaultWeight(m.parts.length, i)
            : parseFloat(raw);

        if (!Number.isNaN(note) && !Number.isNaN(weight)) {
          sum += Math.min(20, Math.max(0, note)) * weight;
          weightSum += weight;
        }
      });

      const average = weightSum > 0 ? sum / weightSum : null;
      return { ...m, average };
    });

    const { total, coefSum } = modules.reduce(
      (totals, m) => {
        if (m.average !== null) {
          totals.total += m.average * m.coef;
          totals.coefSum += m.coef;
        }
        return totals;
      },
      { total: 0, coefSum: 0 }
    );

    return { modules, general: coefSum > 0 ? total / coefSum : null };
  }, [state]);

  const { general, modules } = results;
  const passed = general !== null && general >= PASS_MARK;

  return (
    <main className="gc">
      <h1 className="gc-title">Calculateur de notes ISII</h1>
      <header className={`gc-summary ${general === null ? "" : passed ? "is-pass" : "is-fail"}`}>
        <div>
          <p className="gc-label">Moyenne générale</p>
          <p className="gc-general">
            {general === null ? "–" : general.toFixed(2)}
            <span> / 20</span>
          </p>
        </div>
        {general !== null && (
          <p className="gc-status">{passed ? "Admis" : "Non admis"}</p>
        )}
      </header>

      <section className="gc-list" aria-label="Modules">
        {modules.map((m) => (
          <article className="gc-card" key={m.id}>
            <div className="gc-card-head">
              <h2>{m.name}</h2>
              <span className="gc-coef">Coef {m.coef}</span>
            </div>

            <div className="gc-cols" aria-hidden="true">
              <span />
              <span>Note /20</span>
              <span>Poids %</span>
            </div>

            {m.parts.map((part, i) => {
              const noteKey = `n_${m.id}_${i}`;
              const weightKey = `w_${m.id}_${i}`;
              const weight =
                state[weightKey] ??
                String(Math.round(defaultWeight(m.parts.length, i) * 100) / 100);

              return (
                <div className="gc-row" key={part}>
                  <label htmlFor={noteKey}>{part}</label>
                  <input
                    id={noteKey}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="20"
                    step="0.25"
                    placeholder="–"
                    value={state[noteKey] ?? ""}
                    onChange={(e) => setNote(noteKey, e.target.value)}
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="100"
                    aria-label={`Poids de ${part} en pourcentage`}
                    value={weight}
                    onChange={(e) => setField(weightKey, e.target.value)}
                  />
                </div>
              );
            })}

            <p
              className={`gc-avg ${
                m.average === null ? "" : m.average >= PASS_MARK ? "ok" : "ko"
              }`}
            >
              {m.average === null ? "Pas de note" : `Moyenne : ${m.average.toFixed(2)}`}
            </p>
          </article>
        ))}
      </section>

      <button className="gc-reset" type="button" onClick={() => setState({})}>
        Tout effacer
      </button>
      <footer className="gc-footer">
        <h3>powered by Samy Ky</h3>
      </footer>
    </main>
  );
}