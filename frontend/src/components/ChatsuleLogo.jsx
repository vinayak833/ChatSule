export function ChatsuleIcon({ className = "h-12 w-12" }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="chatsule-bg" x1="12" y1="8" x2="88" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#493EC7" />
          <stop offset="100%" stopColor="#3B31AE" />
        </linearGradient>
      </defs>

      {/* Rounded indigo app icon base */}
      <rect x="4" y="4" width="92" height="92" rx="22" fill="url(#chatsule-bg)" />

      {/* White chat speech bubble with bottom-left tail */}
      <path
        d="M49 25C34.088 25 22 36.64 22 51C22 56.92 24.055 62.38 27.52 66.76L23.2 77.6C22.84 78.5 23.72 79.38 24.62 79.02L35.95 74.48C39.88 76.1 44.32 77 49 77C63.912 77 76 65.36 76 51C76 36.64 63.912 25 49 25Z"
        fill="#FFFFFF"
      />

      {/* Clock hands inside bubble */}
      <path
        d="M49 36.5V51.8L59.5 59.5"
        stroke="#3F35B6"
        strokeWidth="6.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Orange capsule/notification dot */}
      <circle cx="71" cy="29.5" r="8.8" fill="#F59028" />
    </svg>
  );
}
