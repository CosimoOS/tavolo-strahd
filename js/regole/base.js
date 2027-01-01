/* Regole di base della 5e: funzioni pure, cioè ricevono dati e restituiscono numeri.
   Non toccano lo schermo né l'archivio, così si possono provare con i test (cartella test/). */

import { AB, ABN, ABL, SK } from "./abilita.js";
import { talento } from "./talenti.js";
import { conModifiche } from "./modifiche.js";
import { bonusStile, senzArmi } from "./stili.js";
import { portati } from "./armature.js";
import { difesaDi } from "./oggetti.js";
import { nomiDiAdesso } from "./nomiVecchi.js";
export { AB, ABN, ABL, SK };
export { STYLES } from "./stili.js";

export const CONDS = ["Accecato", "Affascinato", "Afferrato", "Assordato", "Avvelenato", "Incapacitato", "Invisibile",
  "Paralizzato", "Pietrificato", "Prono", "Spaventato", "Stordito", "Trattenuto"];

export const COINS = [["mo", "Oro", [-10, -1, 1, 10]], ["ma", "Argento", [-1, 1]], ["mr", "Rame", [-1, 1]],
  ["me", "Electrum", [-1, 1]], ["mp", "Platino", [-1, 1]]];

/** Modificatore di una caratteristica: 10-11 → 0, 14 → +2, 20 → +5. */
export const mod = sc => Math.floor((sc - 10) / 2);
/** Bonus di competenza per livello: +2 ai livelli 1-4, +3 ai 5-8, e così via. */
export const prof = l => 2 + Math.floor((l - 1) / 4);
/** Numero con segno: 3 → "+3", -1 → "−1" (il meno vero, largo come il più: in colonna i numeri restano allineati). */
export const sg = n => (n >= 0 ? "+" : "−") + Math.abs(n);
export const clone = o => JSON.parse(JSON.stringify(o));

/** Di che cosa sono fatti i danni di un attacco: [{ n, f, mod, t }]. Un danno che non si tira (il colpo senz'armi, o nessun dado) è una
    parte con n a zero e il numero già sommato in mod. Chi non fa danni non ha parti. */
export function danniDi(a) {
  const t = (a.t || "").toLowerCase(), fisso = (a.dice[0] || 0) + a.mod;
  const suo = a.dice[0] && a.dice[1] > 1 ? [{ n: a.dice[0], f: a.dice[1], mod: a.mod, t }] : fisso > 0 ? [{ n: 0, f: 1, mod: fisso, t }] : [];
  return [...suo, ...(a.altri || []).map(x => ({ n: x.n, f: x.f, mod: 0, t: String(x.t || "").toLowerCase() }))];
}
/** Una parte dei danni, scritta: «1d8+5», «2d6», o il solo numero se non si tira. */
export const dado = p => p.n ? `${p.n}d${p.f}${p.mod ? sg(p.mod) : ""}` : String(p.mod);
/** Danno medio di un attacco: serve solo per ordinare la lista. 1d8+5 → 9,5. I dadi in più di un altro tipo contano anche loro. */
export const dannoMedio = a => danniDi(a).reduce((t, p) => t + p.n * (p.f + 1) / 2 + p.mod, 0);

/* i metri di velocità che dà una classe (barbaro, monaco…) valgono solo con addosso ciò che permette: senza "pesante" (niente
   armatura pesante) o senza "armatura" (né armatura né scudo). Chi ha la CA scritta a mano non ha detto che cosa porta: valgono */
const liberoDi = (S, senza) => {
  if (!senza || !Array.isArray(S.indossati)) return true;
  const su = portati(S).filter(k => S.indossati.includes(k)).map(k => difesaDi(S, k)).filter(p => p && !p.veste);
  return senza === "pesante" ? !su.some(p => p.tipo === "armatura" && p.des === "no") : !su.length;
};
const somma = p => Math.round(p.reduce((t, x) => t + x[1], 0) * 10) / 10;

/**
 * Tutti i valori derivati di una scheda, e per ognuno da dove viene.
 * C = regole del personaggio (js/personaggi/…), S = stato salvato (PF, punteggi, armi…).
 * X.da["ts:sag"], X.da["ab:Furtività"], X.da.ini, X.da.ca… = [[nome, quanto]]: la somma è il numero (test/numeri.test.js lo controlla).
 * S.mano.ts e S.mano.ab: le competenze messe o tolte a mano sopra quelle che la scheda sa da sola (regole/aMano.js).
 */
export function calcola(C, S) {
  if (C.vediStato) C.vediStato(S);                     // le regole dei multiclasse leggono i livelli di ogni classe
  const L = S.level, daChi = c => C.daChi ? C.daChi(c, L) : "Dalla classe", M = {}, mano = S.mano || {}, manoTs = mano.ts || {}, manoAb = mano.ab || {};
  /* effetti dei talenti presi: competenze nei tiri salvezza e nelle abilità, iniziativa, Percezione passiva, velocità */
  const tal = (S.asi || []).filter(a => a.feat).map(a => ({ a, t: talento(a.feat) })).filter(x => x.t);
  const tsExtra = tal.filter(x => x.t.effetti && x.t.effetti.ts && x.a.scelta).map(x => x.a.scelta);
  const abExtra = tal.flatMap(x => x.a.abilita || []);
  const daTalenti = k => tal.map(x => [x.t.nome, (x.t.effetti || {})[k] || 0]);
  /* gli effetti in corso (bonus temporanei, valori messi a mano) si applicano sopra i numeri veri della scheda */
  const passo = (C.velocita ? C.velocita(L, S) : []).filter(v => liberoDi(S, v.senza)).map(v => [v.nome, v.metri]);
  const resTal = tal.flatMap(x => (x.t.effetti || {}).res || []), pelle = tal.map(x => (x.t.effetti || {}).caSenza).filter(Boolean);
  const caPiu = (C.caInPiu ? C.caInPiu(L) : []).filter(v => v.con !== "pesante" || !liberoDi(S, "pesante")).map(v => [v.nome, v.n]);
  const E = conModifiche(S, C.caBonus ? C.caBonus(L) : 0, [...[].concat((C.caSenza && C.caSenza(L)) || []), ...pelle], [...(C.resistenze ? C.resistenze(L, S) : []), ...resTal], [...daTalenti("vel"), ...passo], caPiu);
  const da = E.da;
  /* un numero fatto di pezzi: quelli a zero si buttano, quelli degli effetti si aggiungono in fondo */
  const conto = (chiave, pezzi) => { const p = pezzi.filter(x => x[1]); da[chiave] = [...p, ...E.pezzi(chiave, somma(p))]; return somma(da[chiave]); };
  const P = conto("comp", [[`Livello ${L}`, prof(L)]]);
  AB.forEach(k => M[k] = mod(E.scores[k]));
  const half = Math.ceil(P / 2), ath = C.athlete(L);
  /* maestria: competenza doppia; factotum: metà competenza (per difetto) alle prove senza competenza, iniziativa compresa */
  const maestrie = C.maestrie ? C.maestrie(S) : [], fact = C.factotum && C.factotum(L) ? Math.floor(P / 2) : 0;
  const tsClasse = C.tsExtra ? C.tsExtra(L) : [], tsComp = {}, saves = {};
  const aura = C.saveBonus ? C.saveBonus(L, M) : 0;   // es. Aura di protezione del paladino
  AB.forEach(k => {
    tsComp[k] = manoTs[k] ?? (C.saves.includes(k) || tsExtra.includes(k) || tsClasse.includes(k));
    saves[k] = conto("ts:" + k, [[ABL[k], M[k]], ["Competenza", tsComp[k] ? P : 0], [C.nomeBonusTs ? C.nomeBonusTs() : "Aura di protezione", aura], ...E.pezzi("ts")]);
  });
  const prove = C.bonusProve ? C.bonusProve(L, M) : {}, tutte = E.pezzi("prove");   // es. il Viandante Fatato: la Saggezza a tutte le prove di Carisma; una pietra fortunata: a tutte
  const perAbilita = C.abilitaPiu ? C.abilitaPiu(L, M) : [];   // es. il Samurai: la Saggezza a Persuasione
  const skills = SK.map(([n, a]) => {
    const sua = C.skills.includes(n) || abExtra.includes(n), auto = sua ? (maestrie.includes(n) ? 2 : 1) : (ath && ["for", "des", "cos"].includes(a)) || fact ? 0.5 : 0;
    const grado = manoAb[n] ?? auto, fisico = ath && ["for", "des", "cos"].includes(a);
    const comp = grado === 2 ? ["Competenza doppia", 2 * P] : grado === 1 ? ["Competenza", P] : grado === 0 ? ["", 0] : fisico ? ["Atleta straordinario", half] : ["Metà competenza", Math.floor(P / 2)];
    return { n, a, p: grado >= 1, m: grado === 2, grado, auto, v: conto("ab:" + n, [[ABL[a], M[a]], comp, [daChi("prove"), prove[a] || 0], ...perAbilita.filter(x => x[0] === n).map(x => [x[1], x[2]]), ...tutte]) };
  });
  const ini = conto("ini", [["Destrezza", M.des], ath ? ["Atleta straordinario", half] : ["Metà competenza", fact], [daChi("prove"), (prove.des || 0) + (C.bonusIni ? C.bonusIni(L, P, M) : 0)], ...daTalenti("ini"), ...tutte]);
  /* prove passive: 10 più il bonus dell'abilità. Il +5 di Osservatore vale per Percezione e Indagare */
  const passiva = (n, extra = []) => [["Base", 10], ...da["ab:" + n], ...extra];
  const pp = conto("pp", passiva("Percezione", daTalenti("pp")));
  const passive = { percezione: pp, indagare: somma(passiva("Indagare", daTalenti("pp"))), intuizione: somma(passiva("Intuizione")) };
  /* colpo senz'armi: il dado delle arti marziali, e la migliore tra Forza e Destrezza; o l'1d6 di chi ha quello stile */
  const marziale = C.senzArmi ? C.senzArmi(L) : null, pugile = (S.styles || []).includes("Combattere senz'armi");
  const pugno = a0 => {
    if (!senzArmi(a0) || (!marziale && !pugile)) return a0;
    const a = marziale ? { ...a0, dice: marziale.dadi.slice(), ab: marziale.ab || a0.ab, note: "arti marziali" } : { ...a0 };
    return pugile && a.dice[0] * a.dice[1] < 6 ? { ...a, dice: [1, 6] } : a;
  };
  /* le armi della scheda e quelle che dà la sottoclasse; chi se ne era già scritta una con lo stesso nome tiene la sua, e una
     che non si vuole vedere si nasconde (S.mano.atk) */
  const nomeArma = a => (a.n || "").trim().toLowerCase(), via = mano.atk || {};
  const proprie = (C.armiProprie ? C.armiProprie(L, S) : []).filter(a => !(via[a.n] || {}).via && !S.weapons.some(w => nomeArma(w) === nomeArma(a)));
  const leArmi = [...S.weapons, ...proprie.map(a => ({ ...a, propria: true }))].map(a0 => {
    const a = pugno(a0), sua = a.ab === "fin" ? (M.des > M.for ? "des" : "for") : a.ab,
      /* una classe può usare un'altra caratteristica, se conviene (l'Intelligenza del Fabbro da battaglia con le armi magiche) */
      car = (C.carArma ? C.carArma(a, L, S) : []).reduce((m, k) => M[k] > (M[m] || 0) ? k : m, sua), m = M[car] || 0, g = +a.magic || 0, stile = bonusStile(S.styles, a);
    const daStile = dove => stile.da.filter(([n]) => dove === "colpire" ? n === "Tiro" : n !== "Tiro");
    const pieni = p => p.filter(x => x[1]);
    const colpire = pieni([[ABL[car], m], ["Competenza", a.comp === false ? 0 : P], ["Arma magica", g], [daChi("ruolo"), C.roleHit || 0], ["Scritto sull'arma", +a.adjHit || 0], ...daStile("colpire"), ...E.pezzi("colpire")]);
    const danni = pieni([[ABL[car], m], ["Arma magica", g], ["Scritto sull'arma", +a.adjDmg || 0], ...(C.danniArma ? C.danniArma(a, L, M, S) : []), ...daStile("danni"), ...E.pezzi("danni")]);
    const mod = somma(danni), parti = danniDi({ ...a, mod }), altri = a.altri || [];
    return { ...a, d: [!parti.length ? "Nessun danno" : parti.length > altri.length ? a.t : "", ...altri.map(x => `+${x.n}d${x.f} ${String(x.t || "").toLowerCase()}`), a.note].filter(Boolean).join(" · "), hit: somma(colpire), mod, da: { colpire, danni } };
  });
  /* un'arma riposta (l'interruttore spento nell'inventario) non è tra gli attacchi, ma i suoi numeri si leggono lo stesso */
  const atk = leArmi.filter(a => !a.riposta), riposte = leArmi.filter(a => a.riposta);
  /* quanti attacchi per azione, e da che numero il d20 è critico */
  const perAzione = Math.max(1, conto("attacchi", [[daChi("attacchi"), C.attacks ? C.attacks(L) : 1]]));
  const critMin = Math.max(2, Math.min(20, conto("critico", [[daChi("critico"), C.critMin ? C.critMin(L) : 20]])));
  return { L, P, M, saves, tsComp, skills, ini, pp, passive, atk, riposte, perAzione, critMin, ca: E.ca, vel: E.vel, res: E.res, scores: E.scores, segni: E.segni,
    bonus: { ...E.bonus, ini: somma(E.pezzi("ini")) }, voci: E.voci, da, pezzi: E.pezzi };
}

/** Attacchi in ordine dal danno medio più alto al più basso; a parità, chi colpisce meglio. */
export const attacchiOrdinati = X => [...X.atk].sort((a, b) => dannoMedio(b) - dannoMedio(a) || b.hit - a.hit);

/**
 * Unisce i dati salvati con i valori di partenza del personaggio,
 * così un campo mancante (scheda vecchia) non rompe niente.
 */
export function normalizza(def, v) {
  const s = Object.assign(clone(def), clone(v));
  s.coins = Object.assign({}, def.coins, v.coins || {});
  s.scores = Object.assign({}, def.scores, v.scores || {});
  if (!Array.isArray(s.weapons)) s.weapons = clone(def.weapons);
  if (!Array.isArray(s.attuned)) s.attuned = clone(def.attuned);
  if (!Array.isArray(s.res)) s.res = clone(def.res);
  if (!Array.isArray(s.inv)) s.inv = clone(def.inv);
  if (!Array.isArray(s.history)) s.history = [];
  if (!Array.isArray(s.asi)) s.asi = [];
  if (!Array.isArray(s.styles)) s.styles = [];
  s.conds = (s.conds || []).filter(c => CONDS.includes(c));
  return nomiDiAdesso(s);
}

/* ---------- quantità degli oggetti ----------
   Un oggetto si scrive "Lancia ×3" (o "10 torce", come nei dati vecchi; a mano anche "Pozione (2)"). Le misure non sono quantità: "15 metri di corda" resta com'è. */
const MISURE = /^(metri|m|cm|kg|g|litri|l|piedi|libbre)\b/i;
export function quantita(t) {
  const s = String(t || "").trim();
  let m = s.match(/^(.+?)\s*[×x]\s*(\d+)$/) || s.match(/^(.+?)\s*\([×x]?\s*(\d+)\)$/);
  if (m) return { nome: m[1].trim(), n: +m[2] };
  m = s.match(/^(\d+)\s+(.+)$/);
  if (m && !MISURE.test(m[2])) return { nome: m[2].trim(), n: +m[1] };
  return { nome: s, n: 1 };
}
export const conQuantita = (nome, n) => n > 1 ? `${nome} ×${n}` : nome;
/** Aggiunge un oggetto all'equipaggiamento: se c'è già (stesso nome), ne aumenta il numero. Restituisce il nuovo elenco. */
export function aggiungiOggetto(inv, testo) {
  const nuovo = quantita(testo), i = inv.findIndex(t => quantita(t).nome.toLowerCase() === nuovo.nome.toLowerCase());
  if (i < 0) return [...inv, conQuantita(nuovo.nome, nuovo.n)];
  const q = quantita(inv[i]);
  return inv.map((t, k) => k === i ? conQuantita(q.nome, q.n + nuovo.n) : t);
}
/** Aspetta che p finisca, bene o male, ma non più di ms. */
export const entro = (p, ms) => { let t; return Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => { t = setTimeout(r, ms); })]).finally(() => clearTimeout(t)); };
