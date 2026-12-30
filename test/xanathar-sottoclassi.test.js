/* Le sottoclassi e i talenti di razza della Guida di Xanathar: che ci siano tutte, che contino nei numeri della scheda, e che
   ogni privilegio compaia nel momento giusto del turno. Che ogni livello di ognuna funzioni lo prova sottoclassi.test.js. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { incantesimiDi } from "../js/classi/incantesimi.js";
import { datiTurno } from "../js/regole/datiTurno.js";
import { possibilita } from "../js/regole/possibilita.js";
import { riposo } from "../js/regole/riposo.js";
import { origineResistenze } from "../js/regole/origine.js";
import { TALENTI, talentiDisponibili, talento, requisiti } from "../js/regole/talenti.js";

const SCORES = { for: 16, des: 14, cos: 14, int: 16, sag: 14, car: 16 };
const P = (classe, tags = []) => ({ id: "prova", name: "Prova", classe, stemma: "P", tags, kv: [], skills: ["Arcano", "Percezione", "Storia"],
  def: { level: 1, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: SCORES, styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], indossati: [] } });
const pg = (classe, L, sotto, extra = {}, tags = []) => {
  const C = componi(P(classe, tags), CLASSI, () => ({ tasha: true })), S = normalizza(P(classe, tags).def, { level: L, ...(sotto ? { sottoclassi: { [classe]: sotto } } : {}), ...extra }), X = calcola(C, S);
  return { C, S, X, testo: n => (C.feats(L, X, S).find(f => f[0] === n) || [])[1], risorsa: k => [...C.risorse(L, X, S), ...C.riserve(L, X, S)].find(r => r.k === k), magia: C.magie(L, X, S)[0],
    ab: n => X.skills.find(s => s.n === n), extra: id => C.extraDanni(L, X, S).find(e => e.id === id) };
};
const fatta = (classe, livello, id, valore) => ({ livello, classe, id, valore, al: livello });
const SEZIONI = ["prima", "colpisci", "bonus", "azioni", "reazioni", "sempre"];
const turno = v => { const p = possibilita(datiTurno(v.C, v.S, { munizioniInfinite: true }), { chiave: "s:1:0" });
  return { dove: n => SEZIONI.find(k => p[k].some(x => x.nome === n)) || null, voce: n => SEZIONI.flatMap(k => p[k]).find(x => x.nome === n) }; };
const arma = (n, altro = {}) => ({ id: "w1", n, t: "Taglienti", ab: "for", dice: [1, 8], magic: 0, ...altro });

const TUTTE = {
  barbaro: { guardiano: "Ancestral Guardian", tempesta: "Storm Herald", zelota: "Zealot" }, bardo: { fascino: "Glamour", spade: "Swords", sussurri: "Whispers" },
  chierico: { forgia: "Forge", tomba: "Grave" }, druido: { sogni: "Dreams", pastore: "Shepherd" }, guerriero: { "arciere-arcano": "Arcane Archer", cavaliere: "Cavalier", samurai: "Samurai" },
  ladro: { inquisitore: "Inquisitive", stratega: "Mastermind", esploratore: "Scout", spadaccino: "Swashbuckler" }, mago: { "magia-guerra": "War Magic" },
  monaco: { "maestro-ubriaco": "Drunken Master", kensei: "Kensei", "anima-solare": "Sun Soul" }, paladino: { conquista: "Conquest", redenzione: "Redemption" },
  ranger: { "cacciatore-tenebre": "Gloom Stalker", "viandante-orizzonte": "Horizon Walker", "uccisore-mostri": "Monster Slayer" },
  stregone: { "anima-divina": "Divine Soul", ombra: "Shadow Magic", tempesta: "Storm Sorcery" }, warlock: { celestiale: "Celestial", "lama-maledetta": "Hexblade" },
};
test("le sottoclassi della Guida di Xanathar ci sono tutte, con il nome inglese accanto", () => {
  assert.equal(Object.values(TUTTE).flatMap(Object.keys).length, 31);   // le 29 nuove e i due circoli del druido
  for (const [classe, sue] of Object.entries(TUTTE)) for (const [id, en] of Object.entries(sue)) {
    const s = (CLASSI[classe].sottoclassi || {})[id]; assert.ok(s, `${classe}/${id}`); assert.equal(s.fonte, "Guida di Xanathar", id); assert.ok(s.testo.includes(`In inglese: ${en}`), `${id}: manca «${en}»`);
    assert.ok(!/chiedi al master|da controllare/i.test(s.testo + s.fonte), id);
  }
});

test("quello che danno si vede nei numeri: iniziativa, tiri salvezza, abilità, velocità, CA, attacchi", () => {
  const nuda = c => pg(c, 9).X;
  assert.equal(pg("ranger", 3, "cacciatore-tenebre").X.ini, 4); assert.equal(pg("ladro", 3, "spadaccino").X.ini, 5); assert.equal(pg("mago", 2, "magia-guerra").X.ini, 5);
  assert.equal(pg("ladro", 3, "spadaccino", { scores: { ...SCORES, car: 8 } }).X.ini, 2, "un Carisma basso non toglie niente");
  assert.deepEqual([6, 7].map(l => pg("ranger", l, "cacciatore-tenebre").X.tsComp.sag), [false, true]); assert.deepEqual([6, 7].map(l => pg("guerriero", l, "samurai").X.tsComp.sag), [false, true]);
  assert.equal(pg("guerriero", 7, "samurai").ab("Persuasione").v, 3 + 2, "la Saggezza nelle prove di Persuasione");
  const e = pg("ladro", 9, "esploratore"); assert.ok(e.ab("Natura").m && e.ab("Sopravvivenza").m); assert.equal(parseFloat(e.X.vel), parseFloat(nuda("ladro").vel) + 3);
  assert.ok(pg("monaco", 3, "maestro-ubriaco").ab("Intrattenere").p); assert.equal(pg("bardo", 6, "spade").X.perAzione, 2); assert.equal(pg("bardo", 3, "spade").C.percorso(pg("bardo", 3, "spade").S).some(r => r.def.tipo === "stile"), true);
  const piastre = { indossati: ["armatura completa"], inv: ["Armatura completa"] }, forgia = l => pg("chierico", l, "forgia", piastre).X.ca;
  assert.deepEqual([forgia(5), forgia(6)], [18, 19]); assert.equal(pg("chierico", 6, "forgia").X.ca, pg("chierico", 5, "forgia").X.ca, "solo con l'armatura pesante");
  assert.deepEqual(pg("chierico", 6, "forgia").X.res, ["Fuoco"]); assert.deepEqual(pg("stregone", 6, "tempesta").X.res, ["Fulmine", "Tuono"]); assert.deepEqual(pg("warlock", 6, "celestiale").X.res, ["Radioso"]);
  const araldo = a => pg("barbaro", 6, "tempesta", { scelte: [fatta("barbaro", 3, "ambiente-tempesta", a)] }).X.res;
  assert.deepEqual([araldo("deserto"), araldo("mare"), araldo("tundra")], [["Fuoco"], ["Fulmine"], ["Freddo"]]);
});

test("la Lama del Sortilegio usa il Carisma, ma non con le armi a due mani se non ha il Patto della Lama", () => {
  const colpo = (a, scelte = []) => pg("warlock", 3, "lama-maledetta", { scores: { ...SCORES, for: 10, des: 10 }, weapons: [a], scelte }).X.atk[0].hit;
  assert.equal(colpo(arma("Spada lunga")), 5); assert.equal(colpo(arma("Spadone", { mani: 2 })), 2);
  assert.equal(colpo(arma("Spadone", { mani: 2 }), [fatta("warlock", 3, "dono-patto", "lama")]), 5);
});

test("i danni in più si propongono quando si attacca", () => {
  const p = (c, l, s, id, scelte = []) => { const e = pg(c, l, s, { scelte }).extra(id); return e && [e.parti[0].n, e.parti[0].f, e.parti[0].mod || 0, e.parti[0].t]; };
  assert.deepEqual(p("barbaro", 5, "zelota", "furia-divina", [fatta("barbaro", 3, "furia-divina", "necrotici")]), [1, 6, 2, "necrotici"]); assert.deepEqual(p("barbaro", 3, "zelota", "furia-divina"), [1, 6, 1, "radianti"]);
  assert.deepEqual([3, 5, 10, 15].map(l => p("bardo", l, "sussurri", "lame-psichiche-bardo")[0]), [2, 3, 5, 8]); assert.deepEqual(p("bardo", 5, "spade", "fioritura"), [1, 8, 0, "arma"]);
  assert.deepEqual(p("chierico", 14, "forgia", "colpo-divino"), [2, 8, 0, "fuoco"]); assert.deepEqual(p("ranger", 3, "cacciatore-tenebre", "agguato-tenebre"), [1, 8, 0, "arma"]);
  assert.deepEqual([3, 11].map(l => p("ranger", l, "viandante-orizzonte", "guerriero-planare")[0]), [1, 2]); assert.deepEqual(p("ranger", 3, "uccisore-mostri", "preda-uccisore"), [1, 6, 0, "arma"]);
  assert.deepEqual(p("ladro", 17, "inquisitore", "occhio-debolezza"), [3, 6, 0, "arma"]); assert.equal(p("ladro", 13, "inquisitore", "occhio-debolezza"), undefined);
  assert.deepEqual(p("monaco", 6, "kensei", "colpo-abile"), [1, 6, 0, "arma"]);
  const sole = pg("monaco", 5, "anima-solare").X.atk.find(a => a.n === "Dardo del sole radioso"); assert.deepEqual([sole.dice, sole.hit, sole.ranged], [[1, 6], 5, true]);
});

test("incantesimi: quelli dati dalla sottoclasse, e l'Anima divina impara anche dal chierico", () => {
  const pronti = (c, l, s, scelte = []) => pg(c, l, s, { scelte }).magia.fissi.map(i => i.n);
  assert.ok(pronti("chierico", 5, "forgia").includes("Arma elementale")); assert.ok(pronti("chierico", 1, "tomba").includes("Salvare i morenti")); assert.ok(pronti("ranger", 9, "cacciatore-tenebre").includes("Paura"));
  assert.ok(pronti("paladino", 5, "redenzione").includes("Calmare emozioni")); assert.ok(!pronti("stregone", 2, "ombra").includes("Oscurità")); assert.ok(pronti("stregone", 3, "ombra").includes("Oscurità"));
  assert.deepEqual(pronti("stregone", 1, "anima-divina", [fatta("stregone", 1, "affinita-divina", "bene")]), ["Cura ferite"]);
  const d = pg("stregone", 3, "anima-divina").magia; assert.ok(d.lista.some(i => i.n === "Arma spirituale")); assert.ok(d.trucchetti.lista.some(i => i.n === "Fiamma sacra")); assert.ok(incantesimiDi("chierico").length > 50);
  assert.ok(!pg("stregone", 3, "ombra").magia.trucchetti.lista.some(i => i.n === "Fiamma sacra"));
  const w = pg("warlock", 1, "celestiale"); assert.ok(w.magia.lista.some(i => i.n === "Cura ferite")); assert.ok(w.magia.fissi.some(i => i.n === "Fiamma sacra")); assert.equal(w.risorsa("luceGuaritrice").max, 2);
  assert.deepEqual([5, 6].map(l => pg("warlock", l, "celestiale").C.bonusIncantesimo("Fiamma sacra", pg("warlock", l, "celestiale").X, pg("warlock", l, "celestiale").S)), [0, 3]);
});

test("ogni privilegio compare nel momento giusto del turno, con i suoi usi", () => {
  const RIGHE = [
    ["barbaro", "guardiano", 3, "Protettori ancestrali", "colpisci"], ["barbaro", "guardiano", 6, "Spiriti protettori", "reazioni"], ["barbaro", "tempesta", 3, "Aura tempestosa", "bonus"],
    ["barbaro", "zelota", 10, "Presenza zelante", "prima", "presenzaZelante", 1], ["bardo", "fascino", 3, "Manto di ispirazione", "bonus", "ispirazione", 1], ["bardo", "fascino", 6, "Manto di maestà", "bonus", "mantoMaesta", 1],
    ["bardo", "spade", 3, "Virtuosismo della lama", "colpisci", "ispirazione", 1], ["bardo", "sussurri", 3, "Lame psichiche", "colpisci", "ispirazione", 1], ["bardo", "sussurri", 14, "Conoscenze dell'ombra", "azioni", "tradizioneOmbra", 1],
    ["chierico", "tomba", 2, "Incanalare divinità: Verso la tomba", "azioni", "canale", 1], ["chierico", "tomba", 6, "Sentinella alla porta della morte", "reazioni", "sentinellaMorte", 1], ["chierico", "tomba", 1, "Occhi della tomba", "azioni", "occhiTomba", 1],
    ["guerriero", "samurai", 3, "Spirito combattivo", "prima", "spiritoCombattivo", 1], ["guerriero", "samurai", 18, "Forza di fronte alla morte", "reazioni", "forzaMorte", 1], ["guerriero", "cavaliere", 7, "Manovra protettrice", "reazioni", "manovraProtezione", 1],
    ["guerriero", "arciere-arcano", 7, "Tiro curvo", "bonus"], ["ladro", "stratega", 13, "Fuorviare", "reazioni"], ["ladro", "esploratore", 3, "Schermagliatore", "reazioni"], ["ladro", "inquisitore", 3, "Combattimento intuitivo", "bonus"],
    ["ladro", "spadaccino", 9, "Spavalderia", "azioni"], ["mago", "magia-guerra", 2, "Deviazione arcana", "reazioni"], ["monaco", "maestro-ubriaco", 6, "Ridirigere attacco", "reazioni", "ki", 1], ["monaco", "kensei", 11, "Affilare la lama", "prima", "ki", 1],
    ["monaco", "anima-solare", 11, "Esplosione solare", "azioni"], ["monaco", "anima-solare", 17, "Scudo solare", "reazioni"], ["paladino", "conquista", 3, "Incanalare divinità: Presenza conquistatrice", "azioni", "canale", 1],
    ["paladino", "conquista", 3, "Incanalare divinità: Colpo guidato", "sempre", "canale", 1], ["paladino", "redenzione", 3, "Incanalare divinità: Intimorire i violenti", "reazioni", "canale", 1], ["paladino", "redenzione", 7, "Aura del guardiano", "reazioni"],
    ["ranger", "viandante-orizzonte", 3, "Combattente planare", "prima"], ["ranger", "viandante-orizzonte", 7, "Passo etereo", "bonus", "passoEtereo", 1], ["ranger", "uccisore-mostri", 3, "Preda dell'uccisore", "bonus"], ["ranger", "uccisore-mostri", 3, "Percezione del cacciatore", "azioni", "sensiCacciatore", 1],
    ["stregone", "ombra", 6, "Segugio dei presagi nefasti", "bonus", "stregoneria", 3], ["stregone", "ombra", 14, "Camminare nelle ombre", "bonus"], ["stregone", "tempesta", 1, "Magia tempestosa", "bonus"], ["stregone", "anima-divina", 18, "Recupero ultraterreno", "bonus", "recuperoUltraterreno", 1],
    ["warlock", "celestiale", 1, "Luce guaritrice", "bonus", "luceGuaritrice", 1], ["warlock", "lama-maledetta", 1, "Maledizione della lama del sortilegio", "prima", "maledizioneLama", 1], ["warlock", "lama-maledetta", 10, "Armatura dei sortilegi", "reazioni"],
  ];
  for (const [c, s, l, nome, dove, k, costo] of RIGHE) { const v = pg(c, l, s), t = turno(v), chi = `${s} ${l}: ${nome}`; assert.ok(v.testo(nome), `${chi}: non c'è`); assert.equal(t.dove(nome), dove, `${chi} · ${v.testo(nome)}`);
    const u = t.voce(nome).uso; assert.equal(u ? u.k : undefined, k, chi); if (k) assert.equal(u.costo, costo, `${chi}: costo`); }
});

test("Arciere arcano: due tiri al 3° livello, un altro al 7°, 10°, 15° e 18°, e sono più forti dal 18°", () => {
  const s = CLASSI.guerriero.sottoclassi["arciere-arcano"], c = (l, scelte = []) => s.scelte(l, { scelte }, {}).find(x => x.id === "tiri-arcani");
  assert.deepEqual([3, 7, 10, 15, 18].map(l => (c(l) || {}).quante || 0), [2, 1, 1, 1, 1]); assert.equal(c(4), undefined); assert.equal(c(3).opzioni.length, 8);
  const con = l => pg("guerriero", l, "arciere-arcano", { scelte: [fatta("guerriero", 3, "tiri-arcani", ["esplosiva", "ombra"])] });
  assert.match(con(3).testo("Tiro arcano: Freccia esplosiva"), /2d6/); assert.match(con(18).testo("Tiro arcano: Freccia esplosiva"), /4d6/); assert.equal(turno(con(3)).dove("Tiro arcano: Freccia esplosiva"), "colpisci");
  assert.deepEqual([con(3).risorsa("tiriArcani").max, con(3).risorsa("tiriArcani").riposo], [2, "breve"]); assert.equal(turno(con(3)).voce("Tiro arcano: Freccia esplosiva").uso.k, "tiriArcani");
});

test("Magia della Guerra: dopo un riposo lungo resta una scarica sola, dopo uno breve se ne ha almeno una", () => {
  const v = sp => pg("mago", 6, "magia-guerra", { scariche: sp }), dopo = (sp, q) => { const x = v(sp), c = riposo(x.C, x.S, q).campi; return 3 - ("scariche" in c ? c.scariche : sp); };
  assert.equal(v(0).risorsa("scariche").max, 3); assert.deepEqual([dopo(0, "lungo"), dopo(2, "lungo"), dopo(3, "lungo")], [1, 1, 1]); assert.deepEqual([dopo(3, "breve"), dopo(2, "breve"), dopo(0, "breve")], [1, 1, 3]);
});

/* ---------- i talenti delle razze ---------- */
test("i quindici talenti di razza dicono a chi spettano, e gli altri li vedono con quello che servirebbe", () => {
  const suoi = TALENTI.filter(t => t.fonte === "Xanathar"); assert.equal(suoi.length, 15); assert.ok(suoi.every(t => t.req.popolo && requisiti(t)));
  const puo = (id, ...etichette) => talentiDisponibili({ scores: SCORES, etichette }).some(t => t.id === id);
  assert.ok(puo("precisione-elfica", "Elfo dei boschi")); assert.ok(puo("precisione-elfica", "Mezzelfa")); assert.ok(!puo("precisione-elfica", "Umana", "Paladina")); assert.ok(puo("prodigio", "Umana")); assert.ok(puo("prodigio", "Umano variante"));
  assert.ok(puo("magia-drow", "Elfa oscura")); assert.ok(!puo("magia-drow", "Elfo alto")); assert.ok(puo("agilita-tozza", "Gnomo delle rocce")); assert.ok(puo("furia-orchesca", "Mezzorca")); assert.ok(!puo("magia-boschi", "Elfo alto"));
  assert.equal(requisiti(talento("prodigio")), "essere un mezzelfo, un mezzorco o un umano"); assert.ok(talentiDisponibili({ scores: SCORES }).length > 40);
});
test("la Costituzione infernale e la Pelle di drago contano sulla scheda", () => {
  const con = feat => pg("guerriero", 4, null, { asi: [{ level: 4, feat, scelta: "cos" }] }, ["Tiefling"]), t = con("costituzione-infernale");
  assert.deepEqual(t.X.res, ["Freddo", "Veleno"]); assert.equal(origineResistenze(t.C, t.S, t.X)[0][1], "Costituzione infernale");
  assert.equal(con("pelle-drago").X.ca, 15); assert.equal(pg("guerriero", 4).X.ca, 12);
  assert.equal(pg("guerriero", 4, null, { asi: [{ level: 4, feat: "agilita-tozza", scelta: "des", abilita: ["Acrobazia"] }] }).X.vel, "10,5 m");
});
