// two swells along the bottom of the page, echoing the waves in the SLM logo
export function Waves({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 160" preserveAspectRatio="none" className={className}>
      <path
        d="M0 96 C 240 160, 520 150, 780 104 S 1240 40, 1440 70 L1440 160 L0 160 Z"
        className="fill-brand-600"
      />
      <path
        d="M-20 84 C 240 150, 530 140, 790 94 S 1240 28, 1460 58"
        className="fill-none stroke-accent-500"
        strokeWidth="8"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
