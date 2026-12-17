import HeroTiles from "./HeroTiles";
import SocialLinks from "../SocialLinks/SocialLinks";

export default function Hero() {
  return (
    <section className="mx-auto flex min-h-screen w-full max-w-290 flex-col-reverse items-center justify-center gap-10 px-6 pt-35 pb-16 text-center min-[901px]:min-h-0 min-[901px]:flex-row min-[901px]:justify-center min-[901px]:gap-12 min-[901px]:px-8 min-[901px]:pt-40 min-[901px]:pb-20 min-[901px]:text-left min-[1280px]:min-h-screen min-[1280px]:justify-between [@media(max-height:500px)_and_(min-width:600px)]:min-h-0 [@media(max-height:500px)_and_(min-width:600px)]:flex-row [@media(max-height:500px)_and_(min-width:600px)]:gap-6 [@media(max-height:500px)_and_(min-width:600px)]:pt-21 [@media(max-height:500px)_and_(min-width:600px)]:pb-4 [@media(max-height:500px)_and_(min-width:600px)]:[&_h1]:mb-1 [@media(max-height:500px)_and_(min-width:600px)]:[&_h1]:text-[52px] [@media(max-height:500px)_and_(min-width:600px)]:[&_h1+p]:mb-1.5 [@media(max-height:500px)_and_(min-width:600px)]:[&_h1+p+p]:text-[15px]">
      <div className="max-w-full min-[901px]:max-w-140 min-[1280px]:flex-1">
        <p
          className="mb-2 flex items-center justify-center gap-2 text-lg min-[901px]:justify-start"
          style={{ color: "var(--muted)" }}
        >
          Hi{" "}
          <span className="inline-block origin-[70%_70%] animate-wave">👋</span>{" "}
          My name is
        </p>

        <h1 className="mb-5 bg-clip-text text-[clamp(56px,9vw,104px)] leading-none font-extrabold tracking-tight text-transparent" style={{ backgroundImage: "linear-gradient(to right, var(--accent), var(--accent-mid), var(--accent-2))" }}>
          Taha.
        </h1>

        <p
          className="mb-3.5 text-[clamp(20px,2.4vw,26px)] font-semibold"
          style={{ color: "var(--accent-2)" }}
        >
          Full Stack Developer
        </p>

        <p
          className="mx-auto max-w-115 text-[17px] leading-relaxed min-[901px]:mx-0"
          style={{ color: "var(--muted)" }}
        >
          Building scalable, pixel-perfect web experiences
          <br className="hidden min-[901px]:inline" /> from front end to
          back end.
        </p>

        <SocialLinks />
      </div>

      <div className="flex items-center justify-center min-[1280px]:flex-1">
        <HeroTiles />
      </div>
    </section>
  );
}