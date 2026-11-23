import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAlum } from "@/lib/auth";
import { MiniLettering } from "@/components/art/Lettering";
import { LogoChip } from "@/components/art/LogoChip";
import { Credit } from "@/components/Credit";
import { WhosHere } from "@/components/alumni/WhosHere";

export const dynamic = "force-dynamic";

export default async function Here() {
  const me = await currentAlum();
  if (!me) redirect("/");
  return (
    <main className="herepage">
      <header className="bar">
        <Link href="/home" aria-label="Back to home"><MiniLettering className="bar__mark" color="var(--rust)" shadow="var(--ink)" /></Link>
        <LogoChip compact />
      </header>
      <nav className="passpage__nav"><Link href="/home" className="link-quiet">Back to home</Link></nav>
      <h1 className="herepage__title">Who&apos;s here</h1>
      <WhosHere hasBatch={me.batches.length > 0} hasBranch={me.branches.length > 0} />
      <footer className="alumfoot"><Credit /></footer>
    </main>
  );
}
