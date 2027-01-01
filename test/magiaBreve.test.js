/* Un incantesimo detto in una riga: come si lancia, da quanto lontano, che cosa fa (js/regole/magiaBreve.js, js/classi/gittate.js). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dove, effetto, inBreve } from "../js/regole/magiaBreve.js";
import { GITTATE } from "../js/classi/gittate.js";
import { ELENCO } from "../js/classi/incantesimi.js";
import * as RANGER from "../js/classi/ranger.js";
import * as PALADINO from "../js/classi/paladino.js";
import * as DRUIDO from "../js/classi/druido.js";

const di = n => ELENCO.find(i => i.n === n);
const FORMA = /^(a contatto|su di te|a vista|senza limiti|speciale|mischia|(cono di |linea di |cubo di |entro )?\d+(,\d+)? (m|km))$/;

test("ogni incantesimo dell'elenco ha la sua distanza, una sola e scritta nello stesso modo", () => {
  for (const i of ELENCO) { assert.ok(GITTATE.has(i.n), `manca ${i.n}`); assert.match(GITTATE.get(i.n), FORMA, i.n); assert.match(dove(i), FORMA, i.n); }
  assert.equal(GITTATE.size, new Set(ELENCO.map(i => i.n)).size, "nessun nome in più o due volte");
});
test("anche quelli scritti nelle classi", () => {
  const altri = [RANGER, PALADINO, DRUIDO].flatMap(m => Object.values(m)).filter(Array.isArray).flat().filter(x => x && x.n && x.t && "liv" in x);
  assert.ok(altri.length > 40);
  for (const i of altri) assert.match(dove(i), FORMA, i.n);
});
test("da quanto lontano", () => {
  const casi = { "Marchio del cacciatore": "27 m", "Cura ferite": "a contatto", "Scudo della fede": "18 m", "Parlare con gli animali": "su di te", "Passo velato": "su di te", "Palla di fuoco": "45 m", "Fulmine": "linea di 30 m", "Mani brucianti": "cono di 4,5 m",
    "Messaggero animale": "9 m", "Passo del tuono": "27 m", "Produrre fiamma": "9 m", "Guardiani spirituali": "entro 4,5 m", "Tocco gelido": "36 m" };
  for (const [n, che] of Object.entries(casi)) assert.equal(dove(di(n)), che, n);
});
test("di uno scritto a mano la distanza si legge dal testo, se c'è", () => {
  assert.equal(dove({ n: "Dardo di Ada", t: "Un raggio su una creatura entro 24 m." }), "24 m");
  assert.equal(dove({ n: "Carezza di Ada", t: "Una creatura toccata dorme." }), "a contatto");
  assert.equal(dove({ n: "Tocco di Ada", t: "Tocchi una creatura." }), "a contatto");
  assert.equal(dove({ n: "Mistero di Ada", t: "Succede qualcosa." }), "");
  assert.equal(dove({ n: "Mistero di Ada" }), "");
});

test("che cosa fa: i danni, con il tiro salvezza se c'è", () => {
  assert.equal(effetto(di("Palla di fuoco"), { L: 6 }), "TS Destrezza, 8d6 da fuoco");
  assert.equal(effetto(di("Infliggi ferite"), { L: 6 }), "3d10 necrotici");
  assert.equal(effetto(di("Tempesta di ghiaccio"), { L: 9 }), "TS Destrezza, 2d8 contundenti e 4d6 da freddo");
  assert.equal(effetto(di("Disintegrazione"), { L: 11 }), "TS Destrezza, 10d6 + 40 da forza");
  assert.equal(effetto(di("Dardo di caos"), { L: 6 }), "2d8 + 1d6 a caso");
  assert.equal(effetto(di("Globo cromatico"), { L: 6 }), "3d8 a tua scelta");
});
test("un trucchetto cresce con il livello del personaggio, e uno a raggi ne ha di più", () => {
  assert.equal(effetto(di("Produrre fiamma"), { L: 4 }), "1d8 da fuoco"); assert.equal(effetto(di("Produrre fiamma"), { L: 6 }), "2d8 da fuoco");
  assert.equal(effetto(di("Deflagrazione occulta"), { L: 4 }), "1d10 da forza"); assert.equal(effetto(di("Deflagrazione occulta"), { L: 6 }), "2 raggi, 1d10 da forza");
  assert.equal(effetto(di("Raggio rovente"), { L: 6 }), "3 raggi, 2d6 da fuoco");
});
test("quelli senza danni dicono il tiro salvezza", () => {
  assert.equal(effetto(di("Blocca persone")), "TS Saggezza"); assert.equal(effetto(di("Anatema")), "TS Carisma"); assert.equal(effetto(di("Intralciare")), "TS Forza"); assert.equal(effetto(di("Luminescenza")), "TS Destrezza");
});
test("se il tiro salvezza non c'è, o non è del bersaglio, non si dice", () => {
  for (const n of ["Danza irresistibile", "Labirinto", "Parola del potere uccidere", "Contattare altri piani", "Luce"]) assert.doesNotMatch(effetto(di(n)), /TS/, n);
});
test("un numero che non dice che cosa fa l'incantesimo non si mette in testa", () => {
  assert.equal(effetto(di("Contattare altri piani")), ""); assert.equal(effetto(di("Porta dimensionale")), "");   // il primo è per chi lo lancia, il secondo se va storto
});
test("le cure, con il modificatore di chi lancia", () => {
  assert.equal(effetto(di("Cura ferite"), { mod: 2 }), "1d8 + 2 PF"); assert.equal(effetto(di("Cura ferite"), { mod: 0 }), "1d8 PF"); assert.equal(effetto(di("Cura ferite"), { mod: -1 }), "1d8 − 1 PF");
  assert.equal(effetto(di("Cura ferite")), "1d8 + mod. PF");
  assert.equal(effetto({ n: "Cura ferite", t: "Una creatura toccata recupera 1d8 + Car PF (+1d8 per ogni livello di slot sopra il 1°)." }, { mod: 3 }), "1d8 + 3 PF");
  assert.equal(effetto(di("Guarigione")), "70 PF"); assert.equal(effetto(di("Vita falsata")), "1d4 + 4 PF temporanei");
});
test("i bonus: quanto, e a che cosa", () => {
  assert.equal(effetto(di("Marchio del cacciatore")), "+1d6 danni"); assert.equal(effetto(di("Scudo della fede")), "+2 alla CA"); assert.equal(effetto(di("Scudo")), "+5 alla CA");
  assert.equal(effetto(di("Passare senza tracce")), "+10 a Furtività"); assert.equal(effetto(di("Guida")), "+1d4 a una prova"); assert.equal(effetto(di("Resistenza")), "+1d4 a un tiro salvezza"); assert.equal(effetto(di("Benedizione")), "+1d4 ai tiri");
  assert.equal(effetto(di("Colpo dello zefiro")), "+1d8 danni"); assert.equal(effetto(di("Arma magica")), "+1 a colpire e ai danni"); assert.equal(effetto(di("Punizione tonante")), "+2d6 danni"); assert.equal(effetto(di("Favore divino")), "+1d4 danni");
});
test("«+1d6 per slot sopra il 1°» non è un bonus: è come cresce", () => {
  for (const i of ELENCO) assert.doesNotMatch(effetto(i, { L: 6, mod: 3 }), /slot|livello|sopra/, i.n);
});
test("se non c'è un numero non dice niente", () => { assert.equal(effetto(di("Parlare con gli animali")), ""); assert.equal(effetto(di("Mano magica")), ""); assert.equal(effetto({ n: "Mistero di Ada" }), ""); });

test("tutto in una riga", () => {
  assert.equal(inBreve(di("Marchio del cacciatore")), "bonus, 27 m, +1d6 danni");
  assert.equal(inBreve(di("Parlare con gli animali")), "azione, su di te");
  assert.equal(inBreve(di("Scudo")), "reazione, su di te, +5 alla CA");
  assert.equal(inBreve(di("Trova famiglio")), "1 ora, 3 m");
  assert.equal(inBreve(di("Cura ferite"), { mod: 2 }), "azione, a contatto, 1d8 + 2 PF");
  assert.equal(inBreve({ n: "Mistero di Ada", t: "Succede qualcosa." }), "azione");
  assert.equal(inBreve(di("Sogno")), "1 minuto, TS Saggezza", "«speciale» non dice niente: si legge nel testo");
});
test("dove il quando si legge già dal titolo, resta fuori", () => assert.equal(inBreve(di("Marchio del cacciatore"), { quando: false }), "27 m, +1d6 danni"));
test("ogni riga è corta: ci sta in due righe del telefono", () => { for (const i of ELENCO) assert.ok(inBreve(i, { L: 20, mod: 5 }).length <= 64, `${i.n}: ${inBreve(i, { L: 20, mod: 5 })}`); });
