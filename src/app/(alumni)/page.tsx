import { redirect } from "next/navigation";
import { currentAlum } from "@/lib/auth";
import { arrivedCount } from "@/lib/campus";
import { TornPanel } from "@/components/art/Torn";
import { HeroLettering } from "@/components/art/Lettering";
import { LogoChip } from "@/components/art/LogoChip";
import { Sparkle } from "@/components/art/Sparkle";
import { Credit } from "@/components/Credit";
import { LoginForm } from "@/components/alumni/LoginForm";

export const dynamic = "force-dynamic";

export default async function Entry() {
  if (await currentAlum()) redirect("/home");
  const arrived = arrivedCount();
  return (
    <main className="entry">
      <header className="entry__top">
        <LogoChip />
      </header>
      <TornPanel as="section" className="entry__panel" seed={5} depth={20}>
        <div className="entry__swirl" aria-hidden />
        <div className="entry__copy">
          <h1 className="sr-only">Alumni Meet 2026, Amrita Bengaluru</h1>
          <HeroLettering className="entry__lettering" />
          <p className="entry__when">
            <strong>Saturday, 19 December 2026</strong>
            <span>4 PM onwards at Amrita Vishwa Vidyapeetham, Bengaluru campus</span>
          </p>
          <LoginForm />
        </div>
        <div className="arrived" aria-live="polite">
          <svg className="arrived__spark" viewBox="-14 -14 28 28" aria-hidden><Sparkle x={0} y={0} /></svg>
          {arrived > 0 ? (
            <p>
              <span className="arrived__num">{arrived}</span>
              <span className="arrived__label">{arrived === 1 ? "alumnus has arrived" : "alumni have arrived"}</span>
            </p>
          ) : (
            <p className="arrived__label">No one has arrived yet. Doors open at 4 PM.</p>
          )}
        </div>
      </TornPanel>
      <footer className="entry__foot">
        <Credit />
      </footer>
    </main>
  );
}
