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
            A Norwegian tutor for talking with family, made for someone who already speaks some
            Norwegian-American. It starts with the habits that give an English speaker away (word
            order, where &lsquo;ikke&rsquo; goes, false friends), then covers family, the dinner table,
            slang marked by how safe it is in front of grandma, and the phrases that keep a
            conversation going. Speaking exercises listen to you say each phrase and check the words
            and word order. Every phrase goes into spaced repetition. Keyboard: Enter to continue or
            start the mic, 1&ndash;4 to pick an answer.
          </p>
        </div>
        <NorskTutor />
      </main>
      <Footer />
    </>
  );
}
