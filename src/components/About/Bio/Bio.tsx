import StackHologram from "../../Hologram/StackHologram";

export default function Bio() {
  return (
    <div className="flex flex-col items-center gap-8 text-center sm:gap-10 min-[801px]:flex-row min-[801px]:items-center min-[801px]:gap-12 min-[801px]:text-left">
      <div className="relative aspect-square w-[min(300px,80vw)] shrink-0 sm:w-88 min-[801px]:w-96">
        <StackHologram />
      </div>

      <div className="animate-fade-up animate-delay-1 max-w-full min-[801px]:max-w-130">
        <p
          className="mb-2.5 text-sm font-semibold"
          style={{ color: "var(--accent)" }}
        >
          About me
        </p>

        <h2 className="mb-4 text-[clamp(32px,5vw,44px)] leading-tight font-extrabold tracking-tight bg-clip-text text-transparent" style={{ backgroundImage: "linear-gradient(to right, var(--accent), var(--accent-mid), var(--accent-2))" }}>
          Building things for the web.
        </h2>

        <p
          className="mx-auto min-[801px]:mx-0 text-[16px] leading-relaxed"
          style={{ color: "var(--muted)" }}
        >
          I&apos;m Taha, a self-taught full-stack developer who learns by shipping
          real projects rather than tutorials. I build interfaces that feel
          considered — smooth motion, clear hierarchy, no dead ends — backed
          by APIs and databases I design and ship myself.
        </p>
      </div>
    </div>
  );
}