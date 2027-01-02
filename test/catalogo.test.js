/* Gli oggetti della campagna: li descrive il master, e il gruppo li conosce solo quando lui lo decide. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { consegna, riceve, perIlGruppo, righeCatalogo, conNoto, senzaVoce, importaOggetti, schedaFinta, daScheda, segreto, daiA, daDescrivere, appenaNoti, conAltroNome, conNomiDiPrima, dettoCatalogo } from "../js/regole/catalogo.js";
import { conosci, definizione } from "../js/regole/oggetti.js";
import { conPezzo, scriviOggetto, nuovoOggetto, valoriOggetto } from "../js/regole/oggettoMio.js";

const lama = { n: "Lama di cenere", tipo: "arma", raro: "raro", sint: "sì", t: "Una lama grigia.", arma: { da: "Spada lunga", magic: 1 } };
const statua = { n: "Statuetta di giada", di: ["idolo verde", "statuina"], tipo: "meraviglioso", raro: "leggendario", t: "Sorride.", nota: "La cerca la strega", noto: false };
const E = { "lama di cenere": { ...lama, noto: true, nota: "L'ha forgiata un nano" }, "statuetta di giada": statua };
const scheda = inv => ({ inv, attuned: [], weapons: [], effetti: [] });

test("al gruppo vanno solo gli oggetti che conosce, senza gli appunti del master", () => {
  assert.deepEqual(perIlGruppo(E), { "lama di cenere": lama });
  assert.deepEqual(perIlGruppo({}), {}); assert.deepEqual(perIlGruppo(null), {});
});

test("far vedere un oggetto e nasconderlo di nuovo", () => {
  const N = conNoto(E, "statuetta di giada", true);
  assert.deepEqual(Object.keys(perIlGruppo(N)).sort(), ["lama di cenere", "statuetta di giada"]);
  assert.equal(perIlGruppo(N)["statuetta di giada"].nota, undefined);
  assert.deepEqual(perIlGruppo(conNoto(N, "statuetta di giada", false)), perIlGruppo(E));
  assert.equal(E["statuetta di giada"].noto, false, "l'elenco di prima non si tocca");
  assert.equal(conNoto(E, "mai visto", true), E);
});

test("le righe: in ordine di nome, che cos'è, chi ce l'ha (anche con un altro nome, o messo da parte)", () => {
  const schede = [{ nome: "Ada", S: scheda(["Torce ×10", "Idolo verde"]) }, { nome: "Bruno", S: { ...scheda(["statuina di giada"]), daParte: [{ id: "a", t: "Lama di cenere" }] } }, { nome: "Eva", S: scheda([]) }];
  const r = righeCatalogo(E, schede);
  assert.deepEqual(r.map(x => x.n), ["Lama di cenere", "Statuetta di giada"]);
  assert.deepEqual(r.map(x => x.noto), [true, false]);
  assert.deepEqual(r[0].chi, ["Bruno"]); assert.deepEqual(r[1].chi, ["Ada"], "«statuina di giada» non è nessuno dei suoi nomi");
  assert.equal(r[1].sotto, "Oggetto meraviglioso · leggendario");
  assert.deepEqual(righeCatalogo(E, schede, "giada").map(x => x.n), ["Statuetta di giada"]);
  assert.deepEqual(righeCatalogo(E, schede, "idolo").map(x => x.n), ["Statuetta di giada"], "si cerca anche tra gli altri nomi");
  assert.deepEqual(righeCatalogo(E, [], "zzz"), []); assert.deepEqual(righeCatalogo(null, []), []);
});

test("ogni riga ha la sua figura, e sotto il nome dice se è un segreto e chi ce l'ha", () => {
  const schede = [{ nome: "Ada", S: scheda(["Idolo verde"]) }, { nome: "Bruno", S: scheda(["Lama di cenere"]) }, { nome: "Carla", S: scheda(["Lama di cenere"]) }];
  const r = righeCatalogo(E, schede);
  assert.deepEqual(r.map(x => x.figura), ["spada", "maschera"], "la stessa che ha nell'inventario di chi lo porta");
  assert.deepEqual(r.map(x => x.detto), ["Ce l'hanno Bruno e Carla", "Segreto, ce l'ha Ada"]);
  assert.deepEqual(righeCatalogo(E, []).map(x => x.detto), ["Arma", "Segreto, oggetto meraviglioso"], "se non ce l'ha nessuno dice almeno che cos'è");
});

test("quanti sono e quanti ne conosce il gruppo, in una riga", () => {
  assert.equal(dettoCatalogo({ tutti: 0, noti: 0, mancano: 0 }), "Ancora vuoto");
  assert.equal(dettoCatalogo({ tutti: 1, noti: 0, mancano: 0 }), "Un oggetto · il gruppo non lo conosce");
  assert.equal(dettoCatalogo({ tutti: 1, noti: 1, mancano: 0 }), "Un oggetto · il gruppo lo conosce");
  assert.equal(dettoCatalogo({ tutti: 12, noti: 0, mancano: 0 }), "12 oggetti · il gruppo non ne conosce nessuno");
  assert.equal(dettoCatalogo({ tutti: 12, noti: 12, mancano: 0 }), "12 oggetti · il gruppo li conosce tutti");
  assert.equal(dettoCatalogo({ tutti: 12, noti: 5, mancano: 3 }), "12 oggetti · il gruppo ne conosce 5 · 3 da descrivere");
  assert.equal(dettoCatalogo({ tutti: 0, noti: 0, mancano: 1 }), "Ancora vuoto · 1 da descrivere", "le cose senza descrizione si dicono anche se il catalogo è vuoto");
});

test("togliere una voce", () => {
  assert.deepEqual(Object.keys(senzaVoce(E, "lama di cenere")), ["statuetta di giada"]); assert.equal(Object.keys(E).length, 2);
});

test("importare un file: entrano i nuovi, si aggiornano quelli che ci sono, e chi era conosciuto lo resta", () => {
  const dati = { tipo: "oggetti-campagna", oggetti: [{ n: "Lama di cenere", tipo: "arma", t: "Riscritta." }, { n: "Corno d'osso", tipo: "meraviglioso", t: "Suona.", noto: true }, { t: "senza nome" }] };
  const q = importaOggetti(E, dati);
  assert.deepEqual([q.nuovi, q.cambiati], [1, 1]);
  assert.equal(q.elenco["lama di cenere"].nota, "L'ha forgiata un nano", "la nota del master resta");
  assert.equal(q.elenco["lama di cenere"].t, "Riscritta."); assert.equal(q.elenco["lama di cenere"].noto, true, "il gruppo la conosceva già");
  assert.equal(q.elenco["corno d'osso"].noto, true); assert.equal(q.elenco["statuetta di giada"], statua);
  assert.equal(importaOggetti(E, { creature: [] }), null, "non è un file di oggetti"); assert.equal(importaOggetti(E, null), null);
  assert.equal(importaOggetti({}, { oggetti: { x: { n: "Corno d'osso", t: "a" } } }).nuovi, 1, "va bene anche un elenco per chiave");
});

test("importando, un oggetto già scritto con un altro dei suoi nomi non si raddoppia: prende il nome del file e tiene i suoi", () => {
  const mio = { "idolo verde": { n: "Idolo verde", di: ["quel coso"], t: "Boh.", nota: "Mia", noto: true }, "lama di cenere": lama };
  const q = importaOggetti(mio, { oggetti: [{ n: "Statuetta di giada", di: ["idolo verde", "statuina"], t: "Sorride." }] });
  assert.deepEqual([q.nuovi, q.cambiati, Object.keys(q.elenco).sort()], [0, 1, ["lama di cenere", "statuetta di giada"]]);
  const d = q.elenco["statuetta di giada"]; assert.deepEqual([d.t, d.nota, d.noto], ["Sorride.", "Mia", true]); assert.deepEqual(d.di, ["idolo verde", "statuina", "quel coso"]);
});

test("il catalogo passa dalle stesse pagine della scheda: una scheda finta, e ritorno", () => {
  const S = schedaFinta(E); assert.deepEqual(S.inv, ["Lama di cenere", "Statuetta di giada"]);
  assert.equal(definizione(S, "Statuetta di giada").da, "mano");
  assert.deepEqual(daScheda(S), E, "andata e ritorno non cambia niente");
  const v = { ...valoriOggetto(S, 1), t: "Sorride sempre." }, N = daScheda(scriviOggetto(S, 1, v));
  assert.equal(N["statuetta di giada"].t, "Sorride sempre."); assert.equal(N["statuetta di giada"].nota, "La cerca la strega"); assert.equal(N["statuetta di giada"].noto, false);
});

test("cambiando nome a una voce, la vecchia sparisce e gli appunti restano", () => {
  const S = schedaFinta(E), N = daScheda(scriviOggetto(S, 1, { ...valoriOggetto(S, 1), nome: "Statuetta sorridente" }));
  assert.deepEqual(Object.keys(N).sort(), ["lama di cenere", "statuetta sorridente"]);
  assert.equal(N["statuetta sorridente"].n, "Statuetta sorridente"); assert.equal(N["statuetta sorridente"].nota, "La cerca la strega");
});

test("cambiando nome a un oggetto che qualcuno ha già, il nome di prima resta tra i suoi altri nomi: chi ce l'ha non lo perde", () => {
  const nuovoNome = (elenco, i, nome) => { const S = schedaFinta(elenco); return daScheda(scriviOggetto(S, i, { ...valoriOggetto(S, i), nome })); };
  const schede = [{ nome: "Ada", S: scheda(["Statuetta di giada"]) }, { nome: "Bruno", S: scheda(["Idolo verde"]) }], dopo = nuovoNome(E, 1, "Statuetta sorridente");
  const N = conNomiDiPrima(E, dopo, schede), v = N["statuetta sorridente"];
  assert.deepEqual(v.di, ["idolo verde", "statuina", "Statuetta di giada"]);
  assert.deepEqual(righeCatalogo(N, schede).find(r => r.k === "statuetta sorridente").chi, ["Ada", "Bruno"]); assert.deepEqual(daDescrivere(N, schede), []);
  assert.equal(conNomiDiPrima(E, dopo, [{ nome: "Bruno", S: scheda(["Idolo verde"]) }]), dopo, "nessuno lo chiama più così");
  /* il gruppo lo conosce già: lo ricorda con quel nome anche se non sta in nessuno zaino */
  const L = conNomiDiPrima(E, nuovoNome(E, 0, "Lama del rogo"), []); assert.deepEqual(L["lama del rogo"].di, ["Lama di cenere"]);
  assert.equal(conNomiDiPrima(E, E, schede), E); const senza = senzaVoce(E, "statuetta di giada"); assert.equal(conNomiDiPrima(E, senza, schede), senza, "tolto, non rinominato");
});

test("un oggetto nuovo entra nascosto", () => {
  const { S } = nuovoOggetto(schedaFinta(E), { nome: "Corno d'osso", tipo: "meraviglioso", t: "Suona." }), N = daScheda(S);
  assert.equal(N["corno d'osso"].t, "Suona."); assert.equal(!!N["corno d'osso"].noto, false); assert.equal(perIlGruppo(N)["corno d'osso"], undefined);
});

test("gli altri nomi e la nota del master si scrivono nel modulo", () => {
  const S = schedaFinta(E), v = valoriOggetto(S, 1);
  assert.equal(v.altri, "idolo verde, statuina"); assert.equal(v.nota, "La cerca la strega");
  const N = daScheda(scriviOggetto(S, 1, { ...v, altri: " idolo verde ,, il ghigno ", nota: "" }));
  assert.deepEqual(N["statuetta di giada"].di, ["idolo verde", "il ghigno"]); assert.equal("nota" in N["statuetta di giada"], false);
  const M = daScheda(scriviOggetto(S, 1, { ...v, altri: "" })); assert.equal("di" in M["statuetta di giada"], false);
});

test("il master apre la scheda di un giocatore: di un oggetto che il gruppo non conosce sa già che cos'è", () => {
  const c = segreto(E, "Idolo verde"); assert.equal(c.k, "statuetta di giada"); assert.equal(c.d.n, "Statuetta di giada");
  assert.equal(segreto(E, "Lama di cenere"), null, "questa il gruppo la conosce già"); assert.equal(segreto(E, "Torcia"), null); assert.equal(segreto(null, "Torcia"), null);
});

test("dato a un personaggio finisce nel suo zaino, con il suo nome", () => {
  assert.deepEqual(daiA(scheda(["Torcia"]), "Statuetta di giada").inv, ["Torcia", "Statuetta di giada"]);
  assert.deepEqual(daiA(scheda([]), "Lama di cenere", lama).weapons.map(w => [w.n, w.magic]), [["Lama di cenere", 1]], "un'arma va anche tra gli attacchi");
});

test("i giocatori lo leggono appena il master lo fa conoscere, qualunque dei suoi nomi abbiano scritto", () => {
  conosci(perIlGruppo(E)); assert.equal(definizione(scheda([]), "Idolo verde"), null);
  conosci(perIlGruppo(conNoto(E, "statuetta di giada", true))); assert.equal(definizione(scheda([]), "Idolo verde").t, "Sorride.");
  conosci({});
});

test("che cosa manca da descrivere: ciò che sta in uno zaino e che nessuno conosce, una volta sola", () => {
  const schede = [{ nome: "Ada", S: scheda(["Torce ×10", "Sasso che canta", "Idolo verde"]) }, { nome: "Bruno", S: { ...scheda(["il sasso che canta", "Chiave storta", "Lettera"]), oggetti: { lettera: { n: "Lettera", tipo: "altro", t: "Di mia madre" } }, daParte: [{ id: "a", t: "Dente nero" }] } }];
  assert.deepEqual(daDescrivere(E, schede), [{ n: "Chiave storta", chi: ["Bruno"] }, { n: "Dente nero", chi: ["Bruno"] }, { n: "Sasso che canta", chi: ["Ada", "Bruno"] }]);
  assert.deepEqual(daDescrivere(null, []), []);
});

test("quando il master fa conoscere un oggetto, si sa quale è quello nuovo", () => {
  const prima = perIlGruppo(E), dopo = perIlGruppo(conNoto(E, "statuetta di giada", true));
  assert.deepEqual(appenaNoti(prima, dopo), ["Statuetta di giada"]); assert.deepEqual(appenaNoti(dopo, prima), []); assert.deepEqual(appenaNoti(dopo, dopo), []);
  assert.deepEqual(appenaNoti(null, dopo), [], "aprendo l'app non c'è niente di nuovo da dire");
  /* ha solo cambiato nome: lo conosceva già */
  const { "lama di cenere": l, ...resto } = dopo, rinominata = { ...resto, "lama del rogo": { ...l, n: "Lama del rogo", di: ["Lama di cenere"] } };
  assert.deepEqual(appenaNoti(dopo, rinominata), []);
});

test("consegnato con un altro nome, il catalogo se lo segna: così svelandolo più avanti lo si riconosce", () => {
  const N = conAltroNome(E, "statuetta di giada", "Cosa avvolta nella seta");
  assert.deepEqual(N["statuetta di giada"].di, ["idolo verde", "statuina", "Cosa avvolta nella seta"]);
  assert.equal(conAltroNome(E, "statuetta di giada", "l'idolo verde"), E, "questo nome c'è già"); assert.equal(conAltroNome(E, "statuetta di giada", "Statuette di giada"), E); assert.equal(conAltroNome(E, "statuetta di giada", "  "), E);
  conosci(perIlGruppo(conNoto(N, "statuetta di giada", true))); assert.equal(definizione(scheda([]), "Cosa avvolta nella seta").n, "Statuetta di giada"); conosci({});
});

test("un oggetto nuovo può partire da uno dell'app: restano anche i bonus e gli incantesimi che il modulo non mostra", () => {
  const da = { n: "Anello di prova", tipo: "anello", raro: "raro", sint: "sì", t: "Brilla.", eff: [{ cosa: "ca", come: "piu", n: 1 }], da: "app" };
  const N = daScheda(nuovoOggetto(schedaFinta({}), { nome: "Anello del lupo", tipo: "anello", raro: "raro", sint: true, chi: "", t: "Ulula." }, 1, da).S);
  assert.deepEqual(N["anello del lupo"], { eff: [{ cosa: "ca", come: "piu", n: 1 }], n: "Anello del lupo", tipo: "anello", raro: "raro", sint: "sì", t: "Ulula." });
});

test("la scheda finta tiene gli oggetti sempre nello stesso ordine, comunque arrivino dal database", () => {
  assert.deepEqual(schedaFinta({ "statuetta di giada": statua, "lama di cenere": E["lama di cenere"] }).inv, ["Lama di cenere", "Statuetta di giada"]);
});

test("aggiungendo un bonus o un incantesimo a un oggetto del catalogo restano gli altri nomi, la nota e se il gruppo lo conosce", () => {
  const N = daScheda(conPezzo(schedaFinta(E), 1, "eff", null, { cosa: "ca", come: "piu", n: 1 }))["statuetta di giada"];
  assert.deepEqual(N.di, statua.di); assert.equal(N.nota, statua.nota); assert.equal(N.noto, false); assert.equal(N.eff.length, 1);
});

/* ---------- l'anteprima e la consegna: quello che si vede prima è quello che arriva ---------- */
const LANTERNA = { n: "La lanterna del guado", tipo: "altro", t: "Sulla base è inciso il sigillo della torre.", di: ["Vecchia lanterna"], nota: "Apre la cripta." };
const SEGRETI = ["guado", "sigillo", "cripta"], dice = x => SEGRETI.filter(s => JSON.stringify(x).includes(s));

test("chi riceve un oggetto che il gruppo non conosce vede solo il nome scelto", () => {
  assert.deepEqual(riceve(LANTERNA, "Vecchia lanterna"), { nome: "Vecchia lanterna", d: null });
  assert.deepEqual(dice(riceve(LANTERNA, "Vecchia lanterna")), []);
});
test("se il gruppo lo conosce legge nome vero e descrizione, mai la nota del master", () => {
  const r = riceve({ ...LANTERNA, noto: true }, "Vecchia lanterna");
  assert.equal(r.nome, "La lanterna del guado"); assert.equal(r.d.t, LANTERNA.t); assert.deepEqual(dice(r), ["guado", "sigillo"]);
});
test("consegnare un segreto: né sulla scheda né in quello che legge il gruppo c'è una parola in più", () => {
  const prima = { lanterna: LANTERNA }, S0 = scheda(["Torcia"]), copia = JSON.stringify([prima, S0]);
  const { elenco, S } = consegna(prima, "lanterna", S0, "  Cosa di   ottone ");
  assert.deepEqual(S.inv, ["Torcia", "Cosa di ottone"]);
  assert.deepEqual(dice([S, perIlGruppo(elenco)]), []);
  assert.deepEqual(elenco.lanterna.di, ["Vecchia lanterna", "Cosa di ottone"], "il nome dato resta tra i suoi, per riconoscerlo dopo");
  assert.equal(JSON.stringify([prima, S0]), copia, "quello che c'era non si tocca");
});
test("consegnare facendolo conoscere: arriva esattamente quello che mostrava l'anteprima", () => {
  const { elenco, S } = consegna({ lanterna: LANTERNA }, "lanterna", scheda([]), "Vecchia lanterna", true), r = riceve(elenco.lanterna, "Vecchia lanterna");
  assert.deepEqual(S.inv, [r.nome]); assert.deepEqual(perIlGruppo(elenco).lanterna, r.d); assert.deepEqual(dice(S), ["guado"], "sulla scheda c'è il nome: il resto lo legge dal catalogo");
});
