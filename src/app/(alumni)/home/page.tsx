import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAlum } from "@/lib/auth";
import { hereSummary } from "@/lib/campus";
import { agenda } from "@/content/agenda";
import { firstName, formatTime } from "@/lib/format";
import { TornPanel } from "@/components/art/Torn";
import { MiniLettering } from "@/components/art/Lettering";
import { LogoChip } from "@/components/art/LogoChip";
import { Sparkle } from "@/components/art/Sparkle";
import { Credit } from "@/components/Credit";
import { SignOut } from "@/components/alumni/SignOut";

export const dynamic = "force-dynamic";

const FACE_TINTS = ["#C5552A", "#4E8F35", "#A4123F", "#D98B2B", "#2F6E73"];
const initials = (name: string) => {
  const p = name.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};

export default async function Home() {
  const me = await currentAlum();
  if (!me) redirect("/");
  const here = hereSummary(me);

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

      <Link href="/here" className="herecard">
        <span className="herecard__top">
          <span className="herecard__live" aria-hidden />
          <span>Who&apos;s here</span>
        </span>
        <span className="herecard__body">
          {here.count > 0 ? (
            <>
              <span className="herecard__num">{here.count}</span>
              <span className="herecard__label">{here.count === 1 ? "friend has" : "friends have"} checked in</span>
            </>
          ) : (
            <span className="herecard__label herecard__label--empty">No one else has checked in yet. Friends show up here as they arrive.</span>
          )}
        </span>
        {here.count > 0 && (
          <span className="herecard__foot">
            <span className="faces" aria-hidden>
              {here.faces.map((f) => (
                <span key={f.id} className="faces__dot" style={{ background: FACE_TINTS[f.id % FACE_TINTS.length] }}>{initials(f.name)}</span>
              ))}
              {here.count > here.faces.length && <span className="faces__dot faces__more">+{here.count - here.faces.length}</span>}
            </span>
            {(here.sameBatch > 0 || here.sameBranch > 0) && (
              <span className="herecard__mine">
                {here.sameBatch > 0 ? `${here.sameBatch} from your batch` : `${here.sameBranch} from your branch`}
              </span>
            )}
          </span>
        )}
        <span className="herecard__go">
          See everyone
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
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


      <footer className="alumfoot">
        <Credit />
        <SignOut />
      </footer>
    </main>
  );
}
