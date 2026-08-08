import { buildCouncilFlags, COUNCIL_VOICES } from "../lib/council";
import type { WeekEntry } from "../types";

type Props = {
  weeks: WeekEntry[];
};

export function CouncilRead({ weeks }: Props) {
  if (weeks.length === 0) {
    return (
      <section className="card">
        <h2>The Council Read</h2>
        <div className="empty">
          Log a week to get a data-driven read from the council.
        </div>
      </section>
    );
  }

  const flags = buildCouncilFlags(weeks);

  return (
    <section className="card">
      <h2>The Council Read</h2>
      <div className="council">
        {COUNCIL_VOICES.map((v) => (
          <div key={v.title} className="voice">
            <h3>{v.title}</h3>
            <p>{v.body}</p>
          </div>
        ))}
        {flags.map((f, i) => (
          <div key={i} className={`flag ${f.type}`}>
            {f.message}
          </div>
        ))}
      </div>
    </section>
  );
}
