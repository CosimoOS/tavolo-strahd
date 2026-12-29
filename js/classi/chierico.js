/* Chierico (regole libere: SRD 5.1). Sottoclasse: Dominio della Vita; gli altri domini stanno in sottoclassi/chierico.js.
   Gli incantesimi vengono dall'elenco comune (incantesimi.js); quelli del dominio sono sempre pronti e non contano
   tra i preparati. Incanalare divinità è una risorsa della scheda; il Colpo divino si accende nella finestra dell'attacco. */
import { sg } from "../regole/base.js";
import { incantesimiDi, trucchettiDi, semprePronti } from "./incantesimi.js";
import { colpiBenedetti, perRiposo } from "./comune.js";
import { CHIERICO } from "./sottoclassi/chierico.js";

const trucchetti = l => l >= 10 ? 5 : l >= 4 ? 4 : 3;
const canali = l => l >= 18 ? 3 : l >= 6 ? 2 : l >= 2 ? 1 : 0;                                          // Incanalare divinità
const gs = l => l >= 17 ? "4" : l >= 14 ? "3" : l >= 11 ? "2" : l >= 8 ? "1" : l >= 5 ? "1/2" : "";   // Distruggere non morti
const imbrigliare = l => l >= 18 ? 3 : l >= 6 ? 2 : 1;                                                   // Imbrigliare il potere divino (Tasha)
/* gli incantesimi di dominio: due per ogni livello di incantesimo, dal 1° al 5° (ai livelli da chierico 1, 3, 5, 7, 9) */
const DOMINIO = { vita: ["Benedizione", "Cura ferite", "Ristorare inferiore", "Arma spirituale", "Faro di speranza", "Rinascita", "Interdizione alla morte", "Guardiano della fede", "Cura ferite di massa", "Rianimare morti"] };
const delDominio = (sotto, L) => (DOMINIO[sotto] || []).slice(0, 2 * Math.min(5, Math.ceil(L / 2)));

export default {
  id: "chierico", nome: "Chierico", dadoVita: 8, pfMedia: 5, ts: ["sag", "car"],
  armature: ["leggera", "media"], magia: () => true, incantatore: "pieno",
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: () => 1,
  sottoclasseAl: 1, nomeSottoclasse: "Dominio divino",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza */
  creazione: {
    abilita: { quante: 2, tra: ["Intuizione", "Medicina", "Persuasione", "Religione", "Storia"] },
    competenze: [["Armature", "Leggere e medie, scudi"], ["Armi", "Semplici"]],
    equip: { armi: ["Mazza", "Balestra leggera"], oggetti: ["Corazza di scaglie", "Scudo", "Quadrelli ×20", "Simbolo sacro", "Dotazione da sacerdote"], indossa: ["Corazza di scaglie", "Scudo"] },
  },

  risorse(L, X, S, opz = {}) {
    const r = [];
    if (L >= 2) r.push({ k: "canale", nome: "Incanalare divinità", testo: "Scacciare non morti, o l'effetto del tuo dominio · riposo breve", max: canali(L), riposo: "breve" });
    if (L >= 2 && opz.tasha) r.push({ k: "imbrigliareChierico", nome: "Imbrigliare il potere divino", testo: "Azione bonus: uno slot in cambio di un uso di Incanalare divinità · riposo lungo", max: imbrigliare(L), riposo: "lungo", insieme: "canale" });
    if (L >= 10) r.push({ k: "intervento", nome: "Intervento divino", testo: `Azione: chiedi aiuto al tuo dio${L >= 20 ? ", che risponde sempre" : ` (d100: risponde con ${L} o meno)`} · riposo lungo; 7 giorni se risponde`, max: 1, riposo: "lungo" });
    return r;
  },
  /* incantesimi: CD e quanti se ne preparano ogni giorno (Saggezza + livello), scelti da tutto l'elenco da chierico */
  carMagia: "sag",
  magiaTesto: (L, X) => `CD ${8 + X.P + X.M.sag} · ${sg(X.P + X.M.sag)} per colpire`,
  quantiPreparati: (L, X) => Math.max(1, X.M.sag + L),
  quantiTrucchetti: trucchetti,
  maxLivelloIncantesimi: L => Math.min(9, Math.ceil(L / 2)),
  /* quelli del dominio sono già pronti: non si scelgono tra i preparati */
  incantesimiClasse: (opz, sotto, L = 1) => { const fissi = delDominio(sotto, L); return incantesimiDi("chierico", opz).filter(i => !fissi.includes(i.n)); },
  incantesimiSottoclasse: (sotto, L) => semprePronti(delDominio(sotto, L)),
  trucchettiClasse: opz => trucchettiDi("chierico", opz),

  /* Colpi benedetti (Tasha), se lo si è scelto al posto di ciò che il dominio dà all'8° livello */
  extraDanni: (L, X, S, opz) => L >= 8 && colpiBenedetti(S, opz) ? [{ id: "colpi-benedetti", nome: "Colpi benedetti", parti: [{ n: 1, f: 8, t: "radianti" }], volte: "turno", nota: "una volta per turno, con un'arma o un trucchetto" }] : [],

  novita(l, opz = {}) {
    const f = [];
    if (l === 1) f.push(["Dominio divino", "Scegli il dominio del tuo dio, qui sotto: ti dà incantesimi sempre pronti e privilegi suoi."],
      ["Incantesimi", "Tre trucchetti; ogni giorno prepari gli incantesimi che vuoi tra tutti quelli da chierico (Saggezza + livello). Un simbolo sacro ti fa da focus."]);
    if (l === 2) f.push(["Incanalare divinità", "Una volta per riposo breve: Scacciare non morti, o l'effetto del tuo dominio."],
      ["Scacciare non morti", "Azione: i non morti entro 9 m che ti vedono o ti sentono fanno un tiro salvezza su Saggezza o sono scacciati per 1 minuto."]);
    if (l === 2 && opz.tasha) f.push(["Imbrigliare il potere divino (Tasha)", "Azione bonus: spendi un uso di Incanalare divinità e recuperi uno slot, non oltre metà del tuo bonus di competenza. Una volta per riposo lungo; due dal 6° livello, tre dal 18°."]);
    if (l % 2 && l >= 3 && l <= 17) f.push([`Slot di ${(l + 1) / 2}° livello`, "Puoi preparare incantesimi fino a questo livello."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (opz.tasha && this.asi.includes(l)) f.push(["Trucchetti versatili (Tasha)", "Puoi cambiare un trucchetto da chierico che conosci con un altro."]);
    if (l === 4 || l === 10) f.push(["Un trucchetto in più", `Il ${l === 4 ? "quarto" : "quinto"} trucchetto da chierico.`]);
    if (l === 5) f.push(["Distruggere non morti", "I non morti di grado di sfida 1/2 o inferiore che falliscono il tiro contro Scacciare non morti sono distrutti."]);
    if ([8, 11, 14, 17].includes(l)) f.push([`Distruggere non morti (grado di sfida ${gs(l)})`, "Distruggi non morti più potenti."]);
    if (l === 6 || l === 18) f.push([`Incanalare divinità: ${canali(l)} usi`, "Un uso in più tra un riposo breve e l'altro."]);
    if (l === 10) f.push(["Intervento divino", "Azione: chiedi aiuto al tuo dio e tiri un d100; se il risultato è pari o inferiore al tuo livello da chierico, interviene."]);
    if (l === 20) f.push(["Intervento divino migliorato", "Il tuo dio risponde sempre, senza tirare."]);
    return f;
  },
  privilegi(L, X, S, opz = {}) {
    const cd = 8 + X.P + X.M.sag;
    const f = [["Incantesimi da chierico", `Ogni giorno, dopo un riposo lungo, prepari ${Math.max(1, X.M.sag + L)} incantesimi scelti tra tutti quelli da chierico; quelli del dominio sono sempre pronti e non contano. Quelli con «rituale» li lanci come rituali se li hai preparati.`]];
    if (L >= 2) f.push(["Incanalare divinità", `${canali(L)} ${canali(L) > 1 ? "usi" : "uso"} per riposo breve o lungo: Scacciare non morti, oppure l'effetto del tuo dominio. CD ${cd} quando chiede un tiro salvezza.`],
      ["Scacciare non morti", `Azione, Incanalare divinità: ogni non morto entro 9 m che ti vede o ti sente fa un tiro salvezza su Saggezza CD ${cd}. Se fallisce è scacciato per 1 minuto o finché non subisce danni: deve allontanarsi da te, non può avvicinarsi a meno di 9 m e non ha reazioni.${L >= 5 ? ` Distruggere non morti: se ha grado di sfida ${gs(L)} o inferiore viene distrutto.` : ""}`]);
    if (L >= 2 && opz.tasha) f.push(["Imbrigliare il potere divino", `Azione bonus e un uso di Incanalare divinità: recuperi uno slot fino al ${Math.ceil(X.P / 2)}° livello. ${perRiposo(imbrigliare(L))}`]);
    if (L >= 8 && colpiBenedetti(S, opz)) f.push(["Colpi benedetti", "Una volta per turno, quando fai danni con un trucchetto o con un'arma: +1d8 danni radianti."]);
    if (L >= 10) f.push(["Intervento divino", `Azione: descrivi l'aiuto che chiedi al tuo dio${L >= 20 ? ": interviene sempre" : ` e tira un d100: con ${L} o meno interviene`}; decide il master come (l'effetto di un incantesimo da chierico è l'esempio tipico). Se interviene, non puoi riprovare per 7 giorni; se no, dopo un riposo lungo.`]);
    return f;
  },

  scelte: (l, S, opz) => l === 8 && opz.tasha ? [{ id: "colpi-benedetti", predefinita: "no", titolo: "Colpi benedetti (Tasha) al posto di ciò che ti dà il dominio?",
    opzioni: [{ id: "no", nome: "Tieni quello del tuo dominio", testo: "Colpo divino, o Incantesimi potenti." }, { id: "si", nome: "Usa Colpi benedetti", testo: "Una volta per turno +1d8 danni radianti, con un trucchetto o con un'arma." }] }] : [],

  sottoclassi: {
    vita: {
      nome: "Dominio della Vita", testo: "Il guaritore per eccellenza: le tue cure valgono di più, e porti anche le armature pesanti.",
      armature: ["pesante"],
      /* Colpo divino: dall'8° livello, una volta per turno, danni radianti in più con un'arma */
      extraDanni: (l, X, S, opz) => l >= 8 && !colpiBenedetti(S, opz) ? [{ id: "colpo-divino", nome: "Colpo divino", parti: [{ n: l >= 14 ? 2 : 1, f: 8, t: "radianti" }], volte: "turno", nota: "una volta per turno, con un'arma" }] : [],
      novita(l) {
        return { 1: [["Incantesimi di dominio", "Benedizione e Cura ferite sono sempre pronti; salendo se ne aggiungono altri due a ogni livello di incantesimo, fino al 5°."],
            ["Competenza bonus", "Competenza nelle armature pesanti."],
            ["Discepolo della vita", "I tuoi incantesimi di cura dal 1° livello in su curano 2 + il livello dell'incantesimo PF in più."]],
          2: [["Incanalare divinità: Preservare vita", "Azione: curi 5 × il livello da chierico PF, divisi come vuoi tra le creature entro 9 m (ognuna non oltre metà dei suoi PF massimi)."]],
          6: [["Guaritore benedetto", "Quando curi qualcun altro con un incantesimo, recuperi anche tu 2 + il livello dell'incantesimo PF."]],
          8: [["Colpo divino", "Una volta per turno, quando colpisci con un'arma: +1d8 danni radianti."]],
          14: [["Colpo divino: 2d8", "I danni radianti in più diventano 2d8."]],
          17: [["Guarigione suprema", "Quando un tuo incantesimo cura tirando dadi, vale sempre il massimo di ogni dado."]] }[l] || [];
      },
      privilegi(L, X, S, opz) {
        const f = [["Incantesimi di dominio", `Sempre pronti, senza contare tra i preparati: ${delDominio("vita", L).join(", ")}.`],
          ["Competenza bonus", "Competenza nelle armature pesanti."],
          ["Discepolo della vita", "Quando un tuo incantesimo dal 1° livello in su restituisce PF a una creatura, ne restituisce 2 + il livello dell'incantesimo in più."]];
        if (L >= 2) f.push(["Incanalare divinità: Preservare vita", `Azione: ${5 * L} PF da dividere come vuoi tra le creature entro 9 m; nessuna può superare la metà dei suoi PF massimi. Non funziona su non morti e costrutti.`]);
        if (L >= 6) f.push(["Guaritore benedetto", "Quando lanci un incantesimo dal 1° livello in su che restituisce PF a un'altra creatura, recuperi anche tu 2 + il livello dell'incantesimo PF."]);
        if (L >= 8 && !colpiBenedetti(S, opz)) f.push(["Colpo divino", `Una volta per turno, quando colpisci con un attacco con un'arma: +${L >= 14 ? 2 : 1}d8 danni radianti. Si accende nella finestra dell'attacco.`]);
        if (L >= 17) f.push(["Guarigione suprema", "Quando un tuo incantesimo restituisce PF tirando dadi, al posto di tirare vale il massimo di ogni dado."]);
        return f;
      },
    },
    ...CHIERICO,
  },
};
