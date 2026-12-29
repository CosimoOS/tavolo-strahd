/* Mago (regole libere: SRD 5.1). Sottoclasse: Scuola di Invocazione; le altre tradizioni, dai manuali del gruppo, stanno in
   sottoclassi/mago.js.
   Gli incantesimi vengono dall'elenco comune (incantesimi.js). Il libro degli incantesimi lo tiene il giocatore:
   la scheda conta quanti incantesimi si preparano, non quali sono scritti nel libro. */
import { sg } from "../regole/base.js";
import { incantesimiDi, trucchettiDi } from "./incantesimi.js";
import { MAGO } from "./sottoclassi/mago.js";

const trucchetti = l => l >= 10 ? 5 : l >= 4 ? 4 : 3;
const recupero = l => Math.ceil(l / 2);   // Recupero arcano: quanti livelli di slot tornano, in tutto

export default {
  id: "mago", nome: "Mago", dadoVita: 6, pfMedia: 4, ts: ["int", "sag"],
  armature: [], magia: () => true, incantatore: "pieno",
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: () => 1,
  sottoclasseAl: 2, nomeSottoclasse: "Tradizione arcana",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza */
  creazione: {
    abilita: { quante: 2, tra: ["Arcano", "Indagare", "Intuizione", "Medicina", "Religione", "Storia"] },
    competenze: [["Armature", "Nessuna"], ["Armi", "Balestre leggere, bastoni ferrati, dardi, fionde, pugnali"]],
    equip: { armi: ["Bastone ferrato"], oggetti: ["Libro degli incantesimi", "Borsa per componenti", "Dotazione da studioso"], indossa: [] },
  },

  risorse(L) {
    const r = [{ k: "recupero", nome: "Recupero arcano", testo: `Dopo un riposo breve: slot per ${recupero(L)} ${recupero(L) > 1 ? "livelli" : "livello"} in tutto, nessuno sopra il 5° · una volta al giorno`, max: 1, riposo: "lungo" }];
    if (L >= 20) r.push({ k: "personali", nome: "Incantesimi personali", testo: "I due di 3° livello che hai scelto, una volta ciascuno senza slot · riposo breve", max: 2, riposo: "breve" });
    return r;
  },
  /* incantesimi: CD e quanti se ne preparano ogni giorno (Int + livello), sempre tra quelli scritti nel libro */
  carMagia: "int",
  magiaTesto: (L, X) => `CD ${8 + X.P + X.M.int} · ${sg(X.P + X.M.int)} per colpire · prepari solo incantesimi scritti nel tuo libro`,
  quantiPreparati: (L, X) => Math.max(1, X.M.int + L),
  quantiTrucchetti: trucchetti,
  maxLivelloIncantesimi: L => Math.min(9, Math.ceil(L / 2)),
  incantesimiClasse: opz => incantesimiDi("mago", opz),
  trucchettiClasse: opz => trucchettiDi("mago", opz),

  novita(l, opz) {
    const f = [];
    if (l === 1) f.push(["Incantesimi", "Tre trucchetti e un libro con sei incantesimi di 1° livello: ogni giorno prepari quelli che vuoi usare (Intelligenza + livello da mago)."],
      ["Recupero arcano", "Una volta al giorno, dopo un riposo breve, recuperi slot per un totale di livelli pari a metà del livello da mago (per eccesso), nessuno sopra il 5°."]);
    if (l === 2) f.push(["Tradizione arcana", "Scegli la scuola di magia in cui ti specializzi, qui sotto."]);
    if (l % 2 && l >= 3 && l <= 17) f.push([`Slot di ${(l + 1) / 2}° livello`, "Incantesimi più potenti da scrivere nel libro e preparare."]);
    if (l >= 2) f.push(["Due incantesimi nuovi nel libro", "Li scegli tra quelli da mago dei livelli di slot che hai."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 3 && opz && opz.tasha) f.push(["Formule dei trucchetti", "Dopo un riposo lungo, studiando il libro, puoi cambiare un trucchetto da mago con un altro."]);
    if (l === 4 || l === 10) f.push(["Un trucchetto in più", `Il ${l === 4 ? "quarto" : "quinto"} trucchetto da mago.`]);
    if (l === 18) f.push(["Maestria negli incantesimi", "Scegli dal libro un incantesimo di 1° e uno di 2° livello: quando li hai preparati li lanci senza spendere slot."]);
    if (l === 20) f.push(["Incantesimi personali", "Scegli dal libro due incantesimi di 3° livello: sono sempre preparati e li lanci una volta ciascuno senza slot, poi serve un riposo breve."]);
    return f;
  },
  privilegi(L, X, S, opz) {
    const f = [["Libro degli incantesimi", `Ogni giorno prepari ${Math.max(1, X.M.int + L)} incantesimi tra quelli scritti nel libro; quelli con «rituale» li lanci dal libro anche senza averli preparati. A ogni livello ne scrivi due nuovi; copiarne uno trovato costa 2 ore e 50 mo per livello dell'incantesimo.`],
      ["Recupero arcano", `Una volta al giorno, dopo un riposo breve: recuperi slot per ${recupero(L)} ${recupero(L) > 1 ? "livelli" : "livello"} in tutto, nessuno sopra il 5°.`]];
    if (L >= 3 && opz && opz.tasha) f.push(["Formule dei trucchetti", "Dopo un riposo lungo, studiando il libro, puoi cambiare un trucchetto da mago con un altro dell'elenco."]);
    if (L >= 18) f.push(["Maestria negli incantesimi", "Un incantesimo di 1° e uno di 2° livello del libro, a tua scelta: finché li hai preparati li lanci al loro livello senza spendere slot. Li cambi con 8 ore di studio."]);
    if (L >= 20) f.push(["Incantesimi personali", "Due incantesimi di 3° livello del libro, a tua scelta: sono sempre preparati, non contano nel totale e li lanci una volta ciascuno al 3° livello senza slot; tornano con un riposo breve o lungo."]);
    return f;
  },

  sottoclassi: {
    invocazione: {
      nome: "Scuola di Invocazione", testo: "Fuoco, fulmini e gelo: incantesimi che fanno danni, senza travolgere gli alleati.",
      novita(l) {
        return { 2: [["Esperto di Invocazione", "Copiare nel libro un incantesimo di invocazione costa metà del tempo e dell'oro."],
            ["Plasmare incantesimi", "Negli incantesimi di invocazione risparmi alcune creature a tua scelta: 1 + il livello dell'incantesimo."]],
          6: [["Trucchetto potente", "Chi supera il tiro salvezza contro un tuo trucchetto subisce comunque metà dei danni."]],
          10: [["Invocazione potenziata", "Aggiungi l'Intelligenza a un tiro di danno di ogni incantesimo di invocazione da mago."]],
          14: [["Sovraccarico", "Un incantesimo da mago dal 1° al 5° livello fa il massimo dei danni; dal secondo uso prima di un riposo lungo ti ferisce."]] }[l] || [];
      },
      privilegi(L, X) {
        const f = [];
        if (L >= 2) f.push(["Esperto di Invocazione", "Copiare nel libro un incantesimo di invocazione costa la metà: 1 ora e 25 mo per livello dell'incantesimo."],
          ["Plasmare incantesimi", "Quando lanci un incantesimo di invocazione che colpisce altre creature che vedi, ne scegli fino a 1 + il livello dell'incantesimo: superano da sole il tiro salvezza e non subiscono danni se ne avrebbero subiti la metà."]);
        if (L >= 6) f.push(["Trucchetto potente", "Chi supera il tiro salvezza contro un tuo trucchetto subisce comunque metà dei danni (se ne fa), ma nessun altro effetto."]);
        if (L >= 10) f.push(["Invocazione potenziata", `${sg(X.M.int)} a un tiro di danno di ogni incantesimo di invocazione da mago che lanci.`]);
        if (L >= 14) f.push(["Sovraccarico", "Quando lanci un incantesimo da mago dal 1° al 5° livello che fa danni, puoi fargli fare il massimo. La prima volta dopo un riposo lungo non costa niente; poi subisci 2d12 danni necrotici per livello dell'incantesimo (3d12 la volta dopo, e così via), senza resistenze né immunità."]);
        return f;
      },
    },
    ...MAGO,
  },
};
