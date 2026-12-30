/* Test di incantesimi d'attacco, extra ai danni e pozioni. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { INCANTESIMI_ATTACCO, EXTRA_DANNI, moltTrucchetto, partiDanno, dadiIncantesimo, raggiIncantesimo, notaIncantesimo, curaDi, danniTs, comeSiLancia, etichettaIncantesimo, vantaggioConcentrazione, chiedeTiro } from "../js/regole/magia.js";

test("trucchetti: i dadi crescono col livello del personaggio", () => {
  assert.deepEqual([1, 4, 5, 10, 11, 17].map(moltTrucchetto), [1, 1, 2, 2, 3, 4]);
  const pf = INCANTESIMI_ATTACCO["Produrre fiamma"];
  assert.deepEqual(partiDanno(pf.parti, { molt: moltTrucchetto(6) }), [{ n: 2, f: 8, mod: 0, t: "fuoco" }]);
  assert.deepEqual(partiDanno(pf.parti, { molt: 2, critico: true }), [{ n: 4, f: 8, mod: 0, t: "fuoco" }]);
});

test("extra: prendono il tipo dell'arma e raddoppiano col critico", () => {
  const marchio = EXTRA_DANNI.find(e => e.id === "marchio");
  assert.deepEqual(partiDanno(marchio.parti, { tipoArma: "perforanti", critico: true }), [{ n: 2, f: 6, mod: 0, t: "perforanti" }]);
  assert.equal(EXTRA_DANNI.find(e => e.id === "accecante").slot, 3);
});

test("pozioni e tiri salvezza", () => {
  assert.equal(curaDi("Pozione di guarigione ×2").nome, "Pozione di guarigione");
  assert.equal(curaDi("pozione di guarigione superiore").parti[0].n, 8); assert.equal(curaDi("Pozione di guarigione maggiore").parti[0].n, 4);
  assert.equal(curaDi("Corda"), null);
  assert.equal(danniTs(13, false, true), 13);
  assert.equal(danniTs(13, true, true), 6);
  assert.equal(danniTs(13, true, false), 0);
});

test("in combattimento si propongono solo gli oggetti che si usano davvero: pozioni e simili, non razioni o abiti", async () => {
  const { usabileInCombattimento } = await import("../js/regole/magia.js");
  for (const si of ["Pozione di guarigione", "2 pozioni di guarigione maggiore", "Olio", "Fuoco dell'alchimista", "Pergamena di Benedizione", "Antidoto", "Acqua santa"]) assert.equal(usabileInCombattimento(si), true, si);
  for (const no of ["Razioni da viaggio", "Abito pregiato", "Spadone", "Corda di canapa", "Armatura Cremesi", "Focus druidico"]) assert.equal(usabileInCombattimento(no), false, no);
  /* dalle dotazioni di partenza: carta da scrivere, profumo e astucci hanno nel nome una parola buona, ma non servono a combattere */
  for (const no of ["Fogli di pergamena ×10", "Fogli di pergamena", "Fiala di profumo", "Custodia per pergamena"]) assert.equal(usabileInCombattimento(no), false, no);
});

test("gli extra ai danni: quelli degli incantesimi noti e delle scelte, più quelli che dà la classe", async () => {
  const { extraDisponibili } = await import("../js/regole/magia.js");
  const furtivo = { id: "furtivo", nome: "Attacco furtivo", parti: [{ n: 2, f: 6, t: "arma" }], volte: "turno" };
  const e = extraDisponibili({ noti: new Set(["Marchio del cacciatore", "Punizione tonante"]), scelte: [{ id: "preda", valore: "colosso" }], liberi: liv => (liv === 1 ? 0 : 1), diClasse: [furtivo] });
  assert.deepEqual(e.map(x => x.id), ["marchio", "colosso", "tonante", "furtivo"]);
  assert.equal(e.find(x => x.id === "tonante").disponibile, false, "senza slot liberi la punizione non si può accendere");
  assert.equal(e.find(x => x.id === "marchio").disponibile, true);
  assert.deepEqual(e.find(x => x.id === "furtivo"), { ...furtivo, disponibile: true });
  assert.deepEqual(extraDisponibili({ noti: new Set() }).map(x => x.id), [], "chi non ha niente non vede extra");
});

test("come si lancia un incantesimo: azione bonus e reazione dal testo, i tempi lunghi dal dato", () => {
  assert.equal(comeSiLancia({ t: "Azione bonus: una creatura recupera PF." }), "Azione bonus");
  assert.equal(comeSiLancia({ t: "Reazione: +5 alla CA." }), "Reazione");
  assert.equal(comeSiLancia({ t: "Scopri le proprietà di un oggetto.", tempo: "1 minuto" }), "1 minuto");
  assert.equal(comeSiLancia({ t: "Sfera di 6 m." }), "Azione");
  assert.equal(comeSiLancia({}), "Azione");
});

test("chi ha vantaggio a mantenere la concentrazione, e da che cosa gli viene", () => {
  assert.deepEqual(vantaggioConcentrazione({}), []);
  assert.deepEqual(vantaggioConcentrazione({ asi: [{ feat: "incantatore-guerra" }] }), ["Incantatore da guerra"]);
  assert.deepEqual(vantaggioConcentrazione({ asi: [], scelte: [{ classe: "warlock", id: "suppliche", valore: ["vista-diavolo", "mente-occulta"] }] }), ["Mente occulta"]);
  assert.deepEqual(vantaggioConcentrazione({ asi: [{ feat: "robusto" }], scelte: [{ id: "suppliche", valore: "vista-diavolo" }] }), []);
});

test("l'etichetta di un incantesimo sulla scheda: come si lancia, poi concentrazione, rituale, sempre pronto, nota e classe", () => {
  assert.equal(etichettaIncantesimo({ t: "Azione bonus: una creatura recupera PF.", conc: true }), "Azione bonus · concentrazione");
  assert.equal(etichettaIncantesimo({ t: "Scopri le proprietà di un oggetto.", tempo: "1 minuto", rituale: true }), "1 minuto · rituale");
  assert.equal(etichettaIncantesimo({ t: "Benedici tre creature.", conc: true, giur: true }, "Chierico"), "Azione · concentrazione · sempre pronto · Chierico");
  assert.equal(etichettaIncantesimo({ t: "Sfera di 6 m.", nota: "Segreti magici" }), "Azione · Segreti magici", "da dove viene un incantesimo preso da un'altra classe");
  assert.equal(etichettaIncantesimo({ t: "Sfera di 6 m." }), "Azione");
});

test("trucchetti d'attacco delle classi nuove: si attacca dallo scontro, i dadi crescono, la Deflagrazione occulta dà più raggi", async () => {
  const { trucchettiDi } = await import("../js/classi/incantesimi.js");
  const noti = new Set(["bardo", "chierico", "druido", "mago", "stregone", "warlock"].flatMap(c => trucchettiDi(c).map(i => i.n)));
  for (const n of ["Dardo di fuoco", "Raggio di gelo", "Stretta folgorante", "Tocco gelido", "Fiotto acido", "Fiamma sacra", "Beffa crudele", "Deflagrazione occulta"]) {
    const e = INCANTESIMI_ATTACCO[n];
    assert.ok(e && e.trucchetto && !e.slot, n);
    assert.ok(noti.has(n), `${n}: non è tra i trucchetti che si possono scegliere`);
    assert.ok(e.tipo === "attacco" || (e.tipo === "ts" && ["for", "des", "cos", "int", "sag", "car"].includes(e.ts)), n);
    assert.ok(e.parti.length && e.parti.every(p => p.n > 0 && p.f > 0 && p.t), n);
  }
  assert.deepEqual(dadiIncantesimo(INCANTESIMI_ATTACCO["Dardo di fuoco"], 5), [{ n: 2, f: 10, mod: 0, t: "fuoco" }]);
  assert.equal(raggiIncantesimo(INCANTESIMI_ATTACCO["Dardo di fuoco"], 17), 1);
  const eb = INCANTESIMI_ATTACCO["Deflagrazione occulta"];
  assert.deepEqual(dadiIncantesimo(eb, 11), [{ n: 1, f: 10, mod: 0, t: "forza" }], "i dadi non crescono: crescono i raggi");
  assert.deepEqual([1, 4, 5, 11, 17].map(L => raggiIncantesimo(eb, L)), [1, 1, 2, 3, 4]);
  assert.deepEqual(dadiIncantesimo(eb, 11, 3), [{ n: 1, f: 10, mod: 3, t: "forza" }], "il bonus ai danni (Deflagrazione agonizzante) vale per ogni raggio");
  assert.match(notaIncantesimo(eb, 11), /36 m.*3 raggi/);
  assert.doesNotMatch(notaIncantesimo(eb, 4), /raggi/);
  assert.equal(notaIncantesimo(INCANTESIMI_ATTACCO["Produrre fiamma"], 5), "9 m");
});

test("gli incantesimi d'attacco dicono le stesse cose del loro testo: nome, livello, dadi, tiro salvezza", async () => {
  const { ELENCO } = await import("../js/classi/incantesimi.js");
  const TS = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };
  for (const [n, e] of Object.entries(INCANTESIMI_ATTACCO)) {
    const i = ELENCO.find(x => x.n === n);
    assert.ok(i, `${n}: non è nell'elenco degli incantesimi`);
    assert.equal(!!e.trucchetto, !i.liv, `${n}: trucchetto o no?`);
    if (e.slot) assert.equal(e.slot, i.liv, `${n}: lo slot`);
    e.parti.forEach(p => assert.ok(i.t.includes(`${p.n}d${p.f}`), `${n}: ${p.n}d${p.f} non è nel testo`));
    if (e.tipo === "ts" && /tiro salvezza su/.test(i.t)) assert.match(i.t, new RegExp(`tiro salvezza su ${TS[e.ts]}`), `${n}: tiro salvezza`);
    if (e.tipo === "attacco") assert.match(i.t, /attacco/i, `${n}: è un tiro per colpire?`);
  }
});

test("ci sono i trucchetti d'attacco di Tasha e gli incantesimi di livello più usati", () => {
  assert.equal(INCANTESIMI_ATTACCO["Scheggia della mente"].ts, "int");
  assert.equal(INCANTESIMI_ATTACCO["Turbine di spade"].area, true);
  assert.equal(INCANTESIMI_ATTACCO["Lenza elettrizzante"].ts, "for");
  assert.equal(INCANTESIMI_ATTACCO["Dardo tracciante"].slot, 1);
  assert.equal(INCANTESIMI_ATTACCO["Palla di fuoco"].slot, 3);
  assert.equal(raggiIncantesimo(INCANTESIMI_ATTACCO["Raggio rovente"], 5), 3, "tre raggi a ogni livello del personaggio");
  assert.equal(raggiIncantesimo(INCANTESIMI_ATTACCO["Deflagrazione occulta"], 5), 2);
});

/* ---------- quale numero serve a un incantesimo: la CD, il bonus per colpire, o nessuno dei due ---------- */
test("chiedeTiro: dal testo si capisce se serve la CD o il bonus per colpire", async () => {
  const { ELENCO } = await import("../js/classi/incantesimi.js"), di = n => chiedeTiro(ELENCO.find(i => i.n === n));
  assert.deepEqual(di("Guida"), { cd: false, colpire: false });
  assert.deepEqual(di("Produrre fiamma"), { cd: false, colpire: true });
  assert.deepEqual(di("Palla di fuoco"), { cd: true, colpire: false });
  assert.deepEqual(di("Luminescenza"), { cd: true, colpire: false }, "«chi fallisce il tiro su Destrezza»");
  assert.deepEqual(di("Benedizione"), { cd: false, colpire: false }, "aggiunge ai tiri salvezza, non ne chiede uno");
});
test("chiedeTiro: uno scritto a mano senza dirlo li mostra tutti e due, per non nascondere niente", () => {
  assert.deepEqual(chiedeTiro({ n: "Mio", t: "Una luce", mio: true }), { cd: true, colpire: true });
  assert.deepEqual(chiedeTiro({ n: "Mio", t: "TS su Costituzione o avvelenato", mio: true }), { cd: true, colpire: false });
  assert.deepEqual(chiedeTiro({ n: "Dono", t: "Una luce", extra: true, cd: 15 }), { cd: true, colpire: false });
});
test("un attacco a distanza o in mischia con incantesimo chiede il bonus per colpire, non la CD", () => {
  for (const t of ["Attacco a distanza con incantesimo entro 36 m: 1d10 danni da fuoco.", "Attacco in mischia con incantesimo: 3d10 danni.", "Attacco con incantesimo entro 18 m."]) assert.deepEqual(chiedeTiro({ t }), { cd: false, colpire: true }, t);
});
