export default function Skeleton({ className = '' }: { className?: string }) {
  return (
    <>
      <style>{`
        @keyframes skeleton-shimmer {
          0% {
            transform: translateX(-140%);
            opacity: 0;
          }
          20% {
            opacity: 0.35;
          }
          100% {
            transform: translateX(140%);
            opacity: 0;
          }
        }
      `}</style>
      <div
        aria-hidden="true"
        className={`relative isolate overflow-hidden rounded-[6px] border border-[#181D27] bg-[#111827] ${className}`}
      >
        <div className="absolute inset-0 bg-[#111827]" />
        <div
          className="pointer-events-none absolute inset-0 will-change-transform"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.035) 35%, rgba(255,255,255,0.055) 50%, rgba(255,255,255,0.035) 65%, transparent 100%)',
            animation: 'skeleton-shimmer 2.6s ease-in-out infinite',
          }}
        />
      </div>
    </>
  );
}
