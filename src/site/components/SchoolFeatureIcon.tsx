/**
 * Small animated icons for the School page's "More Than Just Coding Classes" list.
 *
 * Inline SVG (no extra requests), drawn in `currentColor` so each icon takes its card's accent
 * colour. The motion lives in src/styles.css (`.school-icon-*`) and stops for visitors who ask
 * for reduced motion.
 */
export type SchoolFeature = "coding" | "robotics" | "ai" | "assessments";

const SVG_PROPS = {
  viewBox: "0 0 24 24",
  width: 22,
  height: 22,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: "false" as const,
};

function CodingIcon() {
  return (
    <svg {...SVG_PROPS} data-icon="coding">
      <path className="school-icon-code-left" d="M8 7l-5 5 5 5" />
      <path className="school-icon-code-right" d="M16 7l5 5-5 5" />
      <path className="school-icon-code-cursor" d="M13.5 6l-3 12" />
    </svg>
  );
}

function RoboticsIcon() {
  return (
    <svg {...SVG_PROPS} data-icon="robotics">
      <g className="school-icon-robot-antenna">
        <path d="M12 3.5V7" />
        <circle cx="12" cy="3" r="1.2" fill="currentColor" stroke="none" />
      </g>
      <rect x="4.5" y="7" width="15" height="11" rx="3" />
      <g className="school-icon-robot-eyes" fill="currentColor" stroke="none">
        <circle cx="9.5" cy="12" r="1.4" />
        <circle cx="14.5" cy="12" r="1.4" />
      </g>
      <path d="M9.5 15.5h5" />
      <path d="M2.5 11.5v3M21.5 11.5v3" />
      <path d="M9 18v2.5M15 18v2.5" />
    </svg>
  );
}

function AiIcon() {
  return (
    <svg {...SVG_PROPS} data-icon="ai">
      <path d="M5 6l7 6M5 18l7-6M12 12h7M5 6v12" strokeWidth={1.5} opacity={0.6} />
      <circle className="school-icon-ai-node" cx="5" cy="6" r="2.2" fill="currentColor" />
      <circle
        className="school-icon-ai-node school-icon-delay-1"
        cx="5"
        cy="18"
        r="2.2"
        fill="currentColor"
      />
      <circle
        className="school-icon-ai-node school-icon-delay-2"
        cx="12"
        cy="12"
        r="2.6"
        fill="currentColor"
      />
      <circle
        className="school-icon-ai-node school-icon-delay-3"
        cx="19"
        cy="12"
        r="2.2"
        fill="currentColor"
      />
    </svg>
  );
}

function AssessmentIcon() {
  return (
    <svg {...SVG_PROPS} data-icon="assessments">
      <path d="M3.5 20.5h17" />
      <rect
        className="school-icon-bar"
        x="5"
        y="12"
        width="3.5"
        height="8"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
      <rect
        className="school-icon-bar school-icon-delay-1"
        x="10.25"
        y="8"
        width="3.5"
        height="12"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
      <rect
        className="school-icon-bar school-icon-delay-2"
        x="15.5"
        y="4"
        width="3.5"
        height="16"
        rx="1"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

export default function SchoolFeatureIcon({ feature }: { feature: SchoolFeature }) {
  switch (feature) {
    case "coding":
      return <CodingIcon />;
    case "robotics":
      return <RoboticsIcon />;
    case "ai":
      return <AiIcon />;
    case "assessments":
      return <AssessmentIcon />;
  }
}
