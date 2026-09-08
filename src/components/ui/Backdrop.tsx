/**
 * Ambient depth behind every screen.
 *
 * Not blurred blobs — this is a light rig: two soft violet columns raking down
 * the page and a faint horizon bloom, all fixed behind the content. It gives
 * the ink-black paper somewhere to catch light so large empty areas never read
 * as dead space.
 */
export function Backdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Raking column, upper left. */}
      <div
        className="drift absolute -top-1/3 -left-[10%] h-[150%] w-[38%] -rotate-12"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(139,92,246,0.14), transparent)",
          filter: "blur(60px)",
          ["--dur" as string]: "32s",
        }}
      />
      {/* Second column, right, cooler and slower. */}
      <div
        className="drift absolute -top-1/4 right-[4%] h-[140%] w-[26%] rotate-[9deg]"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(196,181,253,0.09), transparent)",
          filter: "blur(70px)",
          ["--dur" as string]: "42s",
          ["--d" as string]: "-12s",
        }}
      />
      {/* Horizon bloom along the bottom. */}
      <div
        className="absolute inset-x-0 bottom-0 h-[38vh]"
        style={{
          background:
            "radial-gradient(ellipse 70% 100% at 50% 120%, rgba(139,92,246,0.16), transparent 70%)",
        }}
      />
    </div>
  );
}
