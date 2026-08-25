"use client";

export default function Logo({ size = 22, className = "", title = "Zirox" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id="zirox-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff4655" />
          <stop offset="1" stopColor="#5b6cff" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="9" fill="url(#zirox-logo-grad)" />
      <path
        d="M21.5 11.2h-7.2c-1.7 0-2.8 1.1-2.8 2.6v1.7c0 1.5 1.1 2.6 2.6 2.6H16l3 3v-3h2.5c1.5 0 2.5-1.1 2.5-2.5v-4.4c0-1.4-1-2.5-2.5-2.5z"
        fill="#fff"
      />
      <circle cx="14.3" cy="15" r="1.15" fill="#ff4655" />
      <circle cx="17.3" cy="15" r="1.15" fill="#ff4655" />
    </svg>
  );
}
