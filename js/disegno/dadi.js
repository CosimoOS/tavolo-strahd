/* I dadi, ognuno con la sua forma vera: quello da tirare è di pietra, quello tirato prende il colore di chi tira e porta il numero uscito.
   L'app non tira mai al posto nostro: qui si scrive che cosa è uscito sul tavolo. */
/* fuori: la sagoma; spigoli: le facce che si intravedono; y: a che altezza sta il numero, cioè dove la faccia davanti è più larga */
const SAGOME = {
  4: { fuori: "M50 7 95 87H5z", spigoli: "M50 27 77.500 76.500H22.500z", y: 62 },
  6: { fuori: "M24 9H76A15 15 0 0 1 91 24V76A15 15 0 0 1 76 91H24A15 15 0 0 1 9 76V24A15 15 0 0 1 24 9z", spigoli: "M28 19H72A9 9 0 0 1 81 28V72A9 9 0 0 1 72 81H28A9 9 0 0 1 19 72V28A9 9 0 0 1 28 19z", y: 50 },
  8: { fuori: "M50 3 92 28V72L50 97 8 72V28z", spigoli: "M50 3 92 72H8z", y: 52 },
  10: { fuori: "M50 3 95 42V58L50 97 5 58V42z", spigoli: "M50 3 79 59 50 72 21 59zM5 58 21 59M95 58 79 59M50 72V97", y: 47 },
  12: { fuori: "M50 3 77.600 12 94.700 35.500V64.500L77.600 88 50 97 22.400 88 5.300 64.500V35.500L22.400 12z", spigoli: "M50 20 78.500 40.700 67.600 74.300H32.400L21.500 40.700zM50 20V3M78.500 40.700 94.700 35.500M67.600 74.300 77.600 88M32.400 74.300 22.400 88M21.500 40.700 5.300 35.500", y: 51 },
  20: { fuori: "M50 3 90.700 26.500V73.500L50 97 9.300 73.500V26.500z", spigoli: "M50 19 80 71H20zM50 19V3M50 19 9.300 26.500M50 19 90.700 26.500M80 71 90.700 26.500M80 71 90.700 73.500M80 71 50 97M20 71 9.300 26.500M20 71 9.300 73.500M20 71 50 97", y: 55 },
};
/** La sagoma di un dado. Il d100 è un d10; una misura che non è un dado vero (un totale da scrivere) è una tessera. */
export const sagoma = facce => SAGOME[facce === 100 ? 10 : facce] || SAGOME[6];
/** Un dado. valore: il numero uscito, se c'è. ora: è quello che si sta scrivendo. scartato: con due dadi, quello che non conta. */
export function dado(facce, valore = null, { colore = "cremisi", ora = false, scartato = false } = {}) {
  const f = sagoma(facce), c = valore == null || valore === "" ? null : valore, oro = c !== null || ora;
  return `<span class="dado${ora ? " ora" : ""}${scartato ? " scartato" : ""}" style="--y:${f.y}%"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${f.fuori}" fill="url(#t-${c === null ? "pietra" : colore})" stroke="${oro ? "url(#t-oro)" : "#85704a"}" stroke-width="3.400" stroke-linejoin="round"/>${c === null ? "" : `<path d="${f.fuori}" fill="url(#t-lume)"/>`}<path d="${f.spigoli}" fill="none" stroke="${oro ? "url(#t-oro)" : "#85704a"}" stroke-width="1.300" stroke-linejoin="round" opacity="${c === null ? ".6" : ".5"}"/></svg>${c === null ? "" : `<b>${c}</b>`}</span>`;
}
