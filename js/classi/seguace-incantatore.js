/* Seguace di classe Incantatore (Calderone omnicomprensivo di Tasha). Il ruolo (Mago, Guaritore, Prodigio) è la sottoclasse: decide da quale
   elenco vengono gli incantesimi e con quale caratteristica si lanciano. Gli slot sono quelli dell'artefice. */
import { ELENCO, incantesimiDi, trucchettiDi } from "./incantesimi.js";
import { slotArtefice } from "./comune.js";

const sg = n => n >= 0 ? `+${n}` : `−${-n}`;
const CONOSCIUTI = [0, 1, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11];
const unici = v => v.filter((i, n) => v.findIndex(x => x.n === i.n) === n).sort((a, b) => a.liv - b.liv || a.n.localeCompare(b.n, "it"));
const NOMI = { int: "l'Intelligenza", sag: "la Saggezza", car: "il Carisma" };
const ruolo = (nome, car, classi, testo) => ({
  nome, testo, seguace: true,
  /* Trucchetti potenti: dal 6° livello il modificatore si somma ai danni dei trucchetti */
  bonusIncantesimo: (n, X, S, l) => l >= 6 && (ELENCO.find(i => i.n === n) || {}).liv === 0 ? Math.max(0, X.M[car]) : 0,
  lancia: {
    magia: () => true, incantatore: "artefice", carMagia: car, magiaTesto: (L, X) => `CD ${8 + X.P + X.M[car]} · ${sg(X.P + X.M[car])} per colpire`,
    quantiConosciuti: l => CONOSCIUTI[l], quantiTrucchetti: l => l >= 10 ? 4 : l >= 4 ? 3 : 2, maxLivelloIncantesimi: l => slotArtefice(l).length,
    incantesimiClasse: opz => unici(classi.flatMap(c => incantesimiDi(c, opz))), trucchettiClasse: opz => unici(classi.flatMap(c => trucchettiDi(c, opz))),
  },
  privilegi: (L, X) => [[`Ruolo: ${nome}`, `Lanci gli incantesimi con ${NOMI[car]}: CD ${8 + X.P + X.M[car]}, ${sg(X.P + X.M[car])} per colpire. Ne conosci ${CONOSCIUTI[L]}, e li scegli tra quelli da ${classi.join(" e da ")}.`]],
});

export default {
  id: "seguace-incantatore", seguace: true, nome: "Incantatore", dadoVita: 8, pfMedia: 5, ts: ["sag"], nomeSottoclasse: "Ruolo",
  testo: "Lancia incantesimi: quelli di chi studia, di chi guarisce o di chi ha la magia nel sangue.",
  armature: ["leggera"], magia: () => false, asi: [4, 8, 12, 16, 18], stileAl: 0, attacchi: () => 1,
  nascita: { ts: ["sag", "int", "car"], quante: 2, tra: ["Arcano", "Indagare", "Intrattenere", "Intuizione", "Medicina", "Persuasione", "Religione", "Storia"], ruoli: ["mago", "guaritore", "prodigio"], parla: true,
    kv: [["Armature", "Leggere"], ["Armi", "Semplici"]], kvBestia: [["Armature", "Leggere"]] },

  novita(l) {
    const f = [], piu = CONOSCIUTI[l] - CONOSCIUTI[l - 1], tr = l === 4 || l === 10, slot = slotArtefice(l).length;
    if (l === 1) f.push(["Incantesimi", "Due trucchetti e un incantesimo, da scegliere nella pagina degli incantesimi."]);
    else if (piu || tr) f.push([[piu ? "Un incantesimo" : "", tr ? "Un trucchetto" : ""].filter(Boolean).join(" e ").replace("e Un", "e un") + " in più", "Si sceglie nella pagina degli incantesimi."]);
    if (l > 1 && slot > slotArtefice(l - 1).length) f.push([`Slot di ${slot}° livello`, "Puoi imparare e lanciare incantesimi più forti."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 6) f.push(["Trucchetti potenti", "I trucchetti che feriscono aggiungono ai danni il modificatore con cui lanci gli incantesimi."]);
    if (l === 14) f.push(["Incantesimi potenziati", "Gli incantesimi di una scuola a tua scelta, lanciati con uno slot, feriscono o curano di più."]);
    if (l === 20) f.push(["Incantesimi focalizzati", "Subire danni non ti fa più perdere la concentrazione."]);
    return f;
  },
  scelte: l => l === 14 ? [{ id: "scuola-seguace", titolo: "Incantesimi potenziati: quale scuola", opzioni: ["Abiurazione", "Ammaliamento", "Divinazione", "Evocazione", "Illusione", "Invocazione", "Necromanzia", "Trasmutazione"].map(n => ({ id: n.toLowerCase(), nome: n })) }] : [],
  privilegi(L) {
    const f = [];
    if (L >= 6) f.push(["Trucchetti potenti", "Ai danni dei tuoi trucchetti aggiungi il modificatore con cui lanci gli incantesimi: già nei numeri."]);
    if (L >= 14) f.push(["Incantesimi potenziati", "Quando lanci con uno slot un incantesimo della scuola che hai scelto, aggiungi il modificatore con cui lanci ai danni o ai PF che ridai."]);
    if (L >= 20) f.push(["Incantesimi focalizzati", "Subire danni non ti fa perdere la concentrazione."]);
    return f;
  },
  sottoclassi: {
    mago: ruolo("Mago", "int", ["mago"], "Ha studiato: l'elenco del mago, con l'Intelligenza."),
    guaritore: ruolo("Guaritore", "sag", ["chierico", "druido"], "Cura e protegge: gli elenchi del chierico e del druido, con la Saggezza."),
    prodigio: ruolo("Prodigio", "car", ["bardo", "warlock"], "Ha la magia nel sangue: gli elenchi del bardo e del warlock, con il Carisma."),
  },
};
