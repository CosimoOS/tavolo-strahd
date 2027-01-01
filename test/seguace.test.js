import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza } from "../js/regole/base.js";
import { MOSTRI } from "../js/mostri/srd.js";
import { basi, creaSeguace, mancaSeguace, parla, SEGUACI } from "../js/regole/seguace.js";

const di = nome => MOSTRI.find(m => m.nome === nome);
const nuovo = (base, x = {}) => creaSeguace({ id: "nebbia", nome: " Nebbia ", stemma: "lupo", femminile: true, base: di(base), classe: "seguace-guerriero", ruolo: "attaccante", ts: "cos", abilita: ["Atletica", "Percezione"], livello: 1, ...x }, CLASSI);
const scheda = P => { const C = componi(P, CLASSI), S = normalizza(C.def, {}); return { C, S, X: calcola(C, S) }; };

test("Possono fare da seguace le creature libere con grado di sfida fino a 1/2, e non gli sciami", () => {
  const v = basi(MOSTRI);
  assert.ok(v.length > 80); assert.ok(v.every(m => ["0", "1/8", "1/4", "1/2"].includes(m.gs)));
  assert.ok(!v.some(m => /^Sciame/.test(m.nome)));
});
test("Esperto e Incantatore chiedono una creatura che parla", () => {
  assert.equal(parla(di("Lupo")), false); assert.equal(parla(di("Popolano")), true); assert.equal(parla(di("Pseudodrago")), false); assert.equal(parla(di("Goblin")), true);
  assert.match(mancaSeguace({ base: di("Lupo"), classe: "seguace-esperto" }, CLASSI), /parl/);
  assert.equal(mancaSeguace({ base: di("Lupo"), classe: "seguace-guerriero", ruolo: "difensore", ts: "for" }, CLASSI), "");
});
test("Un lupo guerriero al 1° livello: i numeri della creatura, e il suo morso tra gli attacchi", () => {
  const P = nuovo("Lupo"), { X, S, C } = scheda(P);
  assert.equal(P.name, "Nebbia"); assert.equal(P.png, true); assert.equal(S.level, 1);
  assert.equal(S.maxhp, 11); assert.equal(X.ca, 13); assert.equal(C.hitDie, 8);
  const m = X.atk.find(a => a.n === "Morso"); assert.ok(m); assert.equal(m.hit, 6, "des +2, competenza +2, attaccante +2");
  assert.ok(C.skills.includes("Furtività") && C.skills.includes("Atletica"));
  assert.ok(P.privilegi.some(p => p[0] === "Tattiche del branco"));
  assert.ok(!P.privilegi.some(p => p[0] === "Difese"));
});
test("Arrivando a campagna iniziata ha il livello del gruppo: i PF della creatura più la media del suo dado a ogni livello", () => {
  const P = nuovo("Lupo", { livello: 6 }), { S, C, X } = scheda(P);
  assert.equal(S.level, 6); assert.equal(S.maxhp, 11 + 5 * (5 + 1)); assert.equal(X.P, 3); assert.equal(C.attacks(6), 2);
  const spir = nuovo("Spiritello", { livello: 3 }); assert.equal(componi(spir, CLASSI).hitDie, 4); assert.equal(spir.def.maxhp, 2 + 2 * 3);
  assert.equal(C.passo(S, "seguace-guerriero").dado, 8);
});
test("Le armi e le armature vere finiscono nell'inventario e addosso, quelle naturali no", () => {
  const P = nuovo("Guardia"), { X } = scheda(P);
  assert.equal(X.ca, di("Guardia").ca); assert.ok(P.def.indossati.length); assert.ok(P.def.inv.some(t => /Lancia/.test(t)));
  const L = nuovo("Lupo"); assert.deepEqual(L.def.inv, []); assert.ok(L.caSenza);
  const es = nuovo("Esploratore", { classe: "seguace-esperto", ruolo: "", ts: "des", abilita: ["Atletica", "Inganno", "Intuizione", "Persuasione", "Storia"] });
  assert.ok(es.def.inv.includes("20 frecce")); assert.equal(es.def.ammo, 20); assert.equal(scheda(es).C.maestrie().includes("Furtività"), true, "+6 è competenza doppia");
});
test("I punteggi si possono riscrivere, e i numeri seguono", () => {
  const P = nuovo("Popolano", { punteggi: { for: 16, des: 12, cos: 14, int: 10, sag: 10, car: 10 }, pf: 12, livello: 2 }), { X, S } = scheda(P);
  assert.equal(S.maxhp, 12 + 5 + 2); assert.equal(X.M.for, 3); assert.equal(X.ca, 11);
});
test("Il tiro salvezza scelto vale, insieme a quelli della creatura", () => {
  const { C } = scheda(nuovo("Lupo", { ts: "des" })); assert.deepEqual(C.saves, ["des"]);
});
test("L'incantatore: lista e caratteristica secondo il ruolo, slot e conosciuti della sua tabella", () => {
  const fai = (ruolo, livello) => { const P = nuovo("Accolito", { classe: "seguace-incantatore", ruolo, ts: "sag", abilita: ["Medicina", "Storia"], livello }), s = scheda(P); return { ...s, m: s.C.magie(livello, s.X, s.S)[0] }; };
  const g = fai("guaritore", 5); assert.equal(g.m.limite, 4); assert.equal(g.m.trucchetti.limite, 3); assert.equal(g.m.max, 2); assert.equal(g.m.cd, 8 + 3 + g.X.M.sag);
  assert.ok(g.m.lista.some(i => i.n === "Cura ferite")); assert.ok(g.m.lista.some(i => i.n === "Intralciare"), "anche quelli da druido");
  assert.equal(g.m.lista.filter(i => i.n === "Cura ferite").length, 1);
  assert.deepEqual(g.C.risorse(5, g.X, g.S).filter(r => /^slot/.test(r.k)).map(r => r.max), [4, 2]);
  assert.equal(fai("mago", 20).m.limite, 11); assert.equal(fai("mago", 1).m.limite, 1); assert.equal(fai("prodigio", 10).m.trucchetti.limite, 4);
  assert.ok(!scheda(nuovo("Accolito", { classe: "seguace-incantatore", ruolo: "mago", ts: "int" })).C.def.weapons.some(w => !w.dice));
});
test("L'esperto: maestria al 3° e al 15°, aumenti ai suoi livelli", () => {
  const e = CLASSI["seguace-esperto"]; assert.deepEqual(e.asi, [4, 8, 10, 12, 16, 19]);
  assert.equal(e.scelte(3)[0].tipo, "maestria"); assert.equal(e.scelte(15)[0].quante, 2); assert.deepEqual(e.scelte(4), []);
  assert.ok(e.privilegi(20).some(p => /2d6/.test(p[1]))); assert.equal(e.attacchi(20), 1);
});
test("Ogni creatura possibile, con ogni classe che le va, dà una scheda che si legge e che è fatta di soli dati", () => {
  for (const base of basi(MOSTRI)) for (const classe of SEGUACI) {
    const n = CLASSI[classe].nascita, ruolo = n.ruoli ? n.ruoli[0] : ""; if (mancaSeguace({ base, classe, ruolo, ts: n.ts[0] }, CLASSI)) continue;
    const P = nuovo(base.nome, { base, classe, ruolo, ts: n.ts[0], abilita: [], livello: 6 }), { X, C, S } = scheda(P);
    assert.deepEqual(JSON.parse(JSON.stringify(P)), P, base.nome); assert.ok(X.ca >= 5 && parseFloat(X.vel) >= 0, `${base.nome} ${X.vel}`); assert.equal(X.ca, base.ca, base.nome);
    X.atk.forEach(a => assert.ok(Number.isFinite(a.hit), `${base.nome} ${a.n}`)); assert.ok(C.gruppiPrivilegi(6, X, S).length); C.percorso(S); C.contate(6, X, S);
  }
});
