import { SHARES, shareMetadata } from "../share";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { EspanolTutor } from "@/components/espanol-tutor";
import Link from "next/link";

export const metadata = shareMetadata(SHARES["espanol"], "Español — Espen Campbell");

export default function EspanolPage() {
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
          <h1 className="serif-display text-[40px] md:text-[52px] leading-[1.05] mt-4 mb-2">Español</h1>
          <p className="text-[14px] text-[var(--color-muted)] max-w-2xl leading-relaxed">
            Spanish, simple first: three short grammar steps, then the 50 verbs you&apos;ll use most and real
            conversations by scenario, from two lines to handling a problem.
          </p>
        </div>
        <div className="px-2 md:px-4 2xl:px-6">
          <EspanolTutor />
        </div>
      </main>
      <Footer />
    </>
  );
}
