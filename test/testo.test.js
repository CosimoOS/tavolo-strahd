/* I testi piccoli della scheda: dove vanno a capo. */
import test from "node:test";
import assert from "node:assert/strict";
import { aiPunti, cariche, conUnita, neRestaAncora, staccaPiu, parolaPiuLunga, largoSuDue, puntoInFondo } from "../js/regole/testo.js";

const N = "\u00a0";

test("una riga di dati va a capo solo tra un dato e l'altro, mai dentro; il punto resta in fondo alla riga, non apre quella dopo", () => {
  assert.equal(aiPunti("1 azione · CD 13 · +5 per colpire"), `1${N}azione${N}· CD${N}13${N}· +5${N}per${N}colpire`);
});

test("un dato lungo può andare a capo, ma non tra il numero e la sua unità", () => {
  assert.equal(aiPunti("a una creatura che vedi entro 9 m da te · CD 13"), `a una creatura che vedi entro 9${N}m da te${N}· CD${N}13`);
  assert.equal(aiPunti("dura 10 minuti, o finché non perdi la concentrazione"), `dura 10${N}minuti, o finché non perdi la concentrazione`);
});

test("in una frase il numero non si stacca dalla sua unità", () => {
  assert.equal(conUnita("ha vantaggio da entro 1,5 m, svantaggio da più lontano"), `ha vantaggio da entro 1,5${N}m, svantaggio da più lontano`);
  assert.equal(conUnita("fino a 9 m, per 1 minuto o 10 round"), `fino a 9${N}m, per 1${N}minuto o 10${N}round`);
  assert.equal(conUnita("9 mele"), "9 mele"); assert.equal(conUnita(""), ""); assert.equal(conUnita(null), "");
});

test("il +1 scritto in fondo al nome si stacca: diventa il suo quadratino, e si legge una volta sola", () => {
  assert.deepEqual(staccaPiu("Pugnale +1"), ["Pugnale", "+1"]); assert.deepEqual(staccaPiu("Arco lungo · freccia +2"), ["Arco lungo · freccia", "+2"]);
  assert.deepEqual(staccaPiu("Lancia"), ["Lancia", ""]); assert.deepEqual(staccaPiu("+1"), ["+1", ""]); assert.deepEqual(staccaPiu("Scudo +1 di zia Rosa"), ["Scudo +1 di zia Rosa", ""]);
});

test("una carica, due cariche, e quante ne restano: si dice com'è, anche quando è l'ultima", () => {
  assert.deepEqual([0, 1, 2].map(n => cariche(n)), ["0 cariche", "1 carica", "2 cariche"]);
  assert.equal(cariche(1, 3), "1 carica su 3"); assert.equal(cariche(3, 3), "3 cariche su 3");
  assert.deepEqual([0, 1, 2].map(neRestaAncora), ["non ne restano", "ne resta 1", "ne restano 2"]);
});

test("senza testo non scrive niente", () => {
  assert.equal(aiPunti(""), "");
  assert.equal(aiPunti(undefined), "");
});

test("la parola più lunga di un titolo dice quanto spazio serve: i segni della pagina non contano", () => {
  assert.equal(parolaPiuLunga("Concentrazione"), 14);
  assert.equal(parolaPiuLunga("Marchio del cacciatore"), 10);
  assert.equal(parolaPiuLunga(`Mazza del terrore <span class="piu lunghissimo">+2</span>`), 7);
  assert.equal(parolaPiuLunga("Dominio dell'Inganno"), 12, "sull'apostrofo il browser non va a capo");
  assert.equal(parolaPiuLunga("Mezz-elfo"), 4, "sul trattino sì");
  assert.equal(parolaPiuLunga(""), 0);
});

test("un nome su una riga finché ci sta; se è lungo su due, divise dove vengono più corte", () => {
  const quanto = t => t.length;
  assert.equal(largoSuDue("Rex", quanto, 12), 3);
  assert.equal(largoSuDue("Ada Bianchi", quanto, 12), 11, "intero ci sta");
  assert.equal(largoSuDue("Aldobrando di Roccaforte", quanto, 12), 13, "«Aldobrando di» sopra, «Roccaforte» sotto");
  assert.equal(largoSuDue("Ada di Bosco Antico", quanto, 12), 12, "«Ada di Bosco» sopra");
  assert.equal(largoSuDue("Bartolomeo", quanto, 5), 10, "una parola sola non si divide");
  assert.equal(largoSuDue("  Ada   Bianchi ", quanto, 12), 11, "gli spazi in più non contano");
  assert.equal(largoSuDue("", quanto, 5), 1, "senza un nome si tiene il posto di una lettera");
});

test("un titolo su due righe lascia il puntino in fondo alla prima, mai all'inizio della seconda", () => {
  assert.equal(puntoInFondo("Arco lungo · freccia +1"), "Arco lungo\u00a0· freccia +1");
  assert.equal(puntoInFondo("Lancia"), "Lancia");
  assert.equal(puntoInFondo(null), "");
  assert.equal(parolaPiuLunga(puntoInFondo("Arco lungo · freccia +1")), 7);   // la misura delle lettere non cambia
});
