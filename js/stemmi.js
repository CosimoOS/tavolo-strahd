/* Gli stemmi: uno scudo con una figura per chi gioca, la luna per il master, un rombo per le creature.
   Uno stemma è una parola sola, scritta nei dati del personaggio: "F-lupo-viola" (figura e colore), "L-viola-scudo" (l'iniziale, per chi
   non ha ancora scelto una figura), oppure i primi quattro (pesce, I, P, R) e "dm".
   Chi ha un ritratto porta in fondo alla parola di chi è ("pesce@rombosogliola"): allora nello scudo c'è l'immagine, e i colori restano quelli dello stemma.
   stemma(tipo, { piena: true }) → con sfumature e doppia cornice, per quando è grande.  stemma(tipo) → versione piatta, per quando è piccolo.
   Le sfumature stanno in un disegno nascosto in cima alla pagina (TINTE_SVG): così uno stemma pesa poche righe. */
import { FIGURE, FIGURE_STEMMA } from "./disegno/figure.js";
import { ritrattoDi } from "./disegno/ritratti.js";
import { gemme, RIQUADRO } from "./regole/gemme.js";
import { chiE, soloStemma } from "./regole/ritratti.js";
export { FIGURE_STEMMA };
const SMALTI = {
  cremisi: ["#c22d43", "#8e1a2c", "#5c0f1c"], ruggine: ["#b2552f", "#75341b", "#481c0c"], ocra: ["#ad7f2e", "#664a19", "#4b3411"], verde: ["#3f7a4d", "#24502f", "#173521"],
  petrolio: ["#2f7d7c", "#1d5352", "#103433"], blu: ["#3d5f9e", "#22396a", "#152645"], viola: ["#77529f", "#49306b", "#2a1a44"], grigio: ["#69707d", "#3c434e", "#22262d"],
  luna: ["#5a66a6", "#2b3260", "#161a34"], ferro: ["#5d5266", "#322b3b", "#17131c"],
};
export const COLORI_STEMMA = Object.keys(SMALTI).filter(k => k !== "luna" && k !== "ferro");
const PRIMI = { pesce: ["pesce", "cremisi"], I: ["rosa", "ruggine"], P: ["arco", "verde"], R: ["corona", "blu"] };
const disegno = f => Object.hasOwn(FIGURE, f) ? FIGURE[f] : FIGURE.scudo;

/** La parola di uno stemma nuovo: con una delle figure, oppure con l'iniziale del nome che si passa al suo posto. */
export function stemmaDi(nome, colore) {
  const c = COLORI_STEMMA.includes(colore) ? colore : COLORI_STEMMA[0]; if (FIGURE_STEMMA.includes(nome)) return `F-${nome}-${c}`;
  const l = [...String(nome || "").trim()].find(x => /[\p{L}\p{N}]/u.test(x)) || "?";
  return `${l.toUpperCase()}-${c}-scudo`;
}
/** Solo il contorno dello scudo, per il posto di un ritratto che non c'è ancora. */
export const scudoVuoto = `<svg class="ste" viewBox="0 0 100 118" aria-hidden="true"><path d="M8 5H92V55C92 83 73 103 50 114 27 103 8 83 8 55z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-dasharray="5 5"/></svg>`;
/** Che cosa c'è su uno stemma: { figura, colore }, { lettera, colore } o { luna: true, colore: "luna" }. */
export function vociStemma(parola) {
  const tipo = soloStemma(parola); if (tipo === "dm") return { luna: true, colore: "luna" };
  if (Object.hasOwn(PRIMI, tipo || "")) return { figura: PRIMI[tipo][0], colore: PRIMI[tipo][1] };
  const f = /^F-(.+)-([a-z]+)$/u.exec(tipo || ""); if (f && FIGURE_STEMMA.includes(f[1]) && COLORI_STEMMA.includes(f[2])) return { figura: f[1], colore: f[2] };
  const m = /^([\p{L}\p{N}?])-([a-z]+)-(scudo|rombo)$/u.exec(tipo || ""); if (m && COLORI_STEMMA.includes(m[2])) return { lettera: m[1].toUpperCase(), colore: m[2] };
  return { lettera: "?", colore: "grigio" };
}
/** I colori di uno stendardo, da uno stemma o da un colore: { chiaro, campo, scuro }. */
export function smalti(tipo) { const [chiaro, campo, scuro] = SMALTI[tipo] || SMALTI[vociStemma(tipo).colore]; return { chiaro, campo, scuro }; }
export const tinte = tipo => { const s = smalti(tipo); return `--chiaro:${s.chiaro};--campo:${s.campo};--scuro:${s.scuro}`; };

const FORME = {
  scudo: { fuori: "M8 5H92V55C92 83 73 103 50 114 27 103 8 83 8 55z", dentro: "M16.500 13.500H83.500V55C83.500 77.500 68 94.500 50 104 32 94.500 16.500 77.500 16.500 55z", x: 50, y: 55, k: .56, kp: .64 },
};
const CUORE = "M50 98C20 76 4 58 4 36 4 18 16 6 31 6c9 0 15.500 4.500 19 11C53.500 10.500 60 6 69 6c15 0 27 12 27 30 0 22-16 40-46 62z";
const SCUDO = "M50 3C39 10 24 13 9 11.500V50C9 74 26 88 50 99 74 88 91 74 91 50V11.500C76 13 61 10 50 3Z";
/* la cornice dei ritratti delle creature: un rettangolo tagliato agli angoli come una pietra, che lascia più posto a un muso di quanto ne lasci un rombo */
const GEMMA = "M29 14H71L95 38V80L71 104H29L5 80V38z";
const TINTE_SVG = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="t-oro" x2=".6" y2="1"><stop stop-color="#ffe9b4"/><stop offset=".45" stop-color="#dfb761"/><stop offset="1" stop-color="#a47a2c"/></linearGradient>
  <linearGradient id="t-argento" x2=".6" y2="1"><stop stop-color="#fbfcff"/><stop offset=".45" stop-color="#c3cdf6"/><stop offset="1" stop-color="#7f8bca"/></linearGradient>
  <linearGradient id="t-brace" x2=".6" y2="1"><stop stop-color="#f3a0a9"/><stop offset=".5" stop-color="#d4465c"/><stop offset="1" stop-color="#8b2334"/></linearGradient>
  <linearGradient id="t-pietra" x2="0" y2="1"><stop stop-color="#322a36"/><stop offset="1" stop-color="#1b161f"/></linearGradient>
  <linearGradient id="t-vita" x2="0" y2="1"><stop stop-color="#e2495f"/><stop offset=".55" stop-color="#a91f35"/><stop offset="1" stop-color="#64101e"/></linearGradient><clipPath id="t-cuore"><path d="${CUORE}"/></clipPath><clipPath id="t-scudo"><path d="${FORME.scudo.fuori}"/></clipPath><clipPath id="t-gemma"><path d="${GEMMA}"/></clipPath>
  <radialGradient id="t-lume" cx=".5" cy=".18" r=".8"><stop stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="t-ombra" x2="0" y2="1"><stop offset=".4" stop-opacity="0"/><stop offset="1" stop-opacity=".45"/></linearGradient>
  ${Object.entries(SMALTI).map(([k, [a, , d]]) => `<linearGradient id="t-${k}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${d}"/></linearGradient>`).join("")}</defs></svg>`;
if (typeof document !== "undefined" && document.body) document.body.insertAdjacentHTML("afterbegin", TINTE_SVG);
const incavo = (c, filo) => `--pieno:${filo};--incavo:${c}`;
const iniziale = l => `<text x="50" y="69" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="900" font-size="58">${l}</text>`;

/* la figura di uno stemma, incisa in oro: su un disegno di 100 × 118 */
const inciso = (d, m, s) => `<g transform="${m} translate(0 3.200)" fill="#000" opacity=".4" style="${incavo("transparent", "#000")}">${d}</g><g transform="${m} translate(0 -1.600)" fill="#fff4d2" style="${incavo("transparent", "#fff4d2")}">${d}</g><g transform="${m}" fill="url(#t-oro)" style="${incavo(s[2], "url(#t-oro)")}">${d}</g>`;
const posto = k => `translate(${FORME.scudo.x} ${FORME.scudo.y}) scale(${k}) translate(-50 -50)`;
/** Il colore e la figura di uno stemma senza il suo scudo, per chi li mette in un'altra sagoma (js/pagine/sigillo.js). */
export function segnoSolo(tipo) { const v = vociStemma(tipo); return { colore: v.colore, segno: inciso(v.figura ? disegno(v.figura) : iniziale(v.lettera || "?"), posto(FORME.scudo.k), SMALTI[v.colore]) }; }
/** Lo stemma. piena: quello grande, con le sfumature; se no la versione semplice. */
export function stemma(tipo, { piena = false, classe = "" } = {}) {
  const v = vociStemma(tipo), cl = classe ? ` ${classe}` : "", foto = ritrattoDi(chiE(tipo)); if (foto) return ritratto(foto, { piena, cl }); if (v.luna) return luna({ piatto: !piena, cl });
  const f = FORME.scudo, s = SMALTI[v.colore], d = v.figura ? disegno(v.figura) : iniziale(v.lettera), m = posto(piena ? f.k : f.kp);
  if (!piena) return `<svg class="ste${cl}" viewBox="0 0 100 118" aria-hidden="true"><path d="${f.fuori}" fill="${s[1]}" stroke="#d4ad5f" stroke-width="6"/><g transform="${m}" fill="#f0d391" style="${incavo(s[1], "#f0d391")}">${d}</g></svg>`;
  return `<svg class="ste${cl}" viewBox="0 0 100 118" aria-hidden="true"><path d="${f.fuori}" fill="url(#t-${v.colore})" stroke="url(#t-oro)" stroke-width="4"/><path d="${f.fuori}" fill="url(#t-lume)"/><path d="${f.dentro}" fill="none" stroke="url(#t-oro)" stroke-width="1.100" opacity=".75"/>
    ${inciso(d, m, s)}</svg>`;
}
/** Le due cornici, per chi inquadra un'immagine (js/cose/ritratto.js): la forma, il quadrato in cui sta l'immagine, e tutto quello che c'è intorno. */
export const CORNICI = { scudo: { d: FORME.scudo.fuori, riquadro: "-9 0 118 118", intorno: "M-9 0H109V118H-9z", filo: "oro" }, gemma: { d: GEMMA, riquadro: "0 9 100 100", intorno: "M0 9H100V109H0z", filo: "brace" } };
/* un'immagine quadrata dentro una cornice: chi è dipinto è qualcuno, chi è inciso è qualcosa */
const dentro = (dove, forma) => `<g clip-path="url(#t-${forma})"><rect width="100" height="118" fill="#1b161f"/><image href="${dove}" ${forma === "scudo" ? `x="-9" width="118" height="118"` : `y="9" width="100" height="100"`} preserveAspectRatio="xMidYMid slice"/></g>`;
/** Il ritratto di un personaggio, nel suo scudo. */
function ritratto(dove, { piena, cl }) {
  const f = FORME.scudo;
  return `<svg class="ste foto${cl}" viewBox="0 0 100 118" aria-hidden="true">${dentro(dove, "scudo")}${piena ? `<path d="${f.fuori}" fill="url(#t-lume)" opacity=".5"/><path d="${f.dentro}" fill="none" stroke="url(#t-oro)" stroke-width="1.100" opacity=".55"/>` : ""}<path d="${f.fuori}" fill="none" stroke="${piena ? "url(#t-oro)" : "#d4ad5f"}" stroke-width="${piena ? 4.500 : 6.500}"/></svg>`;
}
/** Il ritratto di una creatura, nella gemma. */
export const gemma = (dove, { piatto = false } = {}) => `<svg class="ste foto" viewBox="0 0 100 118" aria-hidden="true">${dentro(dove, "gemma")}${piatto ? "" : `<path d="${GEMMA}" fill="url(#t-lume)" opacity=".5"/>`}<path d="${GEMMA}" fill="none" stroke="${piatto ? "#e98a96" : "url(#t-brace)"}" stroke-width="${piatto ? 5.500 : 4.200}"/></svg>`;
/** Lo stemma piccolo, nelle righe e nei tondi di prima. */
export const avatar = (tipo, { classe = "" } = {}) => stemma(tipo, { classe });
/** Il master: l'unico tondo, l'unico d'argento. Un occhio aperto, con la luna al posto della pupilla. */
function luna({ piatto = false, cl = "" } = {}) {
  const occhio = `<path d="M13 59C27 35 73 35 87 59 73 83 27 83 13 59z" fill="none" stroke="var(--pieno)" stroke-width="${piatto ? 6 : 4.200}" stroke-linejoin="round"/><path d="M58.500 46.500A15 15 0 1 0 62.500 67 12.500 12.500 0 0 1 58.500 46.500z"/>`;
  if (piatto) return `<svg class="ste${cl}" viewBox="0 0 100 118" aria-hidden="true"><circle cx="50" cy="59" r="46" fill="#232a55" stroke="#aeb9ee" stroke-width="6"/><g fill="#e6ebff" style="--pieno:#e6ebff">${occhio}</g></svg>`;
  return `<svg class="ste${cl}" viewBox="0 0 100 118" aria-hidden="true"><circle cx="50" cy="59" r="47" fill="url(#t-luna)" stroke="url(#t-argento)" stroke-width="4"/><circle cx="50" cy="59" r="47" fill="url(#t-lume)"/><circle cx="50" cy="59" r="40.500" fill="none" stroke="url(#t-argento)" stroke-width="1.100" opacity=".7"/>
    <g transform="translate(0 1.800)" fill="#000" opacity=".45" style="--pieno:#000">${occhio}</g><g transform="translate(0 -.900)" fill="#fff" style="--pieno:#fff">${occhio}</g><g fill="url(#t-argento)" style="--pieno:url(#t-argento)">${occhio}</g></svg>`;
}
/** Una creatura: un rombo di ferro con la sua iniziale, o con due lettere quando in campo ce n'è un'altra che comincia uguale. */
export const rombo = (testo, { piatto = false, lettera = String(testo || "?").replace(/[^\p{L}\p{N}?]/gu, "").slice(0, 2) || "?" } = {}) => `<svg class="ste" viewBox="0 0 100 118" aria-hidden="true"><path d="M50 7 93 59 50 111 7 59z" fill="${piatto ? "#7d2233" : "url(#t-ferro)"}" stroke="${piatto ? "#e98a96" : "url(#t-brace)"}" stroke-width="${piatto ? 6 : 4}"/>${piatto ? "" : `<path d="M50 19 83 59 50 99 17 59z" fill="none" stroke="url(#t-brace)" stroke-width="1.100" opacity=".75"/>`}<text x="50" y="${lettera.length > 1 ? 70 : piatto ? 76 : 73.500}" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="${lettera.length > 1 ? 700 : 900}" font-size="${lettera.length > 1 ? 33 : piatto ? 50 : 42}" fill="${piatto ? "#ffd9dd" : "#f7c3c9"}">${lettera}</text></svg>`;

/** Un potere: la formella a quattro lobi delle chiese gotiche. Se ha degli usi, il colore scende con loro, come sullo stendardo con i punti ferita. */
const FORMELLA = "M20 20H26.700A25 25 0 0 1 73.300 20H80V26.700A25 25 0 0 1 80 73.300V80H73.300A25 25 0 0 1 26.700 80H20V73.300A25 25 0 0 1 20 26.700z";
export function medaglio(figura, colore, { usi = null, piatto = false, poi = false, cl = "" } = {}) {
  const d = disegno(figura), m = k => `translate(50 50) scale(${k}) translate(-50 -50)`, disco = x => `<svg viewBox="0 0 100 100" aria-hidden="true">${x}</svg>`, s = SMALTI[colore = SMALTI[colore] ? colore : "grigio"];
  if (poi) return `<span class="med poi ${cl}">${disco(`<path d="${FORMELLA}" fill="var(--fondo)" stroke="var(--oro)" stroke-opacity=".72" stroke-width="2.600" stroke-dasharray="7.500 6"/><g transform="${m(.52)}" fill="var(--oro)" opacity=".66" style="--pieno:var(--oro);--incavo:var(--fondo)">${d}</g>`)}</span>`;
  /* di una creatura: gli stessi rossi del suo rombo. Del master: l'argento della sua luna */
  const [campo, bordo, segno] = colore === "ferro" ? ["#7d2233", "#e98a96", "#ffd9dd"] : colore === "luna" ? ["#232a55", "#aeb9ee", "#e6ebff"] : [s[1], "#d4ad5f", "#f0d391"], oro = colore === "luna" ? "url(#t-argento)" : "url(#t-oro)";
  const pieno = piatto ? disco(`<path d="${FORMELLA}" fill="${campo}" stroke="${bordo}" stroke-width="6"/><g transform="${m(.56)}" fill="${segno}" style="${incavo(campo, segno)}">${d}</g>`)
    : disco(`<path d="${FORMELLA}" fill="url(#t-${colore})" stroke="${oro}" stroke-width="3.600"/><path d="${FORMELLA}" fill="url(#t-lume)"/><path transform="${m(.85)}" d="${FORMELLA}" fill="none" stroke="${oro}" stroke-width="1.200" opacity=".7"/><g transform="${m(.5)} translate(0 3.200)" fill="#000" opacity=".4" style="${incavo("transparent", "#000")}">${d}</g><g transform="${m(.5)} translate(0 -1.600)" fill="#fff4d2" style="${incavo("transparent", "#fff4d2")}">${d}</g><g transform="${m(.5)}" fill="${oro}" style="${incavo(s[2], oro)}">${d}</g>`);
  if (usi === null) return `<span class="med ${cl}">${pieno}</span>`;
  const vuoto = disco(`<path d="${FORMELLA}" fill="url(#t-pietra)" stroke="#85704a" stroke-width="${piatto ? 6 : 3.600}"/><g transform="${m(piatto ? .56 : .5)}" fill="#8f7b57" style="${incavo("#262029", "#8f7b57")}">${d}</g>`);
  return `<span class="med ${cl}" style="--usi:${usi.toFixed(3)}">${vuoto}${pieno.replace("<svg", `<svg class="smalto"`)}</span>`;
}
/** Un numero al posto della figura: le sei caratteristiche. */
export const medaglioNumero = (testo, colore) => `<span class="med numero"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${FORMELLA}" fill="url(#t-${SMALTI[colore] ? colore : "grigio"})" stroke="url(#t-oro)" stroke-width="4"/><path d="${FORMELLA}" fill="url(#t-lume)"/></svg><b>${testo}</b></span>`;
/** Il numero di un livello: la losanga d'oro, di pietra se è quello di prima (spenta). */
export const losanga = (n, { spenta = false, cl = "" } = {}) => `<span class="lvn${spenta ? " spenta" : ""}${cl ? ` ${cl}` : ""}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 3 97 50 50 97 3 50z" fill="url(#t-${spenta ? "pietra" : "oro"})"/><path d="M50 12.500 87.500 50 50 87.500 12.500 50z" fill="none" stroke="${spenta ? "#85704a" : "#fff6dc"}" stroke-opacity=".55" stroke-width="1.300"/></svg><b>${n}</b></span>`;
/** Un posto ancora vuoto: la stessa forma, solo tratteggiata. */
export const postoLibero = () => `<span class="med poi"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${FORMELLA}" fill="var(--fondo)" stroke="var(--oro)" stroke-opacity=".6" stroke-width="2.600" stroke-dasharray="8 6.400"/></svg></span>`;
/** Una figura da sola, nel colore di dove sta (.figu): per le cose che non hanno bisogno di un medaglione. */
export const figura = nome => `<svg class="figu" viewBox="0 0 100 100" aria-hidden="true">${disegno(nome)}</svg>`;
/** Lo stesso medaglione con gli usi segnati sul bordo: una gemma ciascuno, piena quando è speso, come le losanghe. spesi: quali (i posti di losanghe.js).
    Se gli usi sono più di otto, o sono punti da spendere (numeri), le gemme lasciano il posto al numero. */
export function medaglioUsi(figura, colore, { max = 1, spesi = [], restano = max - spesi.length, numeri = false, cl = "", ...altro } = {}) {
  const g = numeri ? null : gemme(max), rombi = g && g.punti.map(({ x, y }, i) => `<path class="g${spesi.includes(i) ? " on" : ""}" d="M${x} ${y - g.h}L${x + g.w} ${y} ${x} ${y + g.h} ${x - g.w} ${y}z"/>`).join("");
  return `<span class="gem ${cl}">${medaglio(figura, colore, { ...altro, usi: Math.max(0, Math.min(1, restano / Math.max(1, max))) })}${rombi ? `<svg class="gemme" viewBox="0 0 ${RIQUADRO.w} ${RIQUADRO.h}" aria-hidden="true">${rombi}</svg>` : `<span class="liv n">${restano}<span>/${max}</span></span>`}</span>`;
}

/** I punti ferita: un cuore, pieno quanto quelli che restano (da 0 a 1). dentro: il numero. */
export function cuore(quanto, dentro = "", { piatto = false, cl = "" } = {}) {
  const v = Math.max(0, Math.min(1, +quanto || 0)), b = dentro === "" ? "" : `<b>${dentro}</b>`;
  const sangue = (tinta, pelo) => `<g clip-path="url(#t-cuore)"><g class="sangue"><path d="M0 6H100V110H0z" fill="${tinta}"/>${pelo ? `<path class="pelo" d="M0 6H100V7.600H0z" fill="#ff9aa8" opacity=".8"/>` : ""}</g></g>`;
  const disegno = piatto ? `<path d="${CUORE}" fill="#1a141d"/>${sangue("#b8283f")}<path d="${CUORE}" fill="none" stroke="#d4ad5f" stroke-width="6.500" stroke-linejoin="round"/>`
    : `<path d="${CUORE}" fill="url(#t-pietra)"/>${sangue("url(#t-vita)", true)}<path d="${CUORE}" fill="url(#t-lume)"/><path d="${CUORE}" fill="none" stroke="url(#t-oro)" stroke-width="3.400" stroke-linejoin="round"/>`;
  return `<span class="fig cuore${piatto ? " piatto" : ""}${String(dentro).length > 2 ? " tre" : ""}${v === 0 || v === 1 ? " pari" : ""}${v === 0 ? " vuoto" : ""}${cl ? ` ${cl}` : ""}" style="--vita:${v.toFixed(3)}"><svg viewBox="0 0 100 102" aria-hidden="true">${disegno}</svg>${b}</span>`;
}
/** La Classe Armatura: uno scudo con il numero dentro. */
export function scudo(dentro = "", { piatto = false, cl = "" } = {}) {
  const disegno = piatto ? `<path d="${SCUDO}" fill="#1a141d" stroke="#d4ad5f" stroke-width="6.500" stroke-linejoin="round"/>`
    : `<path d="${SCUDO}" fill="url(#t-pietra)"/><path d="${SCUDO}" fill="url(#t-lume)"/><path d="${SCUDO}" fill="none" stroke="url(#t-oro)" stroke-width="3.400" stroke-linejoin="round"/>`;
  return `<span class="fig scudo${piatto ? " piatto" : ""}${cl ? ` ${cl}` : ""}"><svg viewBox="0 0 100 102" aria-hidden="true">${disegno}</svg>${dentro === "" ? "" : `<b>${dentro}</b>`}</span>`;
}
