/* Che cos'è un oggetto, scritto o corretto a mano. Funzioni pure, provate da test/zaino-righe.test.js.
   Quello che si scrive sta in S.oggetti[nome in minuscolo] e vale più di ciò che sanno la campagna e l'app (regole/oggetti.js); togliendolo
   torna com'era. Lo stesso modulo serve alla scheda e al catalogo del master (js/oggettiCampagna.js), che gli passa una scheda finta. */
import { ELENCO } from "../classi/incantesimi.js";
import { conMano, manoDi } from "./aMano.js";
import { chiave } from "./armature.js";
import { conQuantita, quantita } from "./base.js";
import { comeSiLancia } from "./magia.js";
import { contiDi, daScrivere, definizione, difesaDi, nomeOggetto, usoDellOggetto } from "./oggetti.js";
import { aggiungiAlloZaino, rinominaOggetto } from "./zaino.js";

const pulito = (t, max) => String(t ?? "").replace(/[ \t]+/g, " ").trim().slice(0, max);
const intero = (x, min, max) => { const n = Math.round(+x); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min; };
const VUOTO = { tipo: "altro", fig: "", raro: "", sint: false, chi: "", t: "", su: false, base: 11, des: "si", bonus: 0, da: "", magic: 0, max: 0, riposo: "lungo", torna: "" };
const veste = tipo => tipo === "armatura" || tipo === "scudo";

/** Una definizione come la vuole il modulo. difesa: i numeri dell'armatura o dello scudo, quando non sono scritti nella definizione. */
export function valoriDi(d, nome, difesa = null) {
  const x = d || {}, dif = x.difesa || difesa || {}, scudo = x.tipo === "scudo";
  return { ...VUOTO, nome, tipo: x.tipo || "altro", fig: x.fig || "", raro: x.raro || "", sint: !!x.sint, chi: x.sint && x.sint !== "sì" ? x.sint : "", t: x.t || "", su: !!x.su,
    ...(veste(x.tipo) ? { base: +dif.base || (scudo ? 2 : 10), des: scudo ? "no" : dif.des || "no", bonus: +dif.bonus || 0 } : {}),
    da: (x.arma || {}).da || "", magic: +(x.arma || {}).magic || 0, max: (x.usi || {}).max || 0, riposo: x.usi ? x.usi.riposo ?? "lungo" : "lungo", torna: (x.usi || {}).torna || "",
    altri: (x.di || []).join(", "), nota: x.nota || "" };
}
export const valoriOggetto = (S, i) => { const t = S.inv[i], uso = usoDellOggetto(S, t); return { ...valoriDi(definizione(S, t), nomeOggetto(t), difesaDi(S, t)), ...(uso ? { max: uso.max } : {}) }; };

/** La definizione da ciò che c'è scritto nel modulo. d: quella di prima, per tenere anche ciò che il modulo non mostra (i bonus, gli
    incantesimi, i dadi in più di un'arma). Senza voci vuote: il database non le vuole. */
export function definito(v, d) {
  const { da, n, tipo, fig, raro, sint, t, su, difesa, arma, usi, di, nota: _, ...altro } = d || {}, max = intero(v.max, 0, 200), torna = pulito(v.torna, 12).toLowerCase().replace(/\s/g, "");
  /* gli altri nomi con cui lo si chiama, e la nota che legge solo il master: si scrivono nel suo catalogo */
  const nomi = v.altri == null || v.altri === (di || []).join(", ") ? di || [] : String(v.altri).split(",").map(x => pulito(x, 80)).filter(Boolean), nota = String(v.nota ?? "").trim().slice(0, 1200);
  return { ...altro, ...(nomi.length ? { di: nomi } : {}), ...(nota ? { nota } : {}), n: pulito(v.nome, 80), tipo: v.tipo, ...(v.fig ? { fig: v.fig } : {}), ...(v.raro ? { raro: v.raro } : {}), ...(v.sint ? { sint: pulito(v.chi, 80) || "sì" } : {}), ...(v.su && !veste(v.tipo) ? { su: true } : {}), t: String(v.t ?? "").trim().slice(0, 2000),
    ...(veste(v.tipo) ? { difesa: { ...(difesa || {}), ...(v.tipo === "scudo" ? { tipo: "scudo" } : {}), base: intero(v.base, 0, 30), ...(v.tipo === "armatura" ? { des: v.des || "no" } : {}), bonus: intero(v.bonus, 0, 10) } } : {}),
    ...(v.tipo === "arma" && (v.da || v.magic) ? { arma: { ...(arma && arma.da === v.da ? arma : {}), ...(v.da ? { da: v.da } : {}), magic: intero(v.magic, 0, 10) } } : {}),
    ...(max ? { usi: { ...(usi && usi.k ? { k: usi.k } : {}), ...(usi && usi.nome ? { nome: usi.nome } : {}), max, riposo: ["breve", "lungo", ""].includes(v.riposo) ? v.riposo : "lungo", ...(torna && v.riposo === "lungo" ? { torna } : {}) } } : {}) };
}
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* scrive una definizione sotto il nome che l'oggetto ha adesso. Quanti usi ha lo dice lei: la correzione fatta tra le risorse è già qui
   dentro, e lì non serve più. Gli usi spesi non superano quelli che ci sono */
function conDefinizione(S, i, d) {
  const k = chiave(S.inv[i]), N = { ...S, oggetti: { ...(S.oggetti || {}), [k]: d } }; if (!d.usi) return N;
  const [c] = contiDi(k, { usi: d.usi }), { max, ...resto } = manoDi(N, "ris", c) || {}; if ((N[c] || 0) > d.usi.max) N[c] = d.usi.max;
  return max == null ? N : conMano(N, "ris", c, Object.keys(resto).length ? resto : null);
}

/** La scheda con l'oggetto al posto i scritto come nel modulo. Se non è cambiato niente è la scheda di prima; se è cambiato solo il nome
    si cambia solo quello, con tutto ciò che gli è legato. */
export function scriviOggetto(S, i, v) {
  const prima = valoriOggetto(S, i), nome = pulito(v.nome, 80), { nome: x, ...era } = prima, { nome: y, ...ora } = { ...prima, ...v }, d = definizione(S, S.inv[i]);
  if (!nome) return S;
  const N = nome === prima.nome ? S : rinominaOggetto(S, i, nome);
  return uguali(era, ora) ? N : conDefinizione(N, i, definito({ ...prima, ...v, nome }, d));
}
/** Un oggetto nuovo scritto a mano, quanti se ne vuole: { S, i: il suo posto nello zaino }; null senza un nome. Se ce n'è già uno che si
    chiama così si aggiunge a quello, e la descrizione vale per tutti. d: l'oggetto da cui si è partiti, per tenere ciò che il modulo non mostra. */
export function nuovoOggetto(S, v, quanti = 1, d = null) {
  const q = quantita(pulito(v.nome, 80)); if (!q.nome) return null;
  const N = { ...S, ...aggiungiAlloZaino(S, conQuantita(nomeOggetto(q.nome), q.n > 1 ? q.n : intero(quanti, 1, 999))).campi }, i = N.inv.findIndex(t => chiave(t) === chiave(q.nome));
  return { S: conDefinizione(N, i, definito({ ...VUOTO, ...v, nome: nomeOggetto(N.inv[i]) }, d)), i };
}
/** Aggiunge (n null), cambia o toglie (voce null) un bonus ("eff") o un incantesimo ("inc") dell'oggetto al posto i. */
export function conPezzo(S, i, parte, n, voce) {
  const t = S.inv[i], base = daScrivere(S, t) || definito({ ...VUOTO, nome: nomeOggetto(t) }, null), v = (base[parte] || []).slice();
  if (n == null) v.push(voce); else if (voce) v[n] = voce; else v.splice(n, 1);
  const { [parte]: _, ...senza } = base;
  return conDefinizione(S, i, { ...senza, ...(v.length ? { [parte]: v } : {}) });
}
/** Torna a quello che sanno la campagna e l'app: si toglie ciò che si era scritto a mano. */
export function comEra(S, i) { const oggetti = { ...(S.oggetti || {}) }; delete oggetti[chiave(S.inv[i])]; return { ...S, oggetti }; }
/** Dice che l'oggetto al posto i è proprio quello (uno trovato nell'elenco), anche se si chiama in un altro modo. */
export const eQuesto = (S, i, trovato) => conDefinizione(S, i, { ...daScrivere({ oggetti: { [chiave(trovato.n)]: trovato } }, trovato.n), n: nomeOggetto(S.inv[i]) });

/* ---------- gli incantesimi che fa lanciare ----------
   Di uno del manuale si scrive solo quello che è diverso: il testo, il livello e il tempo li sa già l'app. */
const nellElenco = n => ELENCO.find(x => x.n.toLowerCase() === String(n || "").trim().toLowerCase()) || null;
const suoi = n => { const x = nellElenco(n); return x ? { liv: x.liv || 0, tempo: comeSiLancia(x), t: x.t || "", conc: !!x.conc } : null; };
/** I valori del modulo per un incantesimo di un oggetto. liv vuoto: è un potere, non un incantesimo. come: "libero" (quante volte si vuole), "volte" (usi suoi), "cariche" (quelle dell'oggetto). */
export const valoriInc = i => { const x = (!i.potere && suoi(i.n)) || { liv: 1, tempo: "Azione", t: "", conc: false };
  return { n: i.n, liv: i.potere ? "" : i.liv ?? x.liv, tempo: i.tempo || x.tempo, t: i.t || x.t, conc: i.conc ?? x.conc, come: i.max ? "volte" : i.costo ? "cariche" : "libero", costo: i.costo || 1, max: i.max || 1, riposo: i.riposo ?? "lungo",
    cd: i.cd ?? "", colpire: i.colpire ?? "", nota: i.nota || "" }; };
/** Come lo si scrive nella definizione. prima: com'era: finché è lo stesso incantesimo tiene ciò che il modulo non mostra. */
export function incDefinito(v, prima = null) {
  const potere = v.liv === "", x = potere ? null : suoi(v.n), n = x ? nellElenco(v.n).n : pulito(v.n, 60), stesso = !!prima && prima.n === n, t = String(v.t ?? "").trim().slice(0, 1200), nota = pulito(v.nota, 120);
  return { n, ...(potere ? { potere: true } : !x || +v.liv !== x.liv ? { liv: intero(v.liv, 0, 9) } : {}), ...((x ? v.tempo !== x.tempo : v.tempo !== "Azione") ? { tempo: v.tempo } : {}), ...(t && (!x || t !== x.t) ? { t } : {}), ...(!!v.conc !== !!(x && x.conc) ? { conc: !!v.conc } : {}),
    ...(v.come === "cariche" ? { costo: intero(v.costo, 1, 50) } : v.come === "volte" ? { max: intero(v.max, 1, 50), riposo: ["breve", "lungo", ""].includes(v.riposo) ? v.riposo : "lungo" } : {}),
    ...(v.cd === "" || v.cd == null ? {} : { cd: +v.cd }), ...(v.colpire === "" || v.colpire == null ? {} : { colpire: +v.colpire }), ...(nota ? { nota } : {}),
    ...(stesso && prima.k && v.come === "volte" ? { k: prima.k } : {}), ...(stesso && prima.att ? { att: prima.att } : {}) };
}
