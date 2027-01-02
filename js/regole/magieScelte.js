/* Gli incantesimi che un personaggio si mette sulla scheda: contarli, metterli, toglierli, cercarli, scriverne di propri.
   Il numero previsto dalla classe avvisa ma non blocca: un oggetto, un talento o il master possono darne di più.
   Quelli scritti a mano stanno in S.incantesimiMiei. Uno segnato `extra` non viene da una classe (un oggetto, un dono): ha
   un elenco suo, e se ha usi contati li spende in S[i.k] come una risorsa.
   Funzioni pure, provate da test/magie-scelte.test.js. */
import { conMano } from "./aMano.js";
import { incantesimiOggetti } from "./oggetti.js";

const semplice = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const pulito = t => String(t || "").replace(/\s+/g, " ").trim();

/** Quanti ne ha e quanti ne prevede la classe. */
export const conto = (n, limite) => ({ n, limite, mancano: Math.max(0, limite - n), inPiu: Math.max(0, n - limite), testo: `${n} di ${limite}` });

/** La scheda con quell'incantesimo in più (o in meno) nell'elenco `chiave`. La scheda di partenza non si tocca. */
export const metti = (S, chiave, nome) => (S[chiave] || []).includes(nome) ? S : { ...S, [chiave]: [...(S[chiave] || []), nome] };
export const togli = (S, chiave, nome) => ({ ...S, [chiave]: (S[chiave] || []).filter(n => n !== nome) });

/** Cerca nel nome e nel testo, senza badare a maiuscole e accenti; prima chi ha la parola nel nome. */
export function cercaIncantesimi(lista, parola) {
  const p = semplice(pulito(parola)); if (!p) return lista;
  const nel = lista.filter(i => semplice(i.n).includes(p) || semplice(i.en || "").includes(p));
  return [...nel, ...lista.filter(i => !nel.includes(i) && semplice(i.t).includes(p))];
}

/** Un incantesimo scritto a mano (di un altro manuale, inventato dal master…): { n, liv, t, conc, rituale, tempo }.
    tempo: quando si lancia, se non è un'azione ("Azione bonus", "Reazione", "1 minuto"…).
    Se c'è già uno tuo con quel nome, lo aggiorna. */
export function mio(S, dati = {}) {
  const v = voce(dati); if (!v.n) return S;
  return { ...S, incantesimiMiei: [...miei(S).filter(i => i.extra || i.n !== v.n), v] };
}
const miei = S => S.incantesimiMiei || [];
const voce = ({ n, liv, t, conc, rituale, tempo }) => ({ n: pulito(n).slice(0, 60), liv: Math.max(0, Math.min(9, Math.trunc(+liv) || 0)), t: pulito(t).slice(0, 1200), ...(conc ? { conc: true } : {}), ...(rituale ? { rituale: true } : {}),
  ...(tempo && tempo !== "Azione" ? { tempo } : {}) });
/* gli elenchi di nomi scelti che stanno sulla scheda, passati uno per uno */
const ELENCHI = /^(preparati|conosciuti|trucchetti)(_|$)/;
function neiScelti(S, fn) {
  const N = { ...S };
  for (const k of Object.keys(N)) if (ELENCHI.test(k) && Array.isArray(N[k])) N[k] = fn(N[k]);
  return N;
}
/** Lo cancella dai tuoi e da ovunque fosse scelto. */
export const togliMio = (S, nome) => neiScelti(riportaIncantesimo(S, nome), v => v.filter(n => n !== nome));
/** Toglie la tua versione: uno dell'elenco torna com'era scritto lì, e resta dove l'avevi scelto. */
export const riportaIncantesimo = (S, nome) => ({ ...S, incantesimiMiei: miei(S).filter(i => i.extra || i.n !== nome) });

/** Gli incantesimi che non vengono da una classe: quelli scritti a mano (un talento, un dono del master) e quelli degli oggetti che si
    portano (ogg: la chiave dell'oggetto, di: il suo nome). [{ n, liv, t, extra, k?, max?, riposo?, costo?, … }] */
export const altriIncantesimi = S => [...miei(S || {}).filter(i => i.extra), ...incantesimiOggetti(S || {})];

/** Scrive un incantesimo a mano. prima: quello che si sta cambiando (come lo dà C.magie, con fisso: true se è sempre pronto), null se è nuovo;
    dati: { n, liv, t, conc, rituale, tempo } e, per quelli fuori dalle classi, { extra: true, max, riposo, cd, colpire };
    chiave: l'elenco della classe in cui sta («preparati_druido»). Cambiandogli nome prende il posto di quello di prima. null senza un nome. */
export function riscrivi(S, prima, dati, chiave) {
  const v = voce(dati); if (!v.n) return null;
  if (dati.extra) return conExtra(S, prima && prima.extra ? prima : null, v, dati);
  let N = mio(S, dati);
  if (!prima) return chiave ? metti(N, chiave, v.n) : N;
  if (prima.n === v.n) return N;
  if (prima.fisso) return metti(conMano(N, "inc", prima.n, { via: true }), chiave, v.n);
  if (prima.mio) N = riportaIncantesimo(N, prima.n);
  return neiScelti(N, e => e.includes(prima.n) ? e.map(n => n === prima.n ? v.n : n).filter((n, i, a) => a.indexOf(n) === i) : e);
}
const numero = (x, min, max) => { const n = parseInt(x, 10); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : null; };
function conExtra(S, prima, v, dati) {
  const max = numero(dati.max, 0, 50), cd = numero(dati.cd, 1, 40), colpire = numero(dati.colpire, -10, 30), altri = miei(S);
  let k = prima && prima.k;
  if (max && !k) { let i = 1; while (altri.some(x => x.k === "inc" + i)) i++; k = "inc" + i; }
  const nuovo = { ...v, extra: true, ...(max ? { k, max, riposo: ["breve", "lungo", ""].includes(dati.riposo) ? dati.riposo : "lungo" } : {}), ...(cd != null ? { cd } : {}), ...(colpire != null ? { colpire } : {}) };
  const posto = prima ? altri.findIndex(x => x.extra && (prima.k ? x.k === prima.k : x.n === prima.n)) : -1;
  return { ...S, ...(max ? { [k]: prima && prima.k ? Math.min(max, S[k] || 0) : 0 } : {}), incantesimiMiei: posto < 0 ? [...altri, nuovo] : altri.map((x, i) => i === posto ? nuovo : x) };
}
/** Lo toglie dalla scheda: uno sempre pronto si nasconde, uno scelto esce dagli elenchi (la tua versione resta da ripescare), uno fuori dalle classi sparisce. */
export function togliIncantesimo(S, i) {
  if (i.extra) return { ...S, incantesimiMiei: miei(S).filter(x => !(x.extra && (i.k ? x.k === i.k : x.n === i.n))), ...(i.k ? { [i.k]: 0 } : {}) };
  return i.fisso ? conMano(S, "inc", i.n, { via: true }) : neiScelti(S, v => v.filter(n => n !== i.n));
}

/** Che cosa resta da scegliere, classe per classe: [{ classe, nome, parte: "trucchetti" | "incantesimi", mancano }].
    magie: C.magie(…), una voce per ogni classe che lancia incantesimi. */
export const daScegliere = magie => magie.flatMap(m => [
  m.trucchetti && { classe: m.id, nome: m.nome, parte: "trucchetti", mancano: conto(m.trucchetti.scelti.length, m.trucchetti.limite).mancano },
  { classe: m.id, nome: m.nome, parte: "incantesimi", mancano: conto(m.scelti.length, m.limite).mancano },
]).filter(x => x && x.mancano > 0);

/** Come si dice in una riga: "1 trucchetto e 3 incantesimi". */
export function fraseMancanti(voci) {
  const quanti = parte => voci.filter(v => v.parte === parte).reduce((n, v) => n + v.mancano, 0), t = quanti("trucchetti"), i = quanti("incantesimi");
  return [t && `${t} ${t === 1 ? "trucchetto" : "trucchetti"}`, i && `${i} ${i === 1 ? "incantesimo" : "incantesimi"}`].filter(Boolean).join(" e ");
}

/** Lo stato delle scelte di una classe, a parole: «3 da scegliere», «4 su 4 scelti». conti: quelli di tabellaMagie. */
export function residuo(conti) {
  const mancano = conti.filter(c => c.mancano), i = conti.find(c => c.parte === "incantesimi");
  return !mancano.length ? `${i.n} su ${i.limite} scelti` : `${mancano.length === 1 && mancano[0] === i ? i.mancano : fraseMancanti(mancano)} da scegliere`;
}
/** Il pulsante che porta a sceglierli. voci: quelle di daScegliere, mai vuote. */
export function invitoMagie(voci) {
  const quanti = parte => voci.filter(v => v.parte === parte).reduce((n, v) => n + v.mancano, 0), t = quanti("trucchetti"), i = quanti("incantesimi");
  return t && i ? "Scegli trucchetti e incantesimi" : t ? t === 1 ? "Scegli il trucchetto" : `Scegli i ${t} trucchetti` : i === 1 ? "Scegli l'incantesimo" : `Scegli i ${i} incantesimi`;
}
