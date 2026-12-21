import { NextRequest, NextResponse } from "next/server";
import { readSession, COOKIE, TEACHER_COOKIE } from "@/lib/session";
import { getWritingTask } from "@/lib/writing";
import { countWords } from "@/lib/writing-score";
import { allows, WRITING_AREAS } from "@/lib/access";

export const runtime = "nodejs";

/** Below this, "I have finished" was pressed on a few lines to peek. */
const SAMPLE_MIN_WORDS = 80;

/* The model answer for an Academic Task 1 chart or a GT Task 1 letter, handed
 * over only once the student has written their own. It is never in the page
 * itself: the browser asks for it after "I have finished", sending what was
 * written, and gets it back only if that is a real attempt. Task 2 essays keep
 * their samples teacher-only — an essay copied before any thinking is done is
 * worth nothing, and there is no fixed shape to compare against. */
export async function POST(req: NextRequest) {
  const secret = process.env.PRACTICE_SESSION_SECRET ?? "";
  if (!secret) return NextResponse.json({ ok: false, reason: "not signed in" }, { status: 401 });
  const s =
    (await readSession(req.cookies.get(COOKIE)?.value, secret)) ??
    (await readSession(req.cookies.get(TEACHER_COOKIE)?.value, secret));
  if (!s) return NextResponse.json({ ok: false, reason: "not signed in" }, { status: 401 });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ ok: false, reason: "bad request" }, { status: 400 }); }
  const task = await getWritingTask(String(b.task_id ?? ""));
  if (!task || (task.kind !== "task1" && task.kind !== "gt1") || !task.sampleText) {
    return NextResponse.json({ ok: false, reason: "no sample" });
  }
  if (!allows(s, WRITING_AREAS[task.kind === "gt1" ? "gt1" : "task1"])) {
    return NextResponse.json({ ok: false, reason: "not in your course" }, { status: 403 });
  }
  const words = countWords(String(b.body ?? "").slice(0, 20000));
  if (s.role !== "teacher" && words < SAMPLE_MIN_WORDS) {
    return NextResponse.json({ ok: false, reason: "too short", need: SAMPLE_MIN_WORDS });
  }
  return NextResponse.json({ ok: true, text: task.sampleText, images: task.sampleImages ?? [] });
}
