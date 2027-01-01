/* Gli oggetti dello zaino: che cosa sono, quando contano, che cosa danno. Funzioni pure, provate da test/oggetti.test.js.
   Nello zaino un oggetto resta il testo che c'è scritto ("Torce ×10"). Che cos'è lo si cerca dal nome, in quest'ordine:
     1. S.oggetti[chiave]   scritto o corretto a mano su quella scheda      da: "mano"
     2. la campagna         gli oggetti che il master ha fatto conoscere    da: "campagna"   (li passa conosci())
     3. il dizionario       quello che l'app sa da sola (js/oggetti/)       da: "app"
   Una definizione: { n, di, tipo, raro, sint, su, t, eff, usi, inc, arma, difesa, bevi, costo } — le voci sono spiegate in js/oggetti/magici.js.
   Conta solo ciò che si porta davvero: chi richiede la sintonia con la sintonia, ciò che si indossa se è addosso (S.addosso, o
   S.indossati per armature e scudi), il resto appena è nello zaino. */
import { ELENCO } from "../classi/incantesimi.js";
import { comeDifende } from "../oggetti/armature.js";
import { ELENCO_OGGETTI } from "../oggetti/elenco.js";
import { arma } from "./armi.js";
import { chiave, riconosci } from "./armature.js";
import { conQuantita, quantita } from "./base.js";
import { aggiungiEffetto } from "./modifiche.js";
import { cura } from "./pf.js";
import { neRestaAncora } from "./testo.js";

export const CATEGORIE = { arma: "Arma", armatura: "Armatura", scudo: "Scudo", munizioni: "Munizioni", dotazione: "Equipaggiamento da avventura", strumento: "Strumento", focus: "Focus per incantesimi",
  pozione: "Pozione", pergamena: "Pergamena", anello: "Anello", bacchetta: "Bacchetta", bastone: "Bastone", verga: "Verga", meraviglioso: "Oggetto meraviglioso", tesoro: "Tesoro", altro: "Oggetto" };
export const RARITA = ["comune", "non comune", "raro", "molto raro", "leggendario", "artefatto"];

/* ---------- riconoscere un nome ----------
   «Coppe nere», «Coppa nera» e «la coppa nera» sono la stessa cosa: si confrontano le radici delle parole che contano. */
const semplice = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const VUOTE = new Set("di del dello della dei degli delle dal dallo dalla dai dagli dalle da a ad al allo alla ai agli alle con per il lo la i gli le l d dell all dall un uno una nel e of the".split(" "));
const radice = p => p.replace(/[aeiou]+$/, "").replace(/h$/, "") || p;
/** Il nome ridotto all'osso: senza accenti, articoli, singolari e plurali. Due nomi con le stesse radici sono lo stesso oggetto. */
export const radici = t => semplice(t).replace(/[^a-z0-9+]+/g, " ").trim().split(" ").filter(p => p && !VUOTE.has(p)).map(radice).join(" ");
const maiuscola = t => t.charAt(0).toUpperCase() + t.slice(1);
const MISURA = /^\d+([.,]\d+)?\s*(metri|m|cm|kg|g|litri|l|piedi|libbre)\s+(di\s+)?/i, PIU = /\+\s*([1-9])(?!\d)/;

const indicizza = lista => { const m = new Map(); lista.forEach(o => [o.n, ...(o.di || [])].forEach(n => { const k = radici(n); if (k && !m.has(k)) m.set(k, o); }));
  /* un'arma, un'armatura o una pozione si riconoscono anche con altre parole in coda («Ascia d'argento»); prima i nomi più lunghi */
  const inizi = [...m].filter(([, o]) => ["arma", "armatura", "scudo", "munizioni", "pozione"].includes(o.tipo)).sort((a, b) => b[0].length - a[0].length);
  return { m, inizi }; };
let app = null, incPerRadice = null, campagna = indicizza([]), noti = [], memoria = new Map();
const dizionario = () => app || (app = indicizza(ELENCO_OGGETTI));

/** Gli oggetti della campagna che il gruppo conosce: { chiave: definizione }. Li passa l'app quando arrivano, e di nuovo cambiando campagna. */
export function conosci(elenco) { noti = Object.values(elenco || {}).filter(o => o && o.n); campagna = indicizza(noti); memoria = new Map(); }
export const dellaCampagna = () => noti;

const parte = (k, indice) => (indice.inizi.find(([r]) => k === r || k.startsWith(r + " ")) || [])[1];
/* «+1», «d'argento»: la cosa di base con ciò che cambia */
function variante(base, nome, n) {
  const magica = n && !base.raro, o = { ...base, n: maiuscola(nome) }, note = [];
  if (n) {
    if (magica) o.raro = (base.tipo === "armatura" ? ["raro", "molto raro", "leggendario"] : ["non comune", "raro", "molto raro"])[Math.min(n, 3) - 1];
    if (base.arma) { o.arma = { ...base.arma, magic: n }; note.push(`+${n} a colpire e ai danni.`); }
    if (base.tipo === "munizioni") note.push(`+${n} a colpire e ai danni. Dopo aver colpito non è più magica.`);
    if (base.difesa) o.difesa = { ...base.difesa, bonus: n };
    else if (magica && (base.tipo === "armatura" || base.tipo === "scudo")) o.t = comeDifende(riconosci(nome) || { ...riconosci(base.n), bonus: n });
  }
  const arma = base.tipo === "arma" || base.tipo === "munizioni";
  if (/argent/i.test(nome) && arma) note.push("È d'argento: ferisce per intero anche certe creature che resistono alle armi comuni.");
  if (/adamant/i.test(nome)) note.push(arma ? "È di adamantio: contro gli oggetti ogni colpo è critico." : "È di adamantio: un critico contro di te conta come un colpo normale.");
  if (/mithr[ai]l/i.test(nome) && base.tipo === "armatura") note.push("È di mithral: non chiede Forza e non dà svantaggio a Furtività.");
  return { ...o, t: [o.t, ...note].join(" ") };
}
/* una pergamena con sopra un incantesimo che l'app conosce: i suoi numeri dipendono dal livello */
const SCRITTI = [["comune", 13, 5], ["comune", 13, 5], ["non comune", 13, 5], ["non comune", 15, 7], ["raro", 15, 7], ["raro", 17, 9], ["molto raro", 17, 9], ["molto raro", 18, 10], ["molto raro", 18, 10], ["leggendario", 19, 11]];
function pergamena(nome) {
  const m = nome.match(/^pergamen[ae]\s*(magic[ah]e?)?\s*(di|del|della|dello|dell'|con|:|-)?\s*(.+)$/i); if (!m) return null;
  if (!incPerRadice) { incPerRadice = new Map(); ELENCO.forEach(i => { const k = radici(i.n); if (!incPerRadice.has(k)) incPerRadice.set(k, i); }); }
  const i = incPerRadice.get(radici(m[3])); if (!i) return null;
  const [raro, cd, colpire] = SCRITTI[i.liv || 0];
  return { n: `Pergamena di ${i.n}`, tipo: "pergamena", raro, bevi: {}, inciso: i.n,
    t: `Sopra c'è scritto ${i.n}, ${i.liv ? `incantesimo di ${i.liv}° livello` : "un trucchetto"}. Se è nell'elenco della tua classe lo lanci leggendolo, senza spendere slot: CD ${cd}, +${colpire} per colpire. Se è di un livello che ancora non sai lanciare serve prima una prova con la tua caratteristica da incantatore, CD ${10 + (i.liv || 0)}. Poi la scritta svanisce.` };
}
/* solo: un elenco solo in cui guardare (il catalogo del master), invece della campagna e di ciò che l'app sa da sola */
function cerca(t, solo = null) {
  const nome = quantita(t).nome.replace(MISURA, "").trim(); if (!nome) return null;
  /* con e senza ciò che sta tra parentesi: «Pozione di guarigione (superiore)», «Corda (15 m)»; un «(+1)» resta comunque */
  const n = +(nome.match(PIU) || [])[1] || 0, senza = nome.replace(/\([^)]*\)/g, " "), forme = [...new Set([nome.replace(/[()]/g, " "), n && !PIU.test(senza) ? `${senza} +${n}` : senza].map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean))];
  const elenchi = solo ? [[solo, ""]] : [[campagna, "campagna"], [dizionario(), "app"]];
  for (const [indice, da] of elenchi) for (const f of forme) { const o = indice.m.get(radici(f)); if (o) return { ...o, da }; }
  const pg = !solo && pergamena(nome); if (pg) return { ...pg, da: "app" };
  for (const [indice, da] of elenchi) for (const f of forme) {
    const k = radici(f.replace(PIU, " ")), o = indice.m.get(k) || parte(k, indice);
    if (o && (o.tipo !== "pozione" || !n)) return { ...(o.tipo === "pozione" ? o : variante(o, nome, n)), da };
  }
  if (solo) return null;
  /* un'armatura si riconosce anche se il nome comincia con altro («La vecchia cotta di maglia») */
  const r = riconosci(nome), o = r && dizionario().m.get(radici(r.nome));
  return o ? { ...variante(o, nome, n), da: "app" } : null;
}
/** Chi riconosce un nome in un elenco solo, con le stesse regole: cercatore(elenco)(testo) → la voce, o null. */
export const cercatore = elenco => { const indice = indicizza(elenco); return t => cerca(String(t || ""), indice); };

/** Che cos'è un oggetto dello zaino, dal testo che c'è scritto. da: "mano", "campagna" o "app"; null se nessuno lo conosce. */
export function definizione(S, t) {
  const k = chiave(t), mia = ((S || {}).oggetti || {})[k]; if (mia) return { ...mia, da: "mano" };
  if (!memoria.has(k)) memoria.set(k, cerca(String(t || "")));
  return memoria.get(k);
}
/** Quanto è raro, d'accordo con la parola che dice che cos'è: «Anello · raro», «Pozione · rara», «Munizioni · rare». */
export const rarita = d => !d || !d.raro ? "" : d.tipo === "munizioni" ? d.raro.replace(/comune$/, "comuni").replace(/(rar|leggendari)o$/, "$1e")
  : ["arma", "armatura", "pozione", "pergamena", "bacchetta", "verga"].includes(d.tipo) ? d.raro.replace(/(rar|leggendari)o$/, "$1a") : d.raro;
/** La riga sotto il nome: «Anello · raro · richiede sintonia». */
export const sottoOggetto = d => !d ? "" : [CATEGORIE[d.tipo] || CATEGORIE.altro, rarita(d), d.sint && (d.sint === "sì" ? "richiede sintonia" : `richiede sintonia (${d.sint.replace(/^sì, /, "")})`)].filter(Boolean).join(" · ");
/** Chi può mettersi in sintonia («un druido») o come si fa («sì, di notte e all'aperto»), in una frase. */
export const sintoniaDi = d => !d || !d.sint || d.sint === "sì" ? "" : /^sì, /.test(d.sint) ? `Si mette in sintonia ${d.sint.slice(4)}.` : `Può metterlo in sintonia solo ${d.sint}.`;
/** Il nome con cui sta nello zaino, senza quantità e con la maiuscola. */
export const nomeOggetto = t => maiuscola(quantita(t).nome);

/** Cerca tra gli oggetti della campagna e quelli dell'app: per nome o altro nome, anche solo un pezzo. Senza una parola li dà tutti. */
export function cercaOggetti(parola, elenco = null) {
  const tutti = elenco || [...noti.map(o => ({ ...o, da: "campagna" })), ...ELENCO_OGGETTI.map(o => ({ ...o, da: "app" }))];
  const p = semplice(parola).replace(/[^a-z0-9+]+/g, " ").trim(); if (!p) return tutti;
  const pezzi = p.split(" "), nomi = o => [o.n, ...(o.di || [])].map(n => semplice(n)), voto = o => { const [n, ...altri] = nomi(o);
    return n.startsWith(p) ? 0 : pezzi.every(x => n.includes(x)) ? 1 : altri.some(a => pezzi.every(x => a.includes(x))) ? 2 : 9; };
  return tutti.map((o, i) => [o, voto(o), o.da === "campagna" ? 0 : 1, i]).filter(x => x[1] < 9).sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[3] - b[3]).map(x => x[0]);
}

/* ---------- l'elenco da sfogliare ----------
   Diviso in reparti, e dentro ogni reparto in gruppi: chi cerca «una spada» o «qualcosa per arrampicarsi» sa dove guardare. */
const MERAVIGLIE = { "comune": "Oggetti meravigliosi: comuni", "non comune": "Oggetti meravigliosi: non comuni", "raro": "Oggetti meravigliosi: rari", "molto raro": "Oggetti meravigliosi: molto rari", "leggendario": "Oggetti meravigliosi: leggendari" }, ALTRI = "Altri oggetti meravigliosi";
const REPARTI = [["avventura", "Avventura", ["Equipaggiamento", "Dotazioni pronte", "Strumenti", "Focus per incantesimi", "Munizioni"]], ["armi", "Armi", ["Semplici", "Semplici, a distanza", "Da guerra", "Da guerra, a distanza"]],
  ["armature", "Armature", ["Leggere", "Medie", "Pesanti", "Scudi"]], ["pozioni", "Pozioni", ["Di guarigione", "Altre pozioni", "Pergamene"]], ["magici", "Magici", ["Armi", "Armature e scudi", "Anelli", "Bacchette", "Bastoni e verghe", ...Object.values(MERAVIGLIE), ALTRI, "Artefatti"]]];
const MAGICI = { arma: "Armi", munizioni: "Armi", armatura: "Armature e scudi", scudo: "Armature e scudi", anello: "Anelli", bacchetta: "Bacchette", bastone: "Bastoni e verghe", verga: "Bastoni e verghe" };
const PESO = { si: "Leggere", max2: "Medie", no: "Pesanti" }, SOLO_MAGICI = ["meraviglioso", "anello", "bacchetta", "bastone", "verga"];
function posto(o) {
  if (o.tipo === "pergamena") return ["pozioni", "Pergamene"];
  if (o.tipo === "pozione") return ["pozioni", (o.bevi || {}).cura ? "Di guarigione" : "Altre pozioni"];
  const a = o.tipo === "arma" ? arma(o.n) : null;
  if (o.raro || o.sint || SOLO_MAGICI.includes(o.tipo) || (o.tipo === "arma" && !a)) return ["magici", o.raro === "artefatto" ? "Artefatti" : MAGICI[o.tipo] || MERAVIGLIE[o.raro] || ALTRI];
  if (a) return ["armi", `${a.cat === "semplice" ? "Semplici" : "Da guerra"}${a.dist ? ", a distanza" : ""}`];
  if (o.tipo === "scudo") return ["armature", "Scudi"];
  if (o.tipo === "armatura") return ["armature", PESO[(riconosci(o.n) || {}).des] || "Pesanti"];
  return ["avventura", { focus: "Focus per incantesimi", munizioni: "Munizioni", strumento: "Strumenti" }[o.tipo] || (o.dentro ? "Dotazioni pronte" : "Equipaggiamento")];
}
/** Tutto quello che si può mettere nello zaino, in ordine: [{ id, nome, gruppi: [{ nome, lista }] }]. Se la campagna ha oggetti suoi, vengono per primi. */
export function reparti() {
  const messi = new Map();
  ELENCO_OGGETTI.forEach(o => { const k = posto(o).join("|"); messi.set(k, [...(messi.get(k) || []), { ...o, da: "app" }]); });
  const ordine = v => v.sort((a, b) => a.n.localeCompare(b.n, "it"));
  return [...(noti.length ? [{ id: "campagna", nome: "Della campagna", gruppi: [{ nome: "Quelli che il gruppo conosce", lista: ordine(noti.map(o => ({ ...o, da: "campagna" }))) }] }] : []),
    ...REPARTI.map(([id, nome, gruppi]) => ({ id, nome, gruppi: gruppi.map(g => ({ nome: g, lista: ordine(messi.get(`${id}|${g}`) || []) })).filter(g => g.lista.length) }))];
}

/* ---------- quando conta ---------- */
const siVeste = d => !!d.difesa || d.tipo === "armatura" || d.tipo === "scudo";
const nelloZaino = (S, k) => (S.inv || []).some(t => chiave(t) === k);
/* chi ha la CA scritta a mano (S.indossati non c'è) non ha detto che armatura porta: vale la sua parola */
function manca(S, k, d) {
  if (d.sint && !(S.attuned || []).some(t => chiave(t) === k)) return "sintonia";
  if (siVeste(d)) return Array.isArray(S.indossati) && !S.indossati.includes(k) ? "addosso" : "";
  return d.su && !(S.addosso || []).includes(k) ? "addosso" : "";
}
/** Che cosa gli manca per contare: "sintonia", "addosso" o niente (""). */
export const serve = (S, t) => { const d = definizione(S, t); return d ? manca(S, chiave(t), d) : ""; };
/** Vero se è una cosa che si indossa (armature, scudi e ciò che conta solo addosso). */
export const siIndossa = d => !!d && (siVeste(d) || !!d.su);
/** Gli oggetti che adesso contano: [{ k: chiave, t: testo nello zaino, d: definizione }]. */
export function inUso(S) {
  const visti = new Set();
  return (S.inv || []).flatMap(t => { const k = chiave(t); if (visti.has(k)) return []; visti.add(k); const d = definizione(S, t); return d && !manca(S, k, d) ? [{ k, t, d }] : []; });
}

/* ---------- che cosa danno ---------- */
/** Gli effetti degli oggetti in uso, scritti come quelli in corso (modifiche.js) e con il nome dell'oggetto. */
export const effettiOggetti = S => inUso(S).flatMap(({ k, t, d }) => (d.eff || []).filter(e => e.se !== "senza armatura" || !Array.isArray(S.indossati) || !S.indossati.some(x => nelloZaino(S, x) && difesaDi(S, x)))
  .map((e, i) => ({ ...e, id: `og:${k}:${i}`, nome: nomeOggetto(t), ogg: k })));

/** I numeri di un'armatura o di uno scudo: quelli scritti per lui, se no quelli del nome. null se non è né l'una né l'altro. */
export function difesaDi(S, t) {
  const d = definizione(S, t); if (!d) return riconosci(t);
  if (d.difesa) { const x = d.difesa; return { tipo: x.tipo || (d.tipo === "scudo" ? "scudo" : "armatura"), nome: x.nome || nomeOggetto(t), base: +x.base || 0, des: x.des || "no", bonus: +x.bonus || 0, ...(x.veste ? { veste: true } : {}) }; }
  return d.tipo === "armatura" || d.tipo === "scudo" ? riconosci(t) || riconosci(d.n) : null;
}
/** La definizione pronta da scrivere sulla scheda: senza da dove viene, e con i numeri di un'armatura o di uno scudo detti per esteso, perché
    finora poteva averli letti dal nome. null se non si sa che cos'è. */
export function daScrivere(S, t) {
  const d = definizione(S, t); if (!d) return null;
  const { da, di, ...senza } = d, tutto = da === "mano" && di ? { di, ...senza } : senza, suo = d.usi ? { ...tutto, usi: { ...d.usi, max: quanteUsi(S, chiaveUsi(chiave(t), d), d) } } : tutto, x = !d.difesa && difesaDi(S, t), scudo = x && x.tipo === "scudo";
  return x ? { ...suo, difesa: { ...(scudo ? { tipo: "scudo" } : {}), base: x.base, ...(scudo ? {} : { des: x.des }), bonus: x.bonus } } : suo;
}
/** Di quale arma si tratta e con che bonus: { da: "Spada lunga", magic: 1, … }; null se non è un'arma dell'elenco. */
export const armaDi = (S, t) => (definizione(S, t) || {}).arma || null;
/* «Arco lungo · freccia +1», «Spada lunga (a due mani)»: la stessa arma, con qualcosa scritto in coda */
const CODA = /^\s*([·(,:–—-]|con )/;
/** Gli attacchi della scheda che si fanno con quell'oggetto: quelli con il suo nome, anche con qualcosa in coda; se non ce ne sono, quelli con lo
    stesso nome scritto un po' diverso. */
export function armiDi(S, t) {
  const k = chiave(t), armi = S.weapons || [], v = armi.filter(w => { const n = chiave(w.n); return n === k || (n.startsWith(k) && CODA.test(n.slice(k.length))); });
  if (v.length) return v; const r = radici(nomeOggetto(t)); return r ? armi.filter(w => radici(w.n) === r) : [];
}
/** Vero se un attacco con quel nome si fa con una cosa che si tiene in mano: non un pugno, un morso, un incantesimo o un nome che l'app non conosce. */
export function eOggetto(S, nome) {
  const d = definizione(S, nome); if (!d || d.tipo !== "arma" || !d.arma) return false;
  const r = radici(nome); return d.da === "mano" || !ELENCO.some(i => radici(i.n) === r);
}

/* gli usi si tengono sulla scheda come ogni altra risorsa: S[k] conta quelli spesi */
const lineare = t => semplice(t).replace(/[^a-z0-9+]+/g, "-").replace(/^-|-$/g, "");
const chiaveUsi = (k, d) => (d.usi && d.usi.k) || "og_" + lineare(k), chiaveInc = (k, i) => i.k || `og_${lineare(k)}_${lineare(i.n)}`;
/* quante cariche ha: quelle dell'oggetto, o quelle corrette a mano tra le risorse */
const quanteUsi = (S, c, d) => ((((S.mano || {}).ris || {})[c] || {}).max) ?? d.usi.max;
/** Le chiavi con cui la scheda tiene il conto degli usi di un oggetto (servono quando cambia nome). */
export const contiDi = (k, d) => !d ? [] : [...(d.usi ? [chiaveUsi(k, d)] : []), ...(d.inc || []).filter(i => i.max).map(i => chiaveInc(k, i))];
/* un incantesimo dato da un oggetto: il testo dell'elenco, con i numeri e gli usi suoi. Se costa cariche le prende da quelle dell'oggetto */
function voceInc(S, i, k, t, d) {
  const noto = i.potere ? { t: "" } : ELENCO.find(x => x.n === i.n) || { liv: 1, t: "" }, conto = i.max ? { k: chiaveInc(k, i), max: i.max, riposo: i.riposo ?? "lungo" }
    : i.costo && d.usi ? { k: chiaveUsi(k, d), max: quanteUsi(S, chiaveUsi(k, d), d), riposo: d.usi.riposo, ...(i.costo > 1 ? { costo: i.costo } : {}), cariche: true } : {};
  return { n: i.n, liv: i.liv ?? noto.liv ?? 0, ...(i.potere ? { potere: true } : {}), t: i.t || noto.t || "", ...((i.conc ?? noto.conc) ? { conc: true } : {}), ...(i.tempo || noto.tempo ? { tempo: i.tempo || noto.tempo } : {}), extra: true, ogg: k, di: nomeOggetto(t),
    ...conto, ...(i.cd != null ? { cd: i.cd } : {}), ...(i.colpire != null ? { colpire: i.colpire } : {}), ...(i.nota ? { nota: i.nota } : {}), ...(i.att ? { att: i.att } : {}) };
}
/** Gli incantesimi che gli oggetti in uso fanno lanciare, scritti come quelli fuori dalle classi (magieScelte.js). */
export const incantesimiOggetti = S => inUso(S).flatMap(({ k, t, d }) => (d.inc || []).map(i => voceInc(S, i, k, t, d)));
/** Gli stessi, ma di un oggetto solo e anche se adesso non conta: per dire nella sua pagina che cosa farebbe. */
export const incantesimiDellOggetto = (S, t) => { const d = definizione(S, t), k = chiave(t); return ((d || {}).inc || []).map(i => voceInc(S, i, k, t, d)); };
/** Gli stessi, raccolti sotto l'oggetto che li dà: [{ k: la sua chiave, nome, posto: dov'è nello zaino, uso: le sue cariche, se è con quelle che li lancia, lista }]. */
export function perOggetto(S) {
  const gruppi = new Map(); incantesimiOggetti(S).forEach(i => gruppi.set(i.ogg, [...(gruppi.get(i.ogg) || []), i]));
  return [...gruppi].map(([k, lista]) => { const posto = S.inv.findIndex(t => chiave(t) === k); return { k, nome: lista[0].di, posto, uso: lista.some(i => i.cariche) ? usoDellOggetto(S, S.inv[posto]) : null, lista }; });
}
/** Lanciarne uno che spende le cariche del suo oggetto, o uno dei suoi usi: { campi, restano }; { perche } se non bastano. */
export function spendiCariche(S, i) {
  const spese = S[i.k] || 0, restano = Math.max(0, i.max - spese), costo = i.costo || 1;
  if (restano >= costo) return { campi: { [i.k]: spese + costo }, restano: restano - costo };
  return { perche: restano ? `Servono ${costo} cariche, ${neRestaAncora(restano)}` : `Cariche finite${i.riposo === "lungo" ? ": tornano all'alba" : i.riposo === "breve" ? ": tornano con un riposo breve" : ""}` };
}
const volte = (n, dopo) => `${n === 1 ? "una volta" : `${n} volte`} ${dopo}`;
/** Quanto costa lanciarlo: «a volontà», «3 cariche», «una volta al giorno». */
export const quantoCosta = i => i.cariche ? (i.costo || 1) === 1 ? "1 carica" : `${i.costo} cariche` : !i.max ? "a volontà" : volte(i.max, i.riposo === "breve" ? "per riposo" : i.riposo === "" ? "in tutto" : "al giorno");
/** Gli oggetti magici in uso che si adoperano da soli, senza lanciare un incantesimo: [{ nome, testo, uso }]. Il momento in cui servono
    si legge dal testo (possibilita.js). */
export const attiviOggetti = S => inUso(S).filter(({ d }) => aCariche(d) && !(d.inc || []).length && !d.bevi)
  .map(({ k, t, d }) => { const c = d.usi && chiaveUsi(k, d), max = d.usi && quanteUsi(S, c, d);
    return { nome: nomeOggetto(t), testo: d.t || "", uso: d.usi ? { k: c, max, restano: Math.max(0, max - (S[c] || 0)), ...(max > 1 ? { cariche: true } : {}) } : null }; });

/** Le cariche e gli usi degli oggetti in uso: [{ k, nome, testo, max, riposo, ogg }]. comune: roba non magica (la borsa da guaritore). */
export const risorseOggetti = S => inUso(S).filter(({ d }) => d.usi).map(({ k, t, d }) => ({ k: chiaveUsi(k, d), nome: d.usi.nome || nomeOggetto(t), testo: cheSiFa(d), max: d.usi.max, riposo: d.usi.riposo, ogg: k, ...(d.usi.torna ? { torna: d.usi.torna } : {}), ...(aCariche(d) ? {} : { comune: true }) }));
/* che cosa ci si fa, in poche parole: gli incantesimi che fa lanciare, o la frase della descrizione che parla delle cariche o di un'azione */
function cheSiFa(d) {
  const nomi = (d.inc || []).map(i => i.n); if (nomi.length) return nomi.length > 4 ? `${nomi.slice(0, 3).join(", ")} e altri ${nomi.length - 3}` : nomi.join(", ");
  const frasi = String(d.t || "").match(/[^.]+/g) || [], f = (frasi.find(x => /caric|una volta al giorno|azione\b/i.test(x)) || frasi[0] || "").trim();
  return f.length <= 120 ? f : `${f.slice(0, 120).replace(/\s+\S*$/, "").replace(/[,:;]+$/, "")}…`;
}
/** Un oggetto magico, o descritto a mano, ha cariche; la roba comune (la borsa da guaritore) ha usi. */
export const aCariche = d => !!d.raro || d.da !== "app";
/** Quando tornano gli usi di un oggetto, o le sue cariche, in una frase. */
export function tornaUsi(u, cariche = false) {
  const tutti = cariche ? "tutte" : "tutti";
  if (u.torna) return `All'alba ne ${String(u.torna).trim() === "1" ? "torna" : "tornano"} ${String(u.torna).replace(/\s/g, "").replace("+", " + ")}`;
  if (u.riposo === "lungo") return u.max > 1 ? `Tornano ${tutti} all'alba` : "Torna ogni giorno all'alba";
  return u.riposo === "breve" ? `${u.max > 1 ? `Tornano ${tutti}` : "Torna"} con un riposo breve` : `Finit${cariche ? "e le cariche" : "i gli usi"}, l'oggetto è consumato`;
}

/** Gli usi di un oggetto dello zaino, anche se adesso non conta: { k, max, restano }; null se non ne ha. */
export function usoDellOggetto(S, t) { const d = definizione(S, t); if (!d || !d.usi) return null; const c = chiaveUsi(chiave(t), d), max = quanteUsi(S, c, d); return { k: c, max, restano: Math.max(0, max - (S[c] || 0)) }; }

const FORMULA = /^(\d+)d(\d+)(?:\+(\d+))?$/;
/** Un tiro scritto a parole: "1d6+4" → { n: 1, f: 6, piu: 4 }; un numero solo è quel numero: "2" → { n: 0, f: 1, piu: 2 }. */
export const formula = t => { const s = String(t || "").replace(/\s/g, ""), m = s.match(FORMULA); return m ? { n: +m[1], f: +m[2], piu: +m[3] || 0 } : /^\d+$/.test(s) && +s ? { n: 0, f: 1, piu: +s } : null; };
const tiraDadi = ({ n, f, piu }) => { let t = piu; for (let i = 0; i < n; i++) t += 1 + Math.floor(Math.random() * f); return t; };
/** Dopo un riposo: che cosa si ricarica. Vale per tutti gli oggetti, anche tolti di dosso o messi da parte: all'alba non conta chi li porta.
    Dove ne tornano un tot tira i dadi e lo dice. { campi: ciò che cambia nella scheda, detti: [frasi] } */
export function ricarica(S, riposo, tira = tiraDadi) {
  const campi = {}, detti = [], visti = new Set(), si = r => r === "breve" || (r === "lungo" && riposo === "lungo");
  for (const t of [...(S.inv || []), ...(S.daParte || []).map(p => p.t)]) {
    const k = chiave(t); if (visti.has(k)) continue; visti.add(k);
    const d = definizione(S, t); if (!d) continue;
    if (d.usi && si(d.usi.riposo)) {
      const c = chiaveUsi(k, d), spesi = S[c] || 0, f = formula(d.usi.torna);
      if (spesi) { const n = f ? Math.min(spesi, tira(f)) : spesi; campi[c] = spesi - n; if (f) detti.push(`${nomeOggetto(t)}: ${n === 1 ? "torna 1 carica" : `tornano ${n} cariche`}`); }
    }
    (d.inc || []).filter(i => i.max && si(i.riposo ?? "lungo")).forEach(i => { const c = chiaveInc(k, i); if (S[c]) campi[c] = 0; });
  }
  return { campi, detti };
}

/** Bere una pozione, leggere una pergamena: ne resta una in meno. cura: i dadi da tirare, se ridà punti ferita; gli effetti che dura un po'
    si scrivono tra quelli in corso, e finiscono al riposo lungo se nessuno li toglie prima. null se non è una cosa che si consuma. */
export function bevi(S, i) {
  const t = (S.inv || [])[i], d = t && definizione(S, t); if (!d || !(d.bevi || d.tipo === "pozione" || d.tipo === "pergamena")) return null;
  const q = quantita(t), nome = nomeOggetto(t), b = d.bevi || {}, campi = { inv: q.n > 1 ? S.inv.map((x, n) => n === i ? conQuantita(q.nome, q.n - 1) : x) : S.inv.filter((_, n) => n !== i) };
  if ((b.eff || []).length) campi.effetti = b.eff.reduce((effetti, { cosa, come, n, testo }) => aggiungiEffetto({ effetti }, { nome, cosa, come, ...(n != null ? { n } : {}), ...(testo ? { testo } : {}), dura: "riposo" }), S.effetti || []);
  return { nome, cura: b.cura ? { n: b.cura[0], f: b.cura[1], piu: b.cura[2] || 0 } : null, dura: b.dura || "", campi };
}
/** Una pozione che cura, con quello che è uscito dai dadi → la scheda dopo: una in meno, i PF ritrovati, e chi era a terra si rialza.
    S è la scheda di adesso, non quella di quando si è aperta la pagina: mentre si tirano i dadi il master può aver segnato un danno. */
export function beviECura(S, i, tot) {
  const q = bevi(S, i); if (!q) return null;
  return { ...S, ...q.campi, ...cura(S, tot), ...(S.hp === 0 ? { deathS: 0, deathF: 0 } : {}) };
}
