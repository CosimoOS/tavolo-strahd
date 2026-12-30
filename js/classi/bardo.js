/* Bardo (regole libere: SRD 5.1). Sottoclasse: Collegio della Sapienza; gli altri collegi stanno in sottoclassi/bardo.js.
   Gli incantesimi vengono dall'elenco comune (incantesimi.js). Con i Segreti magici il bardo impara incantesimi di
   qualsiasi classe: da quel livello l'elenco tra cui sceglie li comprende tutti (segnati «Segreti magici»).
   Factotum (metà competenza alle prove senza competenza) e la Maestria li calcola la scheda. */
import { sg, SK } from "../regole/base.js";
import { scelteElenco } from "./comune.js";
import { ELENCO, incantesimiDi, trucchettiDi } from "./incantesimi.js";
import { BARDO } from "./sottoclassi/bardo.js";

const CONOSCIUTI = [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22];   // i Segreti magici sono già contati
const conosciuti = l => CONOSCIUTI[Math.max(1, Math.min(20, l)) - 1];
const trucchetti = l => l >= 10 ? 4 : l >= 4 ? 3 : 2;
const dadoIsp = l => l >= 15 ? 12 : l >= 10 ? 10 : l >= 5 ? 8 : 6;      // Ispirazione bardica
const dadoCanto = l => l >= 17 ? 12 : l >= 13 ? 10 : l >= 9 ? 8 : 6;   // Canto di riposo
const riposo = l => l >= 5 ? "breve" : "lungo";                        // Fonte di ispirazione
/* da quando ha i Segreti magici (al 6° con il Collegio della Sapienza, se no al 10°) sceglie tra gli incantesimi di tutti */
const segreti = (l, sotto) => l >= 10 || (sotto === "sapienza" && l >= 6);
const DEGLI_ALTRI = (suoi, tasha) => ELENCO.filter(i => i.liv > 0 && (tasha || i.fonte !== "Tasha") && !suoi.some(x => x.n === i.n)).map(i => ({ ...i, nota: "Segreti magici" }));

export default {
  id: "bardo", nome: "Bardo", dadoVita: 8, pfMedia: 5, ts: ["des", "car"],
  armature: ["leggera"], magia: () => true, incantatore: "pieno",
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: () => 1,
  sottoclasseAl: 3, nomeSottoclasse: "Collegio bardico",
  /* per creare un personaggio nuovo: tre abilità qualsiasi, competenze, dotazione di partenza */
  creazione: {
    abilita: { quante: 3, tra: SK.map(s => s[0]) },
    competenze: [["Armature", "Leggere"], ["Armi", "Semplici, balestre a mano, spade corte, spade lunghe, stocchi"], ["Strumenti", "Tre strumenti musicali, a scelta"]],
    equip: { armi: ["Stocco", "Pugnale"], oggetti: ["Armatura di cuoio", "Liuto", "Dotazione da intrattenitore"], indossa: ["Armatura di cuoio"] },
  },
  /* Factotum: dal 2° livello metà competenza alle prove in cui non si ha competenza */
  factotum: l => l >= 2,

  risorse(L, X) {
    return [{ k: "ispirazione", nome: "Ispirazione bardica", testo: `Azione bonus: un d${dadoIsp(L)} a una creatura entro 18 m, da aggiungere a una prova, un tiro per colpire o un tiro salvezza · riposo ${riposo(L)}`, max: Math.max(1, X.M.car), riposo: riposo(L) }];
  },
  /* incantesimi: CD e quanti se ne conoscono; non si preparano */
  carMagia: "car",
  magiaTesto: (L, X) => `CD ${8 + X.P + X.M.car} · ${sg(X.P + X.M.car)} per colpire`,
  quantiConosciuti: conosciuti,
  quantiTrucchetti: trucchetti,
  maxLivelloIncantesimi: L => Math.min(9, Math.ceil(L / 2)),
  incantesimiClasse: (opz, sotto, L = 1) => { const suoi = incantesimiDi("bardo", opz); return segreti(L, sotto) ? [...suoi, ...DEGLI_ALTRI(suoi, (opz || {}).tasha)] : suoi; },
  trucchettiClasse: opz => trucchettiDi("bardo", opz),

  novita(l, opz = {}) {
    const f = [];
    if (l === 1) f.push(["Incantesimi", "Due trucchetti e quattro incantesimi conosciuti, lanciati con il Carisma: non si preparano, li conosci e basta. Uno strumento musicale ti fa da focus."],
      ["Ispirazione bardica", "Azione bonus: dai un d6 a una creatura entro 18 m; entro 10 minuti lo aggiunge a una prova, un tiro per colpire o un tiro salvezza. Tante volte quant'è il tuo Carisma, per riposo lungo."]);
    if (l === 2) f.push(["Factotum", "Metà del bonus di competenza a tutte le prove in cui non hai competenza: lo aggiunge la scheda."],
      ["Canto di riposo", "Durante un riposo breve, chi ti ascolta e spende dadi vita recupera 1d6 PF in più."]);
    if (l === 2 && opz.tasha) f.push(["Ispirazione magica (Tasha)", "Chi ha un tuo dado di Ispirazione bardica può aggiungerlo anche alle cure o ai danni di un incantesimo che lancia."]);
    if (l === 3) f.push(["Collegio bardico", "Scegli il collegio di cui segui la tradizione, qui sotto."]);
    if (l === 3 || l === 10) f.push(["Maestria", "Scegli qui sotto due abilità in cui hai competenza: il bonus vale doppio."]);
    if (l % 2 && l >= 3 && l <= 17) f.push([`Slot di ${(l + 1) / 2}° livello`, "Puoi imparare incantesimi fino a questo livello."]);
    if ([10, 14, 18].includes(l)) f.push(["Segreti magici", "Due incantesimi di qualsiasi classe, di un livello che puoi lanciare: da adesso li trovi nell'elenco insieme a quelli da bardo."]);
    else if (l > 1 && conosciuti(l) > conosciuti(l - 1)) f.push(["Un incantesimo conosciuto in più", "Lo scegli tra quelli da bardo dei livelli di slot che hai; puoi anche cambiarne uno che conosci già."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (opz.tasha && this.asi.includes(l)) f.push(["Versatilità bardica (Tasha)", "Puoi cambiare un'abilità della Maestria con un'altra in cui sei competente (da «Rivedi le scelte»), oppure un trucchetto da bardo con un altro."]);
    if (l === 4 || l === 10) f.push(["Un trucchetto in più", `Il ${l === 4 ? "terzo" : "quarto"} trucchetto da bardo.`]);
    if ([5, 10, 15].includes(l)) f.push([`Ispirazione bardica: d${dadoIsp(l)}`, "Cresce il dado che regali."]);
    if (l === 5) f.push(["Fonte di ispirazione", "L'Ispirazione bardica torna già con un riposo breve."]);
    if (l === 6) f.push(["Controfascino", "Azione: fino alla fine del tuo prossimo turno tu e gli alleati entro 9 m avete vantaggio ai tiri salvezza contro paura e charme."]);
    if ([9, 13, 17].includes(l)) f.push([`Canto di riposo: d${dadoCanto(l)}`, "Cresce il dado dei PF in più nel riposo breve."]);
    if (l === 20) f.push(["Ispirazione superiore", "Quando tiri l'iniziativa senza usi di Ispirazione bardica, ne recuperi uno."]);
    return f;
  },
  privilegi(L, X, S, opz = {}) {
    const maestrie = [...new Set([...scelteElenco(S, "maestria"), ...((S.chi || {}).maestrie || [])])];
    const f = [["Ispirazione bardica", `Azione bonus: dai un d${dadoIsp(L)} a una creatura entro 18 m che ti sente (non a te). Entro 10 minuti può tirarlo, una volta, e aggiungerlo a una prova di caratteristica, un tiro per colpire o un tiro salvezza, anche dopo aver visto il d20. ${Math.max(1, X.M.car)} ${Math.max(1, X.M.car) > 1 ? "usi" : "uso"} per riposo ${riposo(L)}.`]];
    if (L >= 2) f.push(["Factotum", `Metà del bonus di competenza (${sg(Math.floor(X.P / 2))}) a tutte le prove di caratteristica in cui non hai competenza, iniziativa compresa: già incluso.`],
      ["Canto di riposo", `Durante un riposo breve, tu e gli alleati che ti ascoltate e recuperate PF spendendo dadi vita recuperate 1d${dadoCanto(L)} PF in più.`]);
    if (L >= 2 && opz.tasha) f.push(["Ispirazione magica", "Chi ha un tuo dado di Ispirazione bardica e lancia un incantesimo che cura o ferisce può tirarlo e aggiungerlo ai PF o ai danni di un bersaglio."]);
    if (L >= 3) f.push(["Maestria", maestrie.length ? `Competenza doppia, già inclusa, in: ${maestrie.join(", ")}.` : "Due abilità con competenza doppia: ancora da scegliere, qui sopra in «Da scegliere»."]);
    if (L >= 6) f.push(["Controfascino", "Azione: cominci un'esibizione che dura fino alla fine del tuo prossimo turno. Intanto tu e le creature amiche entro 9 m che ti sentono avete vantaggio ai tiri salvezza contro paura e charme."]);
    if (L >= 10) f.push(["Segreti magici", `${L >= 18 ? "Sei" : L >= 14 ? "Quattro" : "Due"} dei tuoi incantesimi conosciuti possono venire da qualsiasi classe: nell'elenco sono segnati «Segreti magici». Contano come incantesimi da bardo.`]);
    if (L >= 20) f.push(["Ispirazione superiore", "Quando tiri l'iniziativa senza più usi di Ispirazione bardica, ne recuperi uno."]);
    return f;
  },
  /* Maestria: due abilità al 3° livello e altre due al 10° */
  scelte(l) {
    return l === 3 || l === 10 ? [{ id: "maestria", tipo: "maestria", titolo: "Maestria: due abilità", quante: 2 }] : [];
  },

  sottoclassi: {
    sapienza: {
      nome: "Collegio della Sapienza", testo: "Sa un po' di tutto: più abilità, parole che fanno sbagliare i nemici e incantesimi presi dalle altre classi.",
      /* Segreti magici aggiuntivi: dal 6° livello due incantesimi conosciuti in più, di qualsiasi classe */
      incantesimiInPiu: l => l >= 6 ? 2 : 0,
      novita(l) {
        return { 3: [["Competenze bonus", "Competenza in tre abilità a tua scelta: sceglile qui sotto."],
            ["Parole taglienti", "Reazione: spendi un'Ispirazione bardica e sottrai il dado a un tiro per colpire, una prova o un tiro di danno di una creatura entro 18 m."]],
          6: [["Segreti magici aggiuntivi", "Due incantesimi in più, di qualsiasi classe: non contano nel totale di quelli conosciuti e da adesso li trovi nell'elenco insieme a quelli da bardo."]],
          14: [["Abilità impareggiabile", "Quando fai una prova di caratteristica puoi spendere un'Ispirazione bardica e aggiungere il dado al tuo tiro."]] }[l] || [];
      },
      scelte(l) {
        return l === 3 ? [{ id: "abilita-sapienza", tipo: "abilita", titolo: "Competenze bonus: tre abilità", quante: 3 }] : [];
      },
      privilegi(L, X, S) {
        const abilita = scelteElenco(S, "abilita-sapienza");
        const f = [["Competenze bonus", abilita.length ? `Competenza, già inclusa, in: ${abilita.join(", ")}.` : "Competenza in tre abilità: ancora da scegliere, qui sopra in «Da scegliere»."], ["Parole taglienti", `Reazione, quando una creatura che vedi entro 18 m fa un tiro per colpire, una prova di caratteristica o un tiro di danno: spendi un uso di Ispirazione bardica e sottrai il d${dadoIsp(L)} al suo tiro, dopo che ha tirato ma prima di conoscere l'esito. Non funziona su chi non ti sente o è immune allo charme.`]];
        if (L >= 6) f.push(["Segreti magici aggiuntivi", "Due incantesimi in più, di qualsiasi classe e di un livello che puoi lanciare: nell'elenco sono segnati «Segreti magici». Contano come incantesimi da bardo e sono già aggiunti al totale di quelli che conosci."]);
        if (L >= 14) f.push(["Abilità impareggiabile", `Quando fai una prova di caratteristica puoi spendere un uso di Ispirazione bardica e aggiungere il d${dadoIsp(L)} al tiro: lo decidi dopo aver tirato, prima di conoscere l'esito.`]);
        return f;
      },
    },
    ...BARDO,
  },
};
