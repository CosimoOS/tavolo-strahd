/* Creare un personaggio: la razza e il background (razze.js, background.js), i punteggi, e la scheda che ne nasce.
   Funzioni pure, provate da test/creazione.test.js. I testi sono riassunti brevi, da correggere a mano dalla scheda se serve.
   La scheda che nasce è fatta di soli dati (niente codice): il master la salva nel gruppo (js/regole/gruppo.js)
   e l'app la unisce alla sua classe come fa con quelle scritte nel codice. */
import { AB, SK, mod, aggiungiOggetto, quantita } from "./base.js";
import { voceArma } from "./armi.js";
import { espandi } from "./equipaggiamento.js";
import { caCalcolata, chiave, riconosci } from "./armature.js";
import { cambiaAsi, prontoAsi, statoAsi, voceAsi } from "./aumenti.js";
import { ALTRE, RAZZE as DEL_MANUALE, UN_ALTRA } from "./razze.js";
import { BACKGROUND } from "./background.js";

export { BACKGROUND };
/** Tutte le razze: prima quelle del Manuale del Giocatore, poi quelle di altri manuali (hanno la fonte), in fondo «un'altra». */
export const RAZZE = [...DEL_MANUALE, ...ALTRE, UN_ALTRA];

const NOMI_ABILITA = SK.map(s => s[0]);
/* ciò che aggiunge la variante scelta (il drago del dragonide, l'abilità in più della stirpe personalizzata) */
function conVariante(r, id) {
  const v = ((r && r.varianti) || []).find(x => x.id === id); if (!v) return r;
  const insieme = k => [...(r[k] || []), ...(v[k] || [])], numero = k => (r[k] || 0) + (v[k] || 0);
  return { ...r, scelta: v.id, res: insieme("res"), kv: insieme("kv"), privilegi: [...r.privilegi, ...(v.privilegio ? [v.privilegio] : [])],
    liberi: numero("liberi"), liberiDue: numero("liberiDue"), abilitaLibere: numero("abilitaLibere") };
}
/** La razza scelta: una dell'elenco per nome-chiave, oppure «un'altra» con nome, bonus e velocità scritti a mano. variante: la sua, se ne ha. */
export function razzaDi(v, variante = "") {
  if (v && typeof v === "object") { const base = RAZZE.find(r => r.id === (v.id || "altra")) || RAZZE.at(-1); return conVariante({ ...base, ...v, nome: String(v.nome || "").trim() || (base.altra ? "Altra razza" : base.nome) }, variante); }
  return conVariante(RAZZE.find(r => r.id === v) || null, variante);
}
const buone = (v, r, via = []) => unici(v || []).filter(k => AB.includes(k) && !(k in r.bonus) && !via.includes(k));
/** I punti che la razza dà a ogni caratteristica: quelli fissi, i +2 e i +1 a scelta (s.liberiDue, s.liberi). */
export function bonusRazza(s) {
  const r = razzaDi(s.razza, s.variante) || { bonus: {} }, due = buone(s.liberiDue, r).slice(0, r.liberiDue || 0), uno = buone(s.liberi, r, due).slice(0, r.liberi || 0);
  return Object.fromEntries(AB.map(k => [k, (r.bonus[k] || 0) + (due.includes(k) ? 2 : uno.includes(k) ? 1 : 0)]));
}
/** Il background scelto: uno dell'elenco, oppure «un altro» con nome e abilità scritti a mano. */
export function backgroundDi(v) {
  if (v && typeof v === "object") { const base = BACKGROUND.find(b => b.id === (v.id || "altro")) || BACKGROUND.at(-1); return { ...base, ...v, nome: String(v.nome || "").trim() || (base.altro ? "Altro background" : base.nome) }; }
  return BACKGROUND.find(b => b.id === v) || null;
}

/* ---------- punteggi ---------- */
export const SERIE = [15, 14, 13, 12, 10, 8], PUNTI = 27;
const COSTO = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
/** Quanti dei 27 punti costano quei punteggi (da 8 a 15); null se uno è fuori dai limiti. */
export function costoPunti(p) {
  let t = 0;
  for (const k of AB) { const c = COSTO[p[k]]; if (c == null) return null; t += c; }
  return t;
}
/** I punteggi rispettano il metodo scelto? "serie": i sei numeri fissi · "punti": entro i 27 · "mano": da 3 a 18. */
export function punteggiValidi(metodo, p) {
  const v = AB.map(k => p[k]);
  if (v.some(n => !Number.isInteger(n))) return false;
  if (metodo === "serie") return [...v].sort((a, b) => b - a).join() === SERIE.join();
  if (metodo === "punti") { const c = costoPunti(p); return c != null && c <= PUNTI; }
  return v.every(n => n >= 3 && n <= 18);
}

const unici = v => [...new Set(v)];
/* dopo le due caratteristiche che contano per la classe, i numeri vanno prima a ciò che tiene in vita */
const ORDINE = ["cos", "des", "sag", "int", "car", "for"];
/** La serie fissa già distribuita: il 15 e il 14 alle caratteristiche che contano per la classe, il resto a scalare. */
export function serieIniziale(principali = []) {
  const ordine = unici([...principali.filter(k => AB.includes(k)), ...ORDINE]), p = {};
  AB.forEach(k => { p[k] = SERIE[ordine.indexOf(k)]; });
  return p;
}
/** Cambia un punteggio rispettando il metodo: con la serie fissa i due numeri si scambiano, con i 27 punti si resta nei limiti.
    Se il cambio non si può fare restituisce gli stessi punteggi di prima. */
export function conPunteggio(metodo, p, k, v) {
  if (!AB.includes(k) || !Number.isInteger(v) || p[k] === v) return p;
  if (metodo === "serie") {
    const altro = AB.find(x => p[x] === v);
    return altro ? { ...p, [k]: v, [altro]: p[k] } : p;
  }
  const n = { ...p, [k]: v };
  return punteggiValidi(metodo, n) ? n : p;
}
/** I punteggi da cui partire quando si cambia metodo: quelli di prima se valgono ancora, altrimenti quelli di partenza del metodo. */
export function conMetodo(metodo, p, principali = []) {
  if (p && punteggiValidi(metodo, p)) return p;
  if (metodo === "serie") return serieIniziale(principali);
  return Object.fromEntries(AB.map(k => [k, metodo === "punti" ? 8 : 10]));
}

/* ---------- abilità ---------- */
/** Le abilità che arrivano senza sceglierle tra quelle della classe: dal background e dalla razza. */
export function abilitaFisse(s) {
  const r = razzaDi(s.razza, s.variante) || {}, b = backgroundDi(s.background) || {};
  return unici([...(b.abilita || []), ...(r.abilita || []), ...(r.abilitaLibere ? s.abilitaRazza || [] : [])]).filter(n => NOMI_ABILITA.includes(n));
}

/** Cosa manca o non torna prima di creare: un elenco di frasi, vuoto se è tutto a posto. */
export function problemi(s, CLASSI) {
  const out = [], cl = CLASSI[s.classe], r = razzaDi(s.razza, s.variante), b = backgroundDi(s.background);
  if (!String(s.nome || "").trim()) out.push("Manca il nome.");
  if (!r) out.push("Scegli una razza.");
  if (r && r.varianti && !r.varianti.some(v => v.id === s.variante)) out.push(`Razza: ${(r.titoloVarianti || "manca una scelta").toLowerCase()}`);
  if (!cl || !cl.creazione) out.push("Scegli una classe.");
  if (!b) out.push("Scegli un background.");
  const p = s.punteggi || {};
  if (!AB.every(k => Number.isInteger(p[k]) && p[k] >= 3 && p[k] <= 18)) out.push("Punteggi: ogni caratteristica va da 3 a 18.");
  if (r) {
    const due = buone(s.liberiDue, r), uno = buone(s.liberi, r, due), a = n => n === 1 ? "una caratteristica" : `${n} caratteristiche`;
    if (due.length !== (r.liberiDue || 0)) out.push(`Punteggi: scegli ${a(r.liberiDue)} a cui dare +2.`);
    if (uno.length !== (r.liberi || 0)) out.push(`Punteggi: scegli ${a(r.liberi)} a cui dare +1.`);
  }
  const giuste = (v, tra) => unici(v || []).filter(n => (tra || NOMI_ABILITA).includes(n)).length;
  if (r && r.abilitaLibere && giuste(s.abilitaRazza, r.abilitaTra) !== r.abilitaLibere) out.push(`Abilità: la razza ne dà ${r.abilitaLibere} a scelta.`);
  if (b && b.abilitaLibere && giuste(b.abilita, b.abilitaTra) !== b.abilitaLibere) out.push(`Abilità: il background ne dà ${b.abilitaLibere} a scelta.`);
  if (r && r.talento && !prontoAsi({ ...statoAsi(), ...s.talento, mode: "feat" })) out.push("Talento: la razza ne dà uno, scegli quale.");
  if (cl && cl.creazione) {
    const { quante, tra } = cl.creazione.abilita, scelte = unici(s.abilita || []), fisse = abilitaFisse(s);
    if (scelte.length !== quante || scelte.some(n => !tra.includes(n))) out.push(`Abilità: scegline ${quante} tra quelle della classe.`);
    const doppie = scelte.filter(n => fisse.includes(n));
    if (doppie.length) out.push(`Abilità: ${doppie.join(", ")} c'è già (background o razza): scegline un'altra.`);
  }
  return out;
}

/* ---------- la scheda ---------- */
/* righe con lo stesso titolo (le lingue della razza e del background) diventano una riga sola */
function unisciRighe(righe) {
  const out = [];
  righe.forEach(([a, b]) => { const r = out.find(x => x[0] === a); if (r) r[1] += `; ${b}`; else out.push([a, b]); });
  return out;
}

/** La scheda di un personaggio nuovo al 1° livello, dalle scelte fatte.
    s = { id, nome, stemma, femminile, razza, variante, liberi, liberiDue, abilitaRazza, talento, classe, punteggi, background, abilita, equip, finoAl }
    finoAl: il livello a cui parte davvero. La scheda nasce al 1° e può salire da sola fin lì, scegliendo a ogni livello. */
export function creaPersonaggio(s, CLASSI) {
  const cl = CLASSI[s.classe], r = razzaDi(s.razza, s.variante), b = backgroundDi(s.background);
  const piu = bonusRazza(s), scores = Object.fromEntries(AB.map(k => [k, (s.punteggi[k] || 10) + piu[k]]));
  const pfPL = r.pfPerLivello || 0, maxhp = Math.max(1, cl.dadoVita + mod(scores.cos) + pfPL);
  /* equipaggiamento: gli attacchi dalle armi, lo zaino con armi, dotazione aperta e oggetti del background */
  const equip = s.equip || cl.creazione.equip;
  const portate = (equip.armi || []).map(n => voceArma(n, "")).filter(Boolean);
  const weapons = [...portate, ...(r.armi || []).map(a => ({ magic: 0, ...a, dice: a.dice.slice() }))].map((w, i) => ({ ...w, id: "w" + (i + 1) }));   // le armi naturali non stanno nello zaino
  let inv = [];
  [...portate.map(w => w.n), ...espandi(equip.oggetti), ...(b.oggetti || [])].forEach(o => { inv = aggiungiOggetto(inv, o); });
  const nelloZaino = new Set(inv.map(chiave));
  const indossati = unici((equip.indossa || []).map(chiave)).filter(k => nelloZaino.has(k) && riconosci(k));
  const scorta = inv.map(quantita).find(q => /frecc|quadrell|proiettil|aghi/i.test(q.nome));
  const skills = unici([...(s.abilita || []), ...abilitaFisse(s)]).filter(n => NOMI_ABILITA.includes(n));
  const vel = Number.isFinite(+r.vel) && +r.vel > 0 ? +r.vel : 9;
  const P = {
    id: s.id, name: String(s.nome).trim().slice(0, 30), classe: s.classe, stemma: s.stemma || "", femminile: !!s.femminile,
    tags: [r.nome, b.nome], skills,
    kv: unisciRighe([...cl.creazione.competenze, ...r.kv, ...(b.kv || [])]),
    privilegi: [...r.privilegi, ...(b.privilegi || [])],
    ...(r.caSenza ? { caSenza: { ...r.caSenza } } : {}),
    ...(pfPL ? { pfPerLivello: pfPL } : {}),
    ...(+s.finoAl > 1 ? { finoAl: Math.min(20, Math.floor(+s.finoAl)) } : {}),
    ...(r.risorse ? { risorse: r.risorse.map(x => ({ ...x })) } : {}),
    def: {
      level: 1, maxhp, hp: maxhp, ca: 10, speed: `${String(vel).replace(".", ",")} m`, scores,
      styles: [], asi: [], history: [], scelte: [], weapons, indossati,
      temp: 0, re: 0, ai: 0, dv: 0, ind: 0, insp: 0, ammo: weapons.some(w => w.ammo) ? (scorta ? scorta.n : 20) : 0, deathS: 0, deathF: 0, exh: 0, conds: [],
      coins: { mr: 0, ma: 0, me: 0, mo: 0, mp: 0, ...(b.monete || {}) }, res: unici(r.res || []), attuned: [], inv, notes: "",
      /* le scelte di classe del 1° livello (stile, sottoclasse, maestria…) si fanno alla prima apertura della scheda */
      daCompletare: true,
    },
  };
  /* il talento che dà la razza: come uno preso a mano, così i punteggi, i PF e la CA lo contano già */
  if (r.talento && s.talento) P.def = cambiaAsi(P.def, null, voceAsi({ ...statoAsi(), ...s.talento, mode: "feat" }));
  P.def.ca = caCalcolata({ indossati, des: mod(P.def.scores.des), stili: [], senza: r.caSenza ? senzaArmatura(r.caSenza) : null }).ca;
  return P;
}
const senzaArmatura = c => ({ nome: c.nome, base: c.base, des: c.des, bonus: 0, scudo: true });
