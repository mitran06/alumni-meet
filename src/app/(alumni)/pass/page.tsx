import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAlum } from "@/lib/auth";
import { passSvg } from "@/lib/pass";
import { TornPanel } from "@/components/art/Torn";
import { MiniLettering } from "@/components/art/Lettering";
import { Credit } from "@/components/Credit";
import { LiveStamp } from "@/components/alumni/LiveStamp";
import { SavePass } from "@/components/alumni/SavePass";

export const dynamic = "force-dynamic";

export default async function Pass() {
  const me = await currentAlum();
  if (!me) redirect("/");
  const { payload, svg } = await passSvg(me.email);
  const meta = [me.batchRaw && me.batches.map((b) => (b === "Staff" ? "Staff" : `Class of ${b}`)).join(", "), me.branches.join(", ")].filter(Boolean);

  return (
    <main className="passpage">
      <nav className="passpage__nav">
        <Link href="/home" className="link-quiet">Back to home</Link>
      </nav>

      <article className="ticket" aria-label="Your entry pass">
        <div className="ticket__top">
          <TornPanel className="ticket__head" seed={23} sides={["bottom"]} depth={14}>
            <MiniLettering className="ticket__mark" />
            <p className="ticket__when">Sat, 19 Dec · 4 PM · Bengaluru campus</p>
          </TornPanel>
          <div className="ticket__who">
            <h1 className="ticket__name">{me.name}</h1>
            {meta.length > 0 && <p className="ticket__meta">{meta.join(" · ")}</p>}
          </div>
        </div>
        <div className="ticket__stub">
          <div className="ticket__qr">
            <span className="ticket__corner ticket__corner--tl" />
            <span className="ticket__corner ticket__corner--tr" />
            <span className="ticket__corner ticket__corner--bl" />
            <span className="ticket__corner ticket__corner--br" />
            <div className="ticket__qrsvg" dangerouslySetInnerHTML={{ __html: svg }} />
          </div>
          <p className="ticket__hint">Show this at the registration desk</p>
        </div>
        <LiveStamp initial={me.enteredAt} />
      </article>

      <div className="passpage__actions">
        <SavePass payload={payload} name={me.name} meta={meta.join(" · ")} />
        <p className="passpage__tip">If the scan is slow, turn your screen brightness up.</p>
      </div>

      <div className="passpage__credit">
        <Credit />
      </div>
    </main>
  );
}
