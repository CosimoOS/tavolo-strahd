/* Un incantesimo detto in una riga: come si lancia, da quanto lontano, che cosa fa. «bonus, 27 m, +1d6 danni».
   I numeri vengono dalla tabella degli incantesimi che attaccano (magia.js), dalle distanze dei manuali (js/classi/gittate.js) e, per il resto, dal testo
   dell'incantesimo. Se il testo non dà un numero non si inventa niente. Funzioni pure, provate da test/magiaBreve.test.js.
     i: l'incantesimo { n, t, tempo, … } · L: il livello del personaggio (i trucchetti crescono) · mod: il modificatore di chi lo lancia */
import { INCANTESIMI_ATTACCO, comeSiLancia, dadiIncantesimo, raggiIncantesimo } from "./magia.js";
import { GITTATE } from "../classi/gittate.js";
import { ABL } from "./base.js";

/** Da quanto lontano: «27 m», «a contatto», «su di te», «cono di 4,5 m». Di uno scritto a mano si legge dal testo; vuoto se non lo dice. */
export function dove(i) {
  const a = INCANTESIMI_ATTACCO[i.n];
  /* per quelli che attaccano vale la distanza a cui si colpisce, che per qualcuno non è quella a cui si lancia (Produrre fiamma) */
  if (a && a.gittata && !/ da dove /.test(a.gittata)) return a.gittata.split(", ")[0].replace(/ da te$/, "");
  if (GITTATE.has(i.n)) return GITTATE.get(i.n);
  const t = String(i.t || ""), m = /\bentro (\d+(?:,\d+)?) (m|km)\b/.exec(t);
  return m ? `${m[1]} ${m[2]}` : /\b(toccat[aoei]|tocchi|a contatto)\b/i.test(t) ? "a contatto" : "";
}

/* «da fuoco», ma «necrotici» */
export const diTipo = t => /^(a tua|a caso|dell')|i$/.test(t) ? t : `da ${t}`;
const NOMI = "fuoco|freddo|fulmine|acido|veleno|tuono|forza", AGG = "necrotici|radianti|psichici|perforanti|contundenti|taglienti";
const DADI = "\\d+d\\d+(?: \\+ \\d+(?:d\\d+)?)?", DANNO = `(${DADI})(?: danni)?(?: (?:da )?(${NOMI}|${AGG})\\b)?`;
const danno = (d, t) => `${d}${t ? ` ${diTipo(t)}` : " danni"}`;
/* le parti dello stesso tipo si sommano: «2d8 + 1d6 a caso» */
function dadi(parti) {
  const per = new Map(); parti.forEach(p => per.set(p.t, [...(per.get(p.t) || []), `${p.n}d${p.f}${p.mod ? ` ${p.mod < 0 ? "−" : "+"} ${Math.abs(p.mod)}` : ""}`]));
  return [...per].map(([t, d]) => `${d.join(" + ")} ${diTipo(t)}`).join(" e ");
}
const conMod = (d, mod) => mod == null ? `${d} + mod.` : mod ? `${d} ${mod < 0 ? "−" : "+"} ${Math.abs(mod)}` : d;

/* che cosa si cerca nel testo: vince ciò che viene detto per primo */
const TS = new RegExp(`(?:(?<!senza )\\btiro salvezza su|(?<=, |fallisce il )tiro su) (${Object.values(ABL).join("|")})(?! CD| a ogni fine turno| a fine turno)(?:(?:,| o) ${DANNO}(?: e ${DANNO})?)?`, "i");
const CERCA = [
  [/(?:recuper\w+|(?<!ognuna )cura) (?:fino a )?(\d+(?:d\d+)?)(?: \+ (?:(\d+)|mod\. da incantatore|For|Des|Cos|Int|Sag|Car))? PF\b/, (m, mod) => `${/\+/.test(m[0]) ? m[2] ? `${m[1]} + ${m[2]}` : conMod(m[1], mod) : m[1]} PF`],
  [/\b(\d+(?:d\d+)?(?: \+ \d+)?) PF temporanei/, m => `${m[1]} PF temporanei`], [/(\+\d+(?:d\d+)?) PF massimi/, m => `${m[1]} PF massimi`], [/fino a (\d+) PF tra/, m => `${m[1]} PF`],
  [TS, m => `TS ${m[1]}${m[2] ? `, ${danno(m[2], m[3])}${m[4] ? ` e ${danno(m[4], m[5])}` : ""}` : ""}`],
  [/(\+\d+) (?:alla )?CA\b/, m => `${m[1]} alla CA`], [/(\+\d+) a ([A-Z][a-zà]+)/, m => `${m[1]} a ${m[2]}`], [/(\+\d+) (?:ai tiri )?per colpire e (?:ai danni|fa)/, m => `${m[1]} a colpire e ai danni`], [/(\+\d+(?:,\d+)? m) di velocità/, m => `${m[1]} di velocità`],
  [/aggiung\w+ (\d+d\d+) (a una prova|a un tiro salvezza|ai tiri)/, m => `+${m[1]} ${m[2]}`],
  [new RegExp(`(\\+\\d+d\\d+)(?: danni| (?:da )?(?:${NOMI}|${AGG}))`), m => `${m[1]} danni`],
  [new RegExp(`(?<!\\+|[Ss]ubisci )\\b(\\d+d\\d+) \\+ mod\\. da incantatore(?: danni)?(?: (?:da )?(${NOMI}|${AGG}))`), (m, mod) => danno(conMod(m[1], mod), m[2])],
  [new RegExp(`(?<!\\+|[Ss]ubisci )\\b(${DADI})(?: danni)? (?:da )?(${NOMI}|${AGG})\\b( l'uno)?`), m => danno(m[1], m[2]) + (m[3] || "")],
];
/* un numero nel testo che non è ciò che l'incantesimo fa: lo subisce chi lancia, o succede solo se va storto */
const ALTRO = new Set(["Contattare altri piani", "Porta dimensionale"]);
/** Che cosa fa, con i numeri: «2d8 da fuoco», «TS Saggezza», «1d8 + 3 PF», «+2 alla CA». Vuoto se non c'è un numero da dire. */
export function effetto(i, { L = 1, mod = null } = {}) {
  const a = INCANTESIMI_ATTACCO[i.n];
  if (a) { const n = raggiIncantesimo(a, L); return [a.tipo === "ts" ? `TS ${ABL[a.ts]}` : "", n > 1 ? `${n} raggi` : "", dadi(dadiIncantesimo(a, L))].filter(Boolean).join(", "); }
  if (ALTRO.has(i.n)) return "";
  /* fuori le parentesi, come cresce con gli slot, e il tiro che serve solo se la cosa toccata è di un nemico */
  const t = String(i.t || "").replace(/\([^)]*\)/g, "").split(/(?<=\.) /).filter(f => !/per slot|per ogni livello|slot sopra|porta un nemico/.test(f)).join(" ").replace(/ {2,}/g, " ");
  const senzaTs = /senza tiro salvezza/i.test(t);
  const primo = CERCA.filter(([re]) => re !== TS || !senzaTs).map(([re, fa]) => [re.exec(t), fa]).filter(([m]) => m).sort((x, y) => x[0].index - y[0].index)[0];
  return primo ? primo[1](primo[0], mod) : /\battacco (a distanza|in mischia) con incantesimo/i.test(t) ? "attacco con incantesimo" : "";
}

const QUANDO = { "Azione": "azione", "Azione bonus": "bonus", "Reazione": "reazione" };
/** Tutto in una riga. quando: false dove si legge già dal titolo della sezione. */
export const inBreve = (i, { quando = true, ...x } = {}) => [quando ? QUANDO[comeSiLancia(i)] || comeSiLancia(i).toLowerCase() : "", dove(i).replace("speciale", ""), effetto(i, x)].filter(Boolean).join(", ");
