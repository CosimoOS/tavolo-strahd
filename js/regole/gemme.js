/* Le gemme sul bordo di un medaglione: una per ogni uso, piena quando è spesa, come le losanghe. Stanno sull'arco in basso, metà per parte:
   così un medaglione con due usi e uno con cinque restano in equilibrio. Funzioni pure, provate da test/gemme.test.js. */
export const RIQUADRO = { w: 96, h: 96 };         // il riquadro in cui si disegnano; il medaglione è largo 74 e sta in alto, nel mezzo
export const MEDAGLIONE = { x: 11, y: 2, lato: 74 };
const RAGGIO = 44, C = { x: 48, y: 39 }, due = v => Math.round(v * 100) / 100;

/** { punti: [{ x, y }], w, h }: il centro di ognuna e quanto è larga e alta (metà). null se non ce ne sono, o se sono più di otto: lì si scrive il numero. */
export function gemme(n) {
  if (!(n >= 1 && n <= 8)) return null;
  const passo = n <= 3 ? 27 : n <= 5 ? 23 : 19.5, g = n <= 4 ? 6.2 : 5.4;
  return { w: due(g * 1.05), h: due(g * 1.25), punti: Array.from({ length: n }, (_, i) => { const a = (90 - (i - (n - 1) / 2) * passo) * Math.PI / 180;
    return { x: due(C.x + RAGGIO * Math.cos(a)), y: due(C.y + RAGGIO * Math.sin(a)) }; }) };
}

/** n medaglioni in file da tre, senza lasciarne uno da solo in fondo: quattro fanno 2 e 2, cinque 3 e 2, sette 3, 2 e 2. Di ognuno la colonna da
    cui parte, su sei (ne prende due): così le file corte stanno in mezzo. */
export function aTre(n) {
  const file = [];
  for (let restano = n; restano > 0;) { const q = restano === 4 ? 2 : Math.min(3, restano); file.push(q); restano -= q; }
  return file.flatMap(q => Array.from({ length: q }, (_, i) => 4 - q + i * 2));
}
