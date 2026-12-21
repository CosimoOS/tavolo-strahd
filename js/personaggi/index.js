/* Elenco vivo dei personaggi e dei profili. Provato da test/registro.test.js.
   Un profilo è "chi tiene il telefono" (il nome con cui si entra); un personaggio è una scheda.
   Le quattro schede di sempre sono scritte qui accanto; quelle nuove nascono nell'app e arrivano con il gruppo
   (campagna/gruppo, vedi js/regole/gruppo.js), che dice anche di chi è ogni scheda.
   PERSONAGGI e PROFILI restano sempre gli stessi oggetti: quando il gruppo cambia si aggiornano da dentro,
   così chi li ha già in mano vede subito i cambiamenti. Ogni scheda si unisce alla sua classe (js/classi/componi.js). */
import rombosogliola from "./rombosogliola.js";
import ireena from "./ireena.js";
import rex from "./rex.js";
import petrus from "./petrus.js";
import { CLASSI } from "../classi/index.js";
import { componi } from "../classi/componi.js";
import { opzioni } from "../campagna.js";
import { normalizzaGruppo, schedeDi, tessere as tessereDi } from "../regole/gruppo.js";

export const DATI = { rombosogliola, ireena, rex, petrus };
/* il gruppo di partenza: quello di sempre, finché il master non lo cambia dall'app */
export const GRUPPO_BASE = {
  nome: "La maledizione di Strahd", master: "dm",
  giocatori: [{ id: "rombosogliola", nome: "Rombosogliola" }, { id: "petrus", nome: "Petrus" }, { id: "rex", nome: "Rex" }],
  personaggi: { rombosogliola: { di: "rombosogliola" }, ireena: { di: "rombosogliola" }, petrus: { di: "petrus" }, rex: { di: "rex" } },
};

const SCRITTE = Object.fromEntries(Object.entries(DATI).map(([k, p]) => [k, componi(p, CLASSI, opzioni)]));
export const PERSONAGGI = {};
export const PROFILI = [];
const nate = new Map(), ascoltatori = new Set();
let gruppo = null;

export const gruppoAttuale = () => gruppo;
export const profilo = id => PROFILI.find(p => p.id === id) || null;
/** Ciò che serve per disegnare la tessera di una scheda. */
export const infoScheda = id => { const C = PERSONAGGI[id]; return C ? { nome: C.name, stemma: C.stemma, sotto: C.classe, png: C.png } : null; };
/** Le tessere della schermata d'ingresso, dal gruppo di adesso. */
export const tessere = () => tessereDi(gruppo, infoScheda);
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
  const g = normalizzaGruppo(doc, GRUPPO_BASE);
  Object.keys(PERSONAGGI).forEach(k => delete PERSONAGGI[k]);
  Object.entries(g.personaggi).forEach(([id, v]) => {
    const C = v.P ? nata(id, v.P) : SCRITTE[id];
    if (C) PERSONAGGI[id] = C; else delete g.personaggi[id];
  });
  gruppo = g;
  const carte = tessere(), mie = id => carte.filter(t => t.scheda && t.accesso === id);
  PROFILI.length = 0;
  PROFILI.push({ id: g.master, nome: "Master", sotto: "Dungeon Master", stemma: "dm", master: true, personaggi: schedeDi(g, g.master) });
  g.giocatori.forEach(x => {
    const prima = mie(x.id)[0];
    PROFILI.push({ id: x.id, nome: x.nome, master: false, personaggi: schedeDi(g, x.id),
      sotto: prima ? prima.sotto : "Nessun personaggio", stemma: prima ? prima.stemma : `${(x.nome[0] || "?").toUpperCase()}-grigio-scudo` });
  });
  [...ascoltatori].forEach(cb => cb(g));
  return g;
}

impostaGruppo(null);
