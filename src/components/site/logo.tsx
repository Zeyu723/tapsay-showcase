import { useId } from "react";

const LEFT =
  "M320 114H428Q435 114 431 119L368 190Q365 193 360 193H325Q300 193 300 218V247Q300 272 325 272H392Q398 272 396 277L389 292Q381 315 358 315H338L290 360Q284 365 285 358L288 316Q235 310 235 262V198Q235 114 320 114Z";
const RIGHT =
  "M390 208Q390 185 413 185H470Q540 185 540 255V308Q540 378 470 378H352Q345 378 349 373L397 317H448Q472 317 472 293V257Q472 233 448 233H394Q390 233 390 229Z";

/** TapSay mark: two interlocking speech bubbles in iridescent glass. */
export function LogoMark({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="225 104 325 285" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-fill`} x1="235" y1="114" x2="540" y2="378" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ff9a62" />
          <stop offset="0.4" stopColor="#f77fb5" />
          <stop offset="0.72" stopColor="#b18cff" />
          <stop offset="1" stopColor="#6fc3ff" />
        </linearGradient>
        <linearGradient id={`${id}-shine`} x1="235" y1="114" x2="400" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[LEFT, RIGHT].map((d) => (
        <g key={d}>
          <path d={d} fill={`url(#${id}-fill)`} />
          <path d={d} fill={`url(#${id}-shine)`} stroke="#fff" strokeOpacity="0.75" strokeWidth="5" />
        </g>
      ))}
    </svg>
  );
}
