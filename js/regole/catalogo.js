/* Gli oggetti della campagna, quelli che il master scrive e decide quando far conoscere. Funzioni pure, provate da test/catalogo.test.js.
   L'elenco intero sta in dm/oggetti, che leggono solo i master: { chiave: { …la definizione (js/oggetti/magici.js), nota: solo per lui,
   noto: true se il gruppo lo conosce } }. In campagna/oggetti va una copia dei soli oggetti conosciuti, senza le note: la leggono tutti,
   e da lì arriva alle schede (conosci() in regole/oggetti.js), qualunque dei suoi nomi ci sia scritto nello zaino. */
import { chiave } from "./armature.js";
import { conAttaccoDi } from "./attacchi.js";
import { elencoNomi } from "./gruppo.js";
import { conMassimo } from "./pf.js";
import { CATEGORIE, cercaOggetti, cercatore, definizione, nomeOggetto, radici, sottoOggetto } from "./oggetti.js";
import { figuraOggetto } from "./qualeFigura.js";
import { aggiungiAlloZaino } from "./zaino.js";

/* sempre in ordine di chiave: il database non promette di ridarle nell'ordine in cui le ha ricevute */
const voci = elenco => Object.entries(elenco || {}).filter(([, d]) => d && d.n).sort(([a], [b]) => a < b ? -1 : 1);
const conChiave = elenco => voci(elenco).map(([k, d]) => ({ ...d, k }));
const testi = S => [...(S.inv || []), ...(S.daParte || []).map(x => x.t)];
const senzaAppunti = ({ nota, noto, ...d }) => d;

/** Quello che legge il gruppo: solo gli oggetti conosciuti, senza le note del master. */
export const perIlGruppo = elenco => Object.fromEntries(voci(elenco).filter(([, d]) => d.noto).map(([k, d]) => [k, senzaAppunti(d)]));
/** L'elenco con quell'oggetto conosciuto dal gruppo, o di nuovo nascosto. */
export const conNoto = (elenco, k, noto) => elenco[k] ? { ...elenco, [k]: { ...elenco[k], noto: !!noto } } : elenco;
export const senzaVoce = (elenco, k) => Object.fromEntries(Object.entries(elenco).filter(([x]) => x !== k));

/** «Ce l'ha Ada», «Ce l'hanno Ada e Bruno»; niente se non ce l'ha nessuno. */
export const dettoChi = chi => chi.length ? `${chi.length > 1 ? "Ce l'hanno" : "Ce l'ha"} ${elencoNomi(chi)}` : "";
const minuscola = t => t.charAt(0).toLowerCase() + t.slice(1);
/** Le righe del catalogo, in ordine di nome o dalla più vicina a ciò che si cerca: [{ k, n, figura, sotto, detto, noto, chi: [i nomi di chi
    ce l'ha] }]. sotto: che cos'è per intero; detto: la riga piccola dell'elenco (se è un segreto, chi ce l'ha o almeno che cos'è).
    schede: [{ nome, S }]. Ce l'ha anche chi nello zaino l'ha scritto con un altro dei suoi nomi, o l'ha messo da parte. */
export function righeCatalogo(elenco, schede, parola = "") {
  const tutti = conChiave(elenco).sort((a, b) => a.n.localeCompare(b.n, "it")), qualE = cercatore(tutti);
  const hanno = schede.map(({ nome, S }) => ({ nome, k: new Set(testi(S).map(t => (qualE(t) || {}).k)) }));
  return cercaOggetti(parola, tutti).map(d => {
    const chi = hanno.filter(x => x.k.has(d.k)).map(x => x.nome), che = dettoChi(chi) || CATEGORIE[d.tipo] || CATEGORIE.altro;
    return { k: d.k, n: d.n, figura: figuraOggetto(d.n, d), sotto: sottoOggetto(d), detto: d.noto ? che : `Segreto, ${minuscola(che)}`, noto: !!d.noto, chi };
  });
}
/** Un oggetto che sta su una scheda e che il gruppo non conosce, ma il master sì: { k, d }; null negli altri casi. */
export function segreto(elenco, t) {
  const o = cercatore(conChiave(elenco))(t);
  return o && !elenco[o.k].noto ? { k: o.k, d: elenco[o.k] } : null;
}
/** Le cose che qualcuno ha e che nessuno sa che cosa sono: né l'app, né il catalogo, né chi le porta. [{ n, chi: [nomi] }] */
export function daDescrivere(elenco, schede) {
  const qualE = cercatore(conChiave(elenco)), viste = new Map();
  schede.forEach(({ nome, S }) => testi(S).forEach(t => {
    const k = radici(nomeOggetto(t)); if (!k || definizione(S, t) || qualE(t)) return;
    const v = viste.get(k) || { n: nomeOggetto(t), chi: [] }; if (!v.chi.includes(nome)) v.chi.push(nome); viste.set(k, v);
  }));
  return [...viste.values()].sort((a, b) => a.n.localeCompare(b.n, "it"));
}
/** Quanti sono, quanti ne conosce il gruppo e quante cose restano da descrivere, in una riga. */
export function dettoCatalogo({ tutti, noti, mancano = 0 }) {
  const sa = tutti === 1 ? (noti ? "il gruppo lo conosce" : "il gruppo non lo conosce") : !noti ? "il gruppo non ne conosce nessuno" : noti === tutti ? "il gruppo li conosce tutti" : `il gruppo ne conosce ${noti}`;
  return [tutti ? `${tutti === 1 ? "Un oggetto" : `${tutti} oggetti`} · ${sa}` : "Ancora vuoto", mancano && `${mancano} da descrivere`].filter(Boolean).join(" · ");
}
/** I nomi degli oggetti che il gruppo conosce adesso e prima no. prima null: si è appena aperta l'app, non è una novità; e non lo è
    nemmeno un oggetto che ha solo cambiato nome. */
export function appenaNoti(prima, dopo) {
  if (!prima) return [];
  const cera = cercatore(conChiave(prima));
  return voci(dopo).filter(([, d]) => ![d.n, ...(d.di || [])].some(cera)).map(([, d]) => d.n);
}
/** Un altro nome con cui qualcuno chiama quell'oggetto («un corno di bronzo»): svelandolo più avanti lo si riconosce lo stesso. */
export function conAltroNome(elenco, k, nome) {
  const d = elenco[k], r = radici(nome); if (!d || !r || [d.n, ...(d.di || [])].some(n => radici(n) === r)) return elenco;
  return { ...elenco, [k]: { ...d, di: [...(d.di || []), nome.replace(/\s+/g, " ").trim().slice(0, 80)] } };
}

/** Corretto il nome di una voce, quello di prima resta tra gli altri suoi nomi se qualcuno ce l'ha ancora scritto così nello zaino, o se il
    gruppo la conosce già: se no chi la porta non saprebbe più che cos'è. prima, dopo: i due elenchi; se nessun nome è cambiato, dopo. */
export function conNomiDiPrima(prima, dopo, schede) {
  const via = Object.keys(prima || {}).filter(k => !dopo[k]), nuove = Object.keys(dopo).filter(k => !(prima || {})[k]);
  if (via.length !== 1 || nuove.length !== 1) return dopo;
  const era = prima[via[0]], qualE = cercatore(conChiave(prima)), negliZaini = schede.flatMap(({ S }) => testi(S)).filter(t => (qualE(t) || {}).k === via[0]);
  return [...(era.noto ? [era.n] : []), ...negliZaini.map(nomeOggetto)].reduce((N, n) => conAltroNome(N, nuove[0], n), dopo);
}

/** Gli oggetti di un file: i nuovi entrano, quelli che ci sono già si aggiornano; ciò che il gruppo conosce resta conosciuto, e una nota
    del master resta se il file non ne ha una sua. { elenco, nuovi, cambiati }; null se non è un file di oggetti. */
export function importaOggetti(elenco, dati) {
  const v = dati && typeof dati.oggetti === "object" && dati.oggetti; if (!v) return null;
  const N = { ...(elenco || {}) }; let nuovi = 0, cambiati = 0;
  Object.values(v).forEach(o => {
    if (!o || typeof o.n !== "string" || !o.n.trim()) return;
    /* c'è già, magari scritto con un altro dei suoi nomi («l'idolo del castello»): è la stessa voce, che prende il nome del file */
    const { da, ...d } = o, k = chiave(o.n), qualE = cercatore(conChiave(N)), v0 = N[k] ? { k } : [o.n, ...(o.di || [])].map(qualE).find(Boolean), era = v0 && N[v0.k];
    if (era) { cambiati++; delete N[v0.k]; } else nuovi++;
    const visti = new Set([radici(d.n)]), di = [...(d.di || []), ...(era ? [era.n, ...(era.di || [])] : [])].filter(n => { const r = radici(n); return r && !visti.has(r) && visti.add(r); });
    N[k] = { ...(era && era.nota ? { nota: era.nota } : {}), ...d, ...(di.length ? { di } : {}), noto: !!(d.noto || (era && era.noto)) };
  });
  return { elenco: N, nuovi, cambiati };
}

/* ---------- le stesse pagine della scheda ----------
   Il catalogo si legge e si corregge con le pagine degli oggetti (js/cose/oggetto.js), che vogliono una scheda: gliene si dà una finta,
   con nello zaino tutti gli oggetti dell'elenco, e quando la salvano la si riporta a essere un elenco. */
export const schedaFinta = elenco => ({ level: 1, scores: { for: 10, des: 10, cos: 10, int: 10, sag: 10, car: 10 }, maxhp: 1, hp: 1, attuned: [], weapons: [], effetti: [], styles: [], inv: voci(elenco).map(([, d]) => d.n), oggetti: Object.fromEntries(voci(elenco)) });
export const daScheda = S => Object.fromEntries((S.inv || []).map(t => [chiave(t), (S.oggetti || {})[chiave(t)]]).filter(([, d]) => d));

/** La scheda con quell'oggetto nello zaino. d: la sua definizione, se il gruppo lo conosce: allora un'arma va anche tra gli attacchi. */
export function daiA(S, nome, d = null) {
  const N = { ...S, ...aggiungiAlloZaino(S, nome).campi }; if (!d) return N;
  const { oggetti, ...con } = conAttaccoDi({ ...N, oggetti: { ...(N.oggetti || {}), [chiave(nome)]: senzaAppunti(d) } }, nome);
  return { ...con, ...(N.oggetti ? { oggetti: N.oggetti } : {}) };
}
/** Che cosa ne sa chi riceve l'oggetto d: { nome, d }. È ciò che legge il gruppo, e niente di più: se non lo conosce d è null, e il nome
    è quello scelto per l'inventario. */
export function riceve(d, come) {
  const suo = perIlGruppo({ suo: d }).suo;
  return suo ? { nome: suo.n, d: suo } : { nome: come.replace(/\s+/g, " ").trim(), d: null };
}
/** L'oggetto k messo nell'inventario della scheda S. come: il nome che ci legge, se non sa che cos'è; noto: da adesso il gruppo lo conosce.
    → { elenco, S, nome }, senza toccare quelli di prima. */
export function consegna(elenco, k, S, come, noto = false) {
  const N = conNoto(elenco, k, elenco[k].noto || noto), { nome, d } = riceve(N[k], come);
  return { elenco: conAltroNome(N, k, nome), S: { ...S, ...conMassimo(S, daiA(S, nome, d)) }, nome };
}
