/* Salire di livello e completare il 1° livello: cosa cambia sulla scheda. Funzioni pure, provate da test/salita.test.js.
   La finestra del livello (scheda.js) raccoglie le scelte; qui si scrivono sulla scheda.

   st     cosa porta il livello: C.passo(S, classe, sottoclasse scelta) → { id, pfMedia, pfExtra, … }
   fatto  ciò che si è scelto: { asi?, stile?, cambio?: { togli, metti }, voci?: [{ id, valore }], sottoclasse? }
            asi: { abil: ["for", "cos"], step: 1 }  oppure  { feat: "robusto", scelta?: "sag", abilita?: ["Atletica"] } */
import { AB, ABL } from "./abilita.js";
import { mod, clone, sg } from "./base.js";
import { mettiAsi, pfTalenti } from "./aumenti.js";
import { attive } from "./scelte.js";
import { nudo } from "./origine.js";
export { pfTalenti };

/** La scheda «a livello zero»: il passo che parte da lì è quello del 1° livello. */
export const aZero = S => ({ ...S, level: 0, livelli: null });
/** Un personaggio appena creato ha ancora da fare le scelte del 1° livello (stile, nemico prescelto, sottoclasse…)? */
export function primoDaFare(C, S) {
  if (!S.daCompletare) return false;
  const st = C.passo(aZero(S), C.classeId);
  return !!st.stile || attive(st.scelte, {}).some(c => c.tipo !== "cambio-stile");
}

/** I PF massimi che porta il livello, prima di ogni scelta: per l'anteprima nella finestra. */
export const pfDelLivello = (S, st) => st.pfMedia + (st.pfExtra || 0) + mod(S.scores.cos) + pfTalenti(S);

/* stile, cambio di stile, scelte e sottoclasse: uguali per la salita e per il 1° livello da completare */
function conScelte(N, st, fatto, livello) {
  /* uno stile messo a mano prima del livello che lo dà diventa la scelta di quel livello: non si scrive due volte */
  if (fatto.stile && !N.styles.includes(fatto.stile)) N.styles = [...N.styles, fatto.stile];
  if (fatto.cambio && fatto.cambio.togli && fatto.cambio.metti) N.styles = N.styles.map(x => x === fatto.cambio.togli ? fatto.cambio.metti : x);
  N.scelte = [...(N.scelte || []), ...(fatto.voci || []).map(v => ({ livello, classe: st.id, id: v.id, valore: v.valore }))];
  if (fatto.sottoclasse) N.sottoclassi = { ...(N.sottoclassi || {}), [st.id]: fatto.sottoclasse };
}

/** I numeri da dire quando il livello è fatto: [[nome, "prima → dopo"]], solo quelli cambiati, anche in peggio (chi lascia lo stile
    Difesa perde un punto di CA). a e b: { maxhp, ca, P, perAzione, ini, vel: "9 m", scores, slot: [{ liv, max }], risorse?: [{ nome, max }] }, prima e dopo. */
export function numeriCambiati(a, b) {
  const v = [], metti = (nome, x, y) => { if (x !== y) v.push([nome, `${x} → ${y}`]); };
  metti("Punti ferita massimi", a.maxhp, b.maxhp); metti("Classe Armatura", a.ca, b.ca); metti("Bonus di competenza", sg(a.P), sg(b.P)); metti("Attacchi per azione", a.perAzione, b.perAzione);
  AB.forEach(k => metti(ABL[k], a.scores[k], b.scores[k]));
  metti("Iniziativa", sg(a.ini), sg(b.ini)); metti("Velocità", a.vel, b.vel);
  b.slot.forEach(x => metti(`Slot di ${x.liv}° livello`, (a.slot.find(y => y.liv === x.liv) || { max: 0 }).max, x.max));
  (b.risorse || []).forEach(x => { const y = (a.risorse || []).find(r => r.nome === x.nome); if (y) metti(x.nome, y.max, x.max); });
  return v;
}
/** Ciò che è arrivato con il livello, per nome: i privilegi, i talenti, ciò che si è scelto. Una domanda («Circolo druidico»,
    «Versatilità marziale») non si nomina: c'è già la sua risposta. gia: lo stile che c'era già, messo a mano prima del suo livello. */
export function cheArriva(st, { talenti = [], scelte = [], cambio = {}, gia = null } = {}) {
  const domande = new Set((st.scelte || []).filter(c => c.tipo === "sottoclasse").map(c => c.titolo)); if (scelte.some(t => /^Maestria in /.test(t))) domande.add("Maestria");
  const privilegi = st.novita.map(n => n[0]).filter(n => !/^(Aumento dei punteggi|Versatilità marziale)/.test(n) && !domande.has(n));
  return [...new Set([...privilegi, ...talenti, ...scelte.filter(x => x !== gia), ...(cambio.togli && cambio.metti ? [`${cambio.metti} al posto di ${cambio.togli}`] : [])])];
}
/** Gli stessi nomi con che cosa fanno: [{ nome, testo }]. fonti: elenchi di [nome, testo], dal più preciso (ciò che dà il livello, i talenti,
    la scheda com'è adesso): vale il primo che lo conosce. Di quello che nessuno racconta («Competenza in Furtività») resta il nome. */
export function conTesto(nomi, ...fonti) {
  const noti = new Map(); fonti.flat().forEach(([n, t]) => { const k = nudo(n); if (t && !noti.has(k)) noti.set(k, t); });
  return nomi.map(nome => ({ nome, testo: noti.get(nudo(nome)) || "" }));
}

/** Di un privilegio, quanto costa usarlo e che cosa fa: i testi cominciano con «Azione bonus:», «Reazione, quando…:». Chi vale sempre non ha costo. */
export function comeSiUsa(testo) {
  const m = /^((?:azione bonus|azione|reazione)\b[^:.;]*):\s+(.+?)(?:\.(?:\s|$)|$)/is.exec(testo || "");
  return m ? { costo: m[1], fa: m[2] } : { costo: "", fa: testo || "" };
}

/* «Al 2° livello da paladino», «All'8° livello da mago» */
const alLivello = st => `${[8, 11].includes(st.livello) ? "All'" : "Al "}${st.livello}° livello da ${st.nome.toLowerCase()}`;
/** Che cosa darà il livello dopo, detto in fondo alla finestra: [quando, i nomi]; null se non arriva niente. Chi prende una classe per una
    cosa sola (lo stile del paladino, che arriva al 2°) deve leggere quando ci arriva, invece di cercarla e non trovarla. Lo stile e la
    sottoclasse sono domande e non sempre stanno tra i privilegi: qui si nominano. Ciò che ritocca una scelta già fatta non si annuncia.
    st: C.passo della scheda com'è dopo il livello che si sta prendendo. */
export function annuncio(st) {
  const nomi = st.novita.map(n => n[0]).filter(n => !/^Versatilità |versatil[ei] \(Tasha\)$/.test(n)).map(n => /^Aumento dei punteggi/.test(n) ? "Aumento dei punteggi o talento" : n);
  const stile = st.stile && !nomi.some(n => n.startsWith("Stile di combattimento")) ? ["Stile di combattimento"] : [];
  const tutti = [...new Set([...stile, ...st.scelte.filter(c => c.tipo === "sottoclasse").map(c => c.titolo), ...nomi])];
  return tutti.length ? [alLivello(st), tutti.join(", ")] : null;
}

/** La scheda dopo il passaggio di livello. livelli: i livelli per classe dopo la salita (C.livelliDopo), null per chi ha
    una classe sola. → { stato: la scheda nuova (quella di partenza non si tocca), pf: i PF massimi guadagnati } */
export function sali(S, st, fatto = {}, livelli = null) {
  const N = clone(S), L = S.level + 1, cosPrima = mod(S.scores.cos), talentiPrima = pfTalenti(S);
  const prima = { level: S.level, maxhp: S.maxhp, scores: clone(S.scores), styles: clone(S.styles), asi: clone(S.asi || []),
    scelte: clone(S.scelte || []), livelli: clone(S.livelli || null), sottoclassi: clone(S.sottoclassi || null) };
  N.asi = N.asi || [];
  if (fatto.asi && (fatto.asi.feat || fatto.asi.abil)) N.asi.push(mettiAsi(N, fatto.asi, L));
  conScelte(N, st, fatto, L);
  if (livelli) N.livelli = livelli;
  /* PF: media del dado + Costituzione (+ ciò che danno razza e sottoclasse); se la Costituzione è salita conta anche per i
     livelli già fatti, e così un talento che dà PF a ogni livello */
  const cos = mod(N.scores.cos), talenti = pfTalenti(N);
  const pf = st.pfMedia + (st.pfExtra || 0) + cos + (cos - cosPrima) * S.level + talenti + (talenti - talentiPrima) * S.level;
  N.level = L; N.maxhp = S.maxhp + pf; N.hp = S.hp + pf; N.history = [...(S.history || []), prima].slice(-10);
  return { stato: N, pf };
}

/** Completare il 1° livello di un personaggio appena creato: entrano solo le scelte (stile, opzioni, sottoclasse) e i PF
    che la sottoclasse dà in più. Il livello non cambia e nello storico non resta niente.
    st: C.passo({ ...S, level: 0 }, classe, sottoclasse scelta); pfBase: il pfExtra dello stesso passo senza sottoclasse
    (quello della razza, già contato quando il personaggio è nato). */
export function completaPrimo(S, st, fatto = {}, pfBase = 0) {
  const N = clone(S), pf = Math.max(0, (st.pfExtra || 0) - pfBase);
  conScelte(N, st, fatto, 1);
  N.maxhp = S.maxhp + pf; N.hp = S.hp + pf;
  /* false e non tolto: una chiave che manca tornerebbe al valore di partenza del personaggio (vero) */
  N.daCompletare = false;
  return { stato: N, pf };
}
