/* Ladro (regole libere: SRD 5.1), con la Mira ferma del Calderone di Tasha. Qui il Furfante; gli altri archetipi stanno in
   sottoclassi/ladro.js.
   L'Attacco furtivo si accende nella finestra dell'attacco (una volta per turno, dadi che crescono col livello).
   La Maestria si sceglie al 1° e al 6° livello: vale anche per gli arnesi da scasso. */
import { scelteElenco } from "./comune.js";
import { LADRO } from "./sottoclassi/ladro.js";

const furtivo = l => Math.ceil(l / 2);   // d6 dell'attacco furtivo: 1 al 1°, 10 al 19°
const QUANDO = "una volta per turno, con un'arma accurata o a distanza: ti serve vantaggio, oppure un alleato entro 1,5 m dal bersaglio (e niente svantaggio)";

export default {
  id: "ladro", nome: "Ladro", dadoVita: 8, pfMedia: 5, ts: ["des", "int"],
  armature: ["leggera"], magia: () => false,
  asi: [4, 8, 10, 12, 16, 19], stileAl: 0,
  attacchi: () => 1,
  sottoclasseAl: 3, nomeSottoclasse: "Archetipo ladresco",
  /* per creare un personaggio nuovo: abilità tra cui scegliere, competenze, dotazione di partenza.
     I pugnali sono due: uno entra nello zaino insieme all'arma, l'altro da qui. */
  creazione: {
    abilita: { quante: 4, tra: ["Acrobazia", "Atletica", "Furtività", "Indagare", "Inganno", "Intimidire", "Intrattenere", "Intuizione", "Percezione", "Persuasione", "Rapidità di mano"] },
    competenze: [["Armature", "Leggere"], ["Armi", "Semplici, balestre a mano, spade corte, spade lunghe, stocchi"], ["Strumenti", "Arnesi da scasso"]],
    equip: { armi: ["Stocco", "Arco corto", "Pugnale"], oggetti: ["Armatura di cuoio", "Pugnale", "Faretra", "Frecce ×20", "Arnesi da scasso", "Dotazione da scassinatore"], indossa: ["Armatura di cuoio"] },
  },
  /* Mente sfuggente: dal 15° competenza anche nei tiri salvezza su Saggezza */
  tsExtra: l => l >= 15 ? ["sag"] : [],
  extraDanni: l => [{ id: "furtivo", nome: "Attacco furtivo", parti: [{ n: furtivo(l), f: 6, t: "arma" }], volte: "turno", nota: QUANDO }],
  atkNota: l => `Attacco furtivo ${furtivo(l)}d6, ${QUANDO}.`,

  risorse(L) {
    return L >= 20 ? [{ k: "fortuna", nome: "Colpo di fortuna", testo: "Un attacco mancato diventa un colpo a segno, oppure una prova fallita vale come un 20 sul d20 · riposo breve", max: 1, riposo: "breve" }] : [];
  },
  /* Maestria: due competenze al 1° livello e altre due al 6°, tra le abilità in cui si è competenti e gli arnesi da scasso */
  scelte(l) {
    return l === 1 || l === 6 ? [{ id: "maestria", tipo: "maestria", titolo: l === 1 ? "Maestria: due competenze" : "Maestria: altre due competenze", quante: 2, anche: ["Arnesi da scasso"] }] : [];
  },

  novita(l, opz) {
    const f = [];
    if (l === 1) f.push(["Maestria", "Scegli due tue competenze, tra le abilità e gli arnesi da scasso: lì il bonus di competenza raddoppia."],
      ["Attacco furtivo", "Una volta per turno, +1d6 danni con un'arma accurata o a distanza, se hai vantaggio o se un alleato è entro 1,5 m dal bersaglio."],
      ["Gergo ladresco", "Il linguaggio in codice dei ladri: messaggi nascosti in una conversazione, simboli e segni segreti."]);
    if (l === 2) f.push(["Azione scaltra", "A ogni turno un'azione bonus per Disimpegno, Nascondersi o Scatto."]);
    if (l === 3) f.push(["Archetipo ladresco", "Scegli l'archetipo che dà forma alle tue doti, qui sotto."]);
    if (l === 3 && opz.tasha) f.push(["Mira ferma (Tasha)", "Azione bonus: se in questo turno non ti sei mosso, vantaggio al prossimo attacco; poi resti fermo fino alla fine del turno."]);
    if (l % 2 && l >= 3) f.push([`Attacco furtivo: ${furtivo(l)}d6`, "Un dado in più sui danni dell'attacco furtivo."]);
    if (this.asi.includes(l)) f.push(["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]);
    if (l === 5) f.push(["Schivata prodigiosa", "Reazione: quando un attaccante che vedi ti colpisce con un attacco, dimezzi i danni."]);
    if (l === 6) f.push(["Maestria", "Altre due competenze in cui il bonus di competenza raddoppia."]);
    if (l === 7) f.push(["Elusione", "Tiri salvezza su Destrezza per dimezzare i danni: nessun danno se riesci, la metà se fallisci."]);
    if (l === 11) f.push(["Dote affidabile", "Nelle prove in cui aggiungi il bonus di competenza, un 9 o meno sul d20 vale 10."]);
    if (l === 14) f.push(["Percezione cieca", "Se puoi sentire, sai dove si trova ogni creatura nascosta o invisibile entro 3 m da te."]);
    if (l === 15) f.push(["Mente sfuggente", "Competenza nei tiri salvezza su Saggezza: la scheda la aggiunge da sola."]);
    if (l === 18) f.push(["Inafferrabile", "Nessun tiro per colpire contro di te ha vantaggio, se non sei incapacitato."]);
    if (l === 20) f.push(["Colpo di fortuna", "Una volta per riposo breve: un attacco mancato va a segno, oppure una prova fallita vale come un 20 sul d20."]);
    return f;
  },
  privilegi(L, X, S, opz) {
    const maestrie = [...new Set([...scelteElenco(S, "maestria"), ...((S.chi || {}).maestrie || [])])];
    const f = [["Maestria", maestrie.length ? `Competenza doppia in: ${maestrie.join(", ")}. Nelle abilità è già inclusa${maestrie.includes("Arnesi da scasso") ? "; con gli arnesi da scasso il bonus di competenza si conta due volte nella prova" : ""}.`
        : `${L >= 6 ? "Quattro" : "Due"} competenze con il bonus doppio, tra le abilità e gli arnesi da scasso: ancora da scegliere.`],
      ["Attacco furtivo", `Una volta per turno, +${furtivo(L)}d6 danni a una creatura che colpisci con un'arma accurata o a distanza, se hai vantaggio al tiro per colpire. Il vantaggio non serve se un altro nemico del bersaglio, non incapacitato, è entro 1,5 m da lui e tu non hai svantaggio. Si accende nella finestra dell'attacco.`],
      ["Gergo ladresco", "Sai nascondere un messaggio in una conversazione normale: lo capisce solo chi conosce il gergo, e dirlo richiede il quadruplo del tempo. Capisci anche i simboli e i segni segreti dei ladri."]];
    if (L >= 2) f.push(["Azione scaltra", "In ogni tuo turno, un'azione bonus per Disimpegno, Nascondersi o Scatto."]);
    if (L >= 3 && opz.tasha) f.push(["Mira ferma", "Azione bonus, solo se in questo turno non ti sei mosso: vantaggio al prossimo attacco di questo turno; poi, fino alla fine del turno, la tua velocità è 0."]);
    if (L >= 5) f.push(["Schivata prodigiosa", "Reazione, quando un attaccante che vedi ti colpisce con un attacco: dimezzi i danni che subiresti."]);
    if (L >= 7) f.push(["Elusione", "Quando un effetto ti fa fare un tiro salvezza su Destrezza per dimezzare i danni: nessun danno se lo superi, la metà se lo fallisci."]);
    if (L >= 11) f.push(["Dote affidabile", "In ogni prova di caratteristica a cui aggiungi il bonus di competenza, un tiro del d20 di 9 o meno vale come un 10."]);
    if (L >= 14) f.push(["Percezione cieca", "Se sei in grado di sentire, sai dove si trova ogni creatura nascosta o invisibile entro 3 m da te."]);
    if (L >= 15) f.push(["Mente sfuggente", "Competenza nei tiri salvezza su Saggezza, già inclusa."]);
    if (L >= 18) f.push(["Inafferrabile", "Nessun tiro per colpire contro di te ha vantaggio, a meno che tu non sia incapacitato."]);
    if (L >= 20) f.push(["Colpo di fortuna", "Una volta per riposo breve o lungo: se un tuo attacco manca un bersaglio entro gittata, lo trasformi in un colpo a segno; oppure, se fallisci una prova di caratteristica, il d20 vale come un 20."]);
    return f;
  },

  sottoclassi: {
    furfante: {
      nome: "Furfante", testo: "Scassinatore, tagliaborse, cacciatore di tesori: mani leste, piedi sicuri e, più avanti, oggetti magici che non sarebbero per te.",
      novita(l) {
        return { 3: [["Mani veloci", "Con l'azione bonus di Azione scaltra puoi anche fare una prova di Rapidità di mano, usare gli arnesi da scasso o usare un oggetto."],
            ["Lavoro al secondo piano", "Scalare non ti costa movimento in più; il salto in lungo con rincorsa copre 30 cm in più per ogni punto del modificatore di Destrezza."]],
          9: [["Furtività suprema", "Vantaggio alle prove di Furtività se nel turno ti muovi di non più di metà della tua velocità."]],
          13: [["Usare oggetto magico", "Ignori i requisiti di classe, razza e livello quando usi gli oggetti magici."]],
          17: [["Riflessi da furfante", "Due turni nel primo round di ogni combattimento: uno alla tua iniziativa, l'altro alla tua iniziativa meno 10."]] }[l] || [];
      },
      privilegi(L, X) {
        const f = [["Mani veloci", "L'azione bonus di Azione scaltra vale anche per una prova di Destrezza (Rapidità di mano), per disattivare una trappola o scassinare una serratura con gli arnesi da scasso, o per l'azione Usare un oggetto."],
          ["Lavoro al secondo piano", `Scalare non ti costa movimento in più. Il salto in lungo con rincorsa copre ${30 * Math.max(0, X.M.des)} cm in più (30 per ogni punto del modificatore di Destrezza).`]];
        if (L >= 9) f.push(["Furtività suprema", "Vantaggio a una prova di Destrezza (Furtività) se in quel turno ti muovi di non più di metà della tua velocità."]);
        if (L >= 13) f.push(["Usare oggetto magico", "Ignori tutti i requisiti di classe, razza e livello quando usi gli oggetti magici."]);
        if (L >= 17) f.push(["Riflessi da furfante", "Nel primo round di ogni combattimento fai due turni: il primo alla tua iniziativa, il secondo alla tua iniziativa meno 10. Non vale se sei sorpreso."]);
        return f;
      },
    },
    ...LADRO,
  },
};
