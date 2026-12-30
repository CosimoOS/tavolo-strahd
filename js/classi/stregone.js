/* Stregone (regole libere: SRD 5.1), con le alternative di Tasha. Sottoclassi: Discendenza Draconica qui sotto, le altre in
   sottoclassi/stregone.js.
   Gli incantesimi vengono dall'elenco comune (incantesimi.js); i punti stregoneria sono la riserva della scheda.
   La Resilienza draconica (CA 13 + Destrezza senza armatura, un punto ferita in più a ogni livello) la calcola la scheda. */
import { sg } from "../regole/base.js";
import { scelta, scelteElenco } from "./comune.js";
import { incantesimiDi, trucchettiDi } from "./incantesimi.js";
import { STREGONE } from "./sottoclassi/stregone.js";

const CONOSCIUTI = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 14, 15, 15, 15, 15];
const conosciuti = l => CONOSCIUTI[Math.max(1, Math.min(20, l)) - 1];
const trucchetti = l => l >= 10 ? 6 : l >= 4 ? 5 : 4;
const nMetamagia = l => l === 3 ? 2 : l === 10 || l === 17 ? 1 : 0;   // quante opzioni si scelgono arrivando a quel livello

/* Metamagia: [nome-chiave, nome, quanto costa, cosa fa, solo con Tasha]. X sono i numeri della scheda: mentre si sceglie non ci sono, e restano le parole. */
const carisma = X => X ? Math.max(1, X.M.car) : "il modificatore di Carisma (minimo 1)";
const METAMAGIA = [
  ["accurato", "Incantesimo accurato", "1 punto stregoneria", X => `Quando l'incantesimo impone un tiro salvezza ad altre creature, alcune a tua scelta lo superano da sole: al massimo ${carisma(X)}.`],
  ["distante", "Incantesimo distante", "1 punto stregoneria", () => "Raddoppi la gittata dell'incantesimo; se è a contatto, arriva a 9 m."],
  ["potenziato", "Incantesimo potenziato", "1 punto stregoneria", X => `Ritiri alcuni dadi di danno dell'incantesimo e tieni i nuovi risultati: al massimo ${carisma(X)}. Vale anche insieme a un'altra opzione.`],
  ["esteso", "Incantesimo esteso", "1 punto stregoneria", () => "Raddoppi la durata di un incantesimo che dura almeno 1 minuto, fino a 24 ore."],
  ["intensificato", "Incantesimo intensificato", "3 punti stregoneria", () => "Un bersaglio dell'incantesimo ha svantaggio al primo tiro salvezza per resistergli."],
  ["rapido", "Incantesimo rapido", "2 punti stregoneria", () => "Un incantesimo che richiede 1 azione lo lanci con l'azione bonus."],
  ["celato", "Incantesimo celato", "1 punto stregoneria", () => "Lanci l'incantesimo senza componenti verbali né somatiche."],
  ["raddoppiato", "Incantesimo raddoppiato", "Da 1 a 9 punti stregoneria, quanto il livello dell'incantesimo (1 per un trucchetto)", () => "Un incantesimo che può bersagliare una sola creatura, e non ha gittata «sé», ne colpisce anche una seconda entro gittata."],
  ["mirato", "Incantesimo mirato", "2 punti stregoneria", () => "Il tiro per colpire di un tuo incantesimo va a vuoto: ritiri il d20 e tieni il nuovo risultato. Vale anche insieme a un'altra opzione.", true],
  ["trasmutato", "Incantesimo trasmutato", "1 punto stregoneria", () => "Un incantesimo che fa danni da acido, freddo, fulmine, fuoco, tuono o veleno li fa di un altro tipo tra questi.", true],
];
/* Antenato draconico: [nome-chiave, drago, tipo di danno] */
const DRAGHI = [["nero", "Nero", "acido"], ["blu", "Blu", "fulmine"], ["ottone", "Ottone", "fuoco"], ["bronzo", "Bronzo", "fulmine"], ["rame", "Rame", "acido"],
  ["oro", "Oro", "fuoco"], ["verde", "Verde", "veleno"], ["rosso", "Rosso", "fuoco"], ["argento", "Argento", "freddo"], ["bianco", "Bianco", "freddo"]];

export default {
  id: "stregone", nome: "Stregone", dadoVita: 6, pfMedia: 4, ts: ["cos", "car"],
  armature: [], magia: () => true, incantatore: "pieno",
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: () => 1,
  sottoclasseAl: 1, nomeSottoclasse: "Origine stregonesca",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza.
     I pugnali sono due: uno entra nello zaino insieme all'arma, l'altro da qui. */
  creazione: {
    abilita: { quante: 2, tra: ["Arcano", "Inganno", "Intimidire", "Intuizione", "Persuasione", "Religione"] },
    competenze: [["Armature", "Nessuna"], ["Armi", "Balestre leggere, bastoni ferrati, dardi, fionde, pugnali"]],
    equip: { armi: ["Balestra leggera", "Pugnale"], oggetti: ["Quadrelli ×20", "Pugnale", "Borsa per componenti", "Dotazione da avventuriero"], indossa: [] },
  },

  /* i punti stregoneria: uno per livello dal 2° */
  riserva: L => L >= 2 ? { k: "stregoneria", nome: "Punti stregoneria", testo: `${L >= 3 ? "Metamagia e Incantesimi flessibili" : "Incantesimi flessibili"} · tornano con un riposo lungo`, max: L, riposo: "lungo" } : null,
  /* incantesimi: CD e quanti se ne conoscono; non si preparano */
  carMagia: "car",
  magiaTesto: (L, X) => `CD ${8 + X.P + X.M.car} · ${sg(X.P + X.M.car)} per colpire`,
  quantiConosciuti: conosciuti,
  quantiTrucchetti: trucchetti,
  maxLivelloIncantesimi: L => Math.min(9, Math.ceil(L / 2)),
  incantesimiClasse: opz => incantesimiDi("stregone", opz),
  trucchettiClasse: opz => trucchettiDi("stregone", opz),

  novita(l, opz = {}) {
    const f = [];
    if (l === 1) f.push(["Origine stregonesca", "Scegli da dove viene la tua magia, qui sotto."],
      ["Incantesimi", "Quattro trucchetti e due incantesimi conosciuti, lanciati con il Carisma: non si preparano, li conosci e basta."]);
    if (l === 2) f.push(["Fonte di magia", "Un punto stregoneria per livello da stregone. Incantesimi flessibili: con l'azione bonus i punti diventano uno slot, o uno slot diventa punti."]);
    if (l === 3) f.push(["Metamagia", "Due modi di piegare un incantesimo mentre lo lanci, spendendo punti stregoneria: sceglili qui sotto."]);
    if (l === 10 || l === 17) f.push(["Metamagia: un'altra opzione", "La scegli qui sotto."]);
    if (l % 2 && l >= 3 && l <= 17) f.push([`Slot di ${(l + 1) / 2}° livello`, "Puoi imparare incantesimi fino a questo livello."]);
    if (l > 1 && conosciuti(l) > conosciuti(l - 1)) f.push(["Un incantesimo conosciuto in più", "Lo scegli tra quelli da stregone dei livelli di slot che hai; puoi anche cambiarne uno che conosci già."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 4 || l === 10) f.push(["Un trucchetto in più", `Il ${l === 4 ? "quinto" : "sesto"} trucchetto da stregone.`]);
    if (opz.tasha && this.asi.includes(l)) f.push(["Stregoneria versatile (Tasha)", "Puoi cambiare un'opzione di Metamagia con un'altra (da «Rivedi le scelte»), oppure un trucchetto da stregone con un altro."]);
    if (opz.tasha && l === 5) f.push(["Guida magica (Tasha)", "Quando fallisci una prova, con 1 punto stregoneria ritiri il d20 e tieni il nuovo risultato."]);
    if (l === 20) f.push(["Ripristino stregonesco", "Con un riposo breve recuperi 4 punti stregoneria."]);
    return f;
  },
  privilegi(L, X, S, opz = {}) {
    const f = [], prese = scelteElenco(S, "metamagia");
    if (L >= 2) f.push(["Fonte di magia", `${L} punti stregoneria, che tornano con un riposo lungo. Incantesimi flessibili, azione bonus: crei uno slot spendendo punti (1° livello: 2 punti, 2°: 3, 3°: 5, 4°: 6, 5°: 7; lo slot svanisce al riposo lungo) oppure consumi uno slot e ottieni punti pari al suo livello, senza mai superare ${L}.`]);
    if (L >= 3) f.push(["Metamagia", `Mentre lanci un incantesimo spendi punti stregoneria per cambiarlo: una sola opzione per incantesimo, salvo dove è scritto altrimenti.${prese.length ? "" : " Le opzioni sono ancora da scegliere."}`],
      ...METAMAGIA.filter(m => prese.includes(m[0])).map(([, nome, costo, testo]) => [`Metamagia: ${nome}`, `${costo}. ${testo(X)}`]));
    if (L >= 5 && opz.tasha) f.push(["Guida magica", "1 punto stregoneria, quando fallisci una prova di caratteristica: ritiri il d20 e tieni il nuovo risultato."]);
    if (L >= 20) f.push(["Ripristino stregonesco", "Con un riposo breve recuperi 4 punti stregoneria."]);
    return f;
  },
  /* Metamagia: due opzioni al 3° livello, un'altra al 10° e al 17°, tra quelle non ancora prese */
  scelte(l, S, opz = {}) {
    const n = nMetamagia(l), prese = scelteElenco(S, "metamagia");
    return n ? [{ id: "metamagia", titolo: n > 1 ? "Metamagia: due opzioni" : "Metamagia: un'altra opzione", quante: n,
      opzioni: METAMAGIA.filter(m => !prese.includes(m[0]) && (opz.tasha || !m[4])).map(([id, nome, costo, testo]) => ({ id, nome, testo: `${costo}. ${testo()}` })) }] : [];
  },

  sottoclassi: {
    draconica: {
      nome: "Discendenza Draconica", testo: "Sangue di drago nelle vene: scaglie al posto dell'armatura, più punti ferita e un elemento che ti obbedisce.",
      /* Resilienza draconica: CA 13 + Des senza armatura e un punto ferita massimo in più a ogni livello da stregone */
      caSenzaArmatura: { nome: "Resilienza draconica", base: 13 }, pfPerLivello: 1,
      novita(l) {
        return { 1: [["Antenato draconico", "Scegli il drago da cui discendi, qui sotto: decide il tuo elemento. Impari il Draconico."],
            ["Resilienza draconica", "Senza armatura la CA è 13 + Destrezza; un punto ferita massimo in più a ogni livello da stregone."]],
          6: [["Affinità elementale", "Aggiungi il Carisma a un tiro di danno degli incantesimi del tuo elemento; con 1 punto stregoneria resisti a quel danno per 1 ora."]],
          14: [["Ali di drago", "Azione bonus: ti spuntano ali di drago e voli alla tua velocità."]],
          18: [["Presenza draconica", "Azione, 5 punti stregoneria: un'aura di 18 m che affascina o spaventa i nemici per 1 minuto."]] }[l] || [];
      },
      scelte(l) {
        return l === 1 ? [{ id: "antenato-draconico", titolo: "Antenato draconico",
          opzioni: DRAGHI.map(([id, nome, danno]) => ({ id, nome: `${nome} (${danno})`, testo: `Il tuo elemento è il danno da ${danno}: dal 6° livello i tuoi incantesimi di quel tipo colpiscono più forte e puoi resistergli.` })) }] : [];
      },
      privilegi(L, X, S) {
        const d = DRAGHI.find(x => x[0] === scelta(S, "antenato-draconico")), danni = d ? `danni da ${d[2]}` : "danni del tuo elemento";
        const f = [[d ? `Antenato draconico: ${d[1]}` : "Antenato draconico", `${d ? `Elemento: ${d[2]}` : "Drago ancora da scegliere"}. Parli, leggi e scrivi il Draconico; nelle prove di Carisma con i draghi il bonus di competenza vale doppio, quando si applica.`],
          ["Resilienza draconica", `Senza armatura la CA è 13 + Destrezza (${13 + X.M.des}), già inclusa. +${L} PF massimi in tutto, uno per livello da stregone: li aggiunge la scheda quando sali.`]];
        if (L >= 6) f.push(["Affinità elementale", `Quando lanci un incantesimo che fa ${danni}, aggiungi ${sg(X.M.car)} a un suo tiro di danno; in quel momento puoi spendere 1 punto stregoneria per resistere a quei danni per 1 ora.`]);
        if (L >= 14) f.push(["Ali di drago", "Azione bonus: ti spuntano ali di drago e voli alla tua velocità, finché non le congedi con un'altra azione bonus. Non spuntano sotto un'armatura, se non è fatta apposta."]);
        if (L >= 18) f.push(["Presenza draconica", `Azione, 5 punti stregoneria: un'aura di 18 m di soggezione o di paura, per 1 minuto (concentrazione). Ogni creatura ostile che vi inizia il turno: tiro salvezza su Saggezza CD ${8 + X.P + X.M.car} o affascinata (soggezione) o spaventata (paura) finché dura l'aura; chi lo supera ne è immune per 24 ore.`]);
        return f;
      },
    },
    ...STREGONE,
  },
};
