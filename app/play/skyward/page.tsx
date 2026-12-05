import { SHARES, shareMetadata } from "../share";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { SkywardFrame } from "@/components/skyward-frame";
import Link from "next/link";

export const metadata = shareMetadata(SHARES["skyward"], "Skyward — Espen Campbell");

export default function SkywardPage() {
  return (
    <>
      <Nav />
      <main className="max-w-screen-xl mx-auto px-5 md:px-8 pt-12 md:pt-16 pb-0">
        <div className="mb-10">
          <Link
            href="/play"
            className="font-mono text-xs text-[var(--color-muted)] uppercase tracking-wider hover:text-[var(--color-ink)] transition-colors"
          >
            ← Play
          </Link>
          <h1 className="serif-display text-[44px] md:text-[56px] leading-[1.05] mt-6 mb-4">Skyward</h1>
          <p className="text-[14px] text-[var(--color-muted)] max-w-2xl leading-relaxed">
            A flight simulator over a mountain valley. Fly an F-16, a P-51 Mustang, an Airbus A380 or
            an Extra stunt plane, take off from the runway or start in the air, and race the twelve-ring
            course for a lap time. Easy controls: arrow keys steer, W and S set speed, and the plane
            levels itself when you let go. C switches to a working cockpit. Click the game first so it
            gets your keyboard; on a phone, use the on-screen stick. Or pick Glide to leave the plane behind and
            drift through the valley as a free camera: light shafts under the clouds, wind in the meadows, birds
            overhead. Fly in the morning, the afternoon or at golden hour.
          </p>
          <p className="text-[12px] text-[var(--color-muted)] max-w-2xl leading-relaxed mt-3">
            Light shafts, haze, meadow, birds and the Glide camera adapted from{" "}
            <a href="https://github.com/Noniv/abyssal-garden" className="underline hover:text-[var(--color-ink)]">
              Abyssal Garden
            </a>{" "}
            by Maksymilian Dendura (MIT). Sky and daylight baked from Eric Bruneton&apos;s{" "}
            <a href="https://github.com/ebruneton/precomputed_atmospheric_scattering" className="underline hover:text-[var(--color-ink)]">
              precomputed atmospheric scattering
            </a>{" "}
            (BSD), via{" "}
            <a href="https://github.com/jeantimex/precomputed_atmospheric_scattering" className="underline hover:text-[var(--color-ink)]">
              jeantimex&apos;s three.js port
            </a>{" "}
            (MIT). Cascaded shadows from three.js&apos;s CSM addon, after{" "}
            <a href="https://github.com/StrandedKitty/three-csm" className="underline hover:text-[var(--color-ink)]">
              three-csm
            </a>{" "}
            (MIT). Piston engine sound from{" "}
            <a href="https://github.com/Antonio-R1/engine-sound-generator" className="underline hover:text-[var(--color-ink)]">
              Antonio-R1&apos;s engine sound generator
            </a>{" "}
            (MIT). Ocean waves follow Jerry Tessendorf&apos;s FFT method from &ldquo;Simulating Ocean Water&rdquo;; on the higher
            quality settings the clouds are raymarched volumes.
            Control-surface travel limits and airframe data for the F-16 and P-51 from the JSBSim flight models.
          </p>
        </div>
      </main>
      <div className="mx-auto max-w-[2400px] px-3 md:px-4 pb-16">
        <SkywardFrame />
      </div>
      <Footer />
    </>
  );
}
