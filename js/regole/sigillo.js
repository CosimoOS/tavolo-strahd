/* La testata del telefono («il Sigillo»): dove sta ogni suo pezzo mentre la scheda scorre, da aperta (p = 0) a barra (p = 1). Solo conti, provati da
   test/sigillo.test.js; chi muove la pagina è js/pagine/sigillo.js. Tutto in punti, senza l'altezza dell'orologio (--su). Il riferimento è largo 393:
   aperta alta 237, chiusa 64. Quello che cambia davvero da telefono a telefono (larghezza, cifre, nome, righe delle classi) arriva misurato dalla pagina. */
export const ALTA = 237, BASSA = 64;
/* corpi con cui la pagina scrive i testi: qui si dice solo di quanto stringerli */
export const CORPO = { nome: 26.65, cifra: 36, massimo: 20 }, VOLTO = 83, SIMBOLO = 39;
const limita = v => Math.min(1, Math.max(0, v)), tra = (a, b, q) => a + (b - a) * q;
const dolce = v => { const x = limita(v); return x * x * (3 - 2 * x); };
export const avanzamento = (y, aperta = ALTA) => aperta <= BASSA ? 1 : limita(y / (aperta - BASSA));

const CHIUSO = { cifra: .506, massimo: .73, simbolo: 23 / SIMBOLO, nome: .6375, nomeMinimo: .54 };
/** Le misure dei testi, com'è scritta la pagina → dove stanno le cose da aperta e da chiusa. hp, max, ca, nome: quanto sono larghi; nomeAlto, classiAlte: quanto sono alti. */
export function misureAperte({ w, hp, max, ca, nome, nomeAlto = 31, classiAlte = 22 }) {
  const grande = Math.min(1, (w - 135) / Math.max(1, nome)), mezzo = nomeAlto * grande / 2, yValori = Math.max(182, 89 + mezzo + 3.5 + classiAlte + 30);
  /* aperta: il cuore con i suoi numeri in mezzo alla sua metà. Tre cifre su un telefono stretto si stringono tutte insieme */
  const gruppo = SIMBOLO + 3.5 + hp + 9 + max, k = Math.min(1, (w / 2 - 30) / gruppo), x1 = w * .2513 - gruppo * k / 2, x2 = w * .73 - (SIMBOLO + 4.5 + ca) * k / 2;
  /* chiusa: si parte da destra, e al nome resta quello che avanza */
  const s = SIMBOLO * CHIUSO.simbolo, caX = w - 23 - ca * CHIUSO.cifra, scudo = caX - 3 - s / 2, maxX = scudo - s / 2 - 17 - max * CHIUSO.massimo, hpX = maxX - 4 - hp * CHIUSO.cifra, cuore = hpX - 3 - s / 2;
  const spazio = Math.max(40, cuore - s / 2 - 8 - 68);
  return { w, ca, max, hp, aperta: yValori + 55, yValori, mezzo, k, spazio, grande, stretto: Math.min(CHIUSO.nome, Math.max(CHIUSO.nomeMinimo, spazio / Math.max(1, nome))),
    apre: { cuore: x1 + SIMBOLO * k / 2, hp: x1 + (SIMBOLO + 3.5) * k, max: x1 + (SIMBOLO + 12.5 + hp) * k, scudo: x2 + SIMBOLO * k / 2, ca: x2 + (SIMBOLO + 4.5) * k },
    chiude: { cuore, hp: hpX, max: maxX, scudo, ca: caX } };
}
/** Il disegno a un certo punto. x del volto e dei simboli: il centro; x dei testi: dove cominciano; y: sempre il centro. volto, nome, simbolo, cifra, massimo: di quanto stringere. */
export function fotogramma(valore, M) {
  const p = limita(valore), u = dolce(p), v = dolce(p / .78), x = k => tra(M.apre[k], M.chiude[k], v);
  return { p, altezza: tra(M.aperta, BASSA, p),
    xVolto: tra(60, 37.5, u), yVolto: tra(89, 31.7, p), volto: tra(1, 42 / VOLTO, u),
    xNome: tra(115, 68, u), yNome: tra(89, 32, p), nome: tra(M.grande, M.stretto, u), spazioNome: tra(M.w - 135, M.spazio, u),
    yLivello: tra(89, 32, p) - M.mezzo - 18.5, yClassi: tra(89, 32, p) + M.mezzo + 3.5,
    dettagli: 1 - dolce((p - .03) / .35), gagliardetto: 1 - dolce(p * 4), yGagliardetto: -50 * dolce(p / .55), etichette: 1 - dolce(p * 3.2),
    yValori: tra(M.yValori, 32, p) + 15 * Math.sin(Math.PI * p), xCuore: x("cuore"), xHp: x("hp"), xMassimo: x("max"), xScudo: x("scudo"), xCa: x("ca"),
    simbolo: tra(M.k, CHIUSO.simbolo, p), cifra: tra(M.k, CHIUSO.cifra, u), massimo: tra(M.k, CHIUSO.massimo, u), yMassimo: 4 - 3 * u,
    yEtichette: 38 - 16 * u, yScena: -39 * u, scena: 1 - dolce((p - .14) / .63), barra: dolce((p - .31) / .69), righe: limita(10 * p - 9) };
}
/** Dove si tocca, a un certo punto: [x, y, largo, alto] di chi sei, dei punti ferita e dell'armatura. Mai più bassi di 44, mai uno sopra l'altro. altro: c'è il gagliardetto. */
export function tocchi(f, M, altro = false) {
  const u = dolce(f.p), q = (a, b) => a.map((v, i) => tra(v, b[i], u)), meta = M.w / 2, y = M.yValori - 28, sc = M.chiude.scudo - 20;
  const io = q([8, 30, M.w - (altro ? 66 : 16), y - 32], [6, 8, M.chiude.cuore - 22, 48]), pf = q([10, y, meta - 14, 80], [M.chiude.cuore - 16, 8, sc - M.chiude.cuore + 14, 48]), ca = q([meta + 4, y, meta - 14, 80], [sc, 8, M.w - sc - 6, 48]);
  /* a metà strada i numeri salgono accanto al nome: finché c'è posto sopra si accorcia, poi si stringe */
  if (pf[1] - io[1] >= 44) io[3] = Math.min(io[3], pf[1] - io[1]); else io[2] = Math.min(io[2], pf[0] - io[0]);
  return { io, pf, ca };
}
/** Chi è, sopra e sotto al nome. Con una classe: «Livello 6», poi «Guerriero», «Umano». Con più classi la razza sale accanto al livello, e ogni classe porta il suo. */
export function chiSopra(C, S, X) {
  const razza = String((C.tags || [])[0] || "").trim(), sue = C.classiPerLivello(S).filter(c => c.livello > 0);
  return sue.length > 1 ? { livello: X.L, sopra: razza, sotto: sue.map(c => ({ nome: c.nome, livello: c.livello })) }
    : { livello: X.L, sopra: "", sotto: [sue.length ? sue[0].nome : C.classe, razza].filter(Boolean).map(nome => ({ nome })) };
}

/* la sagoma del ritratto: gli stessi sei tratti nello scudo e nel cerchio. Ogni riga: il punto di partenza e quello d'arrivo, in parti della larghezza e dell'altezza */
const PUNTI = [[.5, 0, .5, 0], [.665, .043, .632608, 0], [.8, .058, .759785, .052678], [1, .058, .853553, .146447], [1, .203, .947322, .240215], [1, .348, 1, .367392], [1, .493, 1, .5],
  [1, .747, 1, .776142], [.797, .899, .776142, 1], [.5, 1, .5, 1], [.203, .899, .223858, 1], [0, .747, 0, .776142], [0, .493, 0, .5],
  [0, .348, 0, .367392], [0, .203, .052678, .240215], [0, .058, .146447, .146447], [.2, .058, .240215, .052678], [.335, .043, .367392, 0], [.5, 0, .5, 0]];
/** Il tracciato, in un disegno di 122 × 144. quale: «ritaglio» per l'immagine, «esterno» e «interno» per le due facce del bordo. */
export function contorno(valore, quale = "ritaglio") {
  const t = dolce((limita(valore) - .02) / .94), w = 115 - .75 * t + (quale === "esterno" ? 1.92 * (1.955 + t) : quale === "interno" ? -4.3 : 0), h = w * (1.18 - .18 * t);
  const xy = PUNTI.map(([x0, y0, x1, y1]) => `${(61 + w * (tra(x0, x1, t) - .5)).toFixed(2)} ${(72 + h * (tra(y0, y1, t) - .5)).toFixed(2)}`);
  let d = `M${xy[0]}`; for (let i = 1; i < xy.length; i += 3) d += ` C${xy.slice(i, i + 3).join(" ")}`;
  return `${d} Z`;
}
