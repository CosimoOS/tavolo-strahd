/* Chi è il personaggio, come dati. Funzioni pure, provate da test/identita.test.js.
   Nome, tratti in breve (razza, background), abilità con competenza e la tabella "Competenze" nascono nel file
   del personaggio (js/personaggi/…), ma quello è solo il punto di partenza: "Modifica scheda" li scrive in S.chi
   e da lì in poi vale ciò che è salvato. I numeri veri (caratteristiche, PF massimi, CA, velocità) stanno già
   nella scheda: qui c'è solo il controllo di ciò che si scrive. */
import { SK } from "./base.js";
import { semplice } from "./cerca.js";
import { vociStemma } from "../stemmi.js";

const VOCI = ["name", "tags", "kv", "skills", "stemma"];
/** L'identità che vale adesso: ciò che è salvato in S.chi, e per il resto quello di partenza. */
export function identita(P, S) {
  const chi = (S && S.chi) || {};
  return Object.fromEntries(VOCI.map(k => [k, chi[k] != null ? chi[k] : P[k]]).filter(([k, v]) => k !== "stemma" || v !== undefined));
}

/** Ripulisce ciò che arriva dalla finestra "Modifica scheda"; restituisce solo le voci valide.
    date: le abilità che danno già una scelta di livello, la classe o la sottoclasse. Non si scrivono (se la scelta cambia se ne
    vanno), a meno che non fossero già scritte: prima, le abilità scritte sulla scheda fin qui. */
export function pulisciIdentita(v, { date = [], prima = [] } = {}) {
  const out = {};
  if (v.name != null) { const n = String(v.name).trim().slice(0, 30); if (n) out.name = n; }
  if (v.tags != null) out.tags = (Array.isArray(v.tags) ? v.tags : String(v.tags).split(",")).map(t => String(t).trim()).filter(Boolean);
  if (v.skills != null) { const scritte = n => date.includes(n) ? prima.includes(n) : v.skills.includes(n); out.skills = SK.map(s => s[0]).filter(scritte); }
  if (v.kv != null) out.kv = v.kv.map(([a, b]) => [String(a || "").trim(), String(b || "").trim()]).filter(([a, b]) => a && b);
  /* maestria messa a mano (la competenza vale doppio): solo abilità vere, e solo dove la competenza c'è, da qualunque parte venga */
  if (v.maestrie != null) { const note = SK.map(s => s[0]); out.maestrie = [...new Set(v.maestrie)].filter(n => note.includes(n) && (!out.skills || out.skills.includes(n) || date.includes(n))); }
  if (v.stemma != null && vociStemma(v.stemma).figura) out.stemma = v.stemma;
  return out;
}

/** Le parole sotto il nome, sul computer: le sottoclassi, poi i tratti (razza, background). I tratti che la riga della classe dice già
    («Vendetta» accanto a «Giuramento di Vendetta») non si ripetono. */
export function paroleChi({ classe = "", sub = "", tags = [] }) {
  const dette = ` ${semplice(`${classe} ${sub}`)} `, nuove = tags.filter(t => semplice(t) && !dette.includes(` ${semplice(t)} `));
  return [...(sub ? [sub] : []), ...nuove];
}

const riga = (t, max) => String(t || "").replace(/\s+/g, " ").trim().slice(0, max);
/** I privilegi scritti a mano (S.privilegi): coppie [titolo, testo] ripulite; le righe vuote o a metà si buttano. */
export const pulisciPrivilegi = v => (Array.isArray(v) ? v : []).map(([a, b]) => [riga(a, 60), riga(b, 600)]).filter(([a, b]) => a && b);

/** Una riga di «Competenze» alla volta. adesso: le righe che si vedono (identita(P, S).kv); i: quale, null se è nuova;
    riga: [titolo, testo], null per toglierla. null se manca il titolo o il testo. */
export function cambiaKv(S, adesso, i, nuova) {
  const v = nuova && [riga(nuova[0], 60), riga(nuova[1], 600)]; if (v && !(v[0] && v[1])) return null;
  const kv = i == null ? [...adesso, v] : v ? adesso.map((x, j) => j === i ? v : x) : adesso.filter((_, j) => j !== i);
  return { ...S, chi: { ...(S.chi || {}), kv } };
}

const intero = (v, min, max) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null; };
/** I numeri veri scritti a mano: restituisce solo ciò che cambia davvero rispetto alla scheda S. */
export function pulisciNumeri(S, v) {
  const out = {};
  if (v.scores) {
    const sc = { ...S.scores }; let cambia = false;
    Object.entries(v.scores).forEach(([k, x]) => { const n = intero(x, 1, 30); if (n != null && n !== sc[k]) { sc[k] = n; cambia = true; } });
    if (cambia) out.scores = sc;
  }
  if (v.maxhp != null && v.maxhp !== "") {
    const n = intero(v.maxhp, 1, 999);
    if (n != null && n !== S.maxhp) { out.maxhp = n; out.hp = Math.min(S.hp, Math.max(1, n - (S.riduzione || 0))); }
  }
  if (v.ca != null && v.ca !== "") { const n = intero(v.ca, 1, 40); if (n != null && n !== S.ca) out.ca = n; }
  if (v.speed != null && v.speed !== "") {
    const n = parseFloat(String(v.speed).replace(",", "."));
    if (Number.isFinite(n) && n >= 0) { const t = `${String(Math.round(n * 10) / 10).replace(".", ",")} m`; if (t !== S.speed) out.speed = t; }
  }
  if (Array.isArray(v.res)) {
    const r = [...new Set(v.res.map(t => String(t).trim()).filter(Boolean))];
    if (r.join("|") !== (S.res || []).join("|")) out.res = r;
  }
  return out;
}
