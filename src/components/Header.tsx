import { money } from "../lib/derive";
import { TARGETS } from "../data/targets";

/** KFK Notion HQ — open in a new tab from the founder dashboard */
const NOTION_HQ_URL =
  "https://www.notion.so/kaizenfuelkitchen/253ba4508c0e80cfa731cc2ab91c60b5?v=2d9ba4508c0e80acac6f000c3d81d329";

type Props = {
  monthlyRunRate: number;
  lastNote?: string;
};

export function Header({ monthlyRunRate, lastNote }: Props) {
  const target = TARGETS.monthlyRevenue;
  const pct = Math.min(100, Math.round((monthlyRunRate / target) * 100));
  const gap = Math.max(0, target - monthlyRunRate);
  const weeklyGap = gap > 0 ? Math.ceil(gap / 4.33) : 0;

  return (
    <header className="header">
      <div className="header-top">
        <div className="header-brand">
          <div className="kanji" aria-hidden>
            改善
          </div>
          <div>
            <h1>Kaizen Fuel Kitchen</h1>
            <p className="tagline">Founder Dashboard · Fuel Built for the Few</p>
            <a
              className="notion-link"
              href={NOTION_HQ_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open Notion HQ ↗
            </a>
          </div>
        </div>
        <div className="runrate">
          <div className="big">{money(monthlyRunRate)}</div>
          <div className="lbl">
            Monthly Run Rate (vs {money(target)} Target)
          </div>
        </div>
      </div>

      <div className="progress-block">
        <div className="progress-meta">
          <span className="progress-label">Path to {money(target)}/mo</span>
          <span className="progress-pct font-num">{pct}%</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progress to monthly revenue target"
        >
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <p className="progress-gap">
          {gap <= 0
            ? "Target hit — protect margin and retention."
            : `Need ${money(gap)} more / mo · ~${money(weeklyGap)} more per week`}
        </p>
      </div>

      {lastNote ? (
        <div className="last-focus">
          <span className="last-focus-label">Last week&apos;s focus</span>
          <p className="last-focus-text">{lastNote}</p>
        </div>
      ) : null}
    </header>
  );
}
