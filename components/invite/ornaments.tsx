const YEARS = 65;

/** Roset guilloche: 65 lingkaran halus, satu untuk setiap tahun kehidupan. */
export function Rosette({ className }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className={className}>
      <g fill="none" stroke="#C6A66B" strokeWidth="0.35">
        {Array.from({ length: YEARS }, (_, i) => (
          <circle key={i} cx="29" r="67" transform={`rotate(${((i * 360) / YEARS).toFixed(3)})`} />
        ))}
        <circle r="98.5" strokeWidth="0.6" />
        <circle r="36" strokeWidth="0.6" />
      </g>
    </svg>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center justify-center gap-3 ${className}`}>
      <span className="h-px w-16 bg-gold" />
      <span className="size-1.5 rotate-45 bg-gold" />
      <span className="h-px w-16 bg-gold" />
    </div>
  );
}
