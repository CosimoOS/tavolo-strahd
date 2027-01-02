/* La testata del telefono: la scheda aperta che diventa barra seguendo il dito (js/regole/sigillo.js). I numeri sono quelli della tavola, larga 393. */
import test from "node:test";
import assert from "node:assert/strict";
import { ALTA, BASSA, avanzamento, chiSopra, contorno, fotogramma, misureAperte, tocchi } from "../js/regole/sigillo.js";

const DUE = { w: 393, hp: 42, max: 35, ca: 42, nome: 224, nomeAlto: 31, classiAlte: 22 };   // due cifre, come nella tavola
const vicino = (a, b, di, che) => assert.ok(Math.abs(a - b) <= di, `${che}: ${a.toFixed(1)}, atteso ${b}`);

test("l'avanzamento va da 0 a 1 sulla corsa della testata, e non esce mai", () => {
  assert.equal(avanzamento(0), 0); assert.equal(avanzamento(-40), 0, "tirando giù la pagina resta aperta");
  assert.equal(avanzamento(86.5), .5); assert.equal(avanzamento(173), 1); assert.equal(avanzamento(2000), 1);
  assert.equal(avanzamento(50, 64), 1, "senza corsa è già chiusa");
});
test("aperta e chiusa stanno dove le mette la tavola", () => {
  const a = fotogramma(0, misureAperte(DUE)), b = fotogramma(1, misureAperte(DUE));
  assert.equal(a.altezza, ALTA); assert.equal(b.altezza, BASSA);
  for (const [k, x, y] of [["xVolto", 60, 37.5], ["yVolto", 89, 31.7], ["xNome", 115, 68], ["yNome", 89, 32], ["yValori", 182, 32]]) { vicino(a[k], x, .1, `${k} aperta`); vicino(b[k], y, .1, `${k} chiusa`); }
  for (const [k, x, y] of [["xCuore", 56, 237], ["xScudo", 264, 334]]) { vicino(a[k], x, 4, `${k} aperta`); vicino(b[k], y, 4, `${k} chiusa`); }
  vicino(a.volto * 83, 83, .1, "volto aperto"); vicino(b.volto * 83, 42, .1, "volto chiuso");
  vicino(a.simbolo * 39, 39, .1, "simboli aperti"); vicino(b.simbolo * 39, 23, .1, "simboli chiusi");
  vicino(b.nome * 26.65, 17, .6, "il nome chiuso");
});
test("livello, classi, etichette e gagliardetto se ne vanno presto, e non tornano", () => {
  const M = misureAperte(DUE), f = p => fotogramma(p, M);
  assert.equal(f(0).dettagli, 1); assert.equal(f(.4).dettagli, 0); assert.equal(f(1).dettagli, 0);
  assert.equal(f(.34).etichette, 0); assert.equal(f(.26).gagliardetto, 0);
  assert.equal(f(.9).righe, 0); assert.equal(f(1).righe, 1);
});
test("lo stesso punto dello scorrimento dà sempre lo stesso disegno", () => {
  const M = misureAperte(DUE); assert.deepEqual(fotogramma(.37, M), fotogramma(.37, M)); assert.equal(contorno(.37), contorno(.37));
});
test("i numeri chiusi non escono dallo schermo e non toccano il nome, su ogni telefono", () => {
  for (const w of [320, 360, 375, 393, 430, 768]) for (const cifre of [1, 2, 3]) {
    const M = misureAperte({ ...DUE, w, hp: 21 * cifre, max: 11.5 * (cifre + 1) }), a = fotogramma(0, M), b = fotogramma(1, M);
    assert.ok(b.xCa + M.ca * b.cifra <= w - 18, `${w}, ${cifre} cifre: l'armatura resta dentro`);
    assert.ok(b.xMassimo + M.max * b.massimo < b.xScudo - 23 / 2, `${w}, ${cifre} cifre: il massimo non tocca lo scudo`);
    assert.ok(b.xNome + b.spazioNome <= b.xCuore - 23 / 2, `${w}, ${cifre} cifre: il nome si ferma prima del cuore`);
    assert.ok(a.xMassimo + M.max * a.massimo < w / 2, `${w}, ${cifre} cifre: aperta, i punti ferita restano nella loro metà`);
    assert.ok(a.xCuore - 39 * a.simbolo / 2 >= 10, `${w}, ${cifre} cifre: aperta, il cuore non tocca il bordo`);
  }
});
test("le cifre non attraversano il nome mentre salgono", () => {
  const M = misureAperte(DUE);
  for (let p = 0; p <= 1; p += .02) { const f = fotogramma(p, M), sopra = f.yValori - 39 * f.simbolo / 2, sottoNome = f.yNome + 31 * f.nome / 2, destraNome = f.xNome + Math.min(224 * f.nome, f.spazioNome);
    assert.ok(sopra >= sottoNome - 1 || f.xCuore - 39 * f.simbolo / 2 >= destraNome - 1, `a ${p.toFixed(2)}`); }
});
test("tre righe di classi o un nome su due righe allungano la testata, prima dei punti ferita", () => {
  assert.equal(misureAperte({ ...DUE, classiAlte: 43 }).aperta, ALTA, "la seconda riga ci sta già, come nella tavola");
  const tre = misureAperte({ ...DUE, classiAlte: 65 }), lungo = misureAperte({ ...DUE, nomeAlto: 62, classiAlte: 43 });
  assert.ok(tre.aperta > ALTA); assert.ok(lungo.aperta > ALTA);
  assert.equal(fotogramma(0, tre).altezza, tre.aperta); assert.equal(fotogramma(1, tre).altezza, BASSA);
  assert.ok(fotogramma(0, tre).yValori > 182);
});
test("un nome corto resta grande, uno lungo si stringe fin dove si legge e poi si tronca", () => {
  const nome = (n, w = 393) => fotogramma(1, misureAperte({ ...DUE, w, nome: n }));
  assert.equal(nome(60).nome, nome(200).nome, "«Rex» e un nome medio hanno lo stesso corpo");
  assert.ok(nome(250).nome < nome(200).nome); assert.ok(nome(900).nome * 26.65 >= 14, "mai più piccolo di così");
});
test("la sagoma parte scudo e arriva cerchio, con gli stessi sei tratti", () => {
  const punti = d => d.match(/-?[\d.]+/g).map(Number), conta = d => (d.match(/C/g) || []).length;
  for (const p of [0, .25, .5, .75, 1]) { assert.equal(conta(contorno(p)), 6); assert.match(contorno(p), /^M.* Z$/); }
  const c = punti(contorno(1)), xs = c.filter((_, i) => i % 2 === 0), ys = c.filter((_, i) => i % 2);
  vicino(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), .1, "chiusa è tonda");
  const s = punti(contorno(0)), sy = s.filter((_, i) => i % 2); assert.ok(Math.max(...sy) - Math.min(...sy) > 130, "aperta è più alta che larga");
  assert.ok(contorno(0, "esterno") !== contorno(0, "interno"));
});
test("un nome che non sta nemmeno aperto si stringe, invece di uscire dallo schermo", () => {
  const f = fotogramma(0, misureAperte({ ...DUE, w: 320 })); assert.ok(f.xNome + 224 * f.nome <= 300.1); assert.ok(f.nome > .8);
});
test("ogni cosa si tocca senza sbagliare: almeno 44 punti, e mai una sopra l'altra", () => {
  for (const w of [320, 375, 393, 430]) for (const p of [0, .25, .5, .75, 1]) {
    const M = misureAperte({ ...DUE, w }), t = Object.entries(tocchi(fotogramma(p, M), M, true));
    for (const [k, [x, , l, a]] of t) { assert.ok(l >= 44 && a >= 44, `${w} a ${p}: ${k} è ${l.toFixed()} × ${a.toFixed()}`); assert.ok(x >= 0 && x + l <= w, `${w} a ${p}: ${k} resta dentro`); }
    for (const [a, A] of t) for (const [b, B] of t) if (a < b) assert.ok(A[0] + A[2] <= B[0] + .01 || B[0] + B[2] <= A[0] + .01 || A[1] + A[3] <= B[1] + .01 || B[1] + B[3] <= A[1] + .01, `${w} a ${p}: ${a} e ${b}`);
  }
});
test("una classe: il livello sopra, classe e razza sotto. Più classi: la razza sopra, e ogni classe col suo livello", () => {
  const C = (sue, tags) => ({ tags, classe: "a mano", classiPerLivello: () => sue }), c = (nome, livello) => ({ id: nome, nome, livello });
  assert.deepEqual(chiSopra(C([c("Guerriero", 6), c("Mago", 0)], ["Umano", "Nobile"]), {}, { L: 6 }), { livello: 6, sopra: "", sotto: [{ nome: "Guerriero" }, { nome: "Umano" }] });
  assert.deepEqual(chiSopra(C([c("Ranger", 5), c("Druido", 1)], ["Elfo dei boschi"]), {}, { L: 6 }), { livello: 6, sopra: "Elfo dei boschi", sotto: [{ nome: "Ranger", livello: 5 }, { nome: "Druido", livello: 1 }] });
  assert.deepEqual(chiSopra(C([c("Ranger", 5), c("Druido", 1)], []), {}, { L: 6 }).sopra, "", "senza razza, niente");
  assert.deepEqual(chiSopra(C([], undefined), {}, { L: 1 }).sotto, [{ nome: "a mano" }]);
});
