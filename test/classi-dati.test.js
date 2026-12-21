/* Test di ciò che serve alle classi scritte come dati: sottoclasse scelta salendo di livello, magia del patto,
   maestria, factotum, difesa senza armatura, tiri salvezza e danni in più, privilegi scritti a mano.
   Usano una classe finta, così non dipendono dai testi delle classi vere. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { livelloPrima } from "../js/regole/livelli.js";
import { scelteElenco } from "../js/classi/comune.js";

const finta = {
  id: "finta", nome: "Finta", dadoVita: 8, pfMedia: 5, ts: ["des", "int"], armature: ["leggera"], magia: () => true, incantatore: "patto",
  asi: [4], stileAl: 0, attacchi: () => 1, sottoclasseAl: 3, nomeSottoclasse: "Via",
  risorse: L => [{ k: "slot" + Math.min(5, Math.ceil(L / 2)), nome: "Slot del patto", testo: "riposo breve", max: L >= 2 ? 2 : 1, riposo: "breve" }],
  factotum: l => l >= 2, tsExtra: l => l >= 14 ? ["for", "cos", "sag", "car"] : [],
  caSenzaArmatura: { nome: "Difesa senza armatura", car: "sag", scudo: false },
  extraDanni: l => [{ id: "furtivo", nome: "Colpo", parti: [{ n: Math.ceil(l / 2), f: 6, t: "arma" }], volte: "turno" }],
  novita: () => [], privilegi: () => [], scelte: () => [],
  sottoclassi: {
    una: {
      nome: "Via Una", testo: "La prima via.",
      novita: l => l === 3 ? [["Dono", "Un dono."]] : [], privilegi: L => L >= 3 ? [["Dono", "Un dono."]] : [],
      scelte: l => l === 3 ? [{ id: "dono", titolo: "Quale dono?", opzioni: [{ id: "a", nome: "A" }, { id: "b", nome: "B" }] }] : [],
    },
  },
};
const P = (extra = {}) => ({
  id: "x", name: "Prova", classe: "finta", stemma: "P", tags: [], kv: [], skills: ["Furtività", "Percezione"],
  def: { level: 1, maxhp: 8, hp: 8, ca: 10, speed: "9 m", scores: { for: 10, des: 16, cos: 12, int: 10, sag: 16, car: 8 },
    styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [] },
  ...extra,
});
const crea = extra => componi(P(extra), { ...CLASSI, finta });
const abilita = (X, n) => X.skills.find(s => s.n === n);

test("magia del patto: gli slot sono quelli scritti dalla classe e tornano col riposo breve", () => {
  const C = crea(), S = normalizza(C.def, { level: 5 });
  const slot = C.risorse(5, calcola(C, S), S).filter(r => /^slot\d$/.test(r.k));
  assert.deepEqual(slot.map(r => [r.k, r.max, r.riposo]), [["slot3", 2, "breve"]]);
});

test("sottoclasse: si sceglie al livello giusto, tra quelle scritte oppure un'altra", () => {
  const C = crea(), S = normalizza(C.def, { level: 2 });
  const st = C.passo(S, "finta");
  const sc = st.scelte.find(c => c.id === "sottoclasse");
  assert.equal(sc.titolo, "Via");
  assert.deepEqual(sc.opzioni.map(o => o.id), ["una", "altra"]);
  assert.equal(st.novita.some(n => n[0] === "Dono"), false, "finché non si sceglie, niente privilegi di sottoclasse");
  assert.equal(st.scelte.some(c => c.id === "dono"), false);
  const con = C.passo(S, "finta", "una");
  assert.ok(con.novita.some(n => n[0] === "Dono"));
  assert.ok(con.scelte.some(c => c.id === "dono"), "scelta la sottoclasse, compaiono le sue scelte di quel livello");
  assert.equal(C.passo(S, "finta", "altra").scelte.some(c => c.id === "dono"), false);
  /* ai livelli dove non si sceglie, niente domanda */
  assert.equal(C.passo(normalizza(C.def, { level: 3, sottoclassi: { finta: "una" } }), "finta").scelte.some(c => c.id === "sottoclasse"), false);
});

test("sottoclasse: chi ce l'ha già scritta nel personaggio non la sceglie di nuovo", () => {
  const C = crea({ sottoclasse: "una" });
  assert.equal(C.passo(normalizza(C.def, { level: 2 }), "finta").scelte.some(c => c.id === "sottoclasse"), false);
});

test("sottoclasse scelta: i suoi privilegi entrano nella scheda e il nome si vede dal livello in cui si sceglie", () => {
  const C = crea();
  let S = normalizza(C.def, { level: 2 }); calcola(C, S);
  assert.equal(C.sub, "", "al 2° livello non ce l'ha ancora");
  S = normalizza(C.def, { level: 3, sottoclassi: { finta: "una" } }); let X = calcola(C, S);
  assert.equal(C.sub, "Via Una");
  assert.ok(C.feats(3, X, S).some(f => f[0] === "Dono"));
  S = normalizza(C.def, { level: 3, sottoclassi: { finta: "Via del Drago Ubriaco" } }); X = calcola(C, S);
  assert.equal(C.sub, "Via del Drago Ubriaco", "una sottoclasse scritta a mano si vede col suo nome");
  assert.equal(C.feats(3, X, S).some(f => f[0] === "Dono"), false, "…e non porta privilegi: si aggiungono a mano");
});

test("tornare indietro di un livello rimette anche la sottoclasse com'era", () => {
  const scores = { for: 10, des: 16, cos: 12, int: 10, sag: 16, car: 8 };
  const prima = { level: 2, maxhp: 14, scores, styles: [], asi: [], scelte: [], livelli: null, sottoclassi: null };
  const S = { level: 3, maxhp: 20, hp: 20, scores, styles: [], asi: [], scelte: [], sottoclassi: { finta: "una" }, history: [prima] };
  assert.equal(livelloPrima(S).sottoclassi, null);
  /* le schede salite prima di questa novità non hanno la voce: la sottoclasse non si tocca */
  const { sottoclassi, ...vecchia } = prima;
  assert.equal(livelloPrima({ ...S, history: [vecchia] }).sottoclassi, undefined);
});

test("maestria: nelle abilità scelte il bonus di competenza vale doppio", () => {
  const C = crea(), S = normalizza(C.def, { level: 1, scelte: [{ livello: 1, classe: "finta", id: "maestria", valore: ["Furtività"] }] });
  const X = calcola(C, S);
  assert.equal(abilita(X, "Furtività").v, 3 + 2 + 2);
  assert.equal(abilita(X, "Furtività").m, true);
  assert.equal(abilita(X, "Percezione").v, 3 + 2);
  assert.equal(X.pp, 15);
  /* messa a mano dalla scheda (Modifica), vale lo stesso; e conta per la Percezione passiva */
  const X2 = calcola(C, normalizza(C.def, { chi: { maestrie: ["Percezione"] } }));
  assert.equal(abilita(X2, "Percezione").v, 3 + 2 + 2);
  assert.equal(X2.pp, 17);
});

test("factotum: metà del bonus di competenza (per difetto) alle prove senza competenza e all'iniziativa", () => {
  const C = crea();
  const X1 = calcola(C, normalizza(C.def, { level: 1 }));
  assert.equal(abilita(X1, "Arcano").v, 0);
  assert.equal(X1.ini, 3);
  const X5 = calcola(C, normalizza(C.def, { level: 5 }));
  assert.equal(abilita(X5, "Arcano").v, 1, "competenza +3: metà per difetto è 1");
  assert.equal(abilita(X5, "Furtività").v, 3 + 3, "dove c'è la competenza non si aggiunge altro");
  assert.equal(X5.ini, 3 + 1);
});

test("tiri salvezza che la classe aggiunge salendo", () => {
  const C = crea();
  assert.equal(calcola(C, normalizza(C.def, { level: 13 })).saves.sag, 3);
  assert.equal(calcola(C, normalizza(C.def, { level: 14 })).saves.sag, 3 + 5);
});

test("difesa senza armatura: 10 + Destrezza + la caratteristica della classe, se non si indossa un'armatura", () => {
  const C = crea();
  const nuda = calcola(C, normalizza(C.def, { indossati: [] }));
  assert.equal(nuda.ca, 10 + 3 + 3);
  assert.ok(nuda.voci.some(v => v[0] === "Difesa senza armatura"));
  assert.equal(calcola(C, normalizza(C.def, { inv: ["Armatura di cuoio"], indossati: ["armatura di cuoio"] })).ca, 11 + 3);
  assert.equal(calcola(C, normalizza(C.def, { inv: ["Scudo"], indossati: ["scudo"] })).ca, 10 + 3 + 2, "questa classe con lo scudo la perde");
  /* una classe che la tiene anche con lo scudo, e una che parte da 13 */
  const conScudo = componi(P(), { ...CLASSI, finta: { ...finta, caSenzaArmatura: { nome: "Difesa senza armatura", car: "cos" } } });
  assert.equal(calcola(conScudo, normalizza(conScudo.def, { inv: ["Scudo"], indossati: ["scudo"] })).ca, 10 + 3 + 1 + 2);
  const scaglie = componi(P(), { ...CLASSI, finta: { ...finta, caSenzaArmatura: { nome: "Resilienza draconica", base: 13 } } });
  assert.equal(calcola(scaglie, normalizza(scaglie.def, { indossati: [] })).ca, 13 + 3);
  /* finché la CA è scritta a mano (schede di prima) non cambia niente */
  assert.equal(calcola(C, normalizza(C.def, { ca: 14 })).ca, 14);
});

test("danni in più che la classe dà a un colpo (es. attacco furtivo)", () => {
  const C = crea(), S = normalizza(C.def, { level: 5 });
  assert.deepEqual(C.extraDanni(5, calcola(C, S), S).map(e => [e.id, e.parti[0].n, e.volte]), [["furtivo", 3, "turno"]]);
});

test("privilegi scritti a mano: stanno sulla scheda come dati", () => {
  const C = crea(), S = normalizza(C.def, { privilegi: [["Scurovisione", "Vede al buio entro 18 m."]] });
  assert.ok(C.feats(1, calcola(C, S), S).some(f => f[0] === "Scurovisione" && /18 m/.test(f[1])));
});

test("abilità prese con una scelta: contano come competenze", () => {
  const C = crea(), S = normalizza(C.def, { level: 3, scelte: [{ livello: 3, classe: "finta", id: "abilita-via", valore: ["Arcano", "Storia"] }] });
  const X = calcola(C, S);
  assert.equal(abilita(X, "Arcano").p, true);
  assert.equal(abilita(X, "Storia").v, 0 + 2);
  assert.deepEqual(scelteElenco(S, "abilita-via"), ["Arcano", "Storia"]);
});

test("incantesimi: l'elenco può dipendere dalla sottoclasse e dal livello, e la sottoclasse può darne in più", () => {
  const maga = { ...finta, id: "maga", carMagia: "sag", magiaTesto: () => "", quantiConosciuti: l => l + 1, maxLivelloIncantesimi: () => 1,
    incantesimiClasse: (opz, sotto, L) => [{ n: "Base", liv: 1, t: "" }, ...(sotto === "una" ? [{ n: "Della via", liv: 1, t: "" }] : []), ...(L >= 10 ? [{ n: "Segreto", liv: 1, t: "" }] : [])],
    sottoclassi: { una: { ...finta.sottoclassi.una, incantesimiInPiu: l => l >= 6 ? 2 : 0 } } };
  const C = componi({ ...P(), classe: "maga" }, { ...CLASSI, maga });
  const magia = (L, sotto) => { const S = normalizza(C.def, { level: L, ...(sotto ? { sottoclassi: { maga: sotto } } : {}) }); return C.magie(L, calcola(C, S), S)[0]; };
  assert.deepEqual(magia(3).lista.map(i => i.n), ["Base"]);
  assert.deepEqual(magia(3, "una").lista.map(i => i.n), ["Base", "Della via"]);
  assert.deepEqual(magia(10, "una").lista.map(i => i.n), ["Base", "Della via", "Segreto"]);
  assert.equal(magia(5, "una").limite, 6);
  assert.equal(magia(6, "una").limite, 7 + 2);
  assert.equal(magia(6).limite, 7);
});

test("colpo senz'armi: il dado lo dà la classe (arti marziali) e si usa la migliore tra Forza e Destrezza", () => {
  const monaca = { ...finta, id: "monaca", colpoSenzArmi: l => ({ dadi: [1, l >= 5 ? 6 : 4], ab: "fin" }) };
  const arma = { id: "w1", n: "Colpo senz'armi", t: "Contundenti", note: "1 danno + Forza", ab: "for", dice: [1, 1], magic: 0 };
  const spada = { id: "w2", n: "Spada corta", t: "Perforanti", note: "", ab: "fin", dice: [1, 6], magic: 0 };
  const C = componi({ ...P(), classe: "monaca" }, { ...CLASSI, monaca });
  const colpo = L => calcola(C, normalizza(C.def, { level: L, weapons: [arma, spada] })).atk.find(a => a.id === "w1");
  assert.deepEqual(colpo(1).dice, [1, 4]);
  assert.deepEqual(colpo(5).dice, [1, 6]);
  assert.equal(colpo(1).hit, 3 + 2, "Destrezza 16 (+3) più competenza, anche se l'arma è scritta con la Forza");
  assert.equal(colpo(1).mod, 3);
  assert.equal(colpo(1).d.includes("1 danno"), false, "la nota del colpo normale non vale più");
  /* le altre armi e le altre classi restano come sono */
  assert.deepEqual(calcola(C, normalizza(C.def, { level: 1, weapons: [arma, spada] })).atk.find(a => a.id === "w2").dice, [1, 6]);
  const D = crea(), normale = calcola(D, normalizza(D.def, { level: 1, weapons: [arma] })).atk[0];
  assert.deepEqual(normale.dice, [1, 1]); assert.equal(normale.hit, 0 + 2);
});

test("punti ferita in più a ogni livello: dalla sottoclasse e dal personaggio (razza)", () => {
  const dura = { ...finta, id: "dura", sottoclassi: { una: { ...finta.sottoclassi.una, pfPerLivello: 1 } } };
  const C = componi({ ...P(), classe: "dura" }, { ...CLASSI, dura }), S2 = normalizza(C.def, { level: 2 });
  assert.equal(C.passo(S2, "dura").pfExtra, 0);
  assert.equal(C.passo(S2, "dura", "una").pfExtra, 1, "la sottoclasse che si sta scegliendo conta subito");
  assert.equal(C.passo(normalizza(C.def, { level: 3, sottoclassi: { dura: "una" } }), "dura").pfExtra, 1);
  const nana = componi({ ...P({ pfPerLivello: 1 }), classe: "dura" }, { ...CLASSI, dura });
  assert.equal(nana.passo(normalizza(nana.def, { level: 3, sottoclassi: { dura: "una" } }), "dura").pfExtra, 2);
  assert.equal(crea().passo(S2, "finta").pfExtra, 0);
});

test("la sottoclasse può dare competenza in altre armature", () => {
  const corazzata = { ...finta, id: "corazzata", sottoclassi: { una: { ...finta.sottoclassi.una, armature: ["pesante"] } } };
  const C = componi({ ...P(), classe: "corazzata" }, { ...CLASSI, corazzata });
  calcola(C, normalizza(C.def, { level: 3 })); assert.deepEqual(C.armature, ["leggera"]);
  calcola(C, normalizza(C.def, { level: 3, sottoclassi: { corazzata: "una" } })); assert.deepEqual(C.armature, ["leggera", "pesante"]);
});
