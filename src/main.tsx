import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { GrowthDashboard } from "./growth/GrowthDashboard";

// The Growth Dashboard is the home page. The older weekly founder scorecard
// (localStorage + CSV) is still here at ?view=founder.
const FounderScorecard = lazy(async () => {
  await import("./index.css");
  return import("./App");
});

const view = new URLSearchParams(window.location.search).get("view");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {view === "founder" ? (
      <Suspense fallback={null}>
        <FounderScorecard />
      </Suspense>
    ) : (
      <GrowthDashboard />
    )}
  </StrictMode>,
);
