import { Sparkle } from "./Sparkle";

type Props = {
  label?: string;
  size?: "sm" | "md" | "lg";
  float?: boolean;
  className?: string;
};

const sizes = {
  sm: "h-36 w-20 sm:h-40 sm:w-22",
  md: "h-48 w-28 sm:h-56 sm:w-32",
  lg: "h-56 w-32 sm:h-72 sm:w-40",
};

export function ProductBottle({
  label = "REBIKON",
  size = "md",
  float = false,
  className = "",
}: Props) {
  return (
    <div
      className={`relative ${sizes[size]} ${float ? "bottle-float" : ""} ${className}`}
      aria-hidden
    >
      {/* Cap */}
      <div className="absolute inset-x-0 top-0 mx-auto h-[8%] w-[42%] rounded-t-md bg-ink" />
      <div className="absolute inset-x-0 top-[7%] mx-auto h-[4%] w-[36%] bg-ink" />
      {/* White bottle body */}
      <div className="absolute inset-x-0 top-[10%] bottom-0 rounded-[1.6rem] border border-black/10 bg-gradient-to-b from-white via-[#f7f7f7] to-[#e8e8e8] shadow-[0_24px_48px_rgba(0,0,0,0.18)]">
        {/* Black label */}
        <div className="absolute inset-x-[12%] top-[28%] bottom-[22%] flex flex-col items-center justify-center bg-ink px-2">
          <Sparkle className="mb-1 h-2.5 w-2.5 text-white/80 sparkle-spin" />
          <p className="text-center font-display text-[0.55rem] leading-tight tracking-[0.12em] text-white sm:text-[0.65rem]">
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}
