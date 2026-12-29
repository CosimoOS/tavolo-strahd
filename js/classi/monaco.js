/* Monaco (regole libere: SRD 5.1). Sottoclasse: Via della Mano Aperta; le altre, dai manuali del gruppo, stanno in sottoclassi/monaco.js.
   La CA senza armatura, il dado dei colpi senz'armi e i tiri salvezza dell'Anima adamantina li calcola la scheda.
   Il Movimento senza armatura resta un testo: la velocità della scheda si aggiorna a mano. */
import { sg } from "../regole/base.js";
import { dadoArti as dado, conMod } from "./comune.js";
import { MONACO } from "./sottoclassi/monaco.js";

const metri = l => l >= 18 ? "9" : l >= 14 ? "7,5" : l >= 10 ? "6" : l >= 6 ? "4,5" : "3";   // Movimento senza armatura
const cdKi = X => 8 + X.P + X.M.sag;

export default {
  id: "monaco", nome: "Monaco", dadoVita: 8, pfMedia: 5, ts: ["for", "des"],
  armature: [], magia: () => false,
  asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: l => l >= 5 ? 2 : 1,
  sottoclasseAl: 3, nomeSottoclasse: "Tradizione monastica",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza.
     I dardi sono dieci: uno entra nello zaino insieme all'arma, gli altri nove da qui. */
  creazione: {
    abilita: { quante: 2, tra: ["Acrobazia", "Atletica", "Furtività", "Intuizione", "Religione", "Storia"] },
    competenze: [["Armature", "Nessuna"], ["Armi", "Semplici, spade corte"], ["Strumenti", "Uno strumento da artigiano o uno strumento musicale, a scelta"]],
    equip: { armi: ["Colpo senz'armi", "Spada corta", "Dardo"], oggetti: ["Dardo ×9", "Dotazione da avventuriero"], indossa: [] },
  },
  /* Difesa senza armatura: 10 + Des + Sag, persa con lo scudo. Arti marziali: il dado dei colpi senz'armi, con Forza o Destrezza.
     Anima adamantina: dal 14° livello competenza in tutti i tiri salvezza. */
  caSenzaArmatura: { nome: "Difesa senza armatura", car: "sag", scudo: false },
  colpoSenzArmi: l => ({ dadi: [1, dado(l)], ab: "fin" }),
  tsExtra: l => l >= 14 ? ["cos", "int", "sag", "car"] : [],

  /* i punti ki: uno per livello dal 2°; tornano già con un riposo breve (riposo lo dice a chi ricarica la riserva) */
  riserva: L => L >= 2 ? { k: "ki", nome: "Ki", testo: `Raffica di colpi, Difesa paziente, Passo del vento${L >= 5 ? ", Colpo stordente" : ""} · tornano con un riposo breve`, max: L, riposo: "breve" } : null,
  atkNota: L => `Arti marziali: con i colpi senz'armi e le armi da monaco puoi usare la Destrezza e tirare 1d${dado(L)} per i danni; dopo l'azione di attacco, un colpo senz'armi come azione bonus${L >= 2 ? " (due con 1 ki: Raffica di colpi)" : ""}.${L >= 5 ? " Colpo stordente: 1 ki quando colpisci in mischia." : ""}`,

  novita(l, opz) {
    const f = [], tasha = opz && opz.tasha;
    if (l === 1) f.push(["Difesa senza armatura", "Senza armatura né scudo la CA è 10 + Destrezza + Saggezza."],
      ["Arti marziali", "Colpi senz'armi e armi da monaco con la Destrezza e 1d4 di danno; dopo l'azione di attacco, un colpo senz'armi come azione bonus."]);
    if (l === 2) f.push(["Ki", "Un punto ki per livello da monaco, per Raffica di colpi, Difesa paziente e Passo del vento; tornano con un riposo breve."],
      ["Movimento senza armatura", "+3 m di velocità senza armatura né scudo: aggiungili alla velocità della scheda."]);
    if (l === 2 && tasha) f.push(["Arma personalizzata", "Dopo un riposo scegli un'arma che sai usare, né pesante né speciale: per te diventa un'arma da monaco."]);
    if (l === 3) f.push(["Tradizione monastica", "Scegli la via che segui, qui sotto."],
      ["Deviare proiettili", "Reazione: riduci i danni di un attacco con arma a distanza che ti colpisce; se arrivano a 0 afferri il proiettile e con 1 ki lo rilanci."]);
    if (l === 3 && tasha) f.push(["Attacco infuso di ki", "Se nel turno la tua azione ti è costata ki, un colpo in più con l'azione bonus."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 4) f.push(["Caduta lenta", "Reazione: riduci i danni da caduta di 5 × il livello da monaco."]);
    if (l === 4 && tasha) f.push(["Guarigione accelerata", "Azione e 2 ki: recuperi un dado delle arti marziali più la competenza in PF."]);
    if (l === 5) f.push(["Attacco extra", "Due attacchi quando usa l'azione di attacco."],
      ["Colpo stordente", "Quando colpisci in mischia, 1 ki: tiro salvezza su Costituzione o stordito fino alla fine del tuo prossimo turno."]);
    if (l === 5 && tasha) f.push(["Mira focalizzata", "Quando manchi un colpo spendi da 1 a 3 ki: +2 al tiro per ognuno."]);
    if ([5, 11, 17].includes(l)) f.push([`Arti marziali: 1d${dado(l)}`, "Cresce il dado dei colpi senz'armi e delle armi da monaco."]);
    if (l === 6) f.push(["Colpi ki potenziati", "I colpi senz'armi contano come magici."]);
    if ([6, 10, 14, 18].includes(l)) f.push([`Movimento senza armatura: +${metri(l)} m`, "La velocità senza armatura né scudo cresce ancora: aggiorna quella della scheda."]);
    if (l === 7) f.push(["Elusione", "Contro gli effetti che dimezzano i danni con un tiro salvezza su Destrezza: nessun danno se lo superi, metà se lo fallisci."],
      ["Mente lucida", "Azione: termina un effetto che ti rende affascinato o spaventato."]);
    if (l === 9) f.push(["Movimento senza armatura migliorato", "Nel tuo turno corri sulle pareti e sull'acqua senza cadere."]);
    if (l === 10) f.push(["Purezza del corpo", "Immune alle malattie e al veleno."]);
    if (l === 13) f.push(["Lingua del sole e della luna", "Capisci ogni lingua parlata e ti fai capire da chiunque ne conosca una."]);
    if (l === 14) f.push(["Anima adamantina", "Competenza in tutti i tiri salvezza; con 1 ki ritiri un tiro salvezza fallito."]);
    if (l === 15) f.push(["Corpo senza tempo", "Non risenti della vecchiaia e non hai più bisogno di cibo né di acqua."]);
    if (l === 18) f.push(["Corpo vuoto", "Azione, 4 ki: invisibile per 1 minuto, con resistenza a tutti i danni tranne quelli da forza. Con 8 ki lanci Proiezione astrale su di te."]);
    if (l === 20) f.push(["Perfezione interiore", "Quando tiri l'iniziativa senza punti ki, ne recuperi 4."]);
    return f;
  },
  privilegi(L, X, S, opz) {
    const cd = cdKi(X), tasha = opz && opz.tasha;
    const f = [["Difesa senza armatura", `Senza armatura né scudo la CA è 10 + Destrezza + Saggezza (${10 + X.M.des + X.M.sag}), già inclusa.`],
      ["Arti marziali", `Senza armatura né scudo, con i colpi senz'armi e le armi da monaco (spada corta e armi semplici da mischia né pesanti né a due mani) puoi usare la Destrezza al posto della Forza e tirare 1d${dado(L)} al posto del dado dell'arma; dopo l'azione di attacco, un colpo senz'armi come azione bonus.`]];
    if (L >= 2) f.push(["Ki", `${L} punti, che tornano con un riposo breve o lungo. CD dei tiri salvezza contro i tuoi privilegi ki: ${cd}.`],
      ["Raffica di colpi", "1 ki, azione bonus subito dopo l'azione di attacco: due colpi senz'armi."],
      ["Difesa paziente", "1 ki, azione bonus: Schivata."],
      ["Passo del vento", "1 ki, azione bonus: Disimpegno o Scatto, e per quel turno salti il doppio."],
      ["Movimento senza armatura", `+${metri(L)} m di velocità senza armatura né scudo (da aggiungere a mano alla velocità della scheda)${L >= 9 ? "; nel tuo turno corri sulle pareti e sull'acqua senza cadere" : ""}.`]);
    if (L >= 3) f.push(["Deviare proiettili", `Reazione quando un attacco con arma a distanza ti colpisce: riduci i danni di 1d10 ${sg(X.M.des + L)}. Se arrivano a 0 e hai una mano libera afferri il proiettile; con 1 ki lo rilanci subito: attacco a distanza con competenza, gittata 6/18 m, e il proiettile conta come arma da monaco.`]);
    if (L >= 4) f.push(["Caduta lenta", `Reazione quando cadi: riduci i danni da caduta di ${5 * L}.`]);
    if (L >= 5) f.push(["Attacco extra", "Due attacchi quando usa l'azione di attacco."],
      ["Colpo stordente", `Quando colpisci in mischia, anche senz'armi, 1 ki: tiro salvezza su Costituzione CD ${cd} o stordito fino alla fine del tuo prossimo turno.`]);
    if (tasha) {
      if (L >= 2) f.push(["Arma personalizzata", "Dopo un riposo breve o lungo tocchi un'arma semplice o da guerra che sai usare, né pesante né speciale: diventa un'arma da monaco finché non ne scegli un'altra."]);
      if (L >= 3) f.push(["Attacco infuso di ki", "Azione bonus, se in questo turno hai speso ki con la tua azione: un colpo senz'armi o con un'arma da monaco."]);
      if (L >= 4) f.push(["Guarigione accelerata", `2 ki, azione: recuperi ${conMod(`1d${dado(L)}`, X.P)} PF.`]);
      if (L >= 5) f.push(["Mira focalizzata", "1 ki, quando un tuo tiro per colpire manca: +2 al tiro. Puoi spenderne fino a 3, +2 per ognuno."]);
    }
    if (L >= 6) f.push(["Colpi ki potenziati", "I colpi senz'armi contano come magici contro resistenze e immunità."]);
    if (L >= 7) f.push(["Elusione", "Contro gli effetti che dimezzano i danni con un tiro salvezza su Destrezza: nessun danno se lo superi, metà se lo fallisci."],
      ["Mente lucida", "Azione: termina un effetto che ti rende affascinato o spaventato."]);
    if (L >= 10) f.push(["Purezza del corpo", "Immune alle malattie e al veleno."]);
    if (L >= 13) f.push(["Lingua del sole e della luna", "Capisci ogni lingua parlata e ti fai capire da chiunque ne conosca una."]);
    if (L >= 14) f.push(["Anima adamantina", "Competenza in tutti i tiri salvezza (già inclusa). Se ne fallisci uno, con 1 ki lo ritiri e tieni il secondo risultato."]);
    if (L >= 15) f.push(["Corpo senza tempo", "Non risenti della vecchiaia, la magia non può invecchiarti e non hai bisogno di cibo né di acqua."]);
    if (L >= 18) f.push(["Corpo vuoto", "Azione, 4 ki: invisibile per 1 minuto, con resistenza a tutti i danni tranne quelli da forza. Con 8 ki lanci Proiezione astrale solo su di te, senza componenti materiali."]);
    if (L >= 20) f.push(["Perfezione interiore", "Quando tiri l'iniziativa senza punti ki, ne recuperi 4."]);
    return f;
  },

  sottoclassi: {
    "mano-aperta": {
      nome: "Via della Mano Aperta", testo: "Il combattimento a mani nude portato alla perfezione: atterri, spingi via e ti curi da solo.",
      novita(l) {
        return { 3: [["Tecnica della Mano Aperta", "Chi colpisci con la Raffica di colpi finisce prono, spinto via o senza reazioni, a tua scelta."]],
          6: [["Integrità del corpo", "Azione: recuperi PF pari a tre volte il livello da monaco, una volta per riposo lungo."]],
          11: [["Tranquillità", "Dopo ogni riposo lungo sei protetto da Santuario finché non attacchi o non arriva il riposo lungo successivo."]],
          17: [["Palmo tremante", "Con 3 ki un colpo senz'armi lascia vibrazioni letali, che poi scateni con un'azione: 0 PF, o 10d10 danni se supera il tiro salvezza."]] }[l] || [];
      },
      /* Integrità del corpo: un uso solo, da segnare come le altre risorse */
      risorse: L => L >= 6 ? [{ k: "integrita", nome: "Integrità del corpo", testo: `Azione: recuperi ${3 * L} PF · riposo lungo`, max: 1, riposo: "lungo" }] : [],
      privilegi(L, X) {
        const cd = cdKi(X), f = [];
        if (L >= 3) f.push(["Tecnica della Mano Aperta", `Quando colpisci con un attacco della Raffica di colpi scegli: tiro salvezza su Destrezza CD ${cd} o prono; tiro salvezza su Forza CD ${cd} o spinto fino a 4,5 m da te; oppure niente reazioni fino alla fine del tuo prossimo turno.`]);
        if (L >= 6) f.push(["Integrità del corpo", `Azione: recuperi ${3 * L} PF, una volta per riposo lungo.`]);
        if (L >= 11) f.push(["Tranquillità", `Alla fine di un riposo lungo sei sotto l'effetto di Santuario (tiro salvezza su Saggezza CD ${cd} per attaccarti) fino al riposo lungo successivo; finisce prima se attacchi o lanci un incantesimo su un nemico.`]);
        if (L >= 17) f.push(["Palmo tremante", `Quando colpisci senz'armi, 3 ki: vibrazioni innocue che durano ${L} giorni. Finché siete sullo stesso piano, con un'azione le scateni: tiro salvezza su Costituzione CD ${cd}; se fallisce scende a 0 PF, se riesce subisce 10d10 danni necrotici. Una creatura alla volta.`]);
        return f;
      },
    },
    ...MONACO,
  },
};
