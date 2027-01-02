/* Il Tavolo del master sul computer: i numeri di tutto il gruppo in tabella, come sta ognuno, la riga che dice a che punto si è. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { avvisiMaster, inVista, cdConcentrazione, comeSta, dettoPf, dopoDi, livelloInsieme, numeriGruppo, puntoTavolo, puntoTurno, salvezze, serveSulDado } from "../js/regole/tavolo.js";
import { AB, sg } from "../js/regole/base.js";

const pg = altro => ({ id: "ada", nome: "Ada", livello: 7, hp: 40, max: 60, temp: 0, ca: 18, ini: 4, vel: "9 m",
  passive: { percezione: 13, indagare: 10, intuizione: 11 }, ts: { for: 9, des: 5, cos: 7, int: 0, sag: 1, car: 3 }, conds: [], conc: "", effetti: [], morte: "in-piedi", ...altro });
const ada = pg({});
const bruno = pg({ id: "bruno", nome: "Bruno", livello: 6, ca: 16, ini: -1, vel: "10,5 m", passive: { percezione: 17, indagare: 10, intuizione: 14 }, ts: { for: 0, des: 5, cos: 2, int: 3, sag: 8, car: 3 } });

test("i numeri del gruppo: difesa e movimento, poi le prove passive, poi i sei tiri salvezza", () => {
  const c = numeriGruppo([ada, bruno]);
  assert.deepEqual(c.map(x => x.sigla), ["CA", "Iniz.", "Velocità", "Perc.", "Ind.", "Intu.", "For", "Des", "Cos", "Int", "Sag", "Car"]);
  assert.deepEqual([...new Set(c.map(x => x.insieme))], ["", "Prove passive", "Tiri salvezza"]);
  assert.equal(c.find(x => x.sigla === "Perc.").nome, "Percezione passiva");
  assert.equal(c.find(x => x.sigla === "Sag").nome, "Tiro salvezza su Saggezza");
});

test("i numeri del gruppo: iniziativa e tiri salvezza hanno il segno, il resto è com'è scritto sulla scheda", () => {
  const di = sigla => numeriGruppo([ada, bruno]).find(x => x.sigla === sigla).valori.map(v => v.testo);
  assert.deepEqual(di("CA"), ["18", "16"]);
  assert.deepEqual(di("Iniz."), ["+4", "−1"]);
  assert.deepEqual(di("Velocità"), ["9 m", "10,5 m"]);
  assert.deepEqual(di("For"), ["+9", "+0"]);
});

test("i numeri del gruppo: in ogni colonna si vede chi è il migliore; se sono tutti uguali nessuno", () => {
  const meglio = sigla => numeriGruppo([ada, bruno]).find(x => x.sigla === sigla).valori.map(v => v.meglio);
  assert.deepEqual(meglio("CA"), [true, false]);
  assert.deepEqual(meglio("Perc."), [false, true]);
  assert.deepEqual(meglio("Velocità"), [false, true]);   // 10,5 metri sono più di 9: si confrontano i numeri, non le parole
  assert.deepEqual(meglio("Ind."), [false, false]);
  assert.deepEqual(meglio("Des"), [false, false]);
});

test("i numeri del gruppo: chi gioca da solo non è il migliore di nessuno", () => {
  assert.equal(numeriGruppo([ada]).some(c => c.valori[0].meglio), false);
  assert.deepEqual(numeriGruppo([]), []);
});

test("i tiri salvezza di uno solo: sei, nell'ordine della scheda e con il segno", () => {
  const v = salvezze(ada);
  assert.deepEqual(v.map(x => x.sigla), ["For", "Des", "Cos", "Int", "Sag", "Car"]);
  assert.deepEqual(v.map(x => x.testo), AB.map(k => sg(ada.ts[k])));
  assert.equal(v[0].nome, "Tiro salvezza su Forza");
  assert.deepEqual(salvezze({ ...ada, tsComp: { des: true, sag: false } }).filter(x => x.forte).map(x => x.sigla), ["Des"]);   // quelli in cui è competente si vedono
});

test("come sta: a posto non c'è niente da dire", () => { assert.deepEqual(comeSta(ada), []); });

test("come sta: prima quello che va male, poi la concentrazione, poi gli effetti", () => {
  assert.deepEqual(comeSta(pg({ conds: ["Avvelenato", "Prono"], conc: "Benedizione", effetti: ["Aiuto"] })), [
    { testo: "avvelenato", tono: "male" }, { testo: "prono", tono: "male" }, { testo: "concentrazione: Benedizione", tono: "conc" }, { testo: "Aiuto", tono: "" }]);
});

test("come sta: di una condizione che finisce da sola si legge quanti round mancano", () => {
  assert.deepEqual(comeSta(pg({ conds: ["Avvelenato", "Spaventato"], durate: { Avvelenato: 3, Spaventato: 1 } })).map(x => x.testo), ["avvelenato, 3 round", "spaventato, un round"]);
});

test("come sta: a 0 PF si legge se è a terra, stabile o morto", () => {
  const di = morte => comeSta(pg({ hp: 0, morte })).map(x => `${x.testo}/${x.tono}`);
  assert.deepEqual(di("a-terra"), ["a terra/male"]);
  assert.deepEqual(di("stabile"), ["stabile, a 0 PF/male"]);
  assert.deepEqual(di("morto"), ["morto/male"]);
});

test("come sta: a terra, il master legge anche i tiri contro la morte già segnati", () => {
  const di = (successi, fallimenti, morte = "a-terra") => comeSta(pg({ hp: 0, morte, successi, fallimenti }))[0].testo;
  assert.equal(di(0, 0), "a terra");
  assert.equal(di(1, 0), "a terra: 1 successo");
  assert.equal(di(0, 2), "a terra: 2 fallimenti");
  assert.equal(di(2, 1), "a terra: 2 successi, 1 fallimento");
  assert.equal(di(3, 1, "stabile"), "stabile, a 0 PF", "da stabile i conti non servono più");
  assert.equal(di(1, 3, "morto"), "morto");
});

test("il livello del gruppo: uno solo se è lo stesso per tutti, altrimenti da quale a quale", () => {
  assert.equal(livelloInsieme([ada, pg({ id: "eva" })]), "livello 7");
  assert.equal(livelloInsieme([ada, bruno]), "livelli 6–7");
  assert.equal(livelloInsieme([]), "");
});

test("la riga in testa al Tavolo: quanti giocano, a che livello, e a che punto è lo scontro", () => {
  assert.equal(puntoTavolo([ada, bruno], null), "2 personaggi in gioco · livelli 6–7");
  assert.equal(puntoTavolo([ada], null), "Un personaggio in gioco · livello 7");
  assert.equal(puntoTavolo([ada, bruno], { stato: "tiri" }), "2 personaggi in gioco · si tira l'iniziativa");
  assert.equal(puntoTavolo([ada, bruno], { stato: "turni", round: 2, chi: "Bruno" }), "2 personaggi in gioco · round 2, tocca a Bruno");
  assert.equal(puntoTavolo([], null), "Ancora nessun personaggio");
});

test("la concentrazione dopo un colpo: CD 10, o metà dei danni se è di più", () => {
  assert.equal(cdConcentrazione(7), 10); assert.equal(cdConcentrazione(21), 10); assert.equal(cdConcentrazione(23), 11); assert.equal(cdConcentrazione(40), 20);
});

test("che cosa serve sul d20 per tenere la concentrazione", () => {
  assert.deepEqual(serveSulDado(10, 4), { serve: 6, detto: "Serve 6 o più sul d20" });
  assert.deepEqual(serveSulDado(20, 0), { serve: 20, detto: "Serve 20 sul d20" });
  assert.deepEqual(serveSulDado(10, -1), { serve: 11, detto: "Serve 11 o più sul d20" });
});
test("con un bonus alto basta qualunque tiro, con un danno enorme non basta nemmeno un 20", () => {
  assert.deepEqual(serveSulDado(10, 9), { serve: 1, detto: "Basta qualunque tiro" });
  assert.deepEqual(serveSulDado(10, 14), { serve: 1, detto: "Basta qualunque tiro" });
  assert.deepEqual(serveSulDado(26, 3), { serve: 23, detto: "Non basta nemmeno un 20" });
});

/* ---- il master segna i PF di qualcuno: l'avviso dice che cosa è successo, a chi, e se c'è un tiro da chiedere ---- */
const detto = altro => dettoPf({ nome: "Ada", modo: "danno", n: 7, prima: { hp: 40, temp: 0 }, dopo: { hp: 33, temp: 0 }, ...altro });

test("danno segnato dal master: quanti PF restano", () => {
  assert.equal(detto(), "Ada: −7 PF, ne restano 33");
  assert.equal(detto({ prima: { hp: 40, temp: 10 }, dopo: { hp: 40, temp: 3 } }), "Ada: −7 PF, li assorbono i temporanei");
});

test("danno a chi si concentra: l'avviso ricorda il tiro da chiedere; a 0 PF la concentrazione è persa", () => {
  assert.equal(detto({ n: 30, dopo: { hp: 10, temp: 0 }, conc: "Benedizione" }), "Ada: −30 PF, ne restano 10 · concentrazione su Benedizione: tiro su Costituzione, CD 15");
  assert.equal(detto({ n: 50, dopo: { hp: 0, temp: 0 }, conc: "Benedizione" }), "Ada: −50 PF, a terra · concentrazione su Benedizione persa");
});

test("cura segnata dal master a chi è già al massimo: non è cambiato niente, e lo dice; quella che lo riporta al massimo pure", () => {
  assert.equal(detto({ modo: "cura", n: 16, prima: { hp: 60, temp: 0 }, dopo: { hp: 60, temp: 0 } }), "Ada è già al massimo: 60 PF");
  assert.equal(detto({ modo: "cura", n: 16, prima: { hp: 55, temp: 0 }, dopo: { hp: 60, temp: 0 } }), "Ada: +16 PF, torna al massimo: 60");
  assert.equal(detto({ modo: "cura", n: 5, prima: { hp: 40, temp: 0 }, dopo: { hp: 45, temp: 0 } }), "Ada: +5 PF, adesso ne ha 45");
});

test("danno a chi è già a terra: sono fallimenti contro la morte", () => {
  const giu = { prima: { hp: 0, temp: 0 }, dopo: { hp: 0, temp: 0, deathF: 2 } };
  assert.equal(detto({ ...giu, fallimenti: 1 }), "Ada: un fallimento contro la morte (2 su 3)");
  assert.equal(detto({ ...giu, dopo: { hp: 0, temp: 0, deathF: 3 }, fallimenti: 1, morto: true }), "Ada: danni mortali");
  assert.equal(detto({ n: 200, dopo: { hp: 0, temp: 0, deathF: 3 }, morto: true }), "Ada: danni mortali");
});

test("cura e PF temporanei segnati dal master", () => {
  assert.equal(detto({ modo: "cura", dopo: { hp: 47, temp: 0 } }), "Ada: +7 PF, adesso ne ha 47");
  assert.equal(detto({ modo: "cura", prima: { hp: 0, temp: 0 }, dopo: { hp: 7, temp: 0 } }), "Ada: +7 PF, si rialza");
  assert.equal(detto({ modo: "temp", n: 5, dopo: { hp: 40, temp: 5 } }), "Ada: 5 PF temporanei");
  assert.equal(detto({ modo: "temp", n: 0, dopo: { hp: 40, temp: 0 } }), "Ada: PF temporanei tolti");
});

/* ---- la testa dello scontro del master: a che punto si è e chi gioca dopo ---- */
test("chi gioca dopo: il prossimo nell'ordine; dopo l'ultimo si ricomincia dal primo, e il round è nuovo", () => {
  const ordine = [{ id: "ada" }, { id: "lupo" }, { id: "bruno" }];
  assert.deepEqual(dopoDi({ ordine, turno: 0 }), { voce: { id: "lupo" }, nuovo: false });
  assert.deepEqual(dopoDi({ ordine, turno: 2 }), { voce: { id: "ada" }, nuovo: true });
  assert.deepEqual(dopoDi({ ordine: [{ id: "ada" }], turno: 0 }), { voce: null, nuovo: false });
  assert.deepEqual(dopoDi({}), { voce: null, nuovo: false });
});

test("la riga sotto «Turno di…»: il round e chi gioca dopo", () => {
  assert.equal(puntoTurno({ round: 2, poi: "Bruno" }), "Round 2 · poi Bruno");
  assert.equal(puntoTurno({ round: 2, poi: "Bruno", nuovo: true }), "Round 2 · poi comincia il round 3, con Bruno");
  assert.equal(puntoTurno({ round: 1 }), "Round 1");
});

test("la riga sotto «Turno di…»: un branco gioca uno alla volta, e si legge a che punto è", () => {
  assert.equal(puntoTurno({ round: 1, poi: "Bruno", branco: { n: 1, tot: 3, prossimo: "Lupo 2" } }), "Round 1 · 1 di 3, poi Lupo 2");
  assert.equal(puntoTurno({ round: 1, poi: "Bruno", branco: { n: 3, tot: 3, prossimo: null } }), "Round 1 · 3 di 3, poi Bruno");
  assert.equal(puntoTurno({ round: 1, poi: "Bruno", nuovo: true, branco: { n: 3, tot: 3, prossimo: null } }), "Round 1 · 3 di 3, poi comincia il round 2, con Bruno");
});

test("la riga sotto «Turno di…»: se i giocatori non vedono chi gioca, il master lo legge lì", () => {
  assert.equal(puntoTurno({ round: 1, poi: "Bruno", nascosto: true }), "Round 1 · nascosto ai giocatori · poi Bruno");
  assert.equal(puntoTurno({ round: 1, nascosto: true, branco: { n: 1, tot: 3, prossimo: "Lupo 2" } }), "Round 1 · nascosto ai giocatori · 1 di 3, poi Lupo 2");
});

test("gli avvisi del master: prima ciò che aspetta una sua risposta, poi chi deve ancora salire; senza niente, nessuno", () => {
  assert.deepEqual(avvisiMaster({}), []);
  assert.deepEqual([1, 3].map(n => avvisiMaster({ proposte: n })[0].titolo), ["Una proposta per il Diario", "3 proposte per il Diario"]);
  const v = avvisiMaster({ attesa: [{ id: "ada", nome: "Ada" }], consegne: [{ k: "bruno", titolo: "Bruno ti ha mandato 3 creature", quando: "31 dic" }] });
  assert.deepEqual(v.map(a => [a.fa, a.k, a.titolo]), [["consegna", "bruno", "Bruno ti ha mandato 3 creature"], ["livelli", "ada", "Ada deve ancora salire di livello"]]);
  assert.equal(v[0].sotto, "31 dic");
});
test("chi deve salire sta in un avviso solo, con i nomi", () => {
  const [a, ...altri] = avvisiMaster({ attesa: [{ id: "ada", nome: "Ada" }, { id: "bruno", nome: "Bruno" }, { id: "carla", nome: "Carla" }] });
  assert.equal(a.titolo, "Ada, Bruno e Carla devono ancora salire di livello"); assert.equal(altri.length, 0);
});
test("fino a tre avvisi si vedono tutti; oltre, i primi due e quanti ne restano: mai «un altro» da solo", () => {
  const n = k => Array.from({ length: k }, (_, i) => i);
  assert.deepEqual([0, 1, 3].map(k => inVista(n(k))), [{ ora: [], altri: 0 }, { ora: [0], altri: 0 }, { ora: [0, 1, 2], altri: 0 }]);
  assert.deepEqual(inVista(n(5)), { ora: [0, 1], altri: 3 });
  assert.deepEqual(inVista(n(5), true), { ora: [0, 1, 2, 3, 4], altri: 0 });
});

test("gli avvisi: chi ha tre fallimenti contro la morte viene prima di tutto", () => {
  const v = avvisiMaster({ consegne: [{ k: "a", titolo: "x", quando: "oggi" }], caduti: [{ id: "ada", nome: "Ada" }] });
  assert.equal(v[0].fa, "caduto"); assert.equal(v[0].k, "ada"); assert.match(v[0].titolo, /^Ada/); assert.equal(v.length, 2);
});
