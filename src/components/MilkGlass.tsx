type Size = "sm" | "md" | "lg" | "hero";

// Full class strings (no template-literal interpolation so Tailwind can detect them).
// stream/puddle/splash offsets are tuned per emoji size so the spill lines up
// with the tilted glass's rim rather than the container center.
const VARIANTS: Record<
  Size,
  {
    box: string;
    emoji: string;
    stream: string;
    puddle: string;
    splash: string;
  }
> = {
  sm: {
    box: "h-10 w-10 rounded-xl",
    emoji: "text-xl",
    stream: "-ml-2.5 -mt-0.5 bottom-[5px] w-[2px]",
    puddle: "-ml-2.5 bottom-[3px] h-[3px] group-hover/glass:w-3",
    splash: "-ml-2.5 bottom-[5px]",
  },
  md: {
    box: "h-16 w-16 rounded-2xl",
    emoji: "text-3xl",
    stream: "-ml-[15px] -mt-0.5 bottom-[7px] w-[2px]",
    puddle: "-ml-[15px] bottom-1 h-1 group-hover/glass:w-5",
    splash: "-ml-[15px] bottom-[7px]",
  },
  lg: {
    box: "h-24 w-24 rounded-2xl",
    emoji: "text-5xl",
    stream: "-ml-6 -mt-1 bottom-[9px] w-[3px]",
    puddle: "-ml-6 bottom-1.5 h-[5px] group-hover/glass:w-8",
    splash: "-ml-6 bottom-[9px]",
  },
  hero: {
    box: "h-32 w-full rounded-xl",
    emoji: "text-5xl",
    stream: "-ml-6 -mt-1 bottom-[11px] w-[3px]",
    puddle: "-ml-6 bottom-2 h-[5px] group-hover/glass:w-10",
    splash: "-ml-6 bottom-[11px]",
  },
};

export function MilkGlass({ size = "lg" }: { size?: Size }) {
  const v = VARIANTS[size];
  return (
    <div
      className={`group/glass relative overflow-hidden bg-gradient-to-br from-sky-50 dark:from-purple-950/80 to-zinc-100 dark:to-[#1a102d] flex items-center justify-center ${v.box}`}
    >
      {/* The glass — tips over instantly on hover; on hover-out it waits for
          the milk to drain (delay-200) before righting itself */}
      <span
        className={`relative z-10 inline-block origin-bottom-right transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] delay-200 group-hover/glass:delay-0 group-hover/glass:-rotate-[20deg] group-hover/glass:-translate-x-0.5 group-hover/glass:translate-y-0.5 ${v.emoji}`}
        style={{ filter: "drop-shadow(0 1px 0 rgba(0,0,0,0.05))" }}
      >
        🥛
      </span>

      {/* Pour stream — flows from the tilted rim down to the floor.
          Stagger delays and slower durations apply on hover-in only; on
          hover-out the milk vanishes fast (150ms) while the glass is still tilted. */}
      <span
        aria-hidden
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 origin-top scale-y-0 rounded-full bg-white dark:bg-purple-100 shadow-[0_0_3px_rgba(125,211,252,0.7)] dark:shadow-[0_0_3px_rgba(192,132,252,0.7)] opacity-0 transition-all duration-150 ease-in delay-0 group-hover/glass:duration-300 group-hover/glass:scale-y-100 group-hover/glass:opacity-90 group-hover/glass:delay-200 ${v.stream}`}
      />

      {/* Puddle — pools up where the stream lands */}
      <span
        aria-hidden
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 w-0 rounded-[50%] bg-white/90 dark:bg-purple-100/90 shadow-[0_0_6px_rgba(255,255,255,0.6)] transition-all duration-150 ease-out delay-0 group-hover/glass:duration-300 group-hover/glass:delay-[400ms] ${v.puddle}`}
      />

      {/* Splash droplets — flick out of the puddle while pouring */}
      <span
        aria-hidden
        className={`pointer-events-none absolute opacity-0 transition-opacity duration-150 delay-0 group-hover/glass:duration-300 group-hover/glass:opacity-100 group-hover/glass:delay-[650ms] ${v.splash}`}
      >
        <span className="absolute bottom-0 left-0 h-1 w-1 rounded-full bg-white dark:bg-purple-100 animate-milk-splash-l" />
        <span className="absolute bottom-0 left-0 h-1 w-1 rounded-full bg-white dark:bg-purple-100 animate-milk-splash-r" />
      </span>

      {/* Soft sheen on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/40 dark:to-white/10 opacity-0 group-hover/glass:opacity-100 transition-opacity duration-500"
      />
    </div>
  );
}
