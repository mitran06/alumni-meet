import { redirect } from "next/navigation";
import { currentAlum } from "@/lib/auth";
import { anonymousWindows } from "@/lib/campus";
import { TornPanel } from "@/components/art/Torn";
import { HeroLettering } from "@/components/art/Lettering";
import { LogoChip } from "@/components/art/LogoChip";
import { Building } from "@/components/art/Building";
import { Credit } from "@/components/Credit";
import { LoginForm } from "@/components/alumni/LoginForm";

export const dynamic = "force-dynamic";

export default async function Entry() {
  if (await currentAlum()) redirect("/home");
  const { windows } = anonymousWindows();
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
        <div className="entry__campus">
          <Building windows={windows} mood="day" title="The campus building. A window lights up for every alumnus who arrives." />
        </div>
      </TornPanel>
      <footer className="entry__foot">
        <Credit />
      </footer>
    </main>
  );
}
