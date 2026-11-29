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
      <main className="pt-8 md:pt-10 pb-16">
        <div className="max-w-screen-xl mx-auto px-5 md:px-8 mb-6">
          <Link
            href="/play"
            className="font-mono text-xs text-[var(--color-muted)] uppercase tracking-wider hover:text-[var(--color-ink)] transition-colors"
          >
            ← Play
          </Link>
          <h1 className="serif-display text-[40px] md:text-[52px] leading-[1.05] mt-4 mb-2">Norsk</h1>
          <p className="text-[14px] text-[var(--color-muted)] max-w-2xl leading-relaxed">
            Your private Norwegian tutor: grammar first, then conversation, then the Bergen test.
            Lessons, spaced review, speaking practice and an AI conversation partner.
          </p>
        </div>
        <div className="px-2 md:px-4 2xl:px-6">
          <NorskTutor />
        </div>
      </main>
      <Footer />
    </>
  );
}
