/* Test della creazione di un personaggio: razze e background delle regole libere, punteggi, e la scheda che ne nasce. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { RAZZE, BACKGROUND, SERIE, PUNTI, costoPunti, punteggiValidi, razzaDi, bonusRazza, backgroundDi, abilitaFisse, problemi, creaPersonaggio, serieIniziale, conPunteggio, conMetodo } from "../js/regole/creazione.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { BACKGROUND as DATI } from "../js/regole/background.js";
import { calcola, normalizza, SK, AB } from "../js/regole/base.js";

const ABILITA = SK.map(s => s[0]);
const coppie = v => Array.isArray(v) && v.every(c => Array.isArray(c) && c.length === 2 && c.every(t => typeof t === "string" && t.trim()));
const BASE = { id: "lia", nome: "Lia", stemma: "L-viola-scudo", femminile: true, razza: "nano-colline", classe: "guerriero",
  punteggi: { for: 15, des: 13, cos: 14, int: 8, sag: 12, car: 10 }, background: "accolito", abilita: ["Atletica", "Percezione"] };
const crea = (extra = {}, classi = CLASSI) => creaPersonaggio({ ...BASE, ...extra }, classi);

test("razze e background: tutte quelle del Manuale del Giocatore, poi quelle di altri manuali, in fondo «un'altra»", () => {
  assert.deepEqual(RAZZE.filter(r => !r.fonte).map(r => r.id), ["umano", "umano-variante", "nano-colline", "nano-montagne", "elfo-alto", "elfo-boschi", "elfo-oscuro", "halfling-piedelesto", "halfling-tozzo", "dragonide",
    "gnomo-rocce", "gnomo-foreste", "mezzelfo", "mezzorco", "tiefling", "altra"]);
  assert.ok(RAZZE.filter(r => r.fonte).length >= 18); assert.equal(RAZZE.at(-1).id, "altra");
  assert.equal(new Set(RAZZE.map(r => r.id)).size, RAZZE.length); assert.equal(new Set(RAZZE.map(r => r.nome)).size, RAZZE.length);
  assert.equal(BACKGROUND, DATI); assert.equal(BACKGROUND.length, 15, "i tredici del manuale, il Tormentato e «un altro»");
  for (const r of RAZZE) {
    assert.ok(r.nome && typeof r.vel === "number", r.id);
    assert.ok(Object.keys(r.bonus).every(k => AB.includes(k)), r.id);
    assert.ok(coppie(r.kv) && coppie(r.privilegi), r.id);
    assert.ok((r.abilita || []).every(n => ABILITA.includes(n)), r.id);
    if (r.id !== "altra") assert.ok(Object.values(r.bonus).reduce((a, b) => a + b, 0) + (r.liberi || 0) + 2 * (r.liberiDue || 0) + (r.varianti && !Object.keys(r.bonus).length && !r.talento ? 3 : 0) >= (r.talento ? 2 : 3), `${r.id}: bonus ai punteggi`);
  }
  assert.deepEqual(razzaDi("nano-colline").bonus, { cos: 2, sag: 1 });
  assert.equal(razzaDi("nano-colline").vel, 7.5);
  assert.deepEqual(razzaDi("umano").bonus, { for: 1, des: 1, cos: 1, int: 1, sag: 1, car: 1 });
  assert.equal(razzaDi("mezzelfo").liberi, 2);
  for (const b of BACKGROUND) { assert.ok(b.id && b.nome); assert.ok((b.abilita || []).every(n => ABILITA.includes(n))); assert.ok(coppie(b.kv || []) && coppie(b.privilegi || [])); }
  assert.deepEqual(backgroundDi("accolito").abilita, ["Intuizione", "Religione"]);
  assert.equal(BACKGROUND.at(-1).id, "altro");
});

test("punteggi: serie standard, 27 punti, oppure a mano", () => {
  assert.deepEqual(SERIE, [15, 14, 13, 12, 10, 8]); assert.equal(PUNTI, 27);
  assert.equal(costoPunti({ for: 15, des: 15, cos: 15, int: 8, sag: 8, car: 8 }), 27);
  assert.equal(costoPunti({ for: 8, des: 8, cos: 8, int: 8, sag: 8, car: 8 }), 0);
  assert.equal(costoPunti({ for: 13, des: 13, cos: 13, int: 12, sag: 12, car: 12 }), 27);
  assert.equal(costoPunti({ for: 16, des: 8, cos: 8, int: 8, sag: 8, car: 8 }), null, "sopra 15 non si compra");
  assert.equal(punteggiValidi("serie", { for: 15, des: 14, cos: 13, int: 12, sag: 10, car: 8 }), true);
  assert.equal(punteggiValidi("serie", { for: 15, des: 15, cos: 13, int: 12, sag: 10, car: 8 }), false);
  assert.equal(punteggiValidi("punti", { for: 15, des: 15, cos: 15, int: 8, sag: 8, car: 8 }), true);
  assert.equal(punteggiValidi("punti", { for: 15, des: 15, cos: 15, int: 9, sag: 8, car: 8 }), false, "28 punti sono troppi");
  assert.equal(punteggiValidi("mano", { for: 18, des: 3, cos: 12, int: 12, sag: 12, car: 12 }), true);
  assert.equal(punteggiValidi("mano", { for: 19, des: 3, cos: 12, int: 12, sag: 12, car: 12 }), false);
});

test("un nano delle colline guerriero: punteggi con i bonus, PF, velocità, resistenze, competenze", () => {
  const P = crea();
  assert.equal(P.id, "lia"); assert.equal(P.name, "Lia"); assert.equal(P.classe, "guerriero"); assert.equal(P.femminile, true); assert.equal(P.stemma, "L-viola-scudo");
  assert.deepEqual(P.tags, ["Nano delle colline", "Accolito"]);
  assert.deepEqual(P.def.scores, { for: 15, des: 13, cos: 16, int: 8, sag: 13, car: 10 });
  assert.equal(P.def.level, 1);
  assert.equal(P.def.maxhp, 10 + 3 + 1, "dado vita pieno + Costituzione + robustezza nanica"); assert.equal(P.def.hp, P.def.maxhp);
  assert.equal(P.pfPerLivello, 1);
  assert.equal(P.def.speed, "7,5 m");
  assert.deepEqual(P.def.res, ["Veleno"]);
  assert.deepEqual(P.skills, ["Atletica", "Percezione", "Intuizione", "Religione"]);
  assert.ok(P.kv.some(([a, b]) => a === "Armature" && /scudi/.test(b)));
  assert.ok(P.kv.some(([a]) => a === "Lingue"));
  assert.ok(P.privilegi.some(([a]) => a === "Resilienza nanica"));
  assert.deepEqual(P.def.coins, { mr: 0, ma: 0, me: 0, mo: 15, mp: 0 });
  assert.deepEqual(JSON.parse(JSON.stringify(P)), P, "sono solo dati: si salvano così come sono");
});

test("equipaggiamento: la dotazione della classe diventa attacchi, zaino e armatura indossata", () => {
  const P = crea();
  assert.deepEqual(P.def.weapons.map(w => [w.id, w.n, w.dice]), [["w1", "Spada lunga", [1, 8]], ["w2", "Balestra leggera", [1, 8]]]);
  assert.equal(P.def.weapons[1].ammo, true); assert.equal(P.def.ammo, 20);
  for (const o of ["Cotta di maglia", "Scudo", "Spada lunga", "Balestra leggera", "Quadrelli ×20", "Zaino", "Razioni ×10", "Simbolo sacro"]) assert.ok(P.def.inv.includes(o), `manca ${o}`);
  assert.equal(P.def.inv.includes("Dotazione da esploratore"), false, "la dotazione è già stata aperta nei suoi oggetti");
  assert.deepEqual(P.def.indossati, ["cotta di maglia", "scudo"]);
  assert.equal(P.def.ca, 16 + 2);
  /* un'altra dotazione, scelta a mano */
  const Q = crea({ equip: { armi: ["Ascia bipenne", "Giavellotto"], oggetti: ["Giavellotto ×3", "Armatura di cuoio"], indossa: ["Armatura di cuoio"] } });
  assert.deepEqual(Q.def.weapons.map(w => w.n), ["Ascia bipenne", "Giavellotto"]);
  assert.ok(Q.def.inv.includes("Giavellotto ×4"), "l'arma e le sue scorte stanno insieme nello zaino");
  assert.equal(Q.def.ca, 11 + 1); assert.equal(Q.def.ammo, 0);
});

test("la scheda che nasce funziona: si compone con la classe e dà i numeri giusti", () => {
  const P = crea(), C = componi(P, CLASSI), S = normalizza(C.def, {}), X = calcola(C, S);
  assert.equal(X.ca, 18);
  assert.equal(X.saves.cos, 3 + 2);
  assert.equal(X.skills.find(s => s.n === "Atletica").v, 2 + 2);
  assert.equal(X.skills.find(s => s.n === "Religione").p, true);
  assert.equal(X.atk.find(a => a.n === "Spada lunga").hit, 2 + 2);
  assert.ok(C.feats(1, X, S).some(f => f[0] === "Resilienza nanica"));
  assert.equal(C.passo(S, "guerriero").pfExtra, 1);
});

test("mezzelfo: due punteggi a scelta e due abilità a scelta", () => {
  const P = crea({ razza: "mezzelfo", liberi: ["des", "cos"], abilitaRazza: ["Inganno", "Persuasione"], abilita: ["Atletica", "Storia"] });
  assert.deepEqual(P.def.scores, { for: 15, des: 14, cos: 15, int: 8, sag: 12, car: 12 });
  assert.deepEqual(P.skills, ["Atletica", "Storia", "Intuizione", "Religione", "Inganno", "Persuasione"]);
  assert.deepEqual(abilitaFisse({ ...BASE, razza: "mezzorco" }), ["Intuizione", "Religione", "Intimidire"]);
});

test("un'altra razza e un altro background: nome e numeri scritti a mano", () => {
  const P = crea({ razza: { id: "altra", nome: "Tabaxi", bonus: { des: 2, car: 1 }, vel: 9 }, background: { id: "altro", nome: "Marinaio", abilita: ["Acrobazia", "Sopravvivenza"] } });
  assert.deepEqual(P.tags, ["Tabaxi", "Marinaio"]);
  assert.equal(P.def.scores.des, 15); assert.equal(P.def.scores.car, 11); assert.equal(P.def.speed, "9 m");
  assert.deepEqual(P.skills, ["Atletica", "Percezione", "Acrobazia", "Sopravvivenza"]);
  assert.equal(P.pfPerLivello, undefined);
});

test("problemi: dice cosa manca prima di creare", () => {
  assert.deepEqual(problemi(BASE, CLASSI), []);
  assert.ok(problemi({ ...BASE, nome: "  " }, CLASSI).some(t => /nome/i.test(t)));
  assert.ok(problemi({ ...BASE, classe: "non-esiste" }, CLASSI).some(t => /classe/i.test(t)));
  assert.ok(problemi({ ...BASE, abilita: ["Atletica"] }, CLASSI).some(t => /abilit/i.test(t)), "ne servono due");
  assert.ok(problemi({ ...BASE, abilita: ["Atletica", "Arcano"] }, CLASSI).some(t => /abilit/i.test(t)), "Arcano non è tra quelle del guerriero");
  assert.ok(problemi({ ...BASE, abilita: ["Atletica", "Intuizione"] }, CLASSI).some(t => /abilit/i.test(t)), "Intuizione la dà già il background");
  assert.ok(problemi({ ...BASE, razza: "mezzelfo" }, CLASSI).some(t => /punteggi/i.test(t)), "il mezzelfo deve scegliere due punteggi");
  assert.ok(problemi({ ...BASE, punteggi: { ...BASE.punteggi, for: 40 } }, CLASSI).some(t => /punteggi/i.test(t)));
});

test("chi si difende senza armatura nasce senza niente addosso, e la CA la fa la classe", () => {
  const nuda = { ...CLASSI.guerriero, id: "nuda", caSenzaArmatura: { nome: "Difesa senza armatura", car: "cos" },
    creazione: { ...CLASSI.guerriero.creazione, equip: { armi: ["Ascia bipenne"], oggetti: ["Dotazione da esploratore"], indossa: [] } } };
  const classi = { ...CLASSI, nuda }, P = crea({ classe: "nuda" }, classi);
  assert.deepEqual(P.def.indossati, []);
  const C = componi(P, classi), X = calcola(C, normalizza(C.def, {}));
  assert.equal(X.ca, 10 + 1 + 3);
});

test("la serie fissa si assegna da sola alle caratteristiche che contano per la classe, e i numeri si scambiano", () => {
  assert.deepEqual(serieIniziale(["int", "cos"]), { for: 8, des: 13, cos: 14, int: 15, sag: 12, car: 10 });
  assert.deepEqual(serieIniziale(["for", "car"]), { for: 15, des: 12, cos: 13, int: 8, sag: 10, car: 14 });
  assert.equal(punteggiValidi("serie", serieIniziale()), true, "anche senza consigli");
  const p = serieIniziale(["for", "cos"]);
  assert.deepEqual(conPunteggio("serie", p, "car", 15), { ...p, car: 15, for: p.car }, "il 15 passa al Carisma e la Forza prende il numero che aveva lui");
  assert.equal(conPunteggio("serie", p, "car", 11), p, "11 non è nella serie");
});

test("27 punti: un punteggio cambia solo se resta tra 8 e 15 e i punti bastano", () => {
  const p = { for: 15, des: 15, cos: 14, int: 8, sag: 8, car: 8 };   // 9 + 9 + 7 = 25 punti
  assert.deepEqual(conPunteggio("punti", p, "int", 10), { ...p, int: 10 });
  assert.equal(conPunteggio("punti", p, "int", 11), p, "ne servirebbero 28");
  assert.equal(conPunteggio("punti", p, "for", 16), p);
  assert.equal(conPunteggio("punti", p, "sag", 7), p);
});

test("cambiare metodo: i numeri restano se valgono anche con quello nuovo", () => {
  const serie = serieIniziale(["des", "sag"]);
  assert.equal(conMetodo("punti", serie), serie, "la serie fissa costa proprio 27 punti");
  assert.deepEqual(conMetodo("punti", { for: 18, des: 10, cos: 10, int: 10, sag: 10, car: 10 }), { for: 8, des: 8, cos: 8, int: 8, sag: 8, car: 8 });
  assert.deepEqual(conMetodo("serie", { for: 8, des: 8, cos: 8, int: 8, sag: 8, car: 8 }, ["des", "sag"]), serie);
  const tirati = { for: 17, des: 9, cos: 12, int: 11, sag: 6, car: 13 };
  assert.equal(conMetodo("mano", tirati), tirati);
});

test("problemi: il dragonide deve dire da quale drago discende", () => {
  assert.ok(problemi({ ...BASE, razza: "dragonide" }, CLASSI).some(t => /drago/i.test(t)));
  assert.deepEqual(problemi({ ...BASE, razza: "dragonide", variante: "rosso" }, CLASSI), []);
});

test("i tratti delle razze si chiamano come nelle regole libere, così si ritrovano sul manuale", () => {
  const tratti = id => RAZZE.find(r => r.id === id).privilegi.map(p => p[0]);
  assert.deepEqual(tratti("nano-colline"), ["Resilienza nanica", "Robustezza nanica", "Esperto minatore", "Velocità"]);
  assert.deepEqual(tratti("elfo-alto"), ["Retaggio fatato", "Trance", "Trucchetto"]);
  assert.deepEqual(tratti("halfling-piedelesto"), ["Fortunato", "Coraggioso", "Agilità halfling", "Furtività innata"]);
  assert.deepEqual(tratti("dragonide"), ["Soffio"]);
  assert.deepEqual(tratti("gnomo-rocce"), ["Astuzia gnomesca", "Conoscenze dell'artefice", "Inventore"]);
  assert.deepEqual(tratti("mezzorco"), ["Resistenza implacabile", "Attacchi selvaggi"]);
  assert.deepEqual(tratti("tiefling"), ["Resistenza infernale", "Eredità infernale"]);
  assert.match(RAZZE.find(r => r.id === "gnomo-rocce").privilegi[2][1], /accendifuoco/i);
});

test("i tratti di razza e background danno del tu, come i privilegi di classe: vanno bene per qualsiasi personaggio", () => {
  const terza = /(?<![\p{L}])(?:lui|su[ao]|Conosce|aggiunge|Può|ritira|tiene|resta|tira|costruisce|dorme|lancia|scende|resiste)(?![\p{L}])|addormentarlo|gli valgono|lo mantengono/u;
  const testi = [...RAZZE.flatMap(r => [...r.privilegi, ...(r.varianti || []).filter(v => v.privilegio).map(v => v.privilegio)]), ...BACKGROUND.flatMap(b => b.privilegi || [])];
  assert.ok(testi.length > 20);
  testi.forEach(([nome, testo]) => assert.doesNotMatch(testo, terza, `${nome}: ${testo}`));
  assert.match(BACKGROUND.find(b => b.id === "accolito").privilegi[0][1], /tua fede/);
});

test("i tratti di razza con usi contati diventano risorse da segnare, come quelle di classe", () => {
  const risorse = (extra, L) => {
    const C = componi(crea(extra), CLASSI), S = normalizza(C.def, { level: L });
    return C.risorse(L, calcola(C, S), S).filter(r => !/^slot\d$/.test(r.k)).map(r => [r.k, r.max, r.riposo]);
  };
  assert.deepEqual(risorse({ razza: "umano" }, 5), []);
  assert.deepEqual(risorse({ razza: "dragonide", variante: "rosso" }, 1), [["soffio", 1, "breve"]]);
  assert.deepEqual(risorse({ razza: "mezzorco" }, 1), [["implacabile", 1, "lungo"]]);
  assert.deepEqual(risorse({ razza: "tiefling" }, 2), []);
  assert.deepEqual(risorse({ razza: "tiefling" }, 3), [["intimorire", 1, "lungo"]]);
  assert.deepEqual(risorse({ razza: "tiefling" }, 5), [["intimorire", 1, "lungo"], ["oscurita", 1, "lungo"]]);
  const C = componi(crea({ razza: "mezzorco" }), CLASSI), S = normalizza(C.def, {});
  C.risorse(1, calcola(C, S), S).forEach(r => assert.ok(r.nome && r.testo, JSON.stringify(r)));
});

test("livello di partenza: la scheda nasce al 1° e ricorda fin dove può salire da sola", () => {
  const P = crea({ finoAl: 6 });
  assert.equal(P.def.level, 1); assert.equal(P.finoAl, 6);
  assert.equal(componi(P, CLASSI).finoAl, 6, "lo legge anche la scheda");
  assert.equal("finoAl" in crea(), false, "dal 1° livello non c'è niente da ricordare");
  assert.equal(componi(crea(), CLASSI).finoAl, 0);
  assert.equal(crea({ finoAl: 40 }).finoAl, 20, "mai oltre il 20");
  assert.equal("finoAl" in crea({ finoAl: 1 }), false);
});

/* ---------- le altre razze e gli altri background ---------- */
const nasce = (extra, L = 1) => { const C = componi(crea(extra), CLASSI), S = normalizza(C.def, { level: L }); return { P: C.def, C, S, X: calcola(C, S) }; };

test("umano variante: due +1, un'abilità e un talento, che conta già nei numeri", () => {
  const s = { razza: "umano-variante", liberi: ["for", "cos"], abilitaRazza: ["Furtività"], talento: { feat: "robusto" } }, P = crea(s);
  assert.deepEqual(P.def.scores, { for: 16, des: 13, cos: 15, int: 8, sag: 12, car: 10 });
  assert.equal(P.def.asi.length, 1); assert.equal(P.def.asi[0].feat, "robusto"); assert.equal(P.def.maxhp, 10 + 2 + 2, "Robusto: 2 PF a livello"); assert.equal(P.def.hp, 14);
  assert.ok(P.skills.includes("Furtività")); assert.deepEqual(problemi({ ...BASE, ...s }, CLASSI), []);
  assert.ok(problemi({ ...BASE, ...s, talento: null }, CLASSI).some(t => /talento/i.test(t)));
  assert.ok(problemi({ ...BASE, ...s, talento: { feat: "resiliente" } }, CLASSI).some(t => /talento/i.test(t)), "Resiliente chiede anche la caratteristica");
  const Q = crea({ ...s, talento: { feat: "atleta", featAb: "des" }, equip: { armi: [], oggetti: [], indossa: [] } });
  assert.equal(Q.def.scores.des, 14); assert.equal(Q.def.ca, 12, "la CA segue la Destrezza del talento");
});
test("stirpe personalizzata: +2 a una, un talento, e la vista al buio o un'abilità", () => {
  const s = { razza: "stirpe", liberiDue: ["for"], talento: { feat: "allerta" } };
  assert.ok(problemi({ ...BASE, ...s }, CLASSI).some(t => /altro ha/i.test(t)));
  const buio = crea({ ...s, variante: "scuro" }); assert.equal(buio.def.scores.for, 17); assert.ok(buio.kv.some(([k, v]) => k === "Sensi" && /18 m/.test(v)));
  assert.ok(problemi({ ...BASE, ...s, variante: "abilita" }, CLASSI).some(t => /abilit/i.test(t)));
  assert.ok(crea({ ...s, variante: "abilita", abilitaRazza: ["Arcano"] }).skills.includes("Arcano"));
  assert.ok(problemi({ ...BASE, ...s, variante: "scuro", liberiDue: [] }, CLASSI).some(t => /\+2/.test(t)));
});
test("i lignaggi di Ravenloft: +2 e +1, oppure +1 a tre; mai due volte alla stessa", () => {
  assert.deepEqual(bonusRazza({ razza: "dhampir", variante: "due", liberiDue: ["des"], liberi: ["des", "car"] }), { for: 0, des: 2, cos: 0, int: 0, sag: 0, car: 1 });
  assert.deepEqual(bonusRazza({ razza: "dhampir", variante: "tre", liberi: ["des", "car", "sag"] }), { for: 0, des: 1, cos: 0, int: 0, sag: 1, car: 1 });
  const { X, C, S } = nasce({ razza: "dhampir", variante: "due", liberiDue: ["cos"], liberi: ["des"], abilitaRazza: ["Furtività", "Inganno"] }, 5);
  const m = X.atk.find(a => a.n === "Morso vampirico"); assert.equal(m.hit, 3 + 3, "con la Costituzione");
  assert.ok(!S.inv.includes("Morso vampirico"), "un morso non sta nello zaino");
  assert.deepEqual(C.risorse(5, X, S).filter(r => r.k === "morso").map(r => r.max), [3], "quanto il bonus di competenza");
});
test("armatura naturale: vale senza armatura, lo scudo si somma, e con una classe che si difende da sola conta la migliore", () => {
  const nudo = { equip: { armi: [], oggetti: ["Scudo"], indossa: [] } };
  assert.equal(nasce({ razza: "tortle", ...nudo }).X.ca, 17); assert.equal(nasce({ razza: "lucertoloide", abilitaRazza: ["Natura", "Furtività"], ...nudo }).X.ca, 14);
  assert.equal(nasce({ razza: "tortle", equip: { armi: [], oggetti: ["Scudo"], indossa: ["Scudo"] } }).X.ca, 19);
  assert.equal(nasce({ razza: "tortle", classe: "barbaro", abilita: ["Atletica", "Percezione"], ...nudo }).X.ca, 17, "17 è più di 10 + 1 + 2");
  assert.equal(crea({ razza: "tortle", ...nudo }).def.ca, 17);
});
test("il Tormentato sceglie due abilità tra quattro", () => {
  const b = abilita => ({ ...BASE, background: { id: "tormentato", abilita } });
  assert.deepEqual(problemi(b(["Arcano", "Religione"]), CLASSI), []); assert.ok(problemi(b(["Arcano", "Storia"]), CLASSI).some(t => /background/.test(t)));
  assert.deepEqual(crea({ background: { id: "tormentato", abilita: ["Arcano", "Religione"] } }).tags, ["Nano delle colline", "Tormentato"]);
});
test("ogni razza e ogni background si possono creare: nasce una scheda che funziona a ogni livello", () => {
  for (const r of RAZZE.filter(r => !r.altra)) for (const v of r.varianti || [{ id: "" }]) {
    const R = razzaDi(r.id, v.id), liberi = AB.filter(k => !(k in R.bonus)), ab = (R.abilitaTra || ABILITA.filter(n => !["Atletica", "Percezione", "Storia", "Acrobazia", "Intuizione", "Religione", ...(R.abilita || [])].includes(n))).slice(0, R.abilitaLibere || 0);
    const gia = [...(R.abilita || []), ...ab], due = CLASSI.guerriero.creazione.abilita.tra.filter(n => !gia.includes(n) && !["Intuizione"].includes(n)).slice(0, 2);
    const s = { ...BASE, razza: r.id, variante: v.id, liberiDue: liberi.slice(0, R.liberiDue || 0), liberi: liberi.slice(R.liberiDue || 0).slice(0, R.liberi || 0), abilitaRazza: ab, abilita: due, ...(R.talento ? { talento: { feat: "allerta" } } : {}) };
    assert.deepEqual(problemi(s, CLASSI), [], r.id);
    const P = creaPersonaggio(s, CLASSI); assert.deepEqual(JSON.parse(JSON.stringify(P)), P, `${r.id}: solo dati`);
    for (const L of [1, 3, 5, 20]) { const C = componi(P, CLASSI), S = normalizza(C.def, { level: L }), X = calcola(C, S); C.risorse(L, X, S).forEach(x => assert.ok(x.max > 0 && x.nome && x.testo, `${r.id} ${x.k}`)); assert.ok(C.feats(L, X, S).length); }
  }
  for (const b of BACKGROUND.filter(b => !b.altro)) assert.ok(b.privilegi.length === 1 && b.oggetti.length && b.testo, b.id);
});
