/* La versione per computer mette in tabella ciò che il telefono mostra in elenchi: qui si decide che cosa sta in ogni colonna.
   Funzioni pure, provate da test/tabelle.test.js. C: il personaggio (js/classi/componi.js) · S: la sua scheda · X: i numeri (calcola).
   «apri» è sempre ciò che si passa ad apriCosa (js/cose/apri.js): ogni riga porta alla pagina di quella cosa. Chi disegna: js/pc/. */
import { ABL, ABN, AB, COINS, attacchiOrdinati, dado, danniDi, sg } from "./base.js";
import { caricheDi, segnoMagico } from "./attacchi.js";
import { quandoTorna, senzaRiposo } from "./aMano.js";
import { comeSiLancia, livelloDi } from "./magia.js";
import { inBreve } from "./magiaBreve.js";
import { altriIncantesimi, conto, daScegliere, residuo } from "./magieScelte.js";
import { scorte } from "./munizioni.js";
import { perOggetto, quantoCosta } from "./oggetti.js";
import { massimo } from "./pf.js";
import { nomePulito, senzaCosto } from "./possibilita.js";
import { armiFuori, gruppiZaino, maxSintonia, rigaZaino } from "./zaino.js";

/* ---------- attacchi ---------- */
/** [{ id, nome, magico, colpire: «+8», danni: «1d8+5», anche: [«+1d6 fuoco»], tipo, note, distanza }], dal più forte. Chi non fa danni ha danni e tipo vuoti.
    Con la scheda accanto (S), cariche: { k, max, restano, manca } se la cosa con cui si attacca ne ha (caricheDi in attacchi.js). */
export const tabellaAttacchi = (X, S = null) => attacchiOrdinati(X).map(a => { const [p, ...altre] = danniDi(a), c = S && caricheDi(S, a.n);
  return { id: a.id, nome: a.n, magico: segnoMagico(a), colpire: sg(a.hit), danni: p ? dado(p) : "", anche: altre.map(x => `+${dado(x)}${x.t ? ` ${x.t}` : ""}`), tipo: p ? p.t : "", note: a.note || "", distanza: !!a.ranged, ...(c ? { cariche: { k: c.k, max: c.max, restano: c.restano, manca: c.manca } } : {}) }; });

/* ---------- risorse ---------- */
/** Ciò che si conta: { k, nome, testo, max, restano, torna, numeri }. numeri: troppi per le losanghe, si scrivono. */
export const tabellaRisorse = (C, S, X) => C.contate(X.L, X, S).map(r => ({ k: r.k, nome: r.nome, testo: senzaRiposo(r.testo), max: r.max, restano: Math.max(0, r.max - (S[r.k] || 0)),
  torna: r.k === "dv" ? "metà col riposo lungo" : quandoTorna(r), numeri: !!r.punti || r.max > 12 }));

/* ---------- incantesimi ---------- */
/** Gli slot di questo personaggio: { k, liv, max, restano }, solo quelli che ha. */
export const slotDi = (C, S, X) => (C.risorse ? C.risorse(X.L, X, S) : []).filter(r => /^slot\d$/.test(r.k) && r.max > 0)
  .map(r => ({ k: r.k, liv: +r.k.slice(4), max: r.max, restano: Math.max(0, r.max - (S[r.k] || 0)) }));
/* breve: «bonus, 27 m, +1d6 danni». mod: il modificatore di chi lo lancia, per quanto cura */
const comune = (S, X, i, mod = null) => ({ nome: i.n, liv: i.liv || 0, tempo: comeSiLancia(i), breve: inBreve(i, { L: X.L, mod }), mod, conc: !!i.conc, rituale: !!i.rituale, testo: senzaCosto(i.t), attivo: !!S.conc && S.conc === i.n });

/** { classi: chi lancia, con che numeri e quanti ne ha scelti (conti), livelli: [{ liv, titolo, slot, voci }], oggetti: quelli che dà un oggetto, doni, vuota }.
    Una voce: { nome, apri, liv, tempo, breve, mod, conc, rituale, testo, classe, pronto, fa }. fa: "lancia" (spende uno slot), "concentrati", "attivo" o niente. */
export function tabellaMagie(C, S, X) {
  const magie = C.magie ? C.magie(X.L, X, S) : [], altri = altriIncantesimi(S), piu = magie.length > 1, slot = slotDi(C, S, X);
  const conti = m => [...(m.trucchetti ? [{ parte: "trucchetti", che: "trucchetti", ...conto(m.trucchetti.scelti.length, m.trucchetti.limite) }] : []),
    { parte: "incantesimi", che: m.preparati ? "preparati" : "conosciuti", ...conto(m.scelti.length, m.limite) }];
  const classi = magie.map(m => ({ id: m.id, nome: m.nome, colpire: sg(m.colpire), cd: m.cd, manca: daScegliere([m]).length > 0, conti: conti(m), detto: residuo(conti(m)) }));
  /* di tutte le classi insieme, divisi per livello: gli slot sono in comune */
  const voci = [], visti = new Set();
  magie.forEach(m => [...(m.trucchetti ? m.trucchetti.scelti : []), ...m.fissi, ...m.scelti].forEach(i => {
    if (visti.has(i.n)) return; visti.add(i.n);
    const v = comune(S, X, i, m.mod); voci.push({ ...v, apri: `inc:${m.id}:${i.n}`, classe: piu ? m.nome : "", pronto: m.fissi.includes(i), fa: v.attivo ? "attivo" : v.liv ? "lancia" : v.conc ? "concentrati" : "" });
  }));
  const livelli = [...new Set([...voci.map(v => v.liv), ...slot.map(x => x.liv)])].sort((a, b) => a - b)
    .map(liv => ({ liv, titolo: liv ? `${liv}° livello` : "Trucchetti", slot: slot.find(x => x.liv === liv) || null, voci: voci.filter(v => v.liv === liv) }));
  /* quelli che non vengono da una classe non spendono gli slot: hanno i loro usi, o le cariche dell'oggetto che li dà */
  const suo = (i, apri) => { const v = comune(S, X, i); return { ...v, apri, potere: !!i.potere, costa: quantoCosta(i), cd: i.cd ?? null, colpire: i.colpire ?? null, usi: i.k && !i.cariche ? { k: i.k, max: i.max } : null, ogg: i.ogg || "",
    fa: v.attivo ? "attivo" : i.cariche ? "usa" : v.conc ? "concentrati" : "" }; };
  const oggetti = perOggetto(S).map(g => ({ nome: g.nome, apri: `ogg:${g.posto}`, uso: g.uso || null, voci: g.lista.map((i, n) => suo(i, `oin:${g.posto}.${n}`)) }));
  const doni = altri.filter(i => !i.ogg).map(i => suo(i, `inc::${i.n}`));
  return { classi, livelli, oggetti, doni, vuota: !classi.length && !oggetti.length && !doni.length };
}

/* ---------- zaino ---------- */
/** { gruppi: [{ titolo, righe }], sintonia: { n, max } }. Una riga è quella di righeZaino con apri e puoSintonia. */
export function tabellaZaino(S, C) {
  const z = gruppiZaino(S), riga = r => ({ ...r, apri: `ogg:${r.i}`, puoSintonia: r.sintonia || !!(r.d && r.d.sint) });
  return { sintonia: { n: (S.attuned || []).length, max: maxSintonia(S, C) },
    gruppi: [["Addosso e in sintonia", z.addosso], ["Nello zaino", z.zaino]].filter(g => g[1].length).map(([titolo, v]) => ({ titolo, righe: v.map(riga) })) };
}

/** Di che cosa è fatta la CA che conta l'app: [[che cosa, quanto]]; la somma è il numero. Ciò che si indossa dà un valore, il resto lo
    aumenta o lo toglie: «Cotta di maglia 16», «Anello di protezione +1». null se la CA è scritta a mano. */
export const pezziCa = X => X.voci ? X.da.ca.map(([n, v], i) => [n, i < X.voci.length && v >= 0 ? String(v) : sg(v)]) : null;

/* ---------- nel tuo turno ---------- */
/* dove sta la pagina di una cosa, dal suo nome. I privilegi per nome pulito («Talento: Fortunato» → «Fortunato») */
export function pagine(C, S, X) {
  const inc = new Map(), priv = new Map(), ogg = new Map(), t = tabellaMagie(C, S, X), aggiungi = (m, k, v) => { if (!m.has(k)) m.set(k, v); };
  t.livelli.forEach(l => l.voci.forEach(v => aggiungi(inc, v.nome, v.apri))); t.doni.forEach(v => aggiungi(inc, v.nome, v.apri));
  t.oggetti.forEach(g => { g.voci.forEach(v => aggiungi(ogg, v.nome, v.apri)); });
  tabellaZaino(S).gruppi.forEach(g => g.righe.forEach(r => aggiungi(ogg, r.nome, r.apri)));
  C.gruppiPrivilegi(X.L, X, S).forEach((g, i) => g.voci.forEach(([n], j) => aggiungi(priv, nomePulito(n), `priv:${i}.${j}`)));
  const ris = new Set(C.contate(X.L, X, S).map(r => r.k));
  return v => v.tipo === "comune" ? "" : v.tipo === "incantesimo" ? inc.get(v.nome) || ogg.get(v.nome) || "" : v.tipo === "oggetto" ? ogg.get(v.nome) || inc.get(v.nome) || ""
    : v.uso && ris.has(v.uso.k) ? `ris:${v.uso.k}` : priv.get(nomePulito(v.nome)) || "";
}
/** Che cosa si può fare in un turno, diviso per ciò che costa: [{ k, titolo, voci: [{ nome, testo, apri, comune, conc, liv }] }], senza i gruppi
    vuoti. p: possibilita(…). Le azioni che può fare chiunque stanno in fondo al loro gruppo, e non hanno una pagina: c'è solo il testo. */
export function nelTurno(C, S, X, p) {
  const dove = pagine(C, S, X), voce = v => ({ nome: v.nome, testo: v.testo || "", apri: dove(v), comune: v.tipo === "comune", conc: !!v.conc, liv: v.liv || 0 });
  const costa = (lista, k) => lista.filter(v => v.costo === k), prima = [...p.prima, ...p.incantesimi];
  const gruppi = [["azione", "Con l'azione", [...costa(prima, "azione"), ...p.altri, ...p.azioni, ...p.manovre]], ["bonus", "Con l'azione bonus", [...costa(prima, "bonus"), ...p.bonus]],
    ["reazione", "Con la reazione", [...costa(prima, "reazione"), ...p.reazioni]], ["colpisci", "Quando colpisci", p.colpisci], ["sempre", "Quando serve", [...prima.filter(v => !["azione", "bonus", "reazione"].includes(v.costo)), ...p.sempre]]];
  return gruppi.map(([k, titolo, v]) => { const voci = v.map(voce); return { k, titolo, voci: [...voci.filter(x => !x.comune), ...voci.filter(x => x.comune)] }; }).filter(g => g.voci.length);
}

/* ---------- la ricerca ---------- */
/** Tutto ciò che c'è sulla scheda, da cercare: [{ nome, tipo, sotto, testo, valore, anche, apri | sez }]. sez: la parte della scheda dove andare
    quando la cosa non ha una pagina sua («zaino», «note»). */
export function vociScheda(C, S, X, { munizioniInfinite = true } = {}) {
  const v = [], metti = (tipo, apri, nome, x = {}) => v.push({ nome, tipo, apri, sotto: "", testo: "", valore: "", anche: [], ...x }), t = tabellaMagie(C, S, X);
  AB.forEach(k => metti("Caratteristica", `num:${k}`, ABL[k], { sotto: `punteggio ${X.scores[k]} · tiro salvezza ${sg(X.saves[k])}`, valore: sg(X.M[k]), anche: ["tiro salvezza", ABN[k]] }));
  X.skills.forEach(s => metti("Abilità", `num:ab:${s.n}`, s.n, { sotto: ABL[s.a], valore: sg(s.v), anche: [ABL[s.a]] }));
  [["ca", "Classe armatura", String(X.ca), ["CA difesa"]], ["pf", "Punti ferita massimi", String(massimo(S)), ["PF"]], ["ini", "Iniziativa", sg(X.ini)], ["vel", "Velocità", X.vel, ["movimento"]], ["comp", "Bonus di competenza", sg(X.P)], ["pp", "Percezione passiva", String(X.pp)]]
    .forEach(([k, nome, valore, anche = []]) => metti("Numeri", `num:${k}`, nome, { valore, anche }));
  tabellaAttacchi(X).forEach(a => metti("Attacco", `atk:${a.id}`, a.nome, { sotto: [a.tipo, ...a.anche, a.note].filter(Boolean).join(" · "), valore: [a.colpire, a.danni].filter(Boolean).join(" · ") }));
  scorte(S, munizioniInfinite).forEach(m => metti("Munizioni", `mun:${m.id}`, m.nome, { valore: String(m.n) }));
  tabellaRisorse(C, S, X).forEach(r => metti("Risorsa", `ris:${r.k}`, r.nome, { sotto: r.testo, valore: `${r.restano} di ${r.max}` }));
  [...t.livelli.flatMap(l => l.voci), ...t.oggetti.flatMap(g => g.voci), ...t.doni].forEach(i => metti("I tuoi incantesimi", i.apri, i.nome, { sotto: [livelloDi({ liv: i.liv, potere: i.potere }).toLowerCase(), i.tempo, i.conc && "concentrazione"].filter(Boolean).join(" · "), testo: i.testo }));
  (S.effetti || []).filter(e => !e.mano).forEach(e => metti("Effetto in corso", `eff:${e.id}`, e.nome));
  C.gruppiPrivilegi(X.L, X, S).forEach((g, i) => g.voci.forEach(([n, testo], j) => metti("Privilegio", `priv:${i}.${j}`, n, { sotto: g.titolo, testo })));
  C.kv.forEach(([a, b], i) => metti("Competenze", `kv:${i}`, a, { testo: b, anche: [b] }));
  tabellaZaino(S).gruppi.forEach(g => g.righe.forEach(r => metti("Inventario", r.apri, r.nome, { sotto: r.sotto, valore: r.n > 1 ? `×${r.n}` : "", anche: r.d && r.d.n !== r.nome ? [r.d.n] : [] })));
  /* un'arma riposta che sta solo tra gli attacchi: lì non si vede più, ma c'è */
  armiFuori(S).filter(r => !X.atk.some(a => a.id === r.atk)).forEach(r => metti("Inventario", `atk:${r.atk}`, r.nome, { sotto: "riposta" }));
  (S.daParte || []).forEach(x => metti("Messo da parte", "", rigaZaino(x.t, []).nome, { sez: "zaino" }));
  COINS.forEach(([k, nome]) => metti("Monete", "", nome, { sez: "zaino", valore: String((S.coins || {})[k] || 0), anche: [k, `monete d'${nome.toLowerCase()}`] }));
  const note = String(S.notes || "").trim();
  metti("Appunti", "", "Note di sessione", { sez: "note", sotto: note ? "" : "ancora vuote", testo: note.length > 220 ? `${note.slice(0, 220)}…` : note, anche: ["appunti", note] });
  return v;
}
