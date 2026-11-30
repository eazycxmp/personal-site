import { SHARES, shareMetadata } from "../share";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { PianoTutor } from "@/components/piano-tutor";
import Link from "next/link";

export const metadata = shareMetadata(SHARES["piano"], "Piano — Espen Campbell");

export default function PianoPage() {
  return (
    <>
      <Nav />
      <main className="pt-8 md:pt-10 pb-16">
        <div className="max-w-screen-xl mx-auto px-5 md:px-8 mb-6">
          <Link href="/play" className="font-mono text-xs text-[var(--color-muted)] uppercase tracking-wider hover:text-[var(--color-ink)] transition-colors">
            ← Play
          </Link>
          <h1 className="serif-display text-[40px] md:text-[52px] leading-[1.05] mt-4 mb-2">Piano</h1>
          <p className="text-[14px] text-[var(--color-muted)] max-w-2xl leading-relaxed">
            Guitar Hero for a real piano. Notes fly toward the keys with their names on them, the sheet music scrolls above, and each bar's chord
            shows with its notes. Turn on the mic and play: it listens to every note. Each song has six levels, ending with playing it from memory.
          </p>
        </div>
        <div className="px-2 md:px-4 2xl:px-6">
          <PianoTutor />
        </div>
      </main>
      <Footer />
    </>
  );
}
