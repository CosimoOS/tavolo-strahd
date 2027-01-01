/* Quale figura sta nel medaglione di una cosa (js/regole/qualeFigura.js). */
import { test } from "node:test";
import { valoriOggetto, scriviOggetto } from "../js/regole/oggettoMio.js";
import assert from "node:assert/strict";
import { CLASSI } from "../js/classi/index.js";
import { figuraArma, figuraClasse, figuraCondizione, figuraDi, figuraIncantesimo, figuraMossa, figuraOggetto, sagoma, FIGURE_OGGETTI } from "../js/regole/qualeFigura.js";
import { CONDS } from "../js/regole/base.js";
import { MOSTRI } from "../js/mostri/srd.js";
import { ELENCO } from "../js/classi/incantesimi.js";
import { FIGURE } from "../js/disegno/figure.js";

test("i poteri: dalle parole del nome, e se non dicono niente dal gruppo", () => {
  assert.equal(figuraDi("Critico migliorato"), "bersaglio");
  assert.equal(figuraDi("Recuperare energie"), "battito");
  assert.equal(figuraDi("Azione impetuosa"), "fulmine");
  assert.equal(figuraDi("qualcosa di mai sentito", "razza"), "sole");
});
test("ogni classe ha la sua figura, diversa da quella delle altre", () => {
  const ids = Object.values(CLASSI).filter(c => c.creazione).map(c => c.id), quali = ids.map(figuraClasse);
  assert.equal(new Set(quali).size, ids.length);
  for (const f of quali) assert.ok(FIGURE[f], f);
  assert.equal(figuraClasse("ranger"), "arco"); assert.equal(figuraClasse("bardo"), "liuto");
  assert.equal(figuraClasse("mai sentita"), "stella");
});
test("i dadi vita sono un cuore", () => {
  assert.equal(figuraDi("Dadi vita", "altro"), "cuore");
  assert.equal(figuraDi("Dado vita d10", "altro"), "cuore");
});
test("le armi: ognuna con la sua sagoma", () => {
  const casi = { "Ascia da battaglia": "ascia", "Accetta": "ascia", "Alabarda": "ascia", "Balestra leggera": "balestra", "Arco lungo": "arco", "Lancia": "lancia", "Giavellotto": "lancia", "Picca": "lancia", "Tridente": "lancia",
    "Pugnale": "pugnale", "Dardo": "pugnale", "Spada lunga": "spada", "Stocco": "spada", "Scimitarra": "spada", "Falcione": "spada", "Martello da guerra": "martello", "Maglio": "martello", "Mazza": "martello", "Randello": "martello", "Bastone ferrato": "martello",
    "Colpo senz'armi": "pugno", "Artigli": "zampa", "Morso": "zampa", "Fionda": "bersaglio" };
  for (const [nome, che] of Object.entries(casi)) assert.equal(figuraArma(nome), che, nome);
});
test("un'arma con un nome suo prende la figura da ciò che è, o dalla distanza", () => {
  assert.equal(figuraArma("Ascia d'argento"), "ascia"); assert.equal(figuraArma("Mazza del terrore"), "martello");
  assert.equal(figuraArma("Lacrimosa"), "spada"); assert.equal(figuraArma("Lacrimosa", { distanza: true }), "arco");
});
test("la pugnalata non è un pugno, e un potere che porta il nome di un'arma ne prende la sagoma", () => {
  assert.equal(figuraArma("Pugnale avvelenato"), "pugnale");
  assert.equal(figuraDi("Mazza del terrore", "altro"), "martello");
});
test("ogni figura che esce esiste davvero", () => {
  for (const n of ["Ascia", "Balestra", "Lancia", "Pugnale", "Arco", "Mazza", "Pugno", "Artigli", "Fionda", "?"]) assert.ok(Object.hasOwn(FIGURE, figuraArma(n)), n);
  assert.ok(Object.hasOwn(FIGURE, figuraDi("Dadi vita")));
});
test("gli incantesimi: dal nome, e se non basta dai danni che fanno", () => {
  const casi = { "Palla di fuoco": "fiamma", "Produrre fiamma": "fiamma", "Mani brucianti": "fiamma", "Raggio di gelo": "fiocco di neve", "Cono di freddo": "fiocco di neve", "Fulmine": "fulmine", "Onda tonante": "fulmine", "Stretta folgorante": "fulmine",
    "Spruzzo velenoso": "goccia", "Marchio del cacciatore": "bersaglio", "Dardo incantato": "stella", "Cura ferite": "battito", "Parola guaritrice": "battito", "Infliggi ferite": "teschio", "Scudo": "scudo", "Scudo della fede": "scudo", "Armatura magica": "corazza",
    "Arma magica": "spada", "Luce": "sole", "Benedizione": "sole", "Individuazione del magico": "occhio", "Vedere invisibilità": "occhio", "Invisibilità": "maschera", "Passo velato": "stivale", "Passare senza tracce": "stivale", "Parlare con gli animali": "zampa",
    "Trova destriero": "cavallo", "Intralciare": "foglia", "Colpo dello zefiro": "piuma", "Volare": "piuma", "Blocca persone": "catena", "Charme su persone": "cuore", "Comprensione dei linguaggi": "libro", "Mano magica": "mano", "Creare cibo e acqua": "mela", "Lentezza": "clessidra",
    "Muro di fuoco": "fiamma", "Muro di pietra": "montagne", "Interdizione alla morte": "teschio", "Evocare bestia": "zampa" };
  for (const [n, che] of Object.entries(casi)) assert.equal(figuraIncantesimo({ n }), che, n);
  assert.equal(figuraIncantesimo({ n: "Lacrima di Selune", t: "una creatura subisce 2d8 danni radiosi" }), "sole");
  assert.equal(figuraIncantesimo({ n: "Mai sentito", t: "" }), "stelle");
});
test("gli oggetti: prima da ciò che sono, poi dal nome", () => {
  const casi = [["Ascia d'argento", { tipo: "arma" }, "ascia"], ["Spezzacuori", { tipo: "arma", arma: { da: "Stocco" } }, "spada"], ["Spezzacuori", { tipo: "arma", arma: { da: "Balestra pesante" } }, "balestra"], ["Armatura completa Cremesi", { tipo: "armatura" }, "corazza"], ["Scudo", { tipo: "scudo" }, "scudo"],
    ["Pozione di guarigione", { tipo: "pozione" }, "ampolla"], ["Pergamena di luce", { tipo: "pergamena" }, "pergamena"], ["Frecce", { tipo: "munizioni" }, "freccia"],
    ["Anello di protezione", null, "anello"], ["Mantello elfico", null, "veste"], ["Stivali del passo silenzioso", null, "stivale"], ["Amuleto della salute", null, "amuleto"], ["Bacchetta dei dardi incantati", null, "bacchetta"], ["Bastone del fuoco", { tipo: "meraviglia" }, "bacchetta"],
    ["Razioni", null, "mela"], ["15 metri di corda di canapa", null, "corda"], ["Torce", null, "fiamma"], ["Acciarino e pietra focaia", null, "fiamma"], ["Piede di porco", null, "martello"], ["Chiodi da rocciatore", null, "martello"], ["Zaino", null, "zaino"], ["Borsa conservante", null, "zaino"],
    ["Libro degli incantesimi", null, "libro"], ["Lettera del borgomastro", null, "pergamena"], ["Rubino", null, "gemma"], ["Liuto", null, "liuto"], ["Attrezzi da scasso", null, "chiave"], ["Otre d'acqua", null, "goccia"], ["Una cosa strana", null, "forziere"]];
  for (const [n, d, che] of casi) assert.equal(figuraOggetto(n, d), che, n);
});
test("anche queste figure esistono tutte", () => {
  for (const i of ELENCO) assert.ok(Object.hasOwn(FIGURE, figuraIncantesimo(i)), i.n);
  for (const n of ["Anello", "Amuleto", "Pozione", "Bacchetta", "Frecce", "Rubino", "Otre d'acqua", "?"]) assert.ok(Object.hasOwn(FIGURE, figuraOggetto(n)), n);
});
test("poteri vicini non hanno tutti la stessa figura: del divino c'è un sole solo", () => {
  assert.equal(figuraDi("Imbrigliare il potere divino", "altro"), "sole"); assert.equal(figuraDi("Voto di inimicizia", "altro"), "maschera"); assert.equal(figuraDi("Percezione del divino", "altro"), "stelle");
});
test("anche un potere fuori dal comune ha la sua figura, invece della solita stella", () => {
  const attese = { "Uccisore di colossi": "spade", "Sterminatore di nemici": "spade", "Ritorsione": "spade", "Vendicatore implacabile": "spade", "Abiura nemico": "teschio", "Presenza intimidatoria": "teschio", "Aspetto terrificante": "teschio", "Occhi della tomba": "stelle",
    "Ali di drago": "drago", "Controfascino": "cuore", "Assassinare": "teschio", "Fuga nella nebbia": "goccia", "Ali ultraterrene": "piuma", "Sciame riunito": "farfalla", "Presa dei tentacoli": "mano", "Invocare duplicità": "maschera", "Illusioni malleabili": "maschera", "Interdizione proiettata": "scudo", "Baluardo della forza": "scudo", "Bastione della legge": "scudo",
    "Balzo psionico": "stivale", "Teletrasporto psichico": "stivale", "Infestazione fungina": "foglia", "Diffusione di spore": "foglia", "Frenesia": "fiamma", "Legame incoraggiante": "catena", "Cannone occulto": "martello", "Potenza del gigante": "montagne" };
  for (const [n, f] of Object.entries(attese)) assert.equal(figuraDi(n, "altro"), f, n);
});

test("le mosse di una creatura: ognuna prende la figura di quello che fa", () => {
  const che = Object.entries({
    "Multiattacco": "spade", "Morso": "zampa", "Artigli": "zampa", "Zoccoli": "cavallo", "Coda": "serpe", "Schianto": "pugno", "Pseudopode": "goccia", "Presenza terrificante": "teschio",
    "Soffio di fuoco (Ricarica 5-6)": "fiamma", "Soffio di freddo": "fiocco di neve", "Soffio di fulmini": "fulmine", "Soffio di acido": "goccia", "Soffi (Ricarica 5-6)": "drago", "Soffio di sonno": "occhio chiuso",
    "Spada lunga": "spada", "Arco lungo": "arco", "Ascia bipenne": "ascia", "Roccia": "montagne", "Scagliare fiamma": "fiamma", "Pungiglione": "goccia", "Tentacoli": "mano", "Cambiare forma": "maschera", "Invisibilità": "maschera",
    "Teletrasporto": "stivale", "Tocco Guaritore": "battito", "Ragnatela": "catena", "Sguardo funesto": "occhio", "Muro di ghiaccio": "fiocco di neve", "Ruggito": "campana", "Fascino": "cuore",
  });
  for (const [nome, figura] of che) assert.equal(figuraMossa(nome), figura, nome);
});
test("una mossa dal nome che non dice niente prende la figura dei suoi danni; senza danni, le stelle", () => {
  assert.equal(figuraMossa("Barba", "1d8+2 perforanti"), "pugnale");
  assert.equal(figuraMossa("Dilaniare", "2d6+5 contundenti"), "pugno");
  assert.equal(figuraMossa("Lacerare", "2d6 taglienti"), "zampa");
  assert.equal(figuraMossa("Contatto", "3d6 da fuoco"), "fiamma");
  assert.equal(figuraMossa("Qualcosa"), "stelle");
});
test("tutte le mosse delle creature delle regole libere hanno una figura che esiste", () => {
  for (const c of MOSTRI) for (const a of [...(c.azioni || []), ...(c.azioniBonus || [])]) assert.ok(FIGURE[figuraMossa(a.nome, a.danni)], a.nome);
});
test("ogni condizione ha la sua figura, diversa dalle altre", () => {
  const f = CONDS.map(figuraCondizione); f.forEach((x, i) => assert.ok(FIGURE[x], CONDS[i])); assert.equal(new Set(f).size, CONDS.length);
  assert.equal(figuraCondizione("Accecato"), "occhio chiuso"); assert.equal(figuraCondizione("che non esiste"), "stelle");
});

test("il disegno scelto a mano vale più del nome; uno che non esiste non conta", () => {
  assert.equal(figuraOggetto("Mazza antica", { tipo: "arma", fig: "teschio" }), "teschio");
  assert.equal(figuraOggetto("Anello", { tipo: "anello", fig: "boh" }), "anello");
  const S = { inv: ["Mazza antica"], oggetti: { "mazza antica": { n: "Mazza antica", tipo: "arma", arma: { da: "Mazza" }, fig: "fiamma" } } };
  assert.equal(sagoma(S, "Mazza antica"), "fiamma");
  assert.ok(FIGURE_OGGETTI.every(f => FIGURE[f]), "ogni disegno che si può scegliere esiste");
  const v = valoriOggetto(S, 0); assert.equal(v.fig, "fiamma");
  const N = scriviOggetto(S, 0, { ...v, fig: "" }); assert.equal("fig" in N.oggetti["mazza antica"], false); assert.equal(sagoma(N, "Mazza antica"), "martello");
  assert.equal(scriviOggetto(S, 0, { ...v, fig: "sole" }).oggetti["mazza antica"].fig, "sole");
});
