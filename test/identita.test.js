/* Test di "Modifica scheda": chi è il personaggio (nome, tratti, competenze) e i suoi numeri veri diventano dati
   della scheda, modificabili; quello scritto nel codice resta solo il punto di partenza. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { identita, paroleChi, pulisciIdentita, pulisciNumeri } from "../js/regole/identita.js";
import { componi } from "../js/classi/componi.js";
import { CLASSI } from "../js/classi/index.js";
import rombo from "../js/personaggi/rombosogliola.js";

const P = { name: "Rombosogliola", tags: ["Umano", "Nobile"], kv: [["Lingue", "Comune, Elfico"]], skills: ["Atletica", "Storia"] };

test("senza modifiche l'identità è quella di partenza", () => {
  assert.deepEqual(identita(P, {}), { name: "Rombosogliola", tags: ["Umano", "Nobile"], kv: [["Lingue", "Comune, Elfico"]], skills: ["Atletica", "Storia"] });
});

test("ciò che è scritto sulla scheda vince su quello di partenza, voce per voce", () => {
  const i = identita(P, { chi: { name: "Sir Rombo", skills: ["Atletica"] } });
  assert.equal(i.name, "Sir Rombo"); assert.deepEqual(i.skills, ["Atletica"]);
  assert.deepEqual(i.tags, ["Umano", "Nobile"], "i tratti non toccati restano");
});

test("pulizia: nome senza spazi attorno e non più lungo di 30 lettere; un nome vuoto non si salva", () => {
  assert.equal(pulisciIdentita({ name: "  Sir Rombo  " }).name, "Sir Rombo");
  assert.equal(pulisciIdentita({ name: "x".repeat(50) }).name.length, 30);
  assert.equal("name" in pulisciIdentita({ name: "   " }), false);
});

test("pulizia: i tratti in breve arrivano scritti con le virgole; quelli vuoti si buttano", () => {
  assert.deepEqual(pulisciIdentita({ tags: "Umano,  Nobile, , Cavaliere" }).tags, ["Umano", "Nobile", "Cavaliere"]);
});

test("pulizia: le competenze sono solo abilità che esistono, senza doppioni", () => {
  assert.deepEqual(pulisciIdentita({ skills: ["Atletica", "Volare", "Atletica", "Storia"] }).skills, ["Atletica", "Storia"]);
});

test("pulizia: le righe di 'Competenze' senza titolo o senza testo si buttano", () => {
  assert.deepEqual(pulisciIdentita({ kv: [["Lingue", "Comune"], ["", "boh"], ["Armi", "  "], [" Fazione ", " Le Sogliole "]] }).kv, [["Lingue", "Comune"], ["Fazione", "Le Sogliole"]]);
});

test("numeri veri: caratteristiche tra 1 e 30, il resto resta com'era", () => {
  const S = { scores: { for: 20, des: 14, cos: 14, int: 11, sag: 10, car: 14 }, maxhp: 52, hp: 52, ca: 21, speed: "9 m" };
  const r = pulisciNumeri(S, { scores: { for: "18", des: 99, cos: "abc" } });
  assert.deepEqual(r.scores, { for: 18, des: 30, cos: 14, int: 11, sag: 10, car: 14 });
});

test("numeri veri: PF massimi almeno 1, e i PF che hai non superano il nuovo massimo", () => {
  const S = { scores: {}, maxhp: 52, hp: 52, ca: 21, speed: "9 m" };
  assert.deepEqual(pulisciNumeri(S, { maxhp: "40" }), { maxhp: 40, hp: 40 });
  assert.deepEqual(pulisciNumeri({ ...S, hp: 30 }, { maxhp: 60 }), { maxhp: 60, hp: 30 });
  assert.deepEqual(pulisciNumeri(S, { maxhp: 0 }), { maxhp: 1, hp: 1 });
  assert.deepEqual(pulisciNumeri({ ...S, riduzione: 10 }, { maxhp: 40 }), { maxhp: 40, hp: 30 }, "con il massimo ridotto conta quello ridotto");
});

test("numeri veri: CA tra 1 e 40; velocità in metri, anche con la virgola", () => {
  const S = { scores: {}, maxhp: 52, hp: 52, ca: 21, speed: "9 m" };
  assert.deepEqual(pulisciNumeri(S, { ca: "16" }), { ca: 16 });
  assert.deepEqual(pulisciNumeri(S, { ca: 80 }), { ca: 40 });
  assert.deepEqual(pulisciNumeri(S, { speed: "10,5" }), { speed: "10,5 m" });
  assert.deepEqual(pulisciNumeri(S, { speed: "12 m" }), { speed: "12 m" });
  assert.deepEqual(pulisciNumeri(S, { speed: "boh" }), {}, "una velocità illeggibile non cambia niente");
});

test("numeri veri: un campo vuoto o uguale a prima non cambia niente", () => {
  const S = { scores: { for: 20 }, maxhp: 52, hp: 52, ca: 21, speed: "9 m" };
  assert.deepEqual(pulisciNumeri(S, { ca: "", maxhp: "52", speed: "9 m", scores: { for: "20" } }), {});
});

test("la scheda composta legge nome, tratti, competenze e abilità dai dati salvati", () => {
  const C = componi(rombo, CLASSI);
  assert.equal(C.name, "Rombosogliola");
  C.vediStato({ ...rombo.def, chi: { name: "Sir Rombo", tags: ["Umano"], skills: ["Atletica"], kv: [["Lingue", "Comune"]] } });
  assert.equal(C.name, "Sir Rombo"); assert.deepEqual(C.tags, ["Umano"]); assert.deepEqual(C.skills, ["Atletica"]); assert.deepEqual(C.kv, [["Lingue", "Comune"]]);
  C.vediStato(rombo.def);
  assert.equal(C.name, "Rombosogliola", "tolte le modifiche torna quello di partenza");
});

test("numeri: le resistenze vere si scrivono a mano, senza doppioni; se non cambiano non c'è niente da salvare", () => {
  const S = { scores: {}, maxhp: 10, hp: 10, ca: 10, speed: "9 m", res: ["Fulmine"] };
  assert.deepEqual(pulisciNumeri(S, { res: ["Fuoco", "Fuoco", " "] }), { res: ["Fuoco"] });
  assert.deepEqual(pulisciNumeri(S, { res: [] }), { res: [] });
  assert.deepEqual(pulisciNumeri(S, { res: ["Fulmine"] }), {});
});

test("maestria messa a mano: solo abilità vere, senza doppioni, e solo dove c'è la competenza", () => {
  const v = pulisciIdentita({ skills: ["Atletica", "Furtività"], maestrie: ["Furtività", "Furtività", "Storia", "Inventata"] });
  assert.deepEqual(v.maestrie, ["Furtività"], "Storia non ha più la competenza, Inventata non esiste");
  assert.deepEqual(pulisciIdentita({ maestrie: ["Atletica", "Boh"] }).maestrie, ["Atletica"], "senza l'elenco delle competenze si controlla solo il nome");
  assert.equal("maestrie" in pulisciIdentita({ name: "Nyx" }), false, "se non se ne parla, non si tocca");
});

/* ---------- le abilità che arrivano da una scelta, dalla classe o dalla sottoclasse ---------- */
test("un'abilità data da una scelta di livello non si scrive sulla scheda: se la scelta cambia se ne va", () => {
  const date = ["Storia", "Religione"];
  assert.deepEqual(pulisciIdentita({ skills: ["Atletica", "Storia"] }, { date, prima: ["Atletica"] }).skills, ["Atletica"]);
  assert.deepEqual(pulisciIdentita({ skills: ["Atletica"] }, { date, prima: ["Storia", "Atletica", "Furtività"] }).skills, ["Atletica", "Storia"], "Storia era già sua: resta scritta; Furtività è stata spenta adesso");
  assert.deepEqual(pulisciIdentita({ skills: ["Atletica"], maestrie: ["Storia", "Furtività"] }, { date }).maestrie, ["Storia"], "la maestria si può mettere anche lì");
});

test("la scheda composta distingue le abilità scritte da quelle date da scelte e privilegi", () => {
  const C = componi(rombo, CLASSI), S = { ...rombo.def, chi: { skills: ["Atletica", "Storia"] }, scelte: [{ livello: 7, classe: "guerriero", id: "abilita-prova", valore: ["Storia", "Persuasione"] }] };
  C.vediStato(S);
  assert.deepEqual(C.abilitaScritte(S), ["Atletica", "Storia"]); assert.deepEqual(C.abilitaDate(S), ["Storia", "Persuasione"]);
  assert.deepEqual(C.skills, ["Atletica", "Storia", "Persuasione"], "sulla scheda valgono tutte, una volta sola");
  const W = componi({ ...rombo, id: "prova", classe: "warlock", sottoclasse: undefined, classi: undefined }, CLASSI), w = { ...rombo.def, level: 5, scelte: [{ livello: 2, classe: "warlock", id: "suppliche", valore: ["influenza"] }] };
  W.vediStato(w);
  assert.deepEqual(W.abilitaDate(w).sort(), ["Inganno", "Persuasione"], "date da un privilegio");
});

test("privilegi scritti a mano: titolo e testo ripuliti, le righe vuote o a metà si buttano", async () => {
  const { pulisciPrivilegi } = await import("../js/regole/identita.js");
  assert.deepEqual(pulisciPrivilegi([["  Scurovisione ", " Vedi al buio  entro 18 m. "], ["", "solo testo"], ["Solo titolo", "  "], ["  ", ""]]),
    [["Scurovisione", "Vedi al buio entro 18 m."]]);
  const lungo = pulisciPrivilegi([["T".repeat(80), "x".repeat(900)]])[0];
  assert.deepEqual([lungo[0].length, lungo[1].length], [60, 600], "titolo e testo hanno un tetto");
  assert.deepEqual(pulisciPrivilegi(undefined), []);
});

test("i privilegi scritti a mano e la maestria messa a mano arrivano sulla scheda", () => {
  const C = componi(rombo, CLASSI), S = { ...rombo.def, chi: { maestrie: ["Atletica"] }, privilegi: [["Dono oscuro", "Un dono del master."]] };
  assert.ok(C.maestrie(S).includes("Atletica"));
  assert.ok(C.feats(S.level, { M: {}, P: 3 }, S).some(f => f[0] === "Dono oscuro"), "il privilegio è in fondo all'elenco");
});

/* ---------- una riga delle competenze, una resistenza: una alla volta, toccandole ---------- */
import { cambiaKv } from "../js/regole/identita.js";
test("una riga di «Competenze» si aggiunge, si corregge e si toglie da sola", () => {
  const kv = [["Lingue", "Comune"], ["Armi", "Semplici"]], S = Object.freeze({ level: 3 });
  assert.deepEqual(cambiaKv(S, kv, 0, [" Lingue ", "Comune,  Elfico"]).chi.kv, [["Lingue", "Comune, Elfico"], ["Armi", "Semplici"]]);
  assert.deepEqual(cambiaKv(S, kv, null, ["Strumenti", "Liuto"]).chi.kv.at(-1), ["Strumenti", "Liuto"]);
  assert.deepEqual(cambiaKv(S, kv, 1, null).chi.kv, [["Lingue", "Comune"]]);
  assert.equal(cambiaKv(S, kv, null, ["", "senza titolo"]), null); assert.equal(cambiaKv(S, kv, 0, ["Lingue", " "]), null);
  assert.deepEqual(cambiaKv({ chi: { name: "Ada" } }, kv, 1, null).chi.name, "Ada", "il resto di chi è resta");
});

test("sotto il nome: prima le sottoclassi, poi razza e background, senza ripetere quello che la classe dice già", () => {
  assert.deepEqual(paroleChi({ classe: "Ranger 5 · Druido 2", sub: "Cacciatore · Circolo della Terra", tags: ["Elfo dei boschi", "Cacciatore"] }), ["Cacciatore · Circolo della Terra", "Elfo dei boschi"]);
  assert.deepEqual(paroleChi({ classe: "Paladino", sub: "Giuramento di Vendetta", tags: ["Umano", "Vendetta"] }), ["Giuramento di Vendetta", "Umano"]);
  assert.deepEqual(paroleChi({ classe: "Guerriero", sub: "Campione", tags: ["Umano", "Nobile"] }), ["Campione", "Umano", "Nobile"]);
});
test("sotto il nome: una parola che sta solo dentro un'altra parola non conta come ripetuta, e il vuoto non lascia segni", () => {
  assert.deepEqual(paroleChi({ classe: "Mago", sub: "", tags: ["Umana", "Maga errante", " "] }), ["Umana", "Maga errante"]);
  assert.deepEqual(paroleChi({ classe: "Ladro", sub: "Mistificatore arcano", tags: ["Arcan"] }), ["Mistificatore arcano", "Arcan"]);
  assert.deepEqual(paroleChi({ classe: "Barbaro" }), []);
});

test("lo stemma scelto si salva con l'identità, e uno scritto male non passa", () => {
  assert.equal(identita({ stemma: "P" }, { chi: {} }).stemma, "P");
  assert.equal(identita({ stemma: "P" }, { chi: { stemma: "F-lupo-viola" } }).stemma, "F-lupo-viola");
  assert.equal(pulisciIdentita({ stemma: "F-lupo-viola" }).stemma, "F-lupo-viola");
  assert.equal("stemma" in pulisciIdentita({ stemma: "F-<b>-viola" }), false);
});
