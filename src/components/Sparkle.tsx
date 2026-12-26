export function Sparkle({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden
    >
      <path d="M12 1.5L13.8 9.2L21.5 11L13.8 12.8L12 20.5L10.2 12.8L2.5 11L10.2 9.2L12 1.5Z" />
    </svg>
  );
}
