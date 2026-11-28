export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rhq-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#6d28d9" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#rhq-g)" />
      {/* Roofline R: a gable roof that becomes the bowl of the R */}
      <path
        d="M10 24V12.2L16 7.8l6 4.4v2.3c0 2.2-1.8 4-4 4h-3.2L22 24"
        fill="none"
        stroke="#0b0614"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight text-white">
        Realty<span className="text-violet-300">HQ</span>
      </span>
    </span>
  );
}
