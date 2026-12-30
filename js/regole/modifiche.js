/* Effetti in corso: bonus temporanei e valori messi a mano. Funzioni pure, provate da test/modifiche.test.js.
   I numeri veri della scheda (S.ca, S.scores, S.speed, S.res) non si toccano mai: gli effetti si applicano sopra,
   e tolto un effetto torna tutto com'era. Così un incantesimo, una pozione o un'armatura che non hai più
   si scrivono allo stesso modo.
     S.effetti = [{ id, nome, cosa, come, n, testo, dura }]
       cosa: "ca", "vel" (metri), "ini", "pf" (PF massimi), "pp" (Percezione passiva), "comp" (bonus di competenza), una caratteristica,
             "ts" (tutti i tiri salvezza) o uno solo ("ts:sag"), un'abilità ("ab:Furtività"), "colpire", "danni", "attacchi" (per azione),
             "critico" (da che numero), "cd" e "magia" (gli incantesimi), "res" (una resistenza in più, scritta in testo),
             "nores" (una resistenza che non hai più), "nota" (un promemoria: si legge e basta, non tocca i numeri),
             "prove" (tutte le prove di caratteristica: abilità, iniziativa, prove passive)
       come: "piu" (bonus o malus; con un tetto non lo porta oltre) · "fisso" (il numero diventa n; i bonus si sommano sopra; se sono due
             vale l'ultimo) · "almeno" (se è più basso sale fino a n; se è già più alto non cambia)
       dura: "sempre" (finché lo togli) · "riposo" (fino al riposo lungo) · "conc" (finché dura la concentrazione)
             · "oggetto" (finché porti l'oggetto scritto in oggetto: indossato o in sintonia, e ancora nello zaino)
   Gli oggetti che si portano danno i loro da soli (regole/oggetti.js), senza scriverli qui: valgono finché li si porta.
   La CA di partenza: quella scritta (S.ca) finché non si indossa niente dallo zaino; poi la calcola l'app (armature.js). */

import { caCalcolata, portati } from "./armature.js";
import { difesaDi, effettiOggetti } from "./oggetti.js";
import { AB as CAR, ABL as NOMI_CAR, SK } from "./abilita.js";

const gruppo = (nome, voci) => voci.map(v => ({ ...v, gruppo: nome }));
/** Le cose che un effetto può cambiare, nell'ordine in cui si scelgono, divise per gruppo.
    fisso: può avere un valore fisso (i numeri che sono uno solo; chi ne cambia tanti insieme no) · soloFisso: solo quello
    segno: il numero si scrive con il più o il meno · testo: si scrive a parole · unita, passo: come si conta. */
export const COSE = [
  ...gruppo("In evidenza", [{ id: "ca", nome: "CA", fisso: true }, { id: "vel", nome: "Velocità", fisso: true, passo: 1.5, unita: " m" },
    { id: "ini", nome: "Iniziativa", fisso: true, segno: true }, { id: "pf", nome: "PF massimi" }]),
  ...gruppo("Caratteristiche", CAR.map(id => ({ id, nome: NOMI_CAR[id], fisso: true }))),
  ...gruppo("Tiri salvezza", [{ id: "ts", nome: "Tiri salvezza" }, ...CAR.map(k => ({ id: "ts:" + k, nome: `Tiro salvezza su ${NOMI_CAR[k]}`, fisso: true, segno: true }))]),
  ...gruppo("Attacchi", [{ id: "colpire", nome: "Per colpire" }, { id: "danni", nome: "Danni" }, { id: "attacchi", nome: "Attacchi per azione", fisso: true },
    { id: "critico", nome: "Critico", fisso: true, soloFisso: true }]),
  ...gruppo("Incantesimi", [{ id: "cd", nome: "CD degli incantesimi", fisso: true }, { id: "magia", nome: "Per colpire con gli incantesimi", fisso: true, segno: true }]),
  ...gruppo("Abilità", [{ id: "prove", nome: "Tutte le prove" }, ...SK.map(([n]) => ({ id: "ab:" + n, nome: n, fisso: true, segno: true }))]),
  ...gruppo("Altro", [{ id: "pp", nome: "Percezione passiva", fisso: true }, { id: "comp", nome: "Bonus di competenza", fisso: true, segno: true },
    { id: "res", nome: "Resistenza in più", testo: true }, { id: "nores", nome: "Resistenza persa", testo: true }, { id: "nota", nome: "Promemoria", testo: true }]),
];
export const coseDi = id => COSE.find(c => c.id === id) || null;
export const TIPI_DANNO = ["Acido", "Contundente", "Forza", "Freddo", "Fulmine", "Fuoco", "Necrotico", "Perforante", "Psichico", "Radioso", "Tagliente", "Tuono", "Veleno"];

const num = n => String(Math.round(n * 10) / 10).replace(".", ",");
const metri = t => parseFloat(String(t || "9").replace(",", ".")) || 0;
const tondo = n => Math.round(n * 10) / 10;
const somma = p => tondo(p.reduce((t, x) => t + x[1], 0));
const uguale = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** Gli effetti che valgono adesso: quelli degli oggetti che si portano e quelli in corso.
    pezzi(cosa, normale): che cosa aggiungono a un numero che di suo vale `normale`, uno per effetto. Nell'ordine: il valore fisso, i bonus,
    «almeno» (solo quanto manca), e in cima la correzione a mano, che ha l'ultima parola.
    segni: le cose cambiate da qualcosa di passeggero (non da un oggetto, che c'è sempre). */
export function effettiSu(S, addosso = portati(S)) {
  const segni = {}, eff = [...effettiOggetti(S), ...(S.effetti || []).filter(e => e.dura !== "oggetto" || addosso.includes(e.oggetto))], nome = e => e.nome || descrivi(e);
  const pezzi = (cosa, normale = 0) => {
    const miei = eff.filter(e => e.cosa === cosa), fuori = [], fisso = miei.filter(e => e.come === "fisso").at(-1), ora = () => tondo(normale + somma(fuori));
    if (miei.some(e => !e.ogg)) segni[cosa] = true;
    if (fisso) fuori.push([nome(fisso), tondo((+fisso.n || 0) - normale)]);
    miei.filter(e => e.come !== "fisso" && e.come !== "almeno" && !e.mano).forEach(e => fuori.push([nome(e), e.tetto == null ? +e.n || 0 : Math.max(0, Math.min(+e.n || 0, e.tetto - ora()))]));
    const almeno = miei.filter(e => e.come === "almeno").sort((a, b) => b.n - a.n)[0]; if (almeno && +almeno.n > ora()) fuori.push([nome(almeno), tondo(almeno.n - ora())]);
    miei.filter(e => e.mano).forEach(e => fuori.push([nome(e), +e.n || 0]));
    return fuori.filter(([, n]) => n);
  };
  return { eff, segni, pezzi };
}
/* la difesa senza armatura: di classe e di razza, se sono due vale quella che dà di più */
function migliore(tutte, scores) {
  const m = k => Math.floor((scores[k] - 10) / 2), v = tutte.map(s => ({ nome: s.nome, base: s.base || 10, scudo: s.scudo !== false, des: s.des !== false, bonus: s.car ? m(s.car) : 0, di: NOMI_CAR[s.car] || "" }));
  const vale = s => s.base + s.bonus + (s.des ? m("des") : 0);
  return v.sort((a, b) => vale(b) - vale(a))[0] || null;
}
/** I numeri della scheda con gli effetti applicati. caClasse: il bonus alla CA che dà la classe.
    senza: la difesa senza armatura della classe, se ce l'ha: { nome, car: caratteristica che si somma, base (10), scudo: false se con lo scudo si perde, des: false se la Destrezza non conta }; un elenco se
    ne ha anche la razza.
    diClasse: le resistenze che dà la sottoclasse: si aggiungono da sole, senza scriverle sulla scheda.
    velInPiu: i metri che danno talenti e classi [[nome, metri]]. caInPiu: la CA in più di una sottoclasse, allo stesso modo.
    segni: le cose che in questo momento sono diverse dal normale.
    da: di che cosa è fatto ogni numero, [[nome, quanto]]: la somma è il numero.
    pezzi(cosa, normale): ciò che gli effetti in corso aggiungono a un numero, uno per effetto (un valore fisso conta per la differenza). */
export function conModifiche(S, caClasse = 0, senza = null, diClasse = [], velInPiu = [], caInPiu = []) {
  const addosso = portati(S), da = {}, { eff, segni, pezzi } = effettiSu(S, addosso);
  /* un numero dai suoi pezzi, più quelli degli effetti; resta scritto da dove viene */
  const conto = (cosa, parti) => { const p = parti.filter(([, n]) => n); da[cosa] = [...p, ...pezzi(cosa, somma(p))]; return somma(da[cosa]); };
  const applica = (cosa, normale) => normale + somma(pezzi(cosa, normale));
  const scores = Object.fromEntries(CAR.map(k => [k, applica(k, S.scores[k])]));
  const arm = Array.isArray(S.indossati)
    ? caCalcolata({ leggi: t => difesaDi(S, t), indossati: addosso.filter(k => S.indossati.includes(k)), des: Math.floor((scores.des - 10) / 2), stili: S.styles,
      senza: migliore([].concat(senza || []), scores) }) : null;
  const ca = conto("ca", [...(arm ? arm.voci : [["Scritta sulla scheda", S.ca]]), ["Difesa migliorata", caClasse], ...caInPiu]), metriVel = conto("vel", [["Velocità della scheda", metri(S.speed)], ...velInPiu]);
  const vel = `${num(Math.max(0, metriVel))} m`;
  if (metriVel < 0) da.vel.push(["Non scende sotto zero", -metriVel]);
  const bonus = { ts: applica("ts", 0), colpire: applica("colpire", 0), danni: applica("danni", 0), ini: applica("ini", 0) };
  let res = S.res || [];
  res = [...res, ...diClasse.filter(d => !res.some(r => uguale(r, d)))];
  eff.forEach(e => {
    if (e.cosa === "res" && e.testo && !res.some(r => uguale(r, e.testo))) res.push(e.testo);
    if (e.cosa === "nores" && e.testo) res = res.filter(r => !uguale(r, e.testo));
    if ((e.cosa === "res" || e.cosa === "nores") && !e.ogg) segni.res = true;
  });
  return { scores, ca, vel, res, bonus, segni, voci: arm ? arm.voci : null, da, pezzi };
}
/** Che cosa cambia i PF massimi, pezzo per pezzo: gli effetti in corso (Aiuto, un banchetto) e la Costituzione, quando non è quella
    scritta sulla scheda: un punto di modificatore vale un PF per livello. [[nome, quanto]] */
export function pezziPf(S) {
  const { pezzi } = effettiSu(S), scritta = (S.scores || {}).cos, mod = n => Math.floor((n - 10) / 2), cos = scritta == null ? 0 : tondo(scritta + somma(pezzi("cos", scritta)));
  const perCos = scritta == null ? 0 : (mod(cos) - mod(scritta)) * (S.level || 1);
  return [...(perCos ? [[`Costituzione ${cos}`, perCos]] : []), ...pezzi("pf")];
}
export const pfInPiu = S => somma(pezziPf(S));

/** Le parole di un effetto: "CA +2", "Forza 21", "Forza almeno 19", "Resiste: fuoco". */
export function descrivi(e) {
  if (e.cosa === "res") return `Resiste: ${String(e.testo || "").toLowerCase()}`;
  if (e.cosa === "nores") return `Non resiste più: ${String(e.testo || "").toLowerCase()}`;
  if (e.cosa === "nota") return String(e.testo || "").trim();
  const c = coseDi(e.cosa) || { nome: e.cosa }, n = +e.n || 0;
  if (e.cosa === "critico" && e.come === "fisso") return `Critico con ${n >= 20 ? "20" : `${n}–20`}`;
  if (e.come === "almeno") return `${c.nome} almeno ${num(n)}${c.unita || ""}`;
  return `${c.nome} ${e.come === "fisso" && !c.segno ? num(n) : (n < 0 ? "−" : "+") + num(Math.abs(n))}${c.unita || ""}`;
}

/** Un effetto nuovo in fondo all'elenco, con un nome-chiave suo; senza nome prende quello di ciò che fa. */
export function aggiungiEffetto(S, e) {
  const lista = S.effetti || [], prese = new Set(lista.map(x => x.id));
  let k = lista.length + 1; while (prese.has("e" + k)) k++;
  return [...lista, { ...e, id: "e" + k, nome: String(e.nome || "").trim() || descrivi(e) }];
}
export const togliEffetto = (S, id) => (S.effetti || []).filter(e => e.id !== id);
/** Corregge un effetto già scritto. Se il suo nome era quello di ciò che faceva (nessuno gliene aveva dato uno), segue il cambio. */
export const cambiaEffetto = (S, id, dati) => (S.effetti || []).map(e => {
  if (e.id !== id) return e;
  const N = { ...e, ...dati, id }, scritto = "nome" in dati ? String(dati.nome || "").trim() : e.nome === descrivi(e) ? "" : e.nome;
  return { ...N, nome: scritto || descrivi(N) };
});
/** La correzione a mano di un numero (mano: true): quanto si toglie o si aggiunge a quello che calcola l'app. Una sola per numero. */
export const correzione = (S, cosa) => (S.effetti || []).find(e => e.mano && e.cosa === cosa) || null;
/** L'elenco degli effetti con la correzione di quel numero messa o cambiata; a zero sparisce. */
export function correggi(S, cosa, n) {
  const senza = (S.effetti || []).filter(e => !(e.mano && e.cosa === cosa));
  return n ? aggiungiEffetto({ effetti: senza }, { nome: "Corretto a mano", cosa, come: "piu", n: tondo(n), dura: "sempre", mano: true }) : senza;
}
/** Riposo lungo: finiscono gli effetti "fino al riposo" e quelli legati alla concentrazione. */
export const dopoRiposoLungo = S => (S.effetti || []).filter(e => e.dura === "sempre" || e.dura === "oggetto");
/** Finita la concentrazione, finiscono gli effetti legati a lei. */
export const senzaConcentrazione = S => (S.effetti || []).filter(e => e.dura !== "conc");
