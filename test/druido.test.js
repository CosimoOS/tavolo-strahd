/* Il druido: tutti i circoli al 2° livello (dai manuali del gruppo), i loro incantesimi sempre pronti e le risorse.
   Nato dal problema di Petrus: al 2° livello da druido si potevano scegliere solo Terra e Luna, senza poter correggere. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { ELENCO } from "../js/classi/incantesimi.js";
import { CIRCOLI, TERRITORI } from "../js/classi/sottoclassi/druido.js";

const P = { id: "prova", name: "Prova", classe: "druido", stemma: "P", tags: [], kv: [], skills: [],
  def: { level: 1, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: { for: 10, des: 14, cos: 14, int: 10, sag: 16, car: 10 },
    styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], indossati: [] } };
const druido = (L, circolo, extra = {}) => {
  const C = componi(P, CLASSI, () => ({ tasha: true })), S = normalizza(P.def, { level: L, ...(circolo ? { sottoclassi: { druido: circolo } } : {}), ...extra });
  const X = calcola(C, S);
  return { C, S, X, magia: C.magie(L, X, S)[0], risorsa: k => C.risorse(L, X, S).find(r => r.k === k), privilegi: C.feats(L, X, S).map(f => f[0]) };
};
const pronti = v => v.magia.fissi.filter(i => i.liv).map(i => i.n);

test("al 2° livello il druido sceglie tra tutti i circoli, o ne scrive un altro", () => {
  const { C, S } = druido(1);
  const [c] = C.passo(S, "druido").scelte;
  assert.equal(c.tipo, "sottoclasse"); assert.equal(c.titolo, "Circolo druidico");
  assert.deepEqual(c.opzioni.map(o => o.id), ["terra", "luna", "spore", "stelle", "fiamma", "sogni", "pastore", "altra"]);
  assert.ok(c.opzioni.every(o => o.nome && o.testo));
  assert.deepEqual(C.passo(druido(2, "luna").S, "druido").scelte, [], "scelto il circolo, al 3° non si richiede");
});

test("chi aveva già scelto con la versione di prima (solo Terra o Luna) tiene il suo circolo", () => {
  const { petrus } = PERSONAGGI;
  const S = { ...structuredClone(petrus.def), level: 7, livelli: { ranger: 5, druido: 2 } };
  S.scelte.push({ livello: 7, classe: "druido", id: "circolo", valore: "luna" });
  const X = calcola(petrus, S);
  assert.match(petrus.sub, /Circolo della Luna/);
  assert.ok(petrus.feats(7, X, S).some(f => f[0] === "Forma selvatica da combattimento"));
  assert.ok(!petrus.passo(S, "druido").scelte.some(c => c.tipo === "sottoclasse"));
  /* e se lo cambia vale quello nuovo */
  S.sottoclassi = { druido: "stelle" }; calcola(petrus, S);
  assert.match(petrus.sub, /Circolo delle Stelle/);
});

test("Terra: un trucchetto in più, il territorio dal 3° livello, i suoi incantesimi sempre pronti", () => {
  assert.equal(druido(2, "luna").magia.trucchetti.limite, 2);
  assert.equal(druido(2, "terra").magia.trucchetti.limite, 3);
  const { C, S } = druido(2, "terra"), [t] = C.passo(S, "druido").scelte;
  assert.equal(t.id, "territorio");   // «terreno» è quello del ranger: Petrus li ha tutti e due
  assert.equal(t.opzioni.length, 8);
  assert.deepEqual(pronti(druido(9, "terra")), [], "senza territorio, niente incantesimi del circolo");
  const foresta = L => pronti(druido(L, "terra", { scelte: [{ livello: 3, classe: "druido", id: "territorio", valore: "foresta" }] }));
  assert.deepEqual(foresta(2), []);
  assert.deepEqual(foresta(3), ["Pelle di corteccia", "Movimenti del ragno"]);
  assert.equal(foresta(5).length, 4); assert.equal(foresta(7).length, 6);
  assert.deepEqual(foresta(9).slice(6), ["Comunione con la natura", "Passo arboreo"]);
  assert.equal(druido(2, "terra").risorsa("recuperoNaturale").max, 1);
});

test("ogni territorio ha otto incantesimi, due per livello, e ci sono tutti nell'elenco", () => {
  assert.equal(TERRITORI.length, 8);
  for (const t of TERRITORI) {
    assert.equal(t.incantesimi.length, 8, t.nome);
    assert.deepEqual(t.incantesimi.map(n => (ELENCO.find(i => i.n === n) || {}).liv), [2, 2, 3, 3, 4, 4, 5, 5], `${t.nome}: ${t.incantesimi}`);
  }
});

test("Luna: ci si trasforma con l'azione bonus e in bestie più forti", () => {
  assert.match(druido(2, "terra").risorsa("forma").testo, /^Azione: .*1\/4/);
  assert.match(druido(2, "luna").risorsa("forma").testo, /^Azione bonus: .*GS 1\b/);
  assert.match(druido(9, "luna").risorsa("forma").testo, /GS 3\b/);
});

test("i circoli che danno incantesimi sempre pronti li danno ai livelli giusti", () => {
  assert.deepEqual(pronti(druido(2, "spore")), []);
  assert.ok(druido(2, "spore").magia.fissi.some(i => i.n === "Tocco gelido" && i.giur));
  assert.deepEqual(pronti(druido(3, "spore")), ["Cecità/Sordità", "Riposo inviolato"]);
  assert.equal(pronti(druido(9, "spore")).length, 8);
  assert.deepEqual(druido(2, "stelle").magia.fissi.map(i => i.n), ["Guida", "Dardo tracciante"]);
  assert.deepEqual(pronti(druido(2, "fiamma")), ["Cura ferite", "Mani brucianti"]);
  assert.deepEqual(pronti(druido(9, "fiamma")).slice(-2), ["Colpo infuocato", "Cura ferite di massa"]);
  assert.equal(pronti(druido(9, "fiamma")).length, 10);
  /* quello che è sempre pronto non si sceglie tra i preparati */
  assert.ok(!druido(2, "fiamma").magia.lista.some(i => i.n === "Cura ferite"));
});

test("gli usi contati di ogni circolo sono risorse della scheda", () => {
  assert.equal(druido(2, "stelle").risorsa("dardoStelle").max, 2);          // bonus di competenza
  assert.equal(druido(5, "stelle").risorsa("dardoStelle").max, 3);
  assert.equal(druido(5, "stelle").risorsa("presagioCosmico"), undefined);
  assert.equal(druido(6, "stelle").risorsa("presagioCosmico").max, 3);
  assert.equal(druido(6, "spore").risorsa("infestazione").max, 3);          // Saggezza +3
  assert.equal(druido(10, "fiamma").risorsa("fiammeSpettrali").max, 4);
  assert.equal(druido(14, "fiamma").risorsa("fiammaVitale").max, 1);
  /* il balsamo è una riserva di dadi (un d6 per livello da druido): si spende a numeri, non a losanghe */
  assert.deepEqual(druido(7, "sogni").C.riserve(7).map(r => [r.k, r.max, r.riposo]), [["balsamo", 7, "lungo"]]);
  assert.equal(druido(2, "pastore").risorsa("totem").max, 1);
});

test("ogni circolo regge dal 2° al 20° livello e dice da che manuale viene", () => {
  for (const id of Object.keys(CIRCOLI)) {
    assert.ok(CIRCOLI[id].fonte, id);
    for (let L = 2; L <= 20; L++) {
      const v = druido(L, id);
      assert.ok(v.privilegi.length >= 3, `${id} ${L}`);
      v.C.feats(L, v.X, v.S).forEach(([t, d]) => assert.ok(t && typeof d === "string" && d.length > 10 && !/undefined|NaN/.test(d), `${id} ${L}: ${t} ${d}`));
      v.magia.fissi.forEach(i => assert.ok(i.t, `${id}: ${i.n} non è nell'elenco`));
    }
  }
});
