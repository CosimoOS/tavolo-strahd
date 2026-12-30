/* Gli oggetti magici dei manuali: ci sono tutti, si riconoscono con il loro nome e quelli che danno numeri li danno. js/oggetti/magiciAltri.js, magiciManuali.js */
import { test } from "node:test";
import assert from "node:assert/strict";
import { definizione, radici, reparti, sottoOggetto, incantesimiOggetti, risorseOggetti, sintoniaDi, CATEGORIE, RARITA } from "../js/regole/oggetti.js";
import { ELENCO_OGGETTI } from "../js/oggetti/elenco.js";
import { curaDi } from "../js/regole/magia.js";
import { calcola } from "../js/regole/base.js";

const nomi = new Map(ELENCO_OGGETTI.flatMap(o => [o.n, ...(o.di || [])].map(n => [radici(n), o])));
const c = n => nomi.get(radici(n));
const scheda = (inv, altro = {}) => ({ level: 5, ca: 15, speed: "9 m", maxhp: 40, hp: 40, scores: { for: 10, des: 14, cos: 12, int: 10, sag: 10, car: 10 }, res: [], effetti: [], styles: [], asi: [], weapons: [], inv, attuned: inv, ...altro });
const semplice = { vediStato() {}, saves: [], skills: [], athlete: () => false, resOggetto: [] };
const tutti = lista => { const mancano = lista.split(" | ").filter(n => !c(n)); assert.deepEqual(mancano, []); };

test("ci sono tutti gli oggetti magici delle regole libere, con il nome che hanno lì", () => {
  tutti(`Ali del volo | Ampolla di ferro | Amuleto anti-individuazione e localizzazione | Amuleto dei piani | Anello del comando degli elementali del fuoco | Anello della vista a raggi X | Anello delle stelle cadenti | Anello di eludere | Anello di evocazione del djinni | Anello rifletti incantesimo | Apparatus del Granchio | Arco del giuramento | Arma +1 | Arma spietata | Armatura demoniaca | Armatura +2 | Armatura a piastre della forma eterea | Armatura adamantina | Armatura della vulnerabilità | Armatura dell'invulnerabilità | Armatura di cuoio borchiato incantata | Armatura in mithral | Ascia del berserker | Bacchetta del legame | Bacchetta di individuazione dei nemici | Bacchetta di missili magici | Barca pieghevole | Bastone dei magi | Bastone dei tuoni e fulmini | Bastone del colpo possente | Bastone del deperimento | Bastone del pitone | Bastone dello sciame di insetti | Biglia di forza | Boccia del controllo degli elementali dell'acqua | Borsa dei fagioli magici | Borsa dei trucchi | Borsa divorante | Bottiglia del fumo perenne | Bottiglia dell'efreeti | Braciere del controllo degli elementali del fuoco | Campana dell'apertura | Candela dell'invocazione | Cappa del saltimbanco | Caraffa dell'acqua eterna | Cintura nanica | Colla meravigliosa | Collana di grani di preghiera | Corda intralciante | Corno del Valhalla d'argento | Cubo dei portali | Cubo di forza | Diadema incandescente | Difensiva | Elmo della luminosità | Faretra efficiente | Fasce metalliche del legame | Ferri della velocità | Ferri dello zefiro | Fortezza istantanea | Freccia assassina | Gemma della luminosità | Gemma elementale | Incensiere del controllo degli elementali dell'aria | Lama della fortuna | Lenti della visione dettagliata | Lingua di fiamme | Manuale dei golem | Manuale della salute | Manuale della velocità di azione | Manuale dell'esercizio fisico | Martello dei fulmini | Martello nanico da lancio | Mazza del terrore | Mazza della punizione | Mazzo delle illusioni | Munizioni +3 | Olio della forma eterea | Olio della scivolosità | Olio dell'affilatura | Pietra del controllo degli elementali della terra | Pietra della buona fortuna | Pietra di Ioun dell'assorbimento | Pietra di Ioun della riserva | Pietra di Ioun della rigenerazione | Pigmenti meravigliosi | Piuma magica | Polvere dell'invisibilità | Polvere dello starnuto e del soffocamento | Polvere prosciugante | Pozione della forma gassosa | Pozione di diminuzione | Pozione di scalare | Pozione di volare | Pozione velenosa | Pozzo dei mondi | Pugnale avvelenato | Sacro vendicatore | Scarabeo di protezione | Scimitarra della velocità | Scudo animato | Scudo anti-incantesimi | Scudo attiraproiettili | Sfera annientatrice | Sfera di cristallo della telepatia | Solvente universale | Spada affilata | Spada danzante | Spada del ferimento | Spada del furto vitale | Spada ruba nove vite | Spada vorpal | Spadone del gelo | Specchio imprigionante | Statuina del cane di onice | Talismano del bene puro | Talismano del male estremo | Talismano della sfera | Talismano di prova contro il veleno | Tomo del comando e dell'influenza | Tomo del nitido pensiero | Tomo della comprensione | Tridente del comando dei pesci | Tunica degli occhi | Tunica degli oggetti utili | Tunica dei colori scintillanti | Tunica dell'arcimago | Tunica delle stelle | Unguento rigenerativo | Ventaglio | Verga della potenza divina | Verga della sicurezza | Verga della sovranità | Verga dell'allerta | Verga dell'assorbimento | Zainetto pratico | Sfera della stirpe dei draghi`);
});
test("e quelli della Guida del Dungeon Master, di Tasha e di Xanathar, che dicono da che manuale vengono", () => {
  tutti(`Globo vagante | Pergamena di protezione | Pozione di vitalità | Pozione della longevità | Spada della vendetta | Spada della risposta | Tomo della lingua immobile | Verga del custode del patto +2 | Verga tentacolare | Verga della resurrezione | Bastone della vipera | Blackrazor | Wave | Whelm | Lama lunare | Arpa di Anstruth | Mano di Vecna | Occhio di Vecna | Spada di Kas | Bacchetta di Orcus | Ascia dei signori dei nani | Libro delle fosche tenebre | Libro delle imprese eccelse`);
  tutti(`Amuleto dei devoti +1 | Grimorio arcano +2 | Strumento per tutti gli usi +3 | Falcetto lunare +1 | Fiala della pozza di sangue +1 | Tamburo ritmico +1 | Tatuaggio della barriera | Tatuaggio dell'artiglio occulto | Tatuaggio della furia sanguinosa | Frammento astrale | Calderone della rinascita | Arto protesico | Compendio alchemico | Demonomicon di Iggwilv | Denti di Dahlver-Nar | Vincastro di Rao`);
  tutti(`Armatura scintillante | Amuleto meccanico | Dado del ciarlatano | Elmo del terrore | Cappello della magia accademica | Occhio finto | Spada del tocco lunare | Serratura dell'inganno | Bacchetta dei sorrisi | Bastone dei fiori | Boccale della sobrietà | Freccia infrangibile | Rubino del mago della guerra`);
  assert.equal(c("Mano di Vecna").fonte, "Guida del Dungeon Master"); assert.equal(c("Grimorio arcano +2").fonte, "Calderone di Tasha"); assert.equal(c("Bacchetta dei sorrisi").fonte, "Guida di Xanathar"); assert.equal(c("Anello di protezione").fonte, undefined);
  assert.equal(sottoOggetto(c("Mano di Vecna")).includes("artefatto"), true); assert.ok(ELENCO_OGGETTI.filter(o => o.raro === "artefatto").length >= 14);
});
test("le pozioni di guarigione hanno i nomi e i dadi del testo ufficiale italiano: la maggiore cura meno della superiore", () => {
  assert.deepEqual(["", " maggiore", " superiore", " suprema"].map(x => c("Pozione di guarigione" + x)).map(o => [o.raro, ...o.bevi.cura]), [["comune", 2, 4, 2], ["non comune", 4, 4, 4], ["raro", 8, 4, 8], ["molto raro", 10, 4, 20]]);
  for (const x of ["", " maggiore", " superiore", " suprema"]) { const n = "Pozione di guarigione" + x, p = curaDi(n).parti[0]; assert.deepEqual([p.n, p.f, p.mod], c(n).bevi.cura, n); }
});
test("nessuna voce è scritta male: tipo, rarità e usi sono di quelli che l'app conosce", () => {
  for (const o of ELENCO_OGGETTI) {
    assert.ok(CATEGORIE[o.tipo], o.n); if (o.raro) assert.ok(RARITA.includes(o.raro), `${o.n}: ${o.raro}`);
    if (o.usi) { assert.ok(Number.isInteger(o.usi.max) && o.usi.max > 0, o.n); assert.ok(["breve", "lungo", ""].includes(o.usi.riposo), o.n); }
    for (const i of o.inc || []) if (i.costo) assert.ok(o.usi && i.costo <= o.usi.max, `${o.n}: ${i.n} costa più delle cariche`);
    assert.ok(o.t.length < 420, `${o.n}: troppo lungo (${o.t.length})`);
  }
});
test("quelli che danno numeri li danno: armi, armature, focus e gioielli", () => {
  const X = (inv, altro) => calcola(semplice, scheda(inv, altro)), S0 = X([]);
  assert.equal(X(["Lama della fortuna"]).saves.sag, S0.saves.sag + 1); assert.equal(c("Lama della fortuna").arma.magic, 1); assert.equal(c("Spada vorpal").arma.magic, 3);
  assert.equal(X(["Armatura demoniaca"], { indossati: ["armatura demoniaca"] }).ca, 19); assert.equal(X(["Armatura di cuoio borchiato incantata"], { indossati: ["armatura di cuoio borchiato incantata"] }).ca, 15);
  assert.equal(X(["Tatuaggio della barriera"], { indossati: ["tatuaggio della barriera"] }).ca, 14, "12 più la Destrezza"); assert.deepEqual(X(["Tatuaggio del flusso vitale"]).res, ["Necrotico"]);
  assert.equal(X(["Martello dei fulmini"]).scores.for, 14); assert.equal(X(["Mano di Vecna"]).scores.for, 20);
  assert.deepEqual(c("Verga del custode del patto +2").eff.map(e => [e.cosa, e.n]), [["magia", 2], ["cd", 2]]);
});
test("i loro incantesimi e le loro cariche si usano come quelli degli altri oggetti", () => {
  const S = scheda(["Bacchetta di Orcus", "Arpa di Anstruth"]), i = incantesimiOggetti(S);
  assert.ok(i.some(x => x.n === "Dito della morte" && x.costo === 3)); assert.ok(i.some(x => x.n === "Muro di spine" && x.max === 1));
  assert.equal(risorseOggetti(S).find(r => /Orcus/.test(r.nome)).max, 7);
});
test("nell'elenco da sfogliare gli oggetti meravigliosi sono divisi per rarità, e gli artefatti stanno per conto loro in fondo", () => {
  const magici = reparti().find(r => r.id === "magici").gruppi, nomi = magici.map(g => g.nome), g = n => (magici.find(x => x.nome === n) || { lista: [] }).lista;
  assert.deepEqual(nomi.slice(-7), ["Oggetti meravigliosi: comuni", "Oggetti meravigliosi: non comuni", "Oggetti meravigliosi: rari", "Oggetti meravigliosi: molto rari", "Oggetti meravigliosi: leggendari", "Altri oggetti meravigliosi", "Artefatti"]);
  assert.ok(g("Artefatti").some(o => o.n === "Spada di Kas"), "anche le armi"); assert.ok(g("Oggetti meravigliosi: rari").every(o => o.raro === "raro")); assert.ok(magici.every(x => x.lista.length < 110), "nessun gruppo è interminabile");
});
test("chi può mettersi in sintonia e come si fa sono due cose diverse, e si leggono in italiano", () => {
  assert.equal(sintoniaDi({ sint: "sì" }), ""); assert.equal(sintoniaDi({ sint: "un druido" }), "Può metterlo in sintonia solo un druido.");
  assert.equal(sintoniaDi(c("Mano di Vecna")), "Si mette in sintonia al posto della tua mano sinistra.");
  for (const o of ELENCO_OGGETTI) assert.ok(!/solo sì|\(sì/.test(sintoniaDi(o) + sottoOggetto(o)), o.n);
});
