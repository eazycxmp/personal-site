import { SHARES, shareMetadata } from "./share";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import Link from "next/link";

export const metadata = shareMetadata(SHARES["play"], "Play — Espen Campbell");

/* Newest first. Release dates are when each game first shipped to /play (git history). */
const GAMES = [
  {
    slug: "espanol",
    title: "Español",
    tag: "Language · Tutor",
    body: "Spanish, simple first. Three short grammar steps, each with a handful of words and phrases and a quick quiz. Then the 50 most common verbs with typed drills, and scenarios (café, meeting people, getting around, shopping, hotel, climbing, the doctor, work), each with the five conversations you'll have most, from two lines up to sorting out a problem. Audio, speaking practice and an AI tutor to role-play them.",
    released: "Dec 2026",
  },
  {
    slug: "piano",
    title: "Piano",
    tag: "Music · Tutor",
    body: "Guitar Hero for a real piano: notes fly down a 3D highway onto the keys, with the sheet music and chords on screen. Turn on the mic and play your piano; it hears every note and scores your timing. Six levels per song, from watching it to playing it from memory, plus a full course from finding middle C. Works with MIDI or the on-screen keys too.",
    released: "Nov 2026",
  },
  {
    slug: "norsk",
    title: "Norsk",
    tag: "Language · Tutor",
    body: "A Babbel-style Norwegian course for talking with family. Fix the habits that give away an American accent, learn the dinner-table phrases and the slang your cousins use (each marked by how safe it is in front of grandma), with audio, speaking practice and spaced-repetition review.",
    released: "Nov 2026",
  },
  {
    slug: "blackjack",
    title: "Blackjack",
    tag: "Cards · Odds",
    body: "A casino table from the player's chair. Hit, stand, double and split against a six-deck shoe while a coach grades every decision and the bust odds are computed live from the cards still unseen. Built to teach the Hi-Lo count.",
    released: "Aug 2026",
  },
  {
    slug: "vortex",
    title: "Vortex Rugby",
    tag: "3D \u00b7 Rugby",
    body: "A rugby runner in the browser. Motion-captured players on a full stadium pitch \u2014 catch the up-and-under, beat the defensive line, pass or dive for the try. Pick your strip and the opposition changes to match.",
    released: "Aug 2026",
  },
];

export default function PlayPage() {
  return (
    <>
      <Nav />
      <main className="max-w-screen-xl mx-auto px-5 md:px-8 pt-12 md:pt-16 pb-16">
        <div className="mb-16">
          <div className="label-eyebrow mb-3.5">INTERACTIVE SANDBOX</div>
          <h1 className="serif-display text-[44px] md:text-[64px] leading-[1.05] mb-4">Play</h1>
          <p className="text-[14px] text-[var(--color-muted)] max-w-2xl leading-relaxed">
            Small interactive things I&apos;ve built. Less business, more fun. Click through.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {GAMES.map((game) => (
            <Link
              key={game.slug}
              href={`/play/${game.slug}`}
              className="group block p-8 rounded-xl border border-[var(--color-line-strong)] bg-white hover:border-[var(--color-ink)] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex items-baseline justify-between mb-4">
                <p className="font-mono text-xs text-[var(--color-muted)] uppercase tracking-wider">{game.tag}</p>
                <span className="font-mono text-xs text-[var(--color-accent)] uppercase tracking-wider">{game.released}</span>
              </div>
              <h2 className="serif-display text-3xl mb-3">{game.title}</h2>
              <p className="text-sm text-[var(--color-muted)] leading-relaxed mb-6">{game.body}</p>
              <span className="inline-flex items-center gap-1 text-sm font-medium">Play →</span>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
