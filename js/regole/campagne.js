/* Le campagne: dove stanno i dati di ognuna e la carta che si legge prima di entrare. Funzioni pure, provate da test/campagne.test.js.
   La prima campagna ("tavolo") tiene i dati dove sono sempre stati; ogni altra li tiene sotto campagne/<id>/…, con gli stessi nomi.
   Le carte stanno tutte in pubblico/<id>: solo nomi e stemmi, mai le schede. Si leggono senza PIN:
   { nome, inizio, master: "dm", chiusa?, ordine: ["dm", "rex"],
     persone: { dm: { nome: "Ada", personaggi: [] }, rex: { nome: "Ugo", personaggi: [{ nome: "Rex", stemma: "R", sotto: "Paladino" }] } } }
   Le persone sono le tessere dell'ingresso: si entra come persona, poi si apre uno dei propri personaggi. */
import { accessi, elencoNomi, eMaster, normalizzaGruppo, nuovoId, persona, pulisciAccesso, pulisciData, schedeDi } from "./gruppo.js";
import { stemmaDi } from "../stemmi.js";
import { soloStemma } from "./ritratti.js";

export const CAMPAGNA_BASE = "tavolo";
/** Una campagna senza niente: la base di tutte quelle dopo la prima (i quattro personaggi scritti nel codice sono solo della prima). */
export const VUOTA = { nome: "Nuova campagna", master: "", giocatori: [], nomi: {}, personaggi: {} };
/** Dove sta un documento di una campagna. Le carte (pubblico/…) stanno tutte insieme. */
export const percorso = (campagna, p) => !campagna || campagna === CAMPAGNA_BASE || p.startsWith("pubblico/") ? p : `campagne/${campagna}/${p}`;
export const cartaDi = campagna => `pubblico/${campagna || CAMPAGNA_BASE}`;
/** Dove il telefono ricorda le carte viste. La modalità di prova (?prova) ha il suo posto: quelle inventate per provare non compaiono all'ingresso vero. */
export const chiaveRicordo = modalita => modalita === "locale" ? "tavolo-campagne-prova" : "tavolo-campagne";

/* la voce di una persona: il suo nome e i personaggi che ha in gioco (prima quelli veri, poi i compagni). La carta è pubblica: solo lo stemma, mai il ritratto */
function voceDi(g, info, accesso) {
  const pg = eMaster(g, accesso) ? [] : schedeDi(g, accesso).map(id => info(id)).filter(i => i && i.nome);
  return { nome: persona(g, accesso), personaggi: [...pg.filter(i => !i.png), ...pg.filter(i => i.png)].map(i => ({ nome: i.nome, stemma: soloStemma(i.stemma), sotto: i.sotto || "" })) };
}
/** La carta di una campagna. info(id) → { nome, stemma, sotto, png } di una scheda. */
export const cartaCampagna = (g, info) => ({ nome: g.nome, inizio: g.inizio || "", master: g.master, ...(g.chiusa ? { chiusa: true } : {}), ordine: accessi(g),
  persone: Object.fromEntries(accessi(g).map(a => [a, voceDi(g, info, a)])) });
export const cartaValida = c => !!c && typeof c === "object" && typeof c.nome === "string" && typeof c.master === "string" && Array.isArray(c.ordine) && !!c.persone && typeof c.persone === "object";
/** Ciò che un giocatore cambia della carta: solo la sua voce. null se è già giusta (o se la carta non c'è ancora: la scrive il master). */
export function conPersonaDi(carta, g, info, accesso) {
  if (!cartaValida(carta) || !accessi(g).includes(accesso)) return null;
  const v = voceDi(g, info, accesso), ora = carta.persone[accesso];
  /* i campi possono tornare dall'archivio in un altro ordine: si confrontano i valori, non il testo */
  const firma = x => JSON.stringify([x.nome || "", (x.personaggi || []).map(p => [p.nome, p.stemma, p.sotto || ""])]);
  return ora && firma(ora) === firma(v) ? null : { [`persone.${accesso}`]: v };
}
/** Lo stemma di un personaggio come l'ha scelto chi lo gioca, "" se la carta non lo dice. nome: per chi ne gioca più d'uno. */
export function stemmaSullaCarta(carta, accesso, nome, unoSolo = true) {
  const suoi = (((carta || {}).persone || {})[accesso] || {}).personaggi || [], p = suoi.find(x => x.nome === nome) || (unoSolo && suoi.length === 1 ? suoi[0] : null);
  return p ? p.stemma || "" : "";
}
/** Le due carte dicono la stessa cosa? (l'archivio può restituire i campi in un altro ordine) */
export function carteUguali(a, b) {
  const fila = v => Array.isArray(v) ? v.map(fila) : v && typeof v === "object" ? Object.keys(v).sort().map(k => [k, fila(v[k])]) : v;
  return JSON.stringify(fila(a)) === JSON.stringify(fila(b));
}

const maiuscola = t => t ? t[0].toUpperCase() + t.slice(1) : t;
const nomiPg = v => (v.personaggi || []).map(p => p.nome);
/** Le tessere «Chi sei?»: una per persona, il master per primo. Chi non ha ancora scritto il suo nome si vede con quello del personaggio. */
export function tessere(c) {
  return c.ordine.filter(a => c.persone[a]).map(a => {
    const v = c.persone[a], master = a === c.master, pg = nomiPg(v), primo = (v.personaggi || [])[0];
    const titolo = v.nome || (master ? "Master" : pg[0] || maiuscola(a));
    const sotto = master ? (v.nome ? "Master" : "Dungeon Master")
      : !pg.length ? "ancora nessun personaggio"
      : v.nome ? elencoNomi(pg)
      : pg.length > 1 ? `con ${elencoNomi(pg.slice(1))}` : primo.sotto || "";
    return { accesso: a, titolo, sotto, stemma: master ? "dm" : primo ? primo.stemma : stemmaDi(titolo, "grigio", "scudo"), master };
  });
}
/** Gli stendardi dell'ingresso: uno per ogni personaggio in gioco, il master in fondo. Si entra come la persona che lo gioca (accesso) e si
    apre lui (personaggio: il suo nome). Chi non ha ancora un personaggio trova il suo nome. */
export function stendardiIngresso(c) {
  return tessere(c).flatMap(t => {
    if (t.master) return [];
    const { nome, personaggi = [] } = c.persone[t.accesso];
    if (!personaggi.length) return [{ ...t, sotto: "ancora senza personaggio", personaggio: "" }];
    return personaggi.map(p => ({ accesso: t.accesso, titolo: p.nome, sotto: nome ? `gioca ${nome}` : p.sotto || "", stemma: p.stemma, master: false, personaggio: p.nome, persona: nome || "" }));
  }).concat(tessere(c).filter(t => t.master).map(t => { const nome = c.persone[t.accesso].nome || ""; return { ...t, titolo: "Master", sotto: nome, personaggio: "", persona: nome }; }));
}
/** L'eroe da riprendere: il suo posto tra le carte dell'ingresso, -1 se il ricordo manca, non vale più o ne indica due. ricordo: { accesso, personaggio } */
export function ultimoEroe(carte, ricordo) {
  const suoi = carte.flatMap((t, i) => ricordo && t.personaggio && t.accesso === ricordo.accesso && t.personaggio === ricordo.personaggio ? [i] : []);
  return suoi.length === 1 ? suoi[0] : -1;
}
/** Chi gioca, in parole: { master: "Ada", giocatori: "Ugo, Petrus e Rex" }. master "" se non ha scritto il suo nome. */
export function chiGioca(c) {
  const t = tessere(c);
  return { master: (c.persone[c.master] || {}).nome || "", giocatori: elencoNomi(t.filter(x => !x.master).map(x => x.titolo)) };
}
const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
/** "2026-03-14" → "14 marzo 2026". */
export function dataEstesa(t) { const d = pulisciData(t); return d ? `${+d.slice(8)} ${MESI[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : ""; }
/* «l'8» e «l'11», gli altri giorni «il» */
const conArticolo = (t, il, l) => { const d = dataEstesa(t); return d && (/^(8|11) /.test(d) ? l + d : `${il} ${d}`); };
/** «iniziata il 14 marzo 2026», «iniziata l'11 luglio 2026»; vuoto se la data non c'è. */
export const iniziata = t => conArticolo(t, "iniziata il", "iniziata l'");
/** «dal 14 marzo 2026», «dall'11 luglio 2026». */
export const dalGiorno = t => conArticolo(t, "dal", "dall'");

/** Le regole del tavolo accese, per nome: regole [[voce, nome breve]], opzioni quelle della campagna aperta. */
export function inVigore(regole, opzioni) {
  const v = regole.filter(([k]) => opzioni[k]).map(([, n]) => n), nomi = v.join(", ");
  return { nomi: !v.length ? "Nessuna accesa" : v.length === regole.length ? "Tutte accese" : nomi[0].toUpperCase() + nomi.slice(1), quante: `${v.length} su ${regole.length}` };
}

/** Le carte in ordine: prima la più recente, quelle finite in fondo. chiuse: false = senza quelle finite; di = solo quelle di una persona. */
export function ordina(carte, { chiuse = true, di = null } = {}) {
  return Object.entries(carte || {}).filter(([, c]) => cartaValida(c) && (chiuse || !c.chiusa) && (!di || !!c.persone[di]))
    .map(([id, c]) => ({ id, ...c }))
    .sort((a, b) => (!!a.chiusa - !!b.chiusa) || (b.inizio || "").localeCompare(a.inizio || "") || a.nome.localeCompare(b.nome, "it"));
}
/** All'ingresso serve chiedere quale campagna? Solo se ce n'è più d'una e quella che il telefono ricorda non c'è. */
export function daScegliere(carte, ricordata) {
  const v = ordina(carte, { chiuse: false });
  return v.length > 1 && !v.some(c => c.id === ricordata);
}

/** Il gruppo di una campagna appena nata: chi la crea è il master; dei giocatori si tiene il nome, se si conosce. */
export function nuovaCampagna({ nome = "", inizio = "", master, giocatori = [], nomi = {} }) {
  const m = pulisciAccesso(master);
  const altri = [...new Set(giocatori.map(pulisciAccesso))].filter(a => a && a !== m);
  return normalizzaGruppo({ nome, inizio, master: m, giocatori: altri.map(id => ({ id })), nomi, personaggi: {} }, VUOTA);
}
export const nuovoIdCampagna = (nome, prese) => nuovoId(nome || "campagna", [...prese, CAMPAGNA_BASE]);
