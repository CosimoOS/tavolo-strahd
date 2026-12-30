/* Barbaro (regole libere: SRD 5.1). Sottoclasse: Cammino del Berserker; gli altri cammini stanno in sottoclassi/barbaro.js.
   La Difesa senza armatura (10 + Destrezza + Costituzione, anche con lo scudo) la calcola la scheda.
   I danni dell'ira e il Movimento veloce restano un testo: si aggiungono a mano. */
import { BARBARO } from "./sottoclassi/barbaro.js";

const ire = l => l >= 17 ? 6 : l >= 12 ? 5 : l >= 6 ? 4 : l >= 3 ? 3 : 2;   // al 20° livello non hanno più limite
const danni = l => l >= 16 ? 4 : l >= 9 ? 3 : 2;                            // danni in più mentre è in ira
const brutale = l => l >= 17 ? 3 : l >= 13 ? 2 : l >= 9 ? 1 : 0;            // dadi in più sui critici
const dadi = n => `${["", "un dado", "due dadi", "tre dadi"][n]} dell'arma in più`;

export default {
  id: "barbaro", nome: "Barbaro", dadoVita: 12, pfMedia: 7, ts: ["for", "cos"],
  armature: ["leggera", "media"], magia: () => false,
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: l => l >= 5 ? 2 : 1,
  sottoclasseAl: 3, nomeSottoclasse: "Cammino primordiale",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza.
     Le asce sono due e i giavellotti quattro: uno di ciascuno entra nello zaino insieme all'arma, gli altri da qui. */
  creazione: {
    abilita: { quante: 2, tra: ["Addestrare animali", "Atletica", "Intimidire", "Natura", "Percezione", "Sopravvivenza"] },
    competenze: [["Armature", "Leggere e medie, scudi"], ["Armi", "Semplici e da guerra"]],
    equip: { armi: ["Ascia bipenne", "Ascia", "Giavellotto"], oggetti: ["Ascia", "Giavellotto ×3", "Dotazione da esploratore"], indossa: [] },
  },
  /* Difesa senza armatura: 10 + Des + Cos; lo scudo si può tenere */
  caSenzaArmatura: { nome: "Difesa senza armatura", car: "cos" },

  risorse(L) {
    return L >= 20 ? [] : [{ k: "ira", nome: "Ira", testo: `Azione bonus, 1 minuto: +${danni(L)} ai danni in mischia con la Forza, resistenza a contundenti, perforanti e taglienti · riposo lungo`, max: ire(L), riposo: "lungo" }];
  },
  atkNota: L => `In ira: +${danni(L)} ai danni con le armi da mischia che usano la Forza.${L >= 2 ? " Attacco irruento: vantaggio ai tuoi attacchi in mischia con la Forza per questo turno; fino al tuo prossimo turno chi ti attacca ha vantaggio." : ""}${brutale(L) ? ` Critico brutale: ${dadi(brutale(L))} sui critici in mischia.` : ""}`,

  /* Conoscenza primordiale (Tasha): un'altra abilità da barbaro al 3° e al 10° livello */
  scelte(l, S, opz) { return opz.tasha && (l === 3 || l === 10) ? [{ id: "abilita-primordiale", tipo: "abilita", quante: 1, tra: this.creazione.abilita.tra, titolo: "Conoscenza primordiale (Tasha): un'altra abilità" }] : []; },

  novita(l, opz = {}) {
    const f = [];
    if (l === 1) f.push(["Ira", "Azione bonus: per 1 minuto +2 ai danni in mischia con la Forza, vantaggio a prove e tiri salvezza su Forza, resistenza ai danni contundenti, perforanti e taglienti. Due volte per riposo lungo."],
      ["Difesa senza armatura", "Senza armatura la CA è 10 + Destrezza + Costituzione, anche con lo scudo."]);
    if (l === 2) f.push(["Attacco irruento", "Vantaggio ai tuoi attacchi in mischia con la Forza per un turno; in cambio chi ti attacca ha vantaggio fino al tuo prossimo turno."],
      ["Percezione del pericolo", "Vantaggio ai tiri salvezza su Destrezza contro ciò che vedi arrivare: trappole, incantesimi."]);
    if (l === 3) f.push(["Cammino primordiale", "Scegli il cammino che dà forma alla tua ira, qui sotto."]);
    if (opz.tasha && (l === 3 || l === 10)) f.push(["Conoscenza primordiale (Tasha)", "Competenza in un'altra abilità da barbaro: sceglila qui sotto."]);
    if (opz.tasha && l === 7) f.push(["Balzo istintivo (Tasha)", "Quando entri in ira ti muovi subito, fino a metà della tua velocità, con la stessa azione bonus."]);
    if ([3, 6, 12, 17].includes(l)) f.push([`Ira: ${ire(l)} volte`, "Un uso in più tra un riposo lungo e l'altro."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 5) f.push(["Attacco extra", "Due attacchi quando usi l'azione di attacco."],
      ["Movimento veloce", "+3 m di velocità se non indossi un'armatura pesante: la scheda li conta da sola."]);
    if (l === 7) f.push(["Istinto ferino", "Vantaggio ai tiri di iniziativa. Se sei sorpreso agisci lo stesso, purché per prima cosa entri in ira."]);
    if (l === 9 || l === 16) f.push([`Danni dell'ira: +${danni(l)}`, "Cresce il bonus ai danni mentre sei in ira."]);
    if ([9, 13, 17].includes(l)) f.push([`Critico brutale${brutale(l) > 1 ? ` (${brutale(l)} dadi)` : ""}`, `Sui colpi critici in mischia tiri ${dadi(brutale(l))}.`]);
    if (l === 11) f.push(["Ira implacabile", "Se scendi a 0 PF mentre sei in ira e non muori sul colpo: tiro salvezza su Costituzione CD 10 per restare a 1 PF. La CD sale di 5 a ogni uso, fino al prossimo riposo."]);
    if (l === 15) f.push(["Ira persistente", "L'ira finisce prima del tempo solo se perdi i sensi o se decidi tu di terminarla."]);
    if (l === 18) f.push(["Potenza indomabile", "Se il totale di una prova di Forza è più basso del tuo punteggio di Forza, vale il punteggio."]);
    if (l === 20) f.push(["Campione primordiale", "Forza e Costituzione aumentano di 4, fino a un massimo di 24: correggi i due punteggi sulla scheda. L'ira non ha più un limite di usi."]);
    return f;
  },
  velocita: L => L >= 5 ? { nome: "Movimento veloce", metri: 3, senza: "pesante" } : null,
  privilegi(L, X, S, opz = {}) {
    const f = [["Ira", `Azione bonus, ${L >= 20 ? "senza limite di usi" : `${ire(L)} volte per riposo lungo`}. Per 1 minuto, se non indossi un'armatura pesante: vantaggio a prove e tiri salvezza su Forza, +${danni(L)} ai danni con le armi da mischia che usano la Forza, resistenza ai danni contundenti, perforanti e taglienti. Niente incantesimi né concentrazione. Finisce prima se perdi i sensi${L >= 15 ? " o se la termini tu (azione bonus)" : ", se chiudi un turno senza aver attaccato un nemico o subito danni dal turno precedente, o se la termini tu (azione bonus)"}.`],
      ["Difesa senza armatura", `Senza armatura la CA è 10 + Destrezza + Costituzione (${10 + X.M.des + X.M.cos}), già inclusa; lo scudo si può tenere.`]];
    if (L >= 2) f.push(["Attacco irruento", "Al primo attacco del turno puoi attaccare senza badare alla difesa: vantaggio ai tiri per colpire in mischia con la Forza per questo turno, ma fino al tuo prossimo turno i tiri per colpire contro di te hanno vantaggio."],
      ["Percezione del pericolo", "Vantaggio ai tiri salvezza su Destrezza contro gli effetti che vedi arrivare (trappole, incantesimi), se non sei accecato, assordato o incapacitato."]);
    if (L >= 5) f.push(["Attacco extra", "Due attacchi quando usi l'azione di attacco."],
      ["Movimento veloce", "+3 m di velocità se non indossi un'armatura pesante, già inclusi."]);
    if (L >= 7) f.push(["Istinto ferino", "Vantaggio ai tiri di iniziativa. Se all'inizio di uno scontro sei sorpreso e non incapacitato, nel primo turno agisci normalmente, purché per prima cosa entri in ira."]);
    if (L >= 7 && opz.tasha) f.push(["Balzo istintivo", "Nell'azione bonus con cui entri in ira è compreso un movimento fino a metà della tua velocità."]);
    if (L >= 9) f.push(["Critico brutale", `Sui colpi critici in mischia tiri ${dadi(brutale(L))}.`]);
    if (L >= 11) f.push(["Ira implacabile", "Se scendi a 0 PF mentre sei in ira e non muori sul colpo: tiro salvezza su Costituzione CD 10; se riesci resti a 1 PF. La CD sale di 5 a ogni uso e torna a 10 dopo un riposo breve o lungo."]);
    if (L >= 15) f.push(["Ira persistente", "L'ira finisce prima del tempo solo se perdi i sensi o se decidi tu di terminarla."]);
    if (L >= 18) f.push(["Potenza indomabile", `Se il totale di una prova di Forza è più basso del tuo punteggio di Forza, al suo posto vale il punteggio${X.scores ? ` (${X.scores.for})` : ""}.`]);
    if (L >= 20) f.push(["Campione primordiale", "Forza e Costituzione aumentano di 4, fino a un massimo di 24: se non l'hai ancora fatto, correggi i due punteggi sulla scheda."]);
    return f;
  },

  sottoclassi: {
    berserker: {
      nome: "Cammino del Berserker", testo: "L'ira diventa furia cieca: un attacco in più a ogni turno, al prezzo della stanchezza quando finisce.",
      novita(l) {
        return { 3: [["Frenesia", "Quando entri in ira puoi andare in frenesia: un attacco in mischia come azione bonus a ogni turno. Quando l'ira finisce subisci un livello di indebolimento."]],
          6: [["Ira incontenibile", "Mentre sei in ira non puoi essere affascinato né spaventato."]],
          10: [["Presenza intimidatoria", "Azione: una creatura entro 9 m, tiro salvezza su Saggezza o spaventata da te fino alla fine del tuo prossimo turno."]],
          14: [["Ritorsione", "Reazione: quando una creatura entro 1,5 m ti ferisce, la attacchi in mischia."]] }[l] || [];
      },
      privilegi(L, X) {
        const f = [["Frenesia", "Quando entri in ira puoi andare in frenesia: per tutta l'ira, in ogni tuo turno dopo questo, fai un attacco con un'arma da mischia come azione bonus. Quando l'ira finisce subisci un livello di indebolimento."]];
        if (L >= 6) f.push(["Ira incontenibile", "Mentre sei in ira non puoi essere affascinato né spaventato; se lo eri già, l'effetto è sospeso finché dura l'ira."]);
        if (L >= 10) f.push(["Presenza intimidatoria", `Azione: una creatura che vedi entro 9 m e che ti vede o ti sente fa un tiro salvezza su Saggezza CD ${8 + X.P + X.M.car} o è spaventata da te fino alla fine del tuo prossimo turno; nei turni dopo puoi prolungare l'effetto con un'azione. Finisce se chiude il turno senza vederti o a più di 18 m da te. Chi supera il tiro ne è immune per 24 ore.`]);
        if (L >= 14) f.push(["Ritorsione", "Reazione, quando subisci danni da una creatura entro 1,5 m: un attacco con un'arma da mischia contro di lei."]);
        return f;
      },
    },
    ...BARBARO,
  },
};
