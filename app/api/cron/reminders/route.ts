import { NextRequest, NextResponse } from "next/server";
import { activeSince, audience, pushReady, sendEach } from "@/lib/push";
import { eveningMessage, istMidnightIso, morningMessage } from "@/lib/push-messages";
import { runDaily } from "@/lib/renewal-store";
import { esc, letter, mailReady, sendMail } from "@/lib/mail";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * The automatic practice reminders, run by Vercel Cron (vercel.json):
 *   ?slot=morning  about 8 am India time — word of the day, to everyone
 *   ?slot=evening  about 7 pm India time — only to students who have not
 *                  practised today (no test, writing or trainer save since
 *                  midnight)
 * The morning run also sends the renewal reminders (lib/renewal-store.ts):
 * "your course ends in 3 days" and "your course has ended", by email and
 * notification, each once per end date. They go even when push reminders are
 * not set up, as long as email is.
 * Vercel sends "Authorization: Bearer <CRON_SECRET>"; anything else is refused,
 * so nobody else can make the site message the students.
 */
export async function GET(req: NextRequest) {
  const cron = process.env.CRON_SECRET ?? "";
  if (!cron || req.headers.get("authorization") !== `Bearer ${cron}`) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  const slot = req.nextUrl.searchParams.get("slot") === "evening" ? "evening" : "morning";

  let renewal: unknown = null;
  if (slot === "morning") {
    try {
      const r = await runDaily();
      renewal = { checked: r.checked, reminded: r.reminded.length, off: r.off ?? false };
      await tellOwnerAbout(r.reminded);
    } catch (e) {
      console.error("renewal reminders", e);
      renewal = { error: String((e as Error).message).slice(0, 200) };
    }
  }

  if (!pushReady()) return NextResponse.json({ ok: false, reason: "reminders are not set up", renewal });

  try {
    const { subs, people } = await audience();
    const done = slot === "evening" ? await activeSince(istMidnightIso()) : new Set<string>();
    const result = await sendEach(subs, (id) => {
      const p = people.get(id);
      if (!p || done.has(id)) return null;
      return slot === "morning" ? morningMessage(p.name, p.home) : eveningMessage(p.name, p.home);
    });
    console.log("reminders", slot, result);
    return NextResponse.json({ ok: true, slot, ...result, skippedPractised: done.size, renewal });
  } catch (e) {
    console.error("reminders", slot, e);
    return NextResponse.json({ ok: false, error: String((e as Error).message).slice(0, 200) }, { status: 500 });
  }
}

/** One email to the owner listing who was reminded today, and who could only
 *  be reached by WhatsApp (no email, no notifications). Nothing when nobody was due. */
async function tellOwnerAbout(list: { name: string; code: string; kind: string; via: string[]; phone?: string | null }[]) {
  const owner = process.env.OWNER_EMAIL ?? "";
  if (!list.length || !owner || !mailReady()) return;
  const line = (x: (typeof list)[number]) =>
    `${x.name} (${x.code}) — ${x.kind === "ended" ? "course ended" : "course ending soon"} — ` +
    (x.via.length ? `sent by ${x.via.join(" and ")}` : `NOT reached: no email or notifications${x.phone ? `, phone ${x.phone}` : ""}`);
  const html = `<p>Renewal reminders sent this morning:</p><ul>${list.map((x) => `<li>${esc(line(x))}</li>`).join("")}</ul>
<p>Students marked “NOT reached” have no email and no notifications — send them a WhatsApp from Teacher area → Fees.</p>`;
  await sendMail(owner, `Renewal reminders: ${list.length} student${list.length === 1 ? "" : "s"}`,
    letter("Renewal reminders", html), list.map(line).join("\n")).catch((e) => console.error("renewal summary mail", e));
}
