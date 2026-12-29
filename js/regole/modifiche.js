/* Effetti in corso: bonus temporanei e valori messi a mano. Funzioni pure, provate da test/modifiche.test.js.
   I numeri veri della scheda (S.ca, S.scores, S.speed, S.res) non si toccano mai: gli effetti si applicano sopra,
   e tolto un effetto torna tutto com'era. Così un incantesimo, una pozione o un'armatura che non hai più
   si scrivono allo stesso modo.
     S.effetti = [{ id, nome, cosa, come, n, testo, dura }]
       cosa: "ca", "vel" (metri), una caratteristica, "ts" (tiri salvezza), "colpire", "danni", "ini",
             "res" (una resistenza in più, scritta in testo), "nores" (una resistenza che non hai più)
       come: "piu" (bonus o malus) · "fisso" (il numero diventa n; i bonus si sommano sopra; se sono due vale l'ultimo)
       dura: "sempre" (finché lo togli) · "riposo" (fino al riposo lungo) · "conc" (finché dura la concentrazione)
             · "oggetto" (finché porti l'oggetto scritto in oggetto: indossato o in sintonia, e ancora nello zaino)
   La CA di partenza: quella scritta (S.ca) finché non si indossa niente dallo zaino; poi la calcola l'app (armature.js). */

import { caCalcolata, portati } from "./armature.js";

const CAR = ["for", "des", "cos", "int", "sag", "car"];
const NOMI_CAR = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };
/** Le cose che un effetto può cambiare, nell'ordine in cui si scelgono. fisso: può avere un valore fisso. */
export const COSE = [
  { id: "ca", nome: "CA", fisso: true },
  { id: "vel", nome: "Velocità", fisso: true, passo: 1.5, unita: " m" },
  ...CAR.map(id => ({ id, nome: NOMI_CAR[id], fisso: true })),
  { id: "ts", nome: "Tiri salvezza" }, { id: "colpire", nome: "Per colpire" }, { id: "danni", nome: "Danni" }, { id: "ini", nome: "Iniziativa" },
  { id: "res", nome: "Resistenza in più", testo: true }, { id: "nores", nome: "Resistenza persa", testo: true },
];
export const TIPI_DANNO = ["Acido", "Contundente", "Forza", "Freddo", "Fulmine", "Fuoco", "Necrotico", "Perforante", "Psichico", "Radioso", "Tagliente", "Tuono", "Veleno"];

const num = n => String(Math.round(n * 10) / 10).replace(".", ",");
const metri = t => parseFloat(String(t || "9").replace(",", ".")) || 0;
const uguale = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** I numeri della scheda con gli effetti applicati. caClasse: il bonus alla CA che dà la classe.
    senza: la difesa senza armatura della classe, se ce l'ha: { nome, car: caratteristica che si somma, base (10), scudo: false se con lo scudo si perde }.
    legate: le resistenze scritte sulla scheda che vengono da un oggetto [{ res, richiede }]: valgono solo finché lo si porta.
    diClasse: le resistenze che dà la sottoclasse: si aggiungono da sole, senza scriverle sulla scheda.
    segni: le cose che in questo momento sono diverse dal normale. */
export function conModifiche(S, caClasse = 0, senza = null, legate = [], diClasse = []) {
  const addosso = portati(S), segni = {};
  const eff = (S.effetti || []).filter(e => e.dura !== "oggetto" || addosso.includes(e.oggetto));
  const applica = (cosa, normale) => {
    const miei = eff.filter(e => e.cosa === cosa), fissi = miei.filter(e => e.come === "fisso");
    const v = (fissi.length ? fissi[fissi.length - 1].n : normale) + miei.filter(e => e.come !== "fisso").reduce((t, e) => t + (+e.n || 0), 0);
    if (miei.length) segni[cosa] = true;
    return v;
  };
  const scores = Object.fromEntries(CAR.map(k => [k, applica(k, S.scores[k])]));
  const arm = Array.isArray(S.indossati)
    ? caCalcolata({ indossati: addosso.filter(k => S.indossati.includes(k)), des: Math.floor((scores.des - 10) / 2), stili: S.styles,
      senza: senza && { nome: senza.nome, base: senza.base || 10, scudo: senza.scudo !== false, bonus: senza.car ? Math.floor((scores[senza.car] - 10) / 2) : 0, di: NOMI_CAR[senza.car] || "" } }) : null;
  const ca = applica("ca", (arm ? arm.ca : S.ca) + caClasse), vel = `${num(Math.max(0, applica("vel", metri(S.speed))))} m`;
  const bonus = { ts: applica("ts", 0), colpire: applica("colpire", 0), danni: applica("danni", 0), ini: applica("ini", 0) };
  let res = (S.res || []).filter(r => legate.every(l => !uguale(l.res, r) || addosso.some(k => l.richiede.test(k))));
  res = [...res, ...diClasse.filter(d => !res.some(r => uguale(r, d)))];
  eff.forEach(e => {
    if (e.cosa === "res" && e.testo && !res.some(r => uguale(r, e.testo))) res.push(e.testo);
    if (e.cosa === "nores" && e.testo) res = res.filter(r => !uguale(r, e.testo));
    if (e.cosa === "res" || e.cosa === "nores") segni.res = true;
  });
  return { scores, ca, vel, res, bonus, segni, voci: arm ? arm.voci : null };
}

/** Le parole di un effetto: "CA +2", "Forza 21", "Resiste: fuoco". */
export function descrivi(e) {
  if (e.cosa === "res") return `Resiste: ${String(e.testo || "").toLowerCase()}`;
  if (e.cosa === "nores") return `Non resiste più: ${String(e.testo || "").toLowerCase()}`;
  const c = COSE.find(x => x.id === e.cosa) || { nome: e.cosa }, n = +e.n || 0;
  return `${c.nome} ${e.come === "fisso" ? num(n) : (n < 0 ? "−" : "+") + num(Math.abs(n))}${c.unita || ""}`;
}

/** Un effetto nuovo in fondo all'elenco, con un nome-chiave suo; senza nome prende quello di ciò che fa. */
export function aggiungiEffetto(S, e) {
  const lista = S.effetti || [], prese = new Set(lista.map(x => x.id));
  let k = lista.length + 1; while (prese.has("e" + k)) k++;
  return [...lista, { ...e, id: "e" + k, nome: String(e.nome || "").trim() || descrivi(e) }];
}
export const togliEffetto = (S, id) => (S.effetti || []).filter(e => e.id !== id);
/** Riposo lungo: finiscono gli effetti "fino al riposo" e quelli legati alla concentrazione. */
export const dopoRiposoLungo = S => (S.effetti || []).filter(e => e.dura === "sempre" || e.dura === "oggetto");
/** Finita la concentrazione, finiscono gli effetti legati a lei. */
export const senzaConcentrazione = S => (S.effetti || []).filter(e => e.dura !== "conc");
