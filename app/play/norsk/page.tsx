import { SHARES, shareMetadata } from "../share";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { NorskTutor } from "@/components/norsk-tutor";
import Link from "next/link";

export const metadata = shareMetadata(SHARES["norsk"], "Norsk — Espen Campbell");

export default function NorskPage() {
  return (
    <>
      <Nav />
      <main className="max-w-screen-xl mx-auto px-5 md:px-8 pt-12 md:pt-16 pb-16">
        <div className="mb-10">
          <Link
            href="/play"
            className="font-mono text-xs text-[var(--color-muted)] uppercase tracking-wider hover:text-[var(--color-ink)] transition-colors"
          >
            ← Play
          </Link>
          <h1 className="serif-display text-[44px] md:text-[56px] leading-[1.05] mt-6 mb-4">Norsk</h1>
          <p className="text-[14px] text-[var(--color-muted)] max-w-2xl leading-relaxed">
            Your private Norwegian tutor: grammar first, then conversation, then the Bergen test.
            Lessons, spaced review, speaking practice and an AI conversation partner.
          </p>
        </div>
        <NorskTutor />
      </main>
      <Footer />
    </>
  );
}
