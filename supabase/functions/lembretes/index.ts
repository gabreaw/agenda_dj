// Bookou · Edge Function "lembretes"
// - Chamada pelo pg_cron a cada 15 min (header x-cron-secret): manda os avisos que venceram.
// - Chamada pelo app com o login do usuário (body {test:true}): manda um aviso de teste.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SRK = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY")!;
const CRON = Deno.env.get("CRON_SECRET") ?? "";
webpush.setVapidDetails(
  "mailto:" + (Deno.env.get("VAPID_CONTACT") ?? "contato@bookou.app"),
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// ---------- horário de Brasília (sem horário de verão desde 2019) ----------
const HOUR = 3600e3, DAY = 24 * HOUR;
const spDate = (t: number) => new Date(t - 3 * HOUR).toISOString().slice(0, 10);
const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00-03:00`);
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * DAY).toISOString().slice(0, 10);
const DIA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const fmtD = (d: string) => { const x = new Date(d + "T12:00:00Z"); return `${DIA[x.getUTCDay()]}, ${x.getUTCDate()} ${MES[x.getUTCMonth()]}`; };

// ---------- mesmas regras do app ----------
type G = Record<string, any>;
const num = (v: unknown) => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : 0; };
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: n % 1 ? 2 : 0 });
const perOf = (g: G) => g.per || (g.ini ? "hora" : "adef");
const hrs = (g: G) => {
  if (perOf(g) !== "hora" || !g.ini || !g.fim) return num(g.hp);
  const m = (s: string) => { const [a, b] = s.split(":").map(Number); return a * 60 + (b || 0); };
  let t = m(g.fim) - m(g.ini); if (t <= 0) t += 1440; return t / 60;
};
const val = (g: G) => g.cob === "hora" ? Math.round(hrs(g) * num(g.vh) * 100) / 100
  : g.cob === "fat" ? (num(g.cache) || Math.round(num(g.fat) * num(g.pct)) / 100) : num(g.cache);
const act = (g: G) => g.status === "confirmado" || g.status === "realizado";
const rec = (g: G) => g.pago ? val(g) : g.sinalPago ? num(g.sinal) : 0;
const falta = (g: G) => act(g) ? Math.max(0, val(g) - rec(g)) : 0;
const horD = (g: G) => {
  const p = perOf(g);
  if (p === "manha") return "manhã toda"; if (p === "tarde") return "tarde toda"; if (p === "noite") return "noite toda";
  return g.ini ? g.ini + (g.fim ? " às " + g.fim : "") : "horário a definir";
};

type Aviso = { key: string; at: number; title: string; body: string; url: string; tag: string };

function avisosDe(items: { id: string; data: G }[], now: number): Aviso[] {
  const gigs: G[] = [], blocks: G[] = []; let cfg: G = {};
  for (const r of items) {
    const d = r.data || {};
    if (d.k === "g") gigs.push(d); else if (d.k === "b") blocks.push(d); else if (r.id === "cfg") cfg = d;
  }
  const pf = cfg.push || {};
  if (pf.on === false) return [];
  const hora = /^\d\d:\d\d$/.test(pf.hora || "") ? pf.hora : "10:00";
  const hoje = spDate(now), out: Aviso[] = [];

  for (const g of gigs) {
    if (g.status !== "confirmado" || !g.data || g.data < hoje) continue;
    const onde = [horD(g), g.local].filter(Boolean).join(" · ");
    if (pf.vespera !== false) out.push({ key: `v:${g.id}:${g.data}`, at: at(addDays(g.data, -1), hora), title: `Amanhã: ${g.nome}`, body: onde, url: "/#inicio", tag: "g" + g.id });
    if (pf.dia !== false) out.push({ key: `d:${g.id}:${g.data}`, at: at(g.data, hora), title: `Hoje: ${g.nome}`, body: onde + ". Confere o kit antes de sair.", url: "/#mais", tag: "g" + g.id });
  }
  if (pf.vespera !== false) for (const b of blocks) {
    if (!b.data || b.data < hoje) continue;
    out.push({ key: `b:${b.id}:${b.data}`, at: at(addDays(b.data, -1), hora), title: `Amanhã: ${b.titulo}`, body: "Compromisso seu. Dia bloqueado na agenda.", url: "/#agenda", tag: "b" + b.id });
  }
  if (pf.pend !== false) {
    const P: string[] = [];
    for (const g of gigs) {
      if (g.status === "realizado" && g.cob === "fat" && !val(g)) P.push(`${g.nome}: lançar quanto recebeu`);
      else if (g.status === "realizado" && falta(g) > 0) P.push(`${g.nome}: falta receber ${brl(falta(g))}`);
      else if (g.status === "confirmado" && g.data < hoje) P.push(`${g.nome} (${fmtD(g.data)}): marcar como realizada`);
      else if ((g.status === "consulta" || g.status === "proposta") && g.data >= hoje && now - (g.upd || now) >= 3 * DAY) P.push(`${g.nome}: sem retorno há ${Math.floor((now - g.upd) / DAY)} dias`);
    }
    if (P.length) out.push({ key: `p:${hoje}`, at: at(hoje, hora) + 5 * 60e3, title: P.length === 1 ? "1 coisa pra resolver" : `${P.length} coisas pra resolver`, body: P.slice(0, 3).join(" · ") + (P.length > 3 ? ` · e mais ${P.length - 3}` : ""), url: "/#inicio", tag: "pend" });
  }
  // vence agora e ainda está dentro de 6h (evita mandar aviso velho)
  return out.filter(a => a.at <= now && now - a.at < 6 * HOUR);
}

async function enviar(db: ReturnType<typeof createClient>, uid: string, p: { title: string; body: string; url: string; tag?: string }) {
  const { data: subs } = await db.from("push_subscriptions").select("endpoint,p256dh,auth").eq("user_id", uid);
  let ok = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(p), { TTL: 6 * 3600 });
      ok++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      else console.error("push falhou", code, String(e));
    }
  }
  return ok;
}

async function rodarTodos(db: ReturnType<typeof createClient>) {
  const now = Date.now();
  const { data: subs, error } = await db.from("push_subscriptions").select("user_id");
  if (error) throw error;
  const users = [...new Set((subs ?? []).map(s => s.user_id as string))];
  let enviados = 0;
  for (const uid of users) {
    const { data: items } = await db.from("items").select("id,data").eq("user_id", uid);
    const due = avisosDe(items ?? [], now);
    if (!due.length) continue;
    const { data: ja } = await db.from("push_sent").select("key").eq("user_id", uid).in("key", due.map(a => a.key));
    const feitos = new Set((ja ?? []).map(r => r.key));
    for (const a of due) {
      if (feitos.has(a.key)) continue;
      const { error: e2 } = await db.from("push_sent").insert({ user_id: uid, key: a.key });
      if (e2) continue; // outra execução já pegou este aviso
      enviados += await enviar(db, uid, a);
    }
  }
  // limpa o histórico antigo
  await db.from("push_sent").delete().lt("sent_at", new Date(now - 60 * DAY).toISOString());
  return { usuarios: users.length, enviados };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const db = createClient(SB_URL, SRK, { auth: { persistSession: false } });
  try {
    if (CRON && req.headers.get("x-cron-secret") === CRON) return json(await rodarTodos(db));
    const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const { data } = await db.auth.getUser(tok);
    if (!data?.user) return json({ error: "não autorizado" }, 401);
    const n = await enviar(db, data.user.id, { title: "Bookou", body: "Avisos ligados! É assim que os lembretes vão chegar.", url: "/#mais", tag: "teste" });
    return json({ enviados: n });
  } catch (e) {
    console.error(e);
    return json({ error: String(e) }, 500);
  }
});
