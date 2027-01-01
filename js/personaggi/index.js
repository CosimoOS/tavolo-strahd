/* Elenco vivo dei personaggi e dei profili. Provato da test/registro.test.js.
   Un profilo è la persona che tiene il telefono (il nome con cui si entra); un personaggio è una scheda.
   Le quattro schede di sempre sono scritte qui accanto e sono della prima campagna; quelle nuove nascono nell'app e arrivano
   con il gruppo (campagna/gruppo, vedi js/regole/gruppo.js), che dice anche di chi è ogni scheda.
   PERSONAGGI e PROFILI restano sempre gli stessi oggetti: quando il gruppo cambia si aggiornano da dentro,
   così chi li ha già in mano vede subito i cambiamenti. Ogni scheda si unisce alla sua classe (js/classi/componi.js). */
import rombosogliola from "./rombosogliola.js";
import ireena from "./ireena.js";
import rex from "./rex.js";
import petrus from "./petrus.js";
import { CLASSI } from "../classi/index.js";
import { componi } from "../classi/componi.js";
import { opzioni } from "../campagna.js";
import { chiama, congedati, normalizzaGruppo, persona, schedeDi } from "../regole/gruppo.js";
import { CAMPAGNA_BASE, VUOTA, cartaCampagna } from "../regole/campagne.js";
import { stemmaDi } from "../stemmi.js";
import { impostaRitratti } from "../disegno/ritratti.js";

export const DATI = { rombosogliola, ireena, rex, petrus };
/* il gruppo di partenza della prima campagna: quello di sempre, finché non lo si cambia dall'app.
   I nomi delle persone non stanno qui (il codice è pubblico): ognuno scrive il suo dentro l'app. */
export const GRUPPO_BASE = {
  nome: "La maledizione di Strahd", master: "dm",
  giocatori: [{ id: "rombosogliola" }, { id: "petrus" }, { id: "rex" }], nomi: {},
  personaggi: { rombosogliola: { di: "rombosogliola" }, ireena: { di: "rombosogliola" }, petrus: { di: "petrus" }, rex: { di: "rex" } },
};

const SCRITTE = Object.fromEntries(Object.entries(DATI).map(([k, p]) => [k, componi(p, CLASSI, opzioni)]));
export const PERSONAGGI = {};
export const PROFILI = [];
const nate = new Map(), ascoltatori = new Set();
let gruppo = null, salvato = false, base = GRUPPO_BASE;

export const gruppoAttuale = () => gruppo;
/** Vero se il gruppo arriva dall'archivio; falso se è ancora quello di partenza (ce lo mette il master entrando la prima volta). */
export const gruppoSalvato = () => salvato;
export const profilo = id => PROFILI.find(p => p.id === id) || null;
/** Ciò che serve per disegnare la tessera di una scheda. */
export const infoScheda = id => { const C = PERSONAGGI[id]; return C ? { nome: C.name, stemma: C.stemma, sotto: C.classe, png: C.png } : null; };
/** La carta della campagna di adesso: ciò che si legge all'ingresso, prima del PIN. */
export const cartaAttuale = () => cartaCampagna(gruppo, infoScheda);
/** Come chiamare una persona del gruppo: il suo nome, o «Chi gioca Petrus» se non l'ha ancora scritto. */
export const nomeDi = accesso => chiama(gruppo, accesso, id => (PERSONAGGI[id] || {}).name || "");
/** Chiama cb a ogni cambio del gruppo; restituisce la funzione per smettere. */
export const suGruppo = cb => { ascoltatori.add(cb); return () => ascoltatori.delete(cb); };

/* una scheda nata nell'app: si compone una volta sola finché non cambia. Una classe sconosciuta non rompe l'app: si salta. */
function nata(id, P) {
  const firma = JSON.stringify(P), c = nate.get(id);
  if (c && c.firma === firma) return c.C;
  try {
    if (!CLASSI[(P.classi ? P.classi[0] : P).classe]) return null;
    const C = componi({ ...P, id }, CLASSI, opzioni);
    nate.set(id, { firma, C });
    return C;
  } catch (e) { return null; }
}

/** Il gruppo salvato (o null: quello di partenza) diventa l'elenco dei personaggi e dei profili. */
export function impostaGruppo(doc) {
  const g = normalizzaGruppo(doc, base); salvato = !!doc;
  Object.keys(PERSONAGGI).forEach(k => delete PERSONAGGI[k]);
  Object.entries(g.personaggi).forEach(([id, v]) => {
    const C = v.P ? nata(id, v.P) : SCRITTE[id];
    if (C) PERSONAGGI[id] = C; else delete g.personaggi[id];
  });
  gruppo = g; impostaRitratti("personaggi", Object.fromEntries(Object.entries(g.personaggi).map(([id, v]) => [id, v.ritratto])));
  PROFILI.length = 0;
  PROFILI.push({ id: g.master, persona: persona(g, g.master), nome: persona(g, g.master) || "Master", sotto: "Dungeon Master", stemma: "dm", master: true,
    personaggi: schedeDi(g, g.master), congedati: congedati(g, g.master) });
  g.giocatori.forEach(x => {
    const suoi = schedeDi(g, x.id), info = suoi.map(infoScheda), prima = info.find(i => !i.png) || info[0], altri = info.filter(i => i !== prima);
    const nome = persona(g, x.id) || (prima ? prima.nome : x.id);
    PROFILI.push({ id: x.id, persona: persona(g, x.id), nome, master: false, personaggi: suoi, congedati: congedati(g, x.id),
      sotto: !prima ? "Nessun personaggio" : altri.length ? `con ${altri.map(i => i.nome).join(" e ")}` : prima.sotto, stemma: prima ? prima.stemma : stemmaDi(nome, "grigio", "scudo") });
  });
  [...ascoltatori].forEach(cb => cb(g));
  return g;
}
/** Si passa a una campagna: si riparte dal suo gruppo di partenza, finché non arriva quello salvato. */
export function scegliCampagna(id) { base = !id || id === CAMPAGNA_BASE ? GRUPPO_BASE : VUOTA; return impostaGruppo(null); }

impostaGruppo(null);
