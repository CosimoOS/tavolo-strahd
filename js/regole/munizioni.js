/* Munizioni. Funzioni pure, provate da test/munizioni.test.js.
   Regola della casa (Campagna → Regole del tavolo, "Munizioni comuni infinite", accesa di solito): le munizioni comuni
   non si contano; si contano solo quelle speciali (frecce d'argento, frecce magiche…), ognuna con il suo nome.
     S.munizioni = [{ id, nome, n }]   le scorte speciali
     arma.mun    = id della scorta che usa (un arco con le frecce d'argento)
     arma.ammo   = usa munizioni comuni; con la regola spenta si contano in S.ammo, come nel manuale
   Una scorta e il suo oggetto nello zaino («Frecce d'argento ×18») sono la stessa cosa: il numero è uno solo, quello della scorta, e chi lo
   cambia da una parte lo cambia anche dall'altra. */
import { conQuantita, quantita } from "./base.js";
import { radici } from "./oggetti.js";
import { rinominaOggetto } from "./zaino.js";

const COMUNI = "comuni";

/* ---------- la stessa cosa nello zaino ---------- */
/* «Freccia incantata +1» e «Freccia +1» sono la stessa freccia */
const stessa = t => radici(quantita(t).nome).split(" ").filter(p => !["incantat", "magic"].includes(p)).join(" ");
/** La scorta che conta l'oggetto scritto t; null se nessuna lo conta. */
export const scortaDi = (S, t) => { const k = stessa(t); return (k && (S.munizioni || []).find(m => stessa(m.nome) === k)) || null; };
/** Il posto nello zaino dell'oggetto contato da quella scorta; -1 se non c'è. */
const postoDi = (S, m) => (S.inv || []).findIndex(t => stessa(t) === stessa(m.nome));
/** La scorta dell'oggetto al posto i. Se due righe si chiamano uguale la conta solo la prima, così il numero non si legge due volte. */
export const scortaAlPosto = (S, i) => { const m = scortaDi(S, S.inv[i]); return m && postoDi(S, m) === i ? m : null; };
/** Che cosa cambia nella scheda se di quella scorta ne restano n: il conto e, nello zaino, il numero scritto accanto al nome. */
export function neRestano(S, id, n) {
  const m = S.munizioni.find(x => x.id === id), q = Math.max(0, Math.round(+n) || 0), i = postoDi(S, m), munizioni = S.munizioni.map(x => x === m ? { ...x, n: q } : x);
  if (i < 0 || !q) return { munizioni };
  const prima = S.inv[i], dopo = conQuantita(quantita(prima).nome, q);
  return { munizioni, inv: S.inv.map((t, k) => k === i ? dopo : t), ...((S.attuned || []).includes(prima) ? { attuned: S.attuned.map(t => t === prima ? dopo : t) } : {}) };
}

/** I contatori da mostrare nella scheda: le scorte speciali e, con la regola spenta, le comuni. */
export function scorte(S, infinite) {
  const speciali = S.munizioni || [];
  const comuni = !infinite && (S.weapons || []).some(w => w.ammo && !w.mun);
  return comuni ? [...speciali, { id: COMUNI, nome: "Munizioni", n: S.ammo || 0 }] : speciali;
}

/** La scorta che l'arma w usa, con quante ne restano ({ id, nome, n }); null se non ha munizioni da contare. */
export function munizioneDi(S, w, infinite) {
  if (w.mun) return (S.munizioni || []).find(x => x.id === w.mun) || null;
  return w.ammo && !infinite ? { id: COMUNI, nome: "Munizioni", n: S.ammo || 0 } : null;
}

/** Un tiro con l'arma w consuma una munizione? Restituisce cosa cambiare nella scheda (cambia), quante ne restano
    e finite: true se non ce n'erano più; null se l'arma non usa munizioni da contare. */
export function usaMunizione(S, w, infinite) {
  const m = munizioneDi(S, w, infinite);
  if (!m) return null;
  if (m.n <= 0) return { id: m.id, nome: m.nome, restano: 0, finite: true, cambia: {} };
  const cambia = m.id === COMUNI ? { ammo: m.n - 1 } : neRestano(S, m.id, m.n - 1);
  return { id: m.id, nome: m.nome, restano: m.n - 1, cambia };
}

/** Corregge una scorta: il nome (non vuoto), quante sono. "comuni" sono le munizioni di sempre. La scheda di partenza non si tocca. */
export function cambiaScorta(S, id, { nome, n } = {}) {
  const quante = n == null ? null : Math.max(0, Math.round(+n) || 0);
  if (id === COMUNI) return quante == null ? S : { ...S, ammo: quante };
  const m = (S.munizioni || []).find(x => x.id === id); if (!m) return S;
  const nuovo = String(nome ?? "").replace(/\s+/g, " ").trim().slice(0, 40), i = postoDi(S, m);
  const N = !nuovo || nuovo === m.nome ? S : { ...(i < 0 ? S : rinominaOggetto(S, i, nuovo)), munizioni: S.munizioni.map(x => x === m ? { ...x, nome: nuovo } : x) };
  return { ...N, ...neRestano(N, id, quante == null ? m.n : quante) };
}
/** Smette di contarla: le armi che la usavano tornano alle munizioni comuni. Nello zaino resta scritto quante ne aveva; se erano finite, esce anche da lì. */
export function togliScorta(S, id) {
  const m = (S.munizioni || []).find(x => x.id === id), i = m ? postoDi(S, m) : -1, N = m ? { ...S, ...neRestano(S, id, m.n) } : S;
  return { ...N, munizioni: (S.munizioni || []).filter(x => x.id !== id), ...(i >= 0 && !m.n ? { inv: S.inv.filter((_, k) => k !== i) } : {}),
    weapons: (S.weapons || []).map(w => w.mun === id ? (({ mun, ...resto }) => ({ ...resto, ammo: true }))(w) : w) };
}

/** Una scorta speciale nuova (dal modulo di un'arma): la chiave nasce dal nome, senza doppioni; mai sotto zero. */
export function aggiungiScorta(S, nome, n) {
  const base = nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "munizioni";
  const prese = new Set((S.munizioni || []).map(m => m.id));
  let id = base, k = 2; while (prese.has(id)) id = `${base}-${k++}`;
  return { id, munizioni: [...(S.munizioni || []), { id, nome, n: Math.max(0, n || 0) }] };
}
