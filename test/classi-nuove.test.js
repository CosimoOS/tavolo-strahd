/* Test delle classi scritte come dati (js/classi/…): ognuna deve reggere dal 1° al 20° livello senza errori,
   avere ciò che serve alla creazione del personaggio, e rispettare i numeri delle regole libere. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { calcola, normalizza, SK, AB } from "../js/regole/base.js";
import { arma } from "../js/regole/armi.js";
import { riconosci } from "../js/regole/armature.js";
import { espandi } from "../js/regole/equipaggiamento.js";

const TUTTE = ["artefice", "barbaro", "bardo", "chierico", "druido", "guerriero", "ladro", "mago", "monaco", "paladino", "ranger", "stregone", "warlock"];
const ABILITA = SK.map(s => s[0]);
const TIPI = ["maestria", "abilita", "cambio-stile", "sottoclasse", "testo"];
const carica = async id => (await import(`../js/classi/${id}.js`)).default;
const coppie = (v, dove) => { assert.ok(Array.isArray(v), dove); v.forEach(c => assert.ok(Array.isArray(c) && c.length === 2 && c.every(t => typeof t === "string" && t.trim()), `${dove}: ${JSON.stringify(c)}`)); };

function personaggio(cl, sottoclasse) {
  const P = { id: "prova", name: "Prova", classe: cl.id, stemma: "P", tags: [], kv: [], skills: [],
    def: { level: 1, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: { for: 14, des: 14, cos: 14, int: 14, sag: 14, car: 14 },
      styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], indossati: [] } };
  const C = componi(P, { ...CLASSI, [cl.id]: cl });
  const stato = L => normalizza(C.def, { level: L, ...(sottoclasse ? { sottoclassi: { [cl.id]: sottoclasse } } : {}) });
  return { C, stato };
}

for (const id of TUTTE) {
  test(`${id}: regge dal 1° al 20° livello e ha i dati per creare un personaggio`, async () => {
    const cl = await carica(id);
    assert.equal(cl.id, id); assert.ok(cl.nome);
    assert.ok([6, 8, 10, 12].includes(cl.dadoVita)); assert.equal(cl.pfMedia, cl.dadoVita / 2 + 1);
    assert.ok(cl.ts.length === 2 && cl.ts.every(k => AB.includes(k)));
    assert.ok(Array.isArray(cl.asi) && cl.asi.includes(4) && cl.asi.includes(19));
    assert.ok(Array.isArray(cl.armature));
    /* creazione */
    const cr = cl.creazione; assert.ok(cr, "manca creazione");
    assert.ok(cr.abilita.quante >= 2 && cr.abilita.quante <= 4);
    assert.ok(cr.abilita.tra.every(n => ABILITA.includes(n)), `abilità sconosciute: ${cr.abilita.tra.filter(n => !ABILITA.includes(n))}`);
    assert.ok(cr.abilita.tra.length > cr.abilita.quante);
    coppie(cr.competenze, "competenze");
    assert.ok(["Armature", "Armi"].every(t => cr.competenze.some(c => c[0] === t)));
    assert.ok(Array.isArray(cr.equip.armi) && cr.equip.armi.every(n => arma(n)), `armi fuori elenco: ${cr.equip.armi.filter(n => !arma(n))}`);
    assert.ok(Array.isArray(cr.equip.oggetti) && cr.equip.oggetti.length && cr.equip.oggetti.every(o => typeof o === "string" && o.trim()));
    const zaino = espandi(cr.equip.oggetti);
    (cr.equip.indossa || []).forEach(o => { assert.ok(riconosci(o), `${o} non è un'armatura o uno scudo`); assert.ok(zaino.includes(o), `${o} si indossa ma non è tra gli oggetti`); });
    /* sottoclassi */
    assert.ok([1, 2, 3].includes(cl.sottoclasseAl), "sottoclasseAl");
    assert.ok(cl.nomeSottoclasse);
    assert.ok(Object.keys(cl.sottoclassi).length >= 1);
    Object.values(cl.sottoclassi || {}).forEach(s => { assert.ok(s.nome); });
    /* da 1 a 20, con ogni sottoclasse scritta (e senza) */
    for (const sotto of [...Object.keys(cl.sottoclassi || {}), null]) {
      const { C, stato } = personaggio(cl, sotto);
      for (let L = 1; L <= 20; L++) {
        const S = stato(L), X = calcola(C, S), dove = `${id}${sotto ? "/" + sotto : ""} liv. ${L}`;
        coppie(C.feats(L, X, S), `${dove} privilegi`);
        C.risorse(L, X, S).forEach(r => {
          assert.ok(typeof r.k === "string" && r.nome && typeof r.testo === "string", `${dove}: ${JSON.stringify(r)}`);
          assert.ok(Number.isInteger(r.max) && r.max >= 0, `${dove}: ${r.k} max ${r.max}`);
          assert.ok(["breve", "lungo"].includes(r.riposo), `${dove}: ${r.k} riposo`);
        });
        const ris = C.riserva(L); if (ris) assert.ok(ris.k && ris.nome && Number.isInteger(ris.max), `${dove}: riserva`);
        C.magie(L, X, S).forEach(m => {
          assert.ok(m.limite >= 1 && m.max >= 1 && m.max <= 9, `${dove}: magie ${m.limite}/${m.max}`);
          assert.ok(m.lista.length, `${dove}: elenco incantesimi vuoto`);
          for (let n = 1; n <= m.max; n++) assert.ok(m.lista.some(i => i.liv === n), `${dove}: nessun incantesimo di ${n}° livello tra cui scegliere`);
          [...m.lista, ...m.fissi, ...(m.trucchetti ? m.trucchetti.lista : [])].forEach(i => assert.ok(i.n && Number.isInteger(i.liv) && typeof i.t === "string", `${dove}: ${JSON.stringify(i)}`));
          if (m.trucchetti) assert.ok(m.trucchetti.limite >= 1 && m.trucchetti.lista.length >= m.trucchetti.limite, `${dove}: trucchetti`);
        });
        if (L < 20) {
          const st = C.passo(S, id, sotto || undefined);
          assert.equal(st.livello, L + 1); assert.equal(st.asi, cl.asi.includes(L + 1));
          coppie(st.novita, `${dove} novità del livello dopo`);
          st.scelte.forEach(c => {
            assert.ok(c.id && c.titolo, `${dove}: scelta senza nome`);
            assert.ok(TIPI.includes(c.tipo) || (Array.isArray(c.opzioni) && c.opzioni.length >= 2 && c.opzioni.every(o => o.id && o.nome)), `${dove}: scelta ${c.id}`);
            if (c.quante != null) assert.ok(Number.isInteger(c.quante) && c.quante >= 1 && (!c.opzioni || c.quante <= c.opzioni.length), `${dove}: quante`);
            if (c.tipo === "maestria") assert.match(c.id, /^maestria/);
            if (c.tipo === "abilita") assert.match(c.id, /^abilita/);
          });
        }
        coppie(cl.novita(L, { tasha: false }), `${dove} novità`);
      }
    }
  });
}

test("l'elenco delle classi: le dodici del manuale e l'artefice, tutte da poter creare, più il seguace", () => {
  assert.deepEqual(Object.keys(CLASSI).filter(k => CLASSI[k].creazione).sort(), [...TUTTE].sort());
  TUTTE.forEach(id => assert.equal(CLASSI[id].id, id));
  assert.ok(CLASSI["seguace-guerriero"], "il seguace resta, ma non si crea da qui");
});

/* ---------- i numeri delle regole libere ---------- */
/* sotto: non detta = la prima sottoclasse scritta; null = nessuna (i numeri della sola tabella di classe) */
const livello = async (id, L, extra = {}, sotto) => {
  const cl = await carica(id), { C, stato } = personaggio(cl, sotto === undefined ? Object.keys(cl.sottoclassi || {})[0] : sotto);
  const S = { ...stato(L), ...extra }, X = calcola(C, S);
  return { cl, C, S, X, risorsa: k => C.risorse(L, X, S).find(r => r.k === k), magia: () => C.magie(L, X, S)[0] };
};
const perLivello = async (id, f, attesi, sotto) => { for (const [L, v] of Object.entries(attesi)) assert.deepEqual(await f(await livello(id, +L, {}, sotto)), v, `${id} al livello ${L}`); };

test("barbaro: d12, Ira, Attacco extra, difesa senza armatura con la Costituzione", async () => {
  const { cl } = await livello("barbaro", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl, cl.asi], [12, ["for", "cos"], 3, [4, 8, 12, 16, 19]]);
  await perLivello("barbaro", v => v.risorsa("ira").max, { 1: 2, 2: 2, 3: 3, 5: 3, 6: 4, 11: 4, 12: 5, 16: 5, 17: 6, 19: 6 });
  assert.equal((await livello("barbaro", 1)).risorsa("ira").riposo, "lungo");
  await perLivello("barbaro", v => v.C.attacks(v.S.level), { 4: 1, 5: 2, 20: 2 });
  assert.equal((await livello("barbaro", 1)).X.ca, 10 + 2 + 2);
  assert.equal((await livello("barbaro", 1, { inv: ["Scudo"], indossati: ["scudo"] })).X.ca, 10 + 2 + 2 + 2, "con lo scudo la tiene");
});

test("bardo: incantatore pieno col Carisma, incantesimi conosciuti, Ispirazione bardica, Factotum", async () => {
  const { cl } = await livello("bardo", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl, cl.incantatore, cl.carMagia, cl.asi], [8, ["des", "car"], 3, "pieno", "car", [4, 8, 12, 16, 19]]);
  await perLivello("bardo", v => v.magia().limite, { 1: 4, 2: 5, 9: 12, 10: 14, 13: 16, 14: 18, 17: 20, 18: 22, 20: 22 }, null);   // la tabella del bardo, senza collegio
  await perLivello("bardo", v => v.magia().limite, { 5: 8, 6: 11, 9: 14, 20: 24 });   // Collegio della Sapienza: dal 6° due incantesimi in più, fuori dal conto
  await perLivello("bardo", v => v.magia().trucchetti.limite, { 1: 2, 4: 3, 10: 4 });
  await perLivello("bardo", v => v.magia().max, { 1: 1, 3: 2, 5: 3, 17: 9 });
  assert.equal((await livello("bardo", 1)).magia().preparati, false);
  await perLivello("bardo", v => [v.risorsa("ispirazione").max, v.risorsa("ispirazione").riposo], { 1: [2, "lungo"], 4: [2, "lungo"], 5: [2, "breve"] });
  await perLivello("bardo", v => v.X.skills.find(s => s.n === "Arcano").v, { 1: 2, 2: 3, 9: 4 });   // Int 14 (+2); dal 2° metà competenza
});

test("chierico: incantatore pieno con la Saggezza, prepara Saggezza + livello, Incanalare divinità", async () => {
  const { cl } = await livello("chierico", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl, cl.incantatore, cl.carMagia], [8, ["sag", "car"], 1, "pieno", "sag"]);
  await perLivello("chierico", v => [v.magia().preparati, v.magia().limite], { 1: [true, 3], 5: [true, 7], 20: [true, 22] });
  await perLivello("chierico", v => v.magia().trucchetti.limite, { 1: 3, 4: 4, 10: 5 });
  await perLivello("chierico", v => (v.risorsa("canale") || { max: 0 }).max, { 1: 0, 2: 1, 5: 1, 6: 2, 17: 2, 18: 3 });
  assert.equal((await livello("chierico", 2)).risorsa("canale").riposo, "breve");
  assert.ok((await livello("chierico", 1)).magia().fissi.length >= 2, "gli incantesimi del dominio sono sempre pronti");
});

test("ladro: attacco furtivo che cresce, maestria al 1° e al 6°, più aumenti dei punteggi", async () => {
  const { cl } = await livello("ladro", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl, cl.asi], [8, ["des", "int"], 3, [4, 8, 10, 12, 16, 19]]);
  assert.equal(cl.magia(20), false);
  await perLivello("ladro", v => { const e = v.C.extraDanni(v.S.level, v.X, v.S).find(x => x.id === "furtivo"); return [e.parti[0].n, e.parti[0].f, e.volte]; },
    { 1: [1, 6, "turno"], 2: [1, 6, "turno"], 3: [2, 6, "turno"], 11: [6, 6, "turno"], 19: [10, 6, "turno"], 20: [10, 6, "turno"] });
  for (const L of [0, 5]) {
    const { C, S } = await livello("ladro", Math.max(1, L)), st = L ? C.passo(S, "ladro") : C.passo({ ...S, level: 0 }, "ladro");
    const m = st.scelte.find(c => c.tipo === "maestria");
    assert.ok(m && m.quante === 2, `maestria al livello ${L + 1}`);
  }
  /* il privilegio dice quali competenze sono state scelte: per gli arnesi da scasso la scheda non ha un numero da mostrare */
  const v = await livello("ladro", 1, { scelte: [{ livello: 1, classe: "ladro", id: "maestria", valore: ["Furtività", "Arnesi da scasso"] }] });
  assert.match(v.C.feats(1, v.X, v.S).find(p => p[0] === "Maestria")[1], /Furtività, Arnesi da scasso/);
  assert.match((await livello("ladro", 1)).C.feats(1, v.X, (await livello("ladro", 1)).S).find(p => p[0] === "Maestria")[1], /da scegliere/);
});

test("mago: incantatore pieno con l'Intelligenza, prepara Intelligenza + livello, Recupero arcano", async () => {
  const { cl } = await livello("mago", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl, cl.incantatore, cl.carMagia], [6, ["int", "sag"], 2, "pieno", "int"]);
  await perLivello("mago", v => [v.magia().preparati, v.magia().limite], { 1: [true, 3], 10: [true, 12] });
  await perLivello("mago", v => v.magia().trucchetti.limite, { 1: 3, 4: 4, 10: 5 });
  await perLivello("mago", v => [v.risorsa("recupero").max, v.risorsa("recupero").riposo], { 1: [1, "lungo"] });
});

test("monaco: Ki pari al livello, Attacco extra, difesa senza armatura con la Saggezza e senza scudo", async () => {
  const { cl } = await livello("monaco", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl], [8, ["for", "des"], 3]);
  await perLivello("monaco", v => (v.C.riserva(v.S.level) || { max: 0, k: "ki" }).max, { 1: 0, 2: 2, 7: 7, 20: 20 });
  assert.equal((await livello("monaco", 2)).C.riserva(2).k, "ki");
  await perLivello("monaco", v => v.C.attacks(v.S.level), { 4: 1, 5: 2 });
  assert.equal((await livello("monaco", 1)).X.ca, 10 + 2 + 2);
  assert.equal((await livello("monaco", 1, { inv: ["Scudo"], indossati: ["scudo"] })).X.ca, 10 + 2 + 2, "con lo scudo resta 10 + Destrezza + scudo");
  await perLivello("monaco", v => v.X.saves.car, { 13: 2, 14: 2 + 5 });
});

test("stregone: incantatore pieno col Carisma, incantesimi conosciuti, punti stregoneria pari al livello", async () => {
  const { cl } = await livello("stregone", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl, cl.incantatore, cl.carMagia], [6, ["cos", "car"], 1, "pieno", "car"]);
  await perLivello("stregone", v => v.magia().limite, { 1: 2, 2: 3, 10: 11, 11: 12, 12: 12, 13: 13, 15: 14, 17: 15, 20: 15 });
  await perLivello("stregone", v => v.magia().trucchetti.limite, { 1: 4, 4: 5, 10: 6 });
  await perLivello("stregone", v => (v.C.riserva(v.S.level) || { max: 0 }).max, { 1: 0, 2: 2, 9: 9, 20: 20 });
  assert.equal((await livello("stregone", 2)).C.riserva(2).k, "stregoneria");
  for (const [L, n] of [[2, 2], [9, 1], [16, 1]]) {
    const { C, S } = await livello("stregone", L), m = C.passo(S, "stregone").scelte.find(c => /^metamagia/.test(c.id));
    assert.ok(m && m.quante === n && m.opzioni.length >= 8, `metamagia al livello ${L + 1}`);
  }
});

test("warlock: magia del patto (pochi slot, tutti dello stesso livello, col riposo breve) e suppliche", async () => {
  const { cl } = await livello("warlock", 1);
  assert.deepEqual([cl.dadoVita, cl.ts, cl.sottoclasseAl, cl.incantatore, cl.carMagia], [8, ["sag", "car"], 1, "patto", "car"]);
  const slot = v => v.C.risorse(v.S.level, v.X, v.S).filter(r => /^slot\d$/.test(r.k)).map(r => [r.k, r.max, r.riposo]);
  await perLivello("warlock", slot, { 1: [["slot1", 1, "breve"]], 2: [["slot1", 2, "breve"]], 3: [["slot2", 2, "breve"]], 5: [["slot3", 2, "breve"]],
    7: [["slot4", 2, "breve"]], 9: [["slot5", 2, "breve"]], 11: [["slot5", 3, "breve"]], 17: [["slot5", 4, "breve"]], 20: [["slot5", 4, "breve"]] });
  await perLivello("warlock", v => v.magia().limite, { 1: 2, 2: 3, 9: 10, 10: 10, 11: 11, 13: 12, 15: 13, 17: 14, 19: 15, 20: 15 });
  await perLivello("warlock", v => v.magia().trucchetti.limite, { 1: 2, 4: 3, 10: 4 });
  await perLivello("warlock", v => v.magia().max, { 1: 1, 3: 2, 5: 3, 7: 4, 9: 5, 20: 5 });
  for (const [L, n] of [[1, 2], [4, 1], [6, 1], [8, 1], [11, 1], [14, 1], [17, 1]]) {
    const { C, S } = await livello("warlock", L), m = C.passo(S, "warlock").scelte.find(c => /^suppliche/.test(c.id));
    assert.ok(m && m.quante === n && m.opzioni.length >= 12, `suppliche al livello ${L + 1}`);
  }
  const { C, S } = await livello("warlock", 2);
  assert.ok(C.passo(S, "warlock").scelte.some(c => c.id === "dono-patto"), "il dono del patto al 3° livello");
});

test("ranger al 1° livello con il Calderone di Tasha: chi prende l'alternativa non deve più scegliere quella di base", async () => {
  const { attive } = await import("../js/regole/scelte.js");
  const cl = await carica("ranger");
  const scelte = cl.scelte(1, { scelte: [], styles: [] }, { tasha: true });
  const ids = v => attive(scelte, v).map(c => c.id);
  assert.deepEqual(ids({}), ["nemico-favorito", "esploratore-abile", "nemico-prescelto", "terreno"]);
  assert.deepEqual(ids({ "nemico-favorito": "si" }), ["nemico-favorito", "esploratore-abile", "terreno"]);
  assert.deepEqual(ids({ "nemico-favorito": "no", "esploratore-abile": "si" }), ["nemico-favorito", "esploratore-abile", "nemico-prescelto", "maestria-esploratore"]);
  assert.ok(cl.scelte(1, { scelte: [], styles: [] }, { tasha: false }).every(c => !c.senza), "senza Tasha non c'è niente da nascondere");
});

test("i privilegi di sottoclasse con usi contati hanno la loro losanga tra le risorse", async () => {
  const usi = async (id, L, k, sotto) => { const r = (await livello(id, L, {}, sotto)).risorsa(k); return r ? [r.max, r.riposo] : null; };
  assert.equal(await usi("warlock", 5, "fortunaOscuro"), null);
  assert.deepEqual(await usi("warlock", 6, "fortunaOscuro"), [1, "breve"]);
  assert.equal(await usi("warlock", 13, "inferno"), null);
  assert.deepEqual(await usi("warlock", 14, "inferno"), [1, "lungo"]);
  assert.equal(await usi("warlock", 14, "inferno", null), null, "senza patrono non c'è");
  assert.equal(await usi("monaco", 5, "integrita"), null);
  assert.deepEqual(await usi("monaco", 6, "integrita"), [1, "lungo"]);
  const { C, S, X } = await livello("warlock", 14);
  C.risorse(14, X, S).forEach(r => assert.ok(r.nome && r.testo && r.max > 0, JSON.stringify(r)));
});

test("warlock: con Deflagrazione agonizzante ogni raggio aggiunge il Carisma ai danni", async () => {
  const con = await livello("warlock", 5, { scelte: [{ livello: 2, classe: "warlock", id: "suppliche", valore: ["agonizzante", "vista-diavolo"] }] });
  assert.equal(con.C.bonusIncantesimo("Deflagrazione occulta", con.X, con.S), 2);
  assert.equal(con.C.bonusIncantesimo("Tocco gelido", con.X, con.S), 0);
  const senza = await livello("warlock", 5);
  assert.equal(senza.C.bonusIncantesimo("Deflagrazione occulta", senza.X, senza.S), 0);
  const guerriero = await livello("guerriero", 5);
  assert.equal(guerriero.C.bonusIncantesimo("Deflagrazione occulta", guerriero.X, guerriero.S), 0, "chi non ha il privilegio non aggiunge niente");
});
