/* I pezzi dell'app, scritti una volta sola: li usano tutte le pagine, sul telefono e sul computer. Sono parole che diventano pagina (HTML):
   qui non si legge né si salva niente. Lo stile di ognuno sta in css/pezzi.css, il posto in css/disposizione.css. */
import { icona } from "../icone.js";
import { aiPunti, largoSuDue, parolaPiuLunga, puntoInFondo } from "../regole/testo.js";
import { stemma, tinte } from "../stemmi.js";
export { cuore, figura, losanga, medaglio, medaglioNumero, medaglioUsi, postoLibero, rombo, scudo, stemma, tinte } from "../stemmi.js";
const DISP = { esci: `<path d="m16 17 5-5-5-5"/><path d="M21 12H9"/><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>`,
  dadi: `<rect width="12" height="12" x="2" y="10" rx="2"/><path d="m17.920 14 3.500-3.500a2.240 2.240 0 0 0 0-3l-5-4.920a2.240 2.240 0 0 0-3 0L10 6"/><path class="incavo" d="M6 18h.01"/><path class="incavo" d="M10 14h.01"/><path class="incavo" d="M15 6h.01"/><path class="incavo" d="M18 9h.01"/>`,
  penna: `<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.320a2 2 0 0 0 .83-.497z"/><path class="incavo" d="m15 5 4 4"/>`,
  su: `<path d="m18 15-6-6-6 6"/>` };
export const ico = (n, cl = "") => DISP[n] ? `<svg${cl ? ` class="${cl}"` : ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DISP[n]}</svg>` : icona(n, cl);
export const esc = t => String(t ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const FR = ico("destra", "freccia");
/* quanto è largo un nome in Cinzel, misurato davvero: così riempie lo stendardo senza uscirne e senza rimpicciolire per niente. Un nome di più
   parole va su due righe; in quello steso (basso) resta su una finché può, e in quello alto, se è lunghissimo, va a capo a ogni parola */
let pennello = null; const LARGHI = {};
const quanto100 = (f, t) => { pennello ||= document.createElement("canvas").getContext("2d"); pennello.font = `700 100px ${f}`; return pennello.measureText(t).width; };
/* finché Cinzel non è arrivato la misura non si tiene: si rifà appena c'è (chiedere al browser «ce l'hai?» non basta, dice di sì anche quando non lo conosce) */
const arrivato = () => quanto100("Cinzel, monospace", "Rombo") !== quanto100("monospace", "Rombo");
const em = t => quanto100("Cinzel", t) / 100 * 1.01 + .1;
export function largo(n, basso = false) {
  const k = `${basso ? 2 : 1}${n}`; if (LARGHI[k]) return LARGHI[k];
  const due = largoSuDue(n, em, basso ? 9.5 : 6.5), l = (!basso && due > 9.5 ? Math.max(...String(n).trim().split(/\s+/).map(em)) : due).toFixed(3);
  if (arrivato()) LARGHI[k] = l; return l;
}
/* gli stendardi disegnati prima che il carattere arrivasse si rimisurano quando c'è: se no un nome lungo esce dalla stoffa */
const rimisura = () => { if (arrivato()) for (const e of document.querySelectorAll("[data-largo]")) e.style.setProperty("--l", largo(e.dataset.largo, e.matches(".teso"))); };
if (typeof document !== "undefined" && document.fonts) { document.fonts.load("700 20px Cinzel").then(rimisura).catch(() => {}); document.fonts.addEventListener("loadingdone", rimisura); }
export const segno = v => (v < 0 ? "−" : "+") + Math.abs(v);
const STOFFA = `<span class="stoffa" aria-hidden="true"><i></i></span>`;
export const sten = ({ el = "div", cl = "", att = "", tinta, quanto = 1, nome = "", dentro }) => `<${el}${el === "button" ? ` type="button"` : ""} class="sten ${cl}${quanto >= 1 ? " intero" : ""}" style="${tinte(tinta)};--quanto:${quanto}${nome ? `;--l:${largo(nome, /\bteso\b/.test(cl))}" data-largo="${esc(nome)}` : ""}" ${att}>${STOFFA}${dentro}</${el}>`;
/** La testa di una finestra che parla di un personaggio: il suo stemma, il titolo, sotto una riga. argento: la apre il master. piccola: sotto c'è da fare, e lo stemma lascia il posto. */
export const testaStemma = (tipo, titolo, { sotto = "", argento = false, piccola = false } = {}) => `<div class="app isola${argento ? " argento" : ""}" style="${tinte(argento ? "dm" : tipo)}"><div class="ste-t${piccola ? " di-chi" : ""}"><div class="ste-g">${stemma(tipo, { piena: true })}</div><div><h2 style="--lettere:${Math.max(1, parolaPiuLunga(titolo))}">${esc(puntoInFondo(titolo))}</h2>${sotto ? `<p class="poco">${esc(aiPunti(sotto))}</p>` : ""}</div></div></div>`;
/* le scintille: piccole losanghe che partono dal segno grande, una volta sola */
export const SCINTILLE = `<span class="scintille" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${Math.round(i * 360 / 14)}deg;--r:${i % 2 ? 98 : 126}px;--t:${i % 3 * 40}ms"></i>`).join("")}</span>`;
/** Un momento che merita tutta la finestra: un segno grande, che cosa è successo, una riga sotto. festa: con le scintille. Un titolo che è un numero («−7») si scrive come i numeri. */
export const momento = (segno, titolo, sotto = "", { festa = false, cl = "" } = {}) => `<div class="app isola"><div class="festa${cl ? ` ${cl}` : ""}" role="status">${festa ? SCINTILLE : ""}${segno}<h2${/^[−+]?\d+$/.test(titolo) ? ` class="n"` : ""}>${titolo}</h2>${sotto ? `<p>${sotto}</p>` : ""}</div></div>`;
/** Le losanghe: vuota è disponibile, piena è usata (usi: quali sono piene). avere: il contrario, piena vuol dire che ce l'hai. ferme: si guardano e basta. */
export const los = (k, max, usi = [], { detto = "uso", avere = false, ferme = false } = {}) => `<span class="los pips${ferme ? " ferme" : ""}" data-res="${esc(k)}" data-max="${max}">${Array.from({ length: max }, (_, i) => ferme ? `<span class="pip${usi.includes(i) ? " on" : ""}"><i></i></span>` : `<button type="button" class="pip${usi.includes(i) ? " on" : ""}" data-k="${esc(k)}" data-i="${i}"${avere ? " data-avere" : ""} aria-pressed="${usi.includes(i)}" aria-label="${detto} ${i + 1}${avere ? "" : usi.includes(i) ? ", usato" : ", disponibile"}"><i></i></button>`).join("")}</span>`;
/** Un numero con meno e più. meno, piu: gli attributi dei due pulsanti. */
export const passi = (meno, piu, v, dopo = "") => `<span class="passi"><button type="button" ${meno} aria-label="Uno in meno">−</button><b class="n">${v}${dopo ? `<span> ${dopo}</span>` : ""}</b><button type="button" ${piu} aria-label="Uno in più">+</button></span>`;
/** L'interruttore dell'iPhone. att: che cosa fa. */
export const interr = (att, v, nome) => `<button type="button" class="int" role="switch" aria-checked="${!!v}" aria-label="${esc(nome)}" ${att}></button>`;
/** Il selettore con il cursore che scivola. voci: [valore, nome, nome per intero]; att(valore) dà l'attributo del pulsante. */
export const scelta = (att, voci, ora) => `<div class="scelta" role="group" style="--n:${voci.length};--i:${Math.max(0, voci.findIndex(v => v[0] === ora))}">${voci.map(([v, n, a]) => `<button type="button" aria-pressed="${v === ora}" ${att(v)}${a ? ` aria-label="${esc(a)}"` : ""}>${n}</button>`).join("")}</div>`;
/** Una riga: apre è un comando («data-conto», «data-gr="pg"») o il nome di una cosa da aprire («temp@rex»); n il nome (già pronto), s una riga sotto, dopo il dato a destra. Se a destra c'è qualcosa da toccare, si apre toccando il resto. Senza apre si legge e basta. */
const comando = k => /=|^data-/.test(k) ? k : `data-apri="${esc(k)}"`;
export const riga = ({ apre, n, s = "", dopo = "", prima = "", cl = "", su = false }) => { const a = comando(apre), c = `riga ${cl}${su ? " su" : ""}`; return !apre
  ? `<div class="${c} ferma">${prima}<span><b>${n}</b>${s ? `<small>${s}</small>` : ""}</span>${dopo}</div>` : /<button/.test(dopo)
  ? `<div class="${c}">${prima}<button type="button" class="apre" ${a}><b>${n}</b>${s ? `<small>${s}</small>` : ""}</button>${dopo}</div>`
  : `<button type="button" class="${c}" ${a}>${prima}<span><b>${n}</b>${s ? `<small>${s}</small>` : ""}</span>${dopo || FR}</button>`; };
/* il quadratino accanto al nome: +1, +2, +3, o una stella quando è magico ma senza bonus */
const STELLA = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.500c1.200 6.300 4.200 9.300 10.500 10.500C16.200 13.200 13.200 16.200 12 22.500 10.800 16.200 7.800 13.200 1.500 12 7.800 10.800 10.800 7.800 12 1.500z"/></svg>`;
export const piu = x => !x ? "" : `<span class="piu" title="${x === "*" ? "Magico" : `Magico, ${x}`}">${x === "*" ? `${STELLA}<span class="sr">magico</span>` : x}</span>`;
/* sta attaccato all'ultima parola: se il nome va a capo, ci va anche lui */
const attaccato = (n, x) => !x ? n : n.replace(/(\S+)\s*$/, (_, u) => `<span class="ins">${u}${x}</span>`);
export const conPiu = (n, x) => attaccato(n, piu(x));
/** Lo stesso quadratino con una lettera, accanto a un incantesimo: «C» concentrazione, «R» rituale, «CR» tutt'e due. */
const LETTERE = { C: "concentrazione", R: "rituale" };
export const lettera = l => `<span class="piu lett" role="img" aria-label="${LETTERE[l]}" title="${LETTERE[l]}">${l}</span>`;
export const conLettere = (n, l) => attaccato(n, [...l].map(lettera).join(""));
export const testa = (t, dopo = "") => `<header class="testa"><h1>${t}</h1>${dopo}</header>`;
export const aggiungi = (att, t = "Aggiungi") => `<button type="button" class="b piccolo" ${att}>${ico("piu")}${t}</button>`;
/** I numeri in fila: [numero, che cos'è, cosa apre: un nome («num:ca») o un comando («data-inc="ranger"»)]. */
export const fatti = l => `<div class="fatti" style="--n:${l.length}">${l.map(([v, n, k]) => k ? `<button type="button" ${comando(k)}><span class="n">${v}</span><span>${n}</span></button>` : `<div><span class="n">${v}</span><span>${n}</span></div>`).join("")}</div>`;
/** I comandi di una pagina, tutti in un elenco: sul telefono una riga ciascuno, sul computer in fila. In fondo quello che chiude o toglie («male»: si
    legge in rosso; «rosso»: aspetta la conferma). voci: [attributi, icona, nome, tono]; quelle che adesso non servono si passano vuote. */
export const comandi = voci => { const v = voci.filter(Boolean); return v.length ? `<ul class="fare">${v.map(([att, f, nome, tono]) => `<li><button type="button" class="b${tono ? ` ${tono}` : ""}" ${att}>${ico(f)}<span>${nome}</span></button></li>`).join("")}</ul>` : ""; };
/** Il filo d'oro con la losanga in mezzo. */
export const FREGIO = `<i class="fregio" aria-hidden="true"></i>`;
export const lista = l => `<ul>${l.map(x => `<li>${x}</li>`).join("")}</ul>`;
/** Il segno del tasto che toglie l'ultima cifra, nei tastierini. */
export const CANCELLA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5H9l-7 7 7 7h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m18 9-6 6"/><path d="m12 9 6 6"/></svg>`;
/** La riga che si tocca per cercare. */
export const cerca = (att, v, detto = "Cerca") => `<label class="cerca-c">${ico("cerca")}<input type="search" placeholder="${detto}" aria-label="${detto}" value="${esc(v)}" autocomplete="off" ${att}></label>`;
