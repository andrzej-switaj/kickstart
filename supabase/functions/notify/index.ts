// KickStart – funkcja Supabase Edge "notify"
// 1) {kind:"reminders"} – co 5 min z pg_cron: przypomnienia o treningu dla syna
// 2) {kind:"event", ...} – z wyzwalacza bazy: powiadomienia o nowych zdarzeniach
//
// Sekrety (Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET
// SUPABASE_URL i SUPABASE_SERVICE_ROLE_KEY są dostępne automatycznie.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") || "mailto:kickstart@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

type Msg = { title: string; body: string; tag?: string };

const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

async function sendTo(familyId: string, role: "child" | "parent", msg: Msg) {
  const { data: subs } = await db.from("push_subs").select("id, endpoint, sub").eq("family_id", familyId).eq("role", role);
  let sent = 0;
  for (const s of subs || []) {
    try {
      await webpush.sendNotification(s.sub, JSON.stringify(msg), { TTL: 3600 });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_subs").delete().eq("id", s.id);
      else console.error("push error", code, (e as Error).message);
    }
  }
  return sent;
}

function warsawNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Warsaw", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)!.value;
  return {
    day: `${g("year")}-${g("month")}-${g("day")}`,
    minutes: Number(g("hour")) * 60 + Number(g("minute")),
    weekend: ["Sat", "Sun"].includes(g("weekday")),
    // noc przed sobotą lub niedzielą = okno weekendowe
    weekendNight: ["Fri", "Sat"].includes(g("weekday")),
  };
}

const toMin = (hhmm: string) => {
  const [h, m] = (hhmm || "0:0").split(":").map(Number);
  return h * 60 + m;
};

const REMIND: Record<string, string[]> = {
  morning: [
    "☀️ Dzień dobry, {name}! Szybki rozruch i lecisz do szkoły 💪",
    "⚽ {name}, 15 minut porannego treningu czeka! Nie przerywaj serii 🔥",
    "🐓 Ranny ptaszek łapie punkty! Czas na poranny rozruch.",
  ],
  evening: [
    "⚽ {name}, czas na wieczorny trening! Dasz radę 💪",
    "🔥 Nie przerywaj serii, {name}! Wieczorny trening czeka.",
    "🏆 Mistrzowie trenują codziennie. Wieczorny trening – start!",
  ],
  weekend: [
    "🏆 Weekendowy mecz treningowy czeka, {name}! Weź piłkę ⚽",
    "🎉 Weekend! Najlepsza pora na dłuższy trening i dużo punktów.",
  ],
  bedtime: [
    "🌙 {name}, pora snu! Kliknij „Idę spać” i zgarnij punkty 😴",
    "😴 Mistrzowie dobrze śpią. Odkładamy telefon, {name}! +punkty czekają",
    "🌙 Czas do łóżka, {name}. Sen to najlepsza regeneracja ⚽",
  ],
};

async function reminders() {
  const now = warsawNow();
  const { data: fams } = await db.from("families").select("id, config");
  let count = 0;
  for (const f of fams || []) {
    const cfg = f.config || {};
    const r = cfg.settings?.reminders;
    const bt = cfg.settings?.bedtime ?? { enabled: true, weekday: { from: "22:00" }, weekend: { from: "23:00" } };
    const slots: [string, string][] = [];
    if (r?.enabled) {
      if (now.weekend) slots.push(["weekend", r.weekend]);
      else slots.push(["morning", r.morning], ["evening", r.evening]);
    }
    if (bt.enabled !== false) slots.push(["bedtime", (now.weekendNight ? bt.weekend?.from : bt.weekday?.from) || "22:00"]);
    for (const [slot, time] of slots) {
      if (!time) continue;
      const diff = now.minutes - toMin(time);
      if (diff < 0 || diff >= 15) continue;
      // trening już zrobiony albo syn już kliknął „Idę spać”?
      let q = db.from("events").select("seq").eq("family_id", f.id).eq("payload->>date", now.day);
      q = slot === "bedtime" ? q.eq("type", "bedtime") : q.eq("type", "session_done").eq("payload->>sessionId", slot);
      const { data: done } = await q.limit(1);
      if (done && done.length) continue;
      // tylko raz dziennie na slot
      const { error } = await db.from("reminder_log").insert({ family_id: f.id, slot, day: now.day });
      if (error) continue;
      const name = cfg.childName || "Piłkarzu";
      const body = pick(REMIND[slot] || REMIND.evening).replace("{name}", name);
      count += await sendTo(f.id, "child", { title: slot === "bedtime" ? "Pora snu 🌙" : "KickStart ⚽", body, tag: `remind-${slot}` });
    }
  }
  return { reminders: count };
}

async function onEvent(ev: { family_id: string; type: string; payload: Record<string, unknown> }) {
  const { data: fam } = await db.from("families").select("config").eq("id", ev.family_id).single();
  const name = fam?.config?.childName || "Syn";
  const p = ev.payload || {};
  switch (ev.type) {
    case "session_done":
      return sendTo(ev.family_id, "parent", {
        title: `✅ ${name} – trening zrobiony`,
        body: `${p.name}: ${p.done}/${p.total} ćwiczeń, +${p.points} pkt`,
        tag: "session",
      });
    case "redeem_request":
      return sendTo(ev.family_id, "parent", {
        title: `🎁 ${name} prosi o nagrodę`,
        body: `${p.emoji || ""} ${p.name} za ${p.cost} pkt. Otwórz aplikację, aby zatwierdzić.`,
        tag: "redeem",
      });
    case "redeem_resolve":
      return sendTo(ev.family_id, "child", {
        title: p.approved ? "🎉 Nagroda zatwierdzona!" : "Nagroda odrzucona",
        body: p.approved ? "Rodzic zgodził się na Twoją nagrodę. Ciesz się! 🥳" : "Tym razem się nie udało – porozmawiaj z rodzicem.",
        tag: "redeem",
      });
    case "bedtime":
      return sendTo(ev.family_id, "parent", {
        title: p.onTime ? `😴 ${name} idzie spać o czasie` : `🥱 ${name} idzie spać po czasie`,
        body: p.onTime ? `Godzina ${p.time} (okno ${p.window}), +${p.points} pkt` : `Godzina ${p.time}, okno było ${p.window}`,
        tag: "bedtime",
      });
    case "points_adjust": {
      const amt = Number(p.amount) || 0;
      if (amt <= 0) return 0;
      return sendTo(ev.family_id, "child", { title: `⭐ +${amt} pkt od rodzica!`, body: String(p.reason || "Brawo!"), tag: "bonus" });
    }
  }
  return 0;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  try {
    const result = body.kind === "event" ? { sent: await onEvent(body) } : await reminders();
    return Response.json(result);
  } catch (e) {
    console.error(e);
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
});
