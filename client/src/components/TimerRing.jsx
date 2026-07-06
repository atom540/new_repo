export default function TimerRing({ pct, remaining, color = "#ffbd5c", size = 64 }) {
  const r = 26, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" className="-rotate-90" style={{ width: size, height: size }}>
        <circle cx="32" cy="32" r={r} fill="none" stroke="#22322a" strokeWidth="5" />
        <circle
          cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="5"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1s linear", filter: `drop-shadow(0 0 4px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-mono text-xs" style={{ color }}>
        {remaining}s
      </div>
    </div>
  );
}
