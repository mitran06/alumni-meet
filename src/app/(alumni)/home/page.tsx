import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAlum } from "@/lib/auth";
import { anonymousWindows } from "@/lib/campus";
import { agenda } from "@/content/agenda";
import { firstName, formatTime } from "@/lib/format";
import { TornPanel } from "@/components/art/Torn";
import { MiniLettering } from "@/components/art/Lettering";
import { LogoChip } from "@/components/art/LogoChip";
import { Building } from "@/components/art/Building";
import { Sparkle } from "@/components/art/Sparkle";
import { Credit } from "@/components/Credit";
import { SignOut } from "@/components/alumni/SignOut";

export const dynamic = "force-dynamic";

export default async function Home() {
  const me = await currentAlum();
  if (!me) redirect("/");
  const { windows, here } = anonymousWindows();
  const others = here - (me.enteredAt ? 1 : 0);

  return (
    <main className="home">
      <header className="bar">
        <MiniLettering className="bar__mark" color="var(--rust)" shadow="var(--ink)" />
        <LogoChip compact />
      </header>

      <section className="hello">
        <h1 className="hello__name">Hi, {firstName(me.name)}!</h1>
        <p className="hello__status">
          {me.enteredAt
            ? `You checked in at ${formatTime(me.enteredAt)}. Welcome back to campus.`
            : "You're on the guest list. Show your pass at the registration desk when you arrive."}
        </p>
      </section>

      <Link href="/pass" className={`ticketcta ${me.enteredAt ? "ticketcta--done" : ""}`}>
        <span className="ticketcta__main">
          <span className="ticketcta__title">{me.enteredAt ? "View my pass" : "Show my pass"}</span>
          <span className="ticketcta__sub">{me.name}</span>
        </span>
        <span className="ticketcta__stub" aria-hidden>
          <svg viewBox="0 0 40 40">
            <path d="M4 4h12v12H4zM24 4h12v12H24zM4 24h12v12H4z" fill="none" stroke="currentColor" strokeWidth="3" />
            <path d="M8 8h4v4H8zM28 8h4v4h-4zM8 28h4v4H8zM24 24h5v5h-5zM31 31h5v5h-5zM31 24h5v4h-5zM24 31h4v5h-4z" fill="currentColor" />
          </svg>
        </span>
      </Link>

      <TornPanel as="section" className="agenda" seed={11} depth={16}>
        <h2 className="agenda__title">The evening</h2>
        <ol className="agenda__list">
          {agenda.items.map((it) => (
            <li key={it.time + it.title}>
              <span className="agenda__time">{it.time}</span>
              <span>
                <strong>{it.title}</strong>
                {it.detail && <span className="agenda__detail">{it.detail}</span>}
              </span>
            </li>
          ))}
        </ol>
        {agenda.note && (
          <p className="agenda__note">
            <svg viewBox="-14 -14 28 28" aria-hidden><Sparkle x={0} y={0} /></svg>
            {agenda.note}
          </p>
        )}
      </TornPanel>

      <section className="herenow">
        <div className="herenow__art">
          <Building windows={windows} mood="day" trees={false} title={`${here} windows lit: one for every alumnus who has arrived`} />
        </div>
        <div className="herenow__text">
          <h2 className="herenow__count">
            {others > 0 ? (
              <>
                <span className="herenow__num">{others}</span> {others === 1 ? "friend is" : "friends are"} here
              </>
            ) : (
              "The lights are still off"
            )}
          </h2>
          <p>{others > 0 ? "Every lit window is someone who has checked in." : "A window lights up for every alumnus who checks in."}</p>
          <Link href="/here" className="btn btn--cream">See who&apos;s here</Link>
        </div>
      </section>

      <footer className="alumfoot">
        <Credit />
        <SignOut />
      </footer>
    </main>
  );
}
