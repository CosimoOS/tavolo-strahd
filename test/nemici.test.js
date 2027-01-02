/* Test dei nemici: parole delle ferite, nomi numerati, branco o uno per uno, sconfitti tolti dai turni. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ferite, danno, cura, nomiNumerati, schiera, togliDaOrdine, nemiciCaduti } from "../js/regole/nemici.js";

test("ai giocatori arriva una parola sola", () => {
  assert.equal(ferite(11, 11), "illeso");
  assert.equal(ferite(10, 11), "ferito");
  assert.equal(ferite(3, 12), "in fin di vita");   // esattamente un quarto
  assert.equal(ferite(4, 12), "a metà");
  assert.equal(ferite(6, 12), "a metà");                // esattamente metà
  assert.equal(ferite(7, 12), "ferito");
  assert.equal(ferite(0, 11), "sconfitto");
});

test("danno e cura restano tra 0 e il massimo", () => {
  assert.equal(danno(5, 9), 0);
  assert.equal(cura(9, 11, 5), 11);
  assert.equal(danno(5, -3), 5);
});

test("nomi numerati, anche continuando quelli già in campo", () => {
  assert.deepEqual(nomiNumerati("Lupo", 1), ["Lupo"]);
  assert.deepEqual(nomiNumerati("Lupo", 3), ["Lupo 1", "Lupo 2", "Lupo 3"]);
  assert.deepEqual(nomiNumerati("Lupo", 2, ["Lupo 1", "Lupo 2", "Strega"]), ["Lupo 3", "Lupo 4"]);
  assert.deepEqual(nomiNumerati("Lupo", 1, ["Lupo"]), ["Lupo 2"]);
});

const B = {
  lupo: { nome: "Lupo", giocatori: "Lupo", pf: 11, ca: 13, ini: 2 },
  strega: { nome: "Strega baroviana", giocatori: "Strega", pf: 16, ca: 10, ini: 0 },
  ezm: { nome: "Ezmerelda", tipo: "alleato", pf: 82, ca: 17, ini: 4, pfVisibili: true },
};

test("in branco: un solo tiro d'iniziativa per tutti", () => {
  const { creature, gruppi } = schiera([{ creatura: "lupo", quanti: 3, modo: "branco" }], B);
  assert.equal(creature.length, 3);
  assert.equal(gruppi.length, 1);
  assert.equal(gruppi[0].nome, "Lupo ×3");
  assert.deepEqual(gruppi[0].membri, creature.map(c => c.id));
  assert.equal(gruppi[0].ini, 2);
});

test("uno per uno: un tiro a testa; il nome per i giocatori resta separato", () => {
  const { creature, gruppi } = schiera([{ creatura: "strega", quanti: 2, modo: "uno" }, { creatura: "ezm", quanti: 1, modo: "uno" }], B);
  assert.deepEqual(gruppi.map(g => g.nome), ["Strega 1", "Strega 2", "Ezmerelda"]);
  assert.deepEqual(creature.map(c => c.nome), ["Strega baroviana 1", "Strega baroviana 2", "Ezmerelda"]);
  assert.equal(creature[2].tipo, "alleato");
  assert.equal(creature[2].pfVisibili, true);
  assert.equal(new Set(creature.map(c => c.id)).size, 3);
});

test("chi è sconfitto esce dall'ordine senza far saltare il turno", () => {
  const o = ["a", "b", "c", "d"].map(id => ({ id }));
  assert.deepEqual(togliDaOrdine({ ordine: o, turno: 2, round: 1 }, "a"), { ordine: o.slice(1), turno: 1, round: 1 });
  assert.equal(togliDaOrdine({ ordine: o, turno: 1, round: 1 }, "c").turno, 1);
  /* tocca all'ultimo e viene tolto: si riparte dal primo, round dopo */
  assert.deepEqual(togliDaOrdine({ ordine: o, turno: 3, round: 2 }, "d"), { ordine: o.slice(0, 3), turno: 0, round: 3 });
  /* tocca a lui ma non è l'ultimo: il turno passa a chi viene dopo, stesso indice */
  assert.equal(togliDaOrdine({ ordine: o, turno: 1, round: 1 }, "b").ordine[1].id, "c");
});

import { media, leggiAzioni, scriviAzioni, leggiTratti, scriviTratti } from "../js/regole/nemici.js";

test("danno medio come nel manuale", () => {
  assert.equal(media("2d4+2 perforanti"), 7);
  assert.equal(media("2d6+3 taglienti + 1d6 fulmine"), 13);
  assert.equal(media("1d6+4 contundenti (1d8+4 a due mani)"), 7);
  assert.equal(media("trattenuto"), null);
});

test("azioni scritte una per riga e rilette uguali", () => {
  const a = leggiAzioni("Morso | +4 | 2d4+2 perforanti | TS For CD 11 o prono\nMultiattacco | Due morsi");
  assert.deepEqual(a[0], { nome: "Morso", colpire: 4, danni: "2d4+2 perforanti", medio: 7, nota: "TS For CD 11 o prono" });
  assert.deepEqual(a[1], { nome: "Multiattacco", nota: "Due morsi" });
  assert.deepEqual(leggiAzioni(scriviAzioni(a)), a);
  const t = leggiTratti("Tattiche di branco: vantaggio se un alleato è vicino");
  assert.deepEqual(leggiTratti(scriviTratti(t)), t);
});

import { chiaro, fonteChiara, incantesimi } from "../js/regole/nemici.js";

test("abbreviazioni sciolte per il master", () => {
  assert.equal(chiaro("TS Sag CD 14 o affascinato"), "tiro salvezza su Saggezza CD 14 o affascinato");
  assert.equal(chiaro("Fuga con For CD 12"), "Fuga con Forza CD 12");
  assert.equal(chiaro("Vantaggio ai TS contro incantesimi"), "Vantaggio ai tiri salvezza contro incantesimi");
  assert.equal(fonteChiara("CoS p.231"), "Maledizione di Strahd, pagina 231");
  assert.equal(fonteChiara("MM p.341 / PHB app. D"), "Manuale dei Mostri, pagina 341 · Manuale del Giocatore, appendice D");
});

test("incantesimi divisi per livello", () => {
  const r = incantesimi("Maga di 7° livello, CD 14, +6. Trucchetti: dardo di fuoco, luce. 1° (4): scudo, dardo incantato. 4° (1): invisibilità superiore.");
  assert.equal(r.intro, "Maga di 7° livello, CD 14, +6");
  assert.deepEqual(r.livelli.map(l => l.livello), [0, 1, 4]);
  assert.equal(r.livelli[1].elenco, "scudo, dardo incantato");
  assert.equal(incantesimi("1°: sonno. 2°: invisibilità").livelli[1].elenco, "invisibilità");
});

import { inserisciInOrdine, trasforma } from "../js/regole/nemici.js";

test("rinforzi a scontro iniziato: entrano al posto giusto e il turno resta a chi lo aveva", () => {
  const o = [{ id: "a", tot: 20 }, { id: "b", tot: 15 }, { id: "c", tot: 10 }];
  const r = inserisciInOrdine({ ordine: o, turno: 2 }, { id: "x", tot: 15 });
  assert.deepEqual(r.ordine.map(v => v.id), ["a", "b", "x", "c"]);
  assert.equal(r.turno, 3);                                   // tocca ancora a "c"
  assert.equal(inserisciInOrdine({ ordine: o, turno: 0 }, { id: "y", tot: 5 }).turno, 0);
  assert.deepEqual(inserisciInOrdine({ ordine: o, turno: 0 }, { id: "z", tot: 25 }).ordine[0].id, "z");
});

test("trasformazione: nuovo modello, ferite conservate", () => {
  const civile = { id: "n7", creatura: "popolano", nome: "Popolano", giocatori: "Popolano", tipo: "alleato", pf: 2, max: 4, ca: 10, ini: 0 };
  const lupo = { id: "lupo-mannaro", nome: "Lupo mannaro", giocatori: "Uomo lupo", pf: 58, ca: 12, ini: 1 };
  const t = trasforma(civile, lupo);
  assert.equal(t.pf, 56); assert.equal(t.max, 58); assert.equal(t.ca, 12);
  assert.equal(t.tipo, "alleato");                             // lo schieramento si cambia a parte
  assert.equal(t.id, "n7");
  assert.equal(trasforma({ ...civile, pf: 0, max: 100 }, lupo).pf, 1);
});

import { inserisciDopo, sistemaEvocati } from "../js/regole/nemici.js";

test("evocati: subito dopo l'evocatore, dal round dopo al posto della loro iniziativa", () => {
  const o = [{ id: "rombo", tot: 20 }, { id: "strahd", tot: 15 }, { id: "rex", tot: 10 }];
  const a = inserisciDopo({ ordine: o, turno: 1 }, { id: "lupi", tot: 22, evocati: 2 }, "strahd");
  assert.deepEqual(a.ordine.map(v => v.id), ["rombo", "strahd", "lupi", "rex"]);
  assert.equal(a.turno, 1);                                    // tocca ancora a Strahd
  assert.equal(sistemaEvocati({ ...a, round: 2 }), null);      // stesso round: restano lì
  const b = sistemaEvocati({ ordine: a.ordine, turno: 0, round: 3 });
  assert.deepEqual(b.ordine.map(v => v.id), ["lupi", "rombo", "strahd", "rex"]);
  assert.equal(b.turno, 0);                                    // nuovo round: si parte dai lupi, ora primi
  assert.equal(b.ordine[0].evocati, undefined);
  const c = sistemaEvocati({ ordine: a.ordine, turno: 3, round: 3 });   // a metà round: il turno resta a Rex
  assert.equal(c.ordine[c.turno].id, "rex");
});

test("mostri nascosti: il segno arriva a creature e gruppi", () => {
  const { creature, gruppi } = schiera([{ creatura: "lupo", quanti: 2, modo: "branco", nascosto: true }, { creatura: "strega", quanti: 1, modo: "uno" }], B);
  assert.deepEqual(creature.map(c => !!c.nascosto), [true, true, false]);
  assert.deepEqual(gruppi.map(g => !!g.nascosto), [true, false]);
});

test("persone: lo schieramento scelto vale più di quello del modello", () => {
  const { creature, gruppi } = schiera([{ creatura: "strega", quanti: 1, modo: "uno", lato: "alleato" }], B);
  assert.equal(creature[0].tipo, "alleato");
  assert.equal(gruppi[0].tipo, "alleato");
});

test("branco: un membro alla volta, saltando chi è caduto; l'ultimo chiude il turno del branco", async () => {
  const { passoBranco } = await import("../js/regole/nemici.js");
  const vivi = [{ id: "a", nome: "Lupo 1" }, { id: "c", nome: "Lupo 3" }, { id: "d", nome: "Lupo 4" }];
  assert.deepEqual(passoBranco(vivi, 0), { membro: vivi[0], n: 1, tot: 3, ultimo: false, prossimo: "Lupo 3" });
  assert.deepEqual(passoBranco(vivi, 2), { membro: vivi[2], n: 3, tot: 3, ultimo: true, prossimo: null });
  assert.equal(passoBranco(vivi, 9).n, 3, "se nel frattempo uno è caduto, si resta sull'ultimo");
  assert.equal(passoBranco([vivi[0]], 0), null, "uno solo non è un branco");
});

test("niente scontro senza nemici: serve almeno una creatura messa 'contro'", async () => {
  const { puoIniziare } = await import("../js/regole/nemici.js");
  const modelli = { lupo: { tipo: "nemico" }, guardia: { tipo: "alleato" } };
  assert.deepEqual(puoIniziare({ gruppo: 4, scelte: [], modelli }), { ok: false, perche: "Aggiungi almeno un nemico: senza nemici lo scontro non parte." });
  assert.equal(puoIniziare({ gruppo: 4, scelte: [{ creatura: "guardia", quanti: 2 }], modelli }).ok, false, "solo alleati: non basta");
  assert.equal(puoIniziare({ gruppo: 4, scelte: [{ creatura: "guardia", quanti: 1, lato: "nemico" }], modelli }).ok, true, "una persona messa contro è un nemico");
  assert.deepEqual(puoIniziare({ gruppo: 4, scelte: [{ creatura: "lupo", quanti: 3 }], modelli }), { ok: true, perche: "" });
  assert.equal(puoIniziare({ gruppo: 0, scelte: [{ creatura: "lupo", quanti: 3 }], modelli }).perche, "Scegli almeno un personaggio del gruppo.");
});

test("cercare una creatura: per nome vero o nome per i giocatori, senza badare ad accenti e maiuscole", async () => {
  const { cercaCreature } = await import("../js/regole/nemici.js");
  const c = [{ id: "a", nome: "Zombi di Strahd", giocatori: "Morto che cammina" }, { id: "b", nome: "Lupo crudele" }, { id: "c", nome: "Lupo" }, { id: "d", nome: "Megera notturna" }];
  assert.deepEqual(cercaCreature(c, "lup").map(x => x.id), ["c", "b"], "in ordine alfabetico");
  assert.deepEqual(cercaCreature(c, "CAMMINA").map(x => x.id), ["a"]);
  assert.deepEqual(cercaCreature(c, "megèra").map(x => x.id), ["d"]);
  assert.equal(cercaCreature(c, "  ").length, 4, "senza testo: tutte");
  assert.deepEqual(cercaCreature(c, "drago"), []);
});

test("solo nomi italiani: la traduzione inglese tra parentesi sparisce, le altre parentesi restano", async () => {
  const { soloItaliano } = await import("../js/regole/nemici.js");
  assert.equal(soloItaliano("Albero avvizzito (tree blight)"), "Albero avvizzito");
  assert.equal(soloItaliano("Megera notturna (night hag)"), "Megera notturna");
  assert.equal(soloItaliano("Fuoco fatuo (will-o'-wisp)"), "Fuoco fatuo");
  assert.equal(soloItaliano("Strahd (forma di lupo)"), "Strahd (forma di lupo)");
  assert.equal(soloItaliano("Lupo"), "Lupo");
  assert.equal(soloItaliano(undefined), undefined);
});

test("bestiario in tre parti: alleati del gruppo, persone, mostri", async () => {
  const { sezioneBestiario } = await import("../js/regole/nemici.js");
  assert.equal(sezioneBestiario({ tipo: "nemico" }), "mostri");
  assert.equal(sezioneBestiario({ tipo: "nemico", categoria: "persona" }), "persone");
  assert.equal(sezioneBestiario({ tipo: "alleato", categoria: "persona" }), "alleati", "chi combatte con il gruppo sta tra gli alleati, anche se è una persona");
  assert.equal(sezioneBestiario({ tipo: "alleato" }), "alleati");
});

test("lo scontro parte da solo quando tutti hanno tirato l'iniziativa", async () => {
  const { tuttiHannoTirato } = await import("../js/regole/nemici.js");
  const p = [{ id: "petrus" }, { id: "gn1" }];
  assert.equal(tuttiHannoTirato(p, id => id === "petrus"), false);
  assert.equal(tuttiHannoTirato(p, () => true), true);
  assert.equal(tuttiHannoTirato([], () => true), false, "senza nessuno non parte");
});

test("scheda del mostro: i sei punteggi di caratteristica con il loro modificatore", async () => {
  const { caratteristiche } = await import("../js/regole/nemici.js");
  const c = caratteristiche({ car: { for: 12, des: 15, cos: 12, int: 3, sag: 12, car: 6 } });
  assert.deepEqual(c.map(x => `${x.sigla} ${x.valore} ${x.mod}`), ["FOR 12 +1", "DES 15 +2", "COS 12 +1", "INT 3 −4", "SAG 12 +1", "CAR 6 −2"]);
  assert.equal(caratteristiche({}), null, "un modello senza punteggi non mostra la riga");
  assert.equal(caratteristiche({ car: { for: 10 } }), null, "servono tutti e sei");
});

test("bestiario ordinato per grado di sfida: le frazioni prima degli interi, a parità per nome", async () => {
  const { ordinaBestiario, valoreGs } = await import("../js/regole/nemici.js");
  assert.equal(valoreGs("1/4"), 0.25); assert.equal(valoreGs("5"), 5); assert.equal(valoreGs(2), 2); assert.equal(valoreGs(""), Infinity, "senza GS va in fondo");
  const l = [{ nome: "Zeta", gs: "3" }, { nome: "Beta", gs: "1/4" }, { nome: "Alfa", gs: "3" }, { nome: "Gamma", gs: "1/2" }, { nome: "Senza" }];
  assert.deepEqual(ordinaBestiario(l, "gs").map(c => c.nome), ["Beta", "Gamma", "Alfa", "Zeta", "Senza"]);
  assert.deepEqual(ordinaBestiario(l, "nome").map(c => c.nome), ["Alfa", "Beta", "Gamma", "Senza", "Zeta"]);
});

/* ---- il riepilogo di fine scontro conta solo chi è caduto davvero ---- */
test("nemici caduti: a vittoria piena sono tutti", () => {
  assert.equal(nemiciCaduti({ totali: 3, inPiedi: 0 }), 3);
});

test("nemici caduti: chiudendo lo scontro a mano non si contano quelli ancora in piedi", () => {
  assert.equal(nemiciCaduti({ totali: 3, inPiedi: 2 }), 1);
  assert.equal(nemiciCaduti({ totali: 1, inPiedi: 1 }), 0);
  assert.equal(nemiciCaduti({ totali: 0, inPiedi: 0 }), 0);
});

/* ---------- sul computer: la scheda della prossima creatura, mentre gioca un personaggio ---------- */
import { prossimoGruppo } from "../js/regole/nemici.js";
const inFila = [{ id: "rex" }, { id: "g1" }, { id: "petrus" }, { id: "g2" }];
const branchi = [{ id: "g1", membri: ["g1-1", "g1-2"] }, { id: "g2", membri: ["g2-1"] }];
const vive = [{ id: "g1-1", pf: 0 }, { id: "g1-2", pf: 4 }, { id: "g2-1", pf: 9 }];

test("La prossima creatura del master: quale gruppo tocca e tra quanti turni", () => {
  assert.deepEqual(prossimoGruppo({ ordine: inFila, turno: 0 }, branchi, vive), { id: "g1", passi: 1 });
  assert.deepEqual(prossimoGruppo({ ordine: inFila, turno: 2 }, branchi, vive), { id: "g2", passi: 1 });
});

test("In fondo al round si ricomincia dall'inizio", () => {
  assert.deepEqual(prossimoGruppo({ ordine: [...inFila, { id: "ugo" }], turno: 4 }, branchi, vive), { id: "g1", passi: 2 });
});

test("Un gruppo tutto a terra si salta; se non resta nessuno, niente", () => {
  const aTerra = vive.map(c => c.id.startsWith("g1") ? { ...c, pf: 0 } : c);
  assert.deepEqual(prossimoGruppo({ ordine: inFila, turno: 0 }, branchi, aTerra), { id: "g2", passi: 3 });
  assert.equal(prossimoGruppo({ ordine: inFila, turno: 0 }, branchi, vive.map(c => ({ ...c, pf: 0 }))), null);
  assert.equal(prossimoGruppo({}, branchi, vive), null);
});

/* ---------- i PF di una creatura, dal suo cuore ---------- */
import { anteprimaCreatura, dettoCreatura } from "../js/regole/nemici.js";

test("prima di premere si legge che cosa succederà alla creatura", () => {
  const c = { pf: 11, max: 11 };
  assert.deepEqual(anteprimaCreatura(c, "danno", 7), { testo: "Da 11 a 4 PF", tono: "" });
  assert.deepEqual(anteprimaCreatura(c, "danno", 30), { testo: "Da 11 a 0 PF: a terra", tono: "male" });
  assert.deepEqual(anteprimaCreatura({ pf: 4, max: 11 }, "cura", 3), { testo: "Da 4 a 7 PF", tono: "" });
  assert.deepEqual(anteprimaCreatura({ pf: 4, max: 11 }, "cura", 30), { testo: "Da 4 a 11 PF: il massimo", tono: "" });
  assert.deepEqual(anteprimaCreatura(c, "cura", 3), { testo: "È già al massimo", tono: "" });
  assert.deepEqual(anteprimaCreatura(c, "danno", 0), { testo: "", tono: "" });   // senza numero non si dice niente
});

test("dopo aver segnato i PF di una creatura l'avviso dice da quanto a quanto, o che è a terra", () => {
  assert.equal(dettoCreatura({ nome: "Lupo 2", prima: 11, dopo: 4 }), "Lupo 2: da 11 a 4 PF");
  assert.equal(dettoCreatura({ nome: "Lupo 2", prima: 4, dopo: 11 }), "Lupo 2: da 4 a 11 PF");
  assert.equal(dettoCreatura({ nome: "Lupo 2", prima: 11, dopo: 0 }), "Lupo 2 è a terra: aveva 11 PF");
  assert.equal(dettoCreatura({ nome: "Lupo 2", prima: 11, dopo: 11 }), "Lupo 2 è già al massimo");
});

/* ---------- l'elenco del Bestiario sul computer: un clic sulla testata di una colonna mette in ordine ---------- */
test("il bestiario si ordina anche per CA e per PF, e al contrario; chi non ha il numero resta in fondo", async () => {
  const { ordinaBestiario } = await import("../js/regole/nemici.js");
  const l = [{ nome: "Zeta", gs: "3", ca: 12, pf: 40 }, { nome: "Beta", gs: "1/4", ca: 17, pf: 9 }, { nome: "Alfa", ca: 12, pf: 40 }];
  const nomi = (come, alContrario) => ordinaBestiario(l, come, alContrario).map(c => c.nome);
  assert.deepEqual(nomi("ca"), ["Alfa", "Zeta", "Beta"]);
  assert.deepEqual(nomi("pf"), ["Beta", "Alfa", "Zeta"]);
  assert.deepEqual(nomi("pf", true), ["Alfa", "Zeta", "Beta"], "al contrario, ma a parità sempre per nome");
  assert.deepEqual(nomi("nome", true), ["Zeta", "Beta", "Alfa"]);
  assert.deepEqual(nomi("gs", true), ["Zeta", "Beta", "Alfa"], "senza grado di sfida: in fondo anche al contrario");
});

/* ---------- modificare un mostro non deve perdere niente ---------- */
import { azioneScritta, vociScritte } from "../js/regole/nemici.js";

test("un'azione riscritta tiene la portata e quello che il modulo non mostra", () => {
  const morso = { nome: "Morso", colpire: 4, portata: "mischia, portata 1,5 m", danni: "2d4+2 perforanti", medio: 7, nota: "cade prono", ricarica: "5-6" };
  const campi = { nome: "Morso", colpire: "4", portata: "mischia, portata 1,5 m", danni: "2d4+2 perforanti", nota: "cade prono" };
  assert.deepEqual(azioneScritta(morso, campi), morso);
  assert.deepEqual(azioneScritta(morso, { ...campi, portata: "", nota: "" }), { nome: "Morso", colpire: 4, danni: "2d4+2 perforanti", medio: 7, ricarica: "5-6" }, "un campo svuotato si toglie");
});

test("il danno medio resta quello del manuale finché non si cambiano i dadi", () => {
  const a = { nome: "Artigli", colpire: 6, danni: "2d6+4 taglienti", medio: 12 };
  assert.equal(azioneScritta(a, { nome: "Artigli", colpire: "+6", danni: "2d6+4 taglienti" }).medio, 12);
  assert.equal(azioneScritta(a, { nome: "Artigli", colpire: "+6", danni: "3d6+4 taglienti" }).medio, 14);
  assert.equal("medio" in azioneScritta(a, { nome: "Artigli", colpire: "+6", danni: "" }), false);
});

test("un'azione senza tiro per colpire può avere comunque i danni", () => {
  assert.deepEqual(azioneScritta(null, { nome: "Soffio", colpire: "", danni: "6d6 fuoco", nota: "TS Des CD 13" }), { nome: "Soffio", danni: "6d6 fuoco", medio: 21, nota: "TS Des CD 13" });
  assert.deepEqual(azioneScritta(null, { nome: " Multiattacco ", nota: "due morsi" }), { nome: "Multiattacco", nota: "due morsi" });
});

test("reazioni e azioni leggendarie: una per riga, il testo torna dov'era e il resto si tiene", () => {
  const leggendarie = [{ nome: "Balzo", nota: "si muove senza attacchi di opportunità", costo: 2 }, { nome: "Urlo", nota: "tutti a terra" }];
  assert.equal(scriviTratti(leggendarie), "Balzo: si muove senza attacchi di opportunità\nUrlo: tutti a terra");
  assert.deepEqual(vociScritte(scriviTratti(leggendarie), leggendarie, "nota"), leggendarie);
  assert.deepEqual(vociScritte("Balzo: solo di metà", leggendarie, "nota"), [{ nome: "Balzo", nota: "solo di metà", costo: 2 }]);
  assert.deepEqual(vociScritte("Parata: +2 alla CA\nSchivata", []), [{ nome: "Parata", testo: "+2 alla CA" }, { nome: "Schivata", testo: "" }]);
  assert.deepEqual(vociScritte("", leggendarie), []);
});

test("un testo su più righe si scrive su una sola, così rileggendolo resta una voce", () => {
  const t = [{ nome: "Difese", testo: "resiste al fuoco\ne al gelo" }];
  assert.equal(scriviTratti(t), "Difese: resiste al fuoco e al gelo");
});

/* ---------- più creature insieme, e i danni in due pezzi ---------- */
import { chiSiGuarda, inDuePezzi, parteBestiario, segnaPfMolti, sigle } from "../js/regole/nemici.js";
test("segnare danni o cure a più creature cambia solo quelle, a ognuna i suoi, senza uscire dai limiti", () => {
  const c = [{ id: "a", pf: 5, max: 11 }, { id: "b", pf: 11, max: 11 }, { id: "d", pf: 2, max: 11 }];
  assert.deepEqual(segnaPfMolti(c, "danno", [{ id: "a", n: 4 }, { id: "d", n: 9 }]).map(x => x.pf), [1, 11, 0]);
  assert.deepEqual(segnaPfMolti(c, "cura", [{ id: "a", n: 3 }, { id: "b", n: 8 }]).map(x => x.pf), [8, 11, 2]);
  assert.equal(segnaPfMolti(c, "danno", [{ id: "a", n: 4 }])[1], c[1], "le altre restano com'erano");
});
test("in un branco si guarda chi si è scelto; se no il primo che può ancora reagire, e se hanno reagito tutti il primo", () => {
  const v = [{ id: "a" }, { id: "b" }, { id: "d" }];
  assert.equal(chiSiGuarda(v, "d", []).id, "d");
  assert.equal(chiSiGuarda(v, "", [v[0]]).id, "b");
  assert.equal(chiSiGuarda(v, "caduto", []).id, "a", "chi si era scelto non è più in piedi");
  assert.equal(chiSiGuarda(v, "a", [v[0]]).id, "a", "quello scelto resta, anche se ha già reagito");
  assert.equal(chiSiGuarda(v, "", v).id, "a");
});
test("i danni di un attacco: i dadi da una parte, le parole dall'altra", () => {
  assert.deepEqual(inDuePezzi("2d4 + 2 perforanti"), ["2d4+2", "perforanti"]);
  assert.deepEqual(inDuePezzi("1d8+3 taglienti più 2d6 da fuoco"), ["1d8+3", "taglienti più 2d6 da fuoco"]);
  assert.deepEqual(inDuePezzi("1 perforante"), ["1", "perforante"]);
  assert.deepEqual(inDuePezzi("vedi la nota"), ["", "vedi la nota"]);
  assert.deepEqual(inDuePezzi(""), ["", ""]);
});
test("le sigle sugli stendardi: una lettera se basta, due se un'altra comincia uguale, il numero se il nome è lo stesso", () => {
  assert.deepEqual(sigle(["Lupo", "Orso"]), ["L", "O"]);
  assert.deepEqual(sigle(["Lupo", "Lich"]), ["Lu", "Li"]);
  assert.deepEqual(sigle(["Lupo 1", "Lupo 2", "Orso"]), ["L1", "L2", "O"]);
  assert.deepEqual(sigle(["Lupo ×3"]), ["L"]);
});

test("il Bestiario si apre sul Manuale solo se la raccolta Mostri è davvero vuota", () => {
  const mostro = { id: "m", nome: "Uno" }, persona = { id: "p", nome: "Due", categoria: "persona" };
  assert.equal(parteBestiario("", [], true), "manuale");
  assert.equal(parteBestiario("", [persona], true), "manuale");      // ci sono persone, ma nessun mostro
  assert.equal(parteBestiario("", [mostro], true), "mostri");
  assert.equal(parteBestiario("", [], false), "mostri");             // ancora in arrivo: non si dice vuota
  assert.equal(parteBestiario("mostri", [], true), "mostri");        // l'ha scelto il master: resta dov'è
  assert.equal(parteBestiario("alleati", [mostro], true), "alleati");
});
