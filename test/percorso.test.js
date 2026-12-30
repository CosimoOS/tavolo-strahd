/* «Le tue scelte»: tutto quello che si è scelto salendo di livello, che cosa manca, e come cambiarlo dopo.
   Nato da Petrus: salito al 2° da druido, non c'era modo di scegliere o correggere il circolo. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PERSONAGGI } from "../js/personaggi/index.js";
import { CLASSI } from "../js/classi/index.js";
import { componi } from "../js/classi/componi.js";
import { normalizza, calcola, clone } from "../js/regole/base.js";
import { applica, comeNovita, mancanti, opzioniRiga } from "../js/regole/percorso.js";

const { petrus, rombosogliola, rex } = PERSONAGGI;
const nuovo = (classe, extra = {}, opz = { tasha: false }) => {
  const P = { id: "prova", name: "Prova", classe, stemma: "P", tags: [], kv: [], skills: ["Natura", "Percezione"],
    def: { level: 1, maxhp: 10, hp: 10, ca: 10, speed: "9 m", scores: { for: 14, des: 14, cos: 14, int: 14, sag: 14, car: 14 },
      styles: [], asi: [], history: [], scelte: [], weapons: [], coins: {}, res: [], attuned: [], inv: [], conds: [], indossati: [] } };
  const C = componi(P, CLASSI, () => opz); return { C, S: normalizza(P.def, extra) };
};
const corte = righe => righe.map(r => [r.classe, r.livello, r.def.id, r.valore]);

test("Petrus com'era: le scelte del ranger, ognuna al suo livello, e niente da fare", () => {
  const righe = petrus.percorso(petrus.def);
  /* le alternative facoltative di Tasha ci sono, ma valgono come non prese: qui si guardano le altre */
  assert.deepEqual(corte(righe.filter(r => !r.def.predefinita)), [
    ["ranger", 1, "nemico-prescelto", "Bestie"], ["ranger", 1, "terreno", "Foresta"], ["ranger", 2, "stile", "Tiro"],
    ["ranger", 3, "sottoclasse", "cacciatore"], ["ranger", 3, "preda", "colosso"]]);
  assert.deepEqual(mancanti(righe), []);
  const nome = id => righe.find(r => r.def.id === id).etichetta;
  assert.equal(nome("sottoclasse"), "Cacciatore"); assert.equal(nome("preda"), "Uccisore di colossi");
});

test("con le opzioni di Tasha accese le alternative facoltative non risultano «da fare»: valgono come non prese", () => {
  const { C, S } = nuovo("ranger", { level: 5, styles: ["Tiro"], sottoclassi: { ranger: "cacciatore" }, scelte: [
    { livello: 1, classe: "ranger", id: "nemico-prescelto", valore: "Bestie" }, { livello: 1, classe: "ranger", id: "terreno", valore: "Foresta" },
    { livello: 3, classe: "ranger", id: "preda", valore: "colosso" }] }, { tasha: true });
  const righe = C.percorso(S); assert.deepEqual(mancanti(righe), []);
  const favorito = righe.find(r => r.def.id === "nemico-favorito");
  assert.deepEqual([favorito.valore, favorito.etichetta], ["no", "Tieni Nemico prescelto"]);
  /* chi la prende non deve più avere il nemico prescelto tra le scelte, e se torna indietro lo ritrova */
  const N = applica(C, S, favorito, "si"); assert.ok(!C.percorso(N).some(r => r.def.id === "nemico-prescelto"));
  assert.deepEqual(mancanti(C.percorso(N)), []);
  const T = applica(C, N, C.percorso(N).find(r => r.def.id === "nemico-favorito"), "no");
  assert.equal(C.percorso(T).find(r => r.def.id === "nemico-prescelto").valore, "Bestie");
});

test("Petrus salito al 2° da druido senza circolo: manca solo quello, e si può mettere", () => {
  const S = { ...clone(petrus.def), level: 7, livelli: { ranger: 5, druido: 2 } };
  const [r, ...altre] = mancanti(petrus.percorso(S));
  assert.deepEqual([r.classe, r.livello, r.def.id, r.valore, altre.length], ["druido", 2, "sottoclasse", null, 0]);
  const N = applica(petrus, S, r, "spore");
  assert.deepEqual(N.sottoclassi, { druido: "spore" });
  assert.equal(S.sottoclassi, undefined, "la scheda di partenza non cambia");
  assert.deepEqual(mancanti(petrus.percorso(N)), []);
  /* e poi cambiare idea */
  const riga = petrus.percorso(N).find(x => x.def.id === "sottoclasse" && x.classe === "druido");
  assert.equal(riga.etichetta, "Circolo delle Spore");
  assert.deepEqual(applica(petrus, N, riga, "terra").sottoclassi, { druido: "terra" });
});

test("un circolo che chiede altro fa comparire la scelta nuova, che se ne va se si cambia circolo", () => {
  const S = { ...clone(petrus.def), level: 8, livelli: { ranger: 5, druido: 3 }, sottoclassi: { druido: "terra" } };
  const [t] = mancanti(petrus.percorso(S)); assert.equal(t.def.id, "territorio");
  const N = applica(petrus, S, t, "palude");
  assert.deepEqual(N.scelte.at(-1), { livello: 8, classe: "druido", id: "territorio", valore: "palude", al: 3 });
  assert.equal(petrus.magie(8, calcola(petrus, N), N)[1].fissi.length, 2);
  const L = applica(petrus, N, petrus.percorso(N).find(x => x.def.id === "sottoclasse" && x.classe === "druido"), "luna");
  assert.deepEqual(mancanti(petrus.percorso(L)), []);
  assert.ok(!petrus.percorso(L).some(x => x.def.id === "territorio"));
  assert.ok(!L.scelte.some(x => x.id === "territorio")); assert.equal(L.scelte.length, petrus.def.scelte.length);
});

test("le scelte che si ripetono restano in ordine: si cambia la prima senza toccare la seconda", () => {
  const S = { ...clone(petrus.def), level: 7, livelli: { ranger: 6, druido: 1 } };
  S.scelte.push({ livello: 7, classe: "ranger", id: "nemico-prescelto", valore: "Non morti" }, { livello: 7, classe: "ranger", id: "terreno", valore: "Palude" });
  const righe = petrus.percorso(S), nemici = righe.filter(r => r.def.id === "nemico-prescelto");
  assert.deepEqual(nemici.map(r => [r.livello, r.valore]), [[1, "Bestie"], [6, "Non morti"]]);
  /* il secondo già preso non si ripropone per il primo, il suo sì */
  const nomi = opzioniRiga(petrus, S, nemici[0]).map(o => o.id);
  assert.ok(nomi.includes("Bestie") && nomi.includes("Draghi") && !nomi.includes("Non morti"));
  const N = applica(petrus, S, nemici[0], "Draghi");
  assert.deepEqual(N.scelte.filter(x => x.id === "nemico-prescelto").map(x => x.valore), ["Draghi", "Non morti"]);
  assert.equal(N.scelte.length, S.scelte.length);
});

test("una scelta che manca in mezzo si inserisce al suo posto", () => {
  const { C, S } = nuovo("warlock", { level: 5, sottoclassi: { warlock: "immondo" }, scelte: [{ livello: 3, classe: "warlock", id: "dono-patto", valore: "lama" }] });
  const m = mancanti(C.percorso(S)).filter(r => r.def.id === "suppliche");
  assert.deepEqual(m.map(r => r.livello), [2, 5]);
  const N = applica(C, S, m[0], ["armatura-ombre", "occhi-rune"]);
  const poi = mancanti(C.percorso(N)).filter(r => r.def.id === "suppliche");
  assert.deepEqual(poi.map(r => r.livello), [5]);
  assert.ok(!opzioniRiga(C, N, poi[0]).some(o => o.id === "occhi-rune"), "le suppliche già prese non si riprendono");
  assert.ok(opzioniRiga(C, N, C.percorso(N).find(r => r.def.id === "suppliche" && r.livello === 2)).some(o => o.id === "occhi-rune"), "ma le sue restano tra le sue opzioni");
});

test("anche la sottoclasse scritta nel personaggio si può cambiare (Rombosogliola, Rex)", () => {
  const riga = rombosogliola.percorso(rombosogliola.def).find(r => r.def.id === "sottoclasse");
  assert.deepEqual([riga.valore, riga.etichetta], ["campione", "Campione"]);
  const N = applica(rombosogliola, rombosogliola.def, riga, "altra", "Maestro di battaglia della Fiandra");
  assert.equal(N.sottoclassi.guerriero, "Maestro di battaglia della Fiandra");
  calcola(rombosogliola, N); assert.equal(rombosogliola.sub, "Maestro di battaglia della Fiandra");
  assert.equal(rombosogliola.percorso(N).find(r => r.def.id === "sottoclasse").etichetta, "Maestro di battaglia della Fiandra");
  calcola(rombosogliola, rombosogliola.def); assert.equal(rombosogliola.sub, "Campione");
  assert.deepEqual(mancanti(rombosogliola.percorso(rombosogliola.def)), []);
  assert.deepEqual(mancanti(rex.percorso(rex.def)), []);
});

test("cambiare sottoclasse sistema i PF massimi, se quella nuova o quella vecchia ne davano a ogni livello", () => {
  const { C, S } = nuovo("stregone", { level: 6, maxhp: 40, hp: 30, sottoclassi: { stregone: "draconica" } });
  const pf = C.passo({ ...S, level: 5 }, "stregone").pfExtra; assert.equal(pf, 1, "la Discendenza draconica dà 1 PF a livello");
  const riga = C.percorso(S).find(r => r.def.id === "sottoclasse"), N = applica(C, S, riga, "altra", "Magia selvaggia");
  assert.deepEqual([N.maxhp, N.hp], [34, 30]);
  const T = applica(C, N, C.percorso(N).find(r => r.def.id === "sottoclasse"), "draconica");
  assert.deepEqual([T.maxhp, T.hp], [40, 36]);
});

test("lo stile di combattimento è una scelta come le altre", () => {
  const { C, S } = nuovo("ranger", { level: 2, scelte: [{ livello: 1, id: "nemico-prescelto", valore: "Draghi" }, { livello: 1, id: "terreno", valore: "Costa" }] });
  const [r] = mancanti(C.percorso(S)); assert.deepEqual([r.livello, r.def.id], [2, "stile"]);
  assert.ok(opzioniRiga(C, S, r).some(o => o.id === "Tiro"));
  const N = applica(C, S, r, "Difesa"); assert.deepEqual(N.styles, ["Difesa"]);
  assert.deepEqual(applica(C, N, C.percorso(N).find(x => x.def.id === "stile"), "Tiro").styles, ["Tiro"]);
});

test("maestria e abilità: cambiandole, quelle che si avevano restano tra le possibili", () => {
  const { C, S } = nuovo("ladro", { level: 1, chi: { skills: ["Furtività", "Percezione", "Acrobazia", "Inganno"] }, scelte: [{ livello: 1, classe: "ladro", id: "maestria-1", valore: ["Furtività", "Percezione"] }] });
  const r = C.percorso(S).find(x => x.def.tipo === "maestria"); assert.ok(r, "manca la riga della maestria");
  const chiave = r.def.id, S2 = { ...S, scelte: [{ livello: 1, classe: "ladro", id: chiave, valore: ["Furtività", "Percezione"] }] };
  calcola(C, S2);
  const r2 = C.percorso(S2).find(x => x.def.tipo === "maestria");
  assert.equal(r2.etichetta, "Furtività, Percezione");
  const o = opzioniRiga(C, S2, r2).map(x => x.id);
  assert.ok(["Furtività", "Percezione", "Acrobazia", "Inganno"].every(n => o.includes(n)), o.join());
});

test("tutte le classi, a tutti i livelli: il percorso regge anche senza nessuna scelta fatta, e per ogni riga c'è di che scegliere", () => {
  for (const id of Object.keys(CLASSI).filter(k => CLASSI[k].creazione)) for (const tasha of [false, true]) for (const L of [1, 3, 7, 11, 20]) {
    const sotto = Object.keys(CLASSI[id].sottoclassi)[0], { C, S } = nuovo(id, { level: L, sottoclassi: { [id]: sotto } }, { tasha });
    calcola(C, S);
    C.percorso(S).forEach(r => {
      assert.ok(r.def.titolo && r.nomeClasse && r.livello <= L, `${id} ${L}`);
      if (r.def.tipo !== "testo") assert.ok(opzioniRiga(C, S, r).length >= 1, `${id} ${L}: ${r.def.id} senza opzioni`);
    });
  }
});

test("che cosa porta una sottoclasse: quello che si ha adesso e quello che arriverà", () => {
  const S = { ...clone(petrus.def), level: 7, livelli: { ranger: 5, druido: 2 } };
  const voci = petrus.cosaPorta(S, "druido", "luna");
  assert.ok(voci.some(v => v.livello === 2 && v.ora) && voci.some(v => v.livello === 14 && !v.ora));
  assert.deepEqual(voci.map(v => v.livello), voci.map(v => v.livello).slice().sort((a, b) => a - b));
  assert.deepEqual(petrus.cosaPorta(S, "druido", "Circolo inventato"), []);
  /* salendo di livello si guarda già il livello che arriva, anche di una classe che non si ha ancora */
  assert.ok(!petrus.cosaPorta(S, "druido", "luna", 1).some(v => v.ora));
  assert.ok(petrus.cosaPorta({ ...S, livelli: { ranger: 7 } }, "chierico", "vita", 1).some(v => v.livello === 1 && v.ora));
});

test("nella carta di fine livello ogni scelta dice che cos'è: «Competenza in Inganno», non solo «Inganno»", () => {
  const riga = (def, valore, etichetta = "") => ({ def, valore, etichetta });
  assert.equal(comeNovita(riga({ id: "abilita-multiclasse", tipo: "abilita" }, ["Inganno"], "Inganno")), "Competenza in Inganno");
  assert.equal(comeNovita(riga({ id: "maestria-1", tipo: "maestria" }, ["Inganno", "Percezione"], "Inganno, Percezione")), "Maestria in Inganno e Percezione");
  assert.equal(comeNovita(riga({ id: "preda", titolo: "Preda del cacciatore" }, "colosso", "Uccisore di colossi")), "Uccisore di colossi");
});
