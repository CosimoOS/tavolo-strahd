/* I collegi del bardo oltre a quello della Sapienza: Valore (Manuale del Giocatore), Creazione ed Eloquenza (Calderone di Tasha).
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, cdDi, perRiposo, almeno1, conMod } from "../comune.js";

const dadoIsp = l => l >= 15 ? 12 : l >= 10 ? 10 : l >= 5 ? 8 : 6;   // lo stesso dado dell'Ispirazione bardica

const valore = { fonte: "Manuale del Giocatore", armature: ["media"], attacchi: l => l >= 6 ? 2 : 1, ...compatta({
  nome: "Collegio del Valore", testo: "Il bardo che canta gli eroi e combatte con loro: armature, armi da guerra e un'ispirazione che protegge e ferisce.",
  per: {
    3: [["Competenze bonus", "Competenza nelle armature medie, negli scudi e nelle armi da guerra."],
      ["Ispirazione da combattimento", "Chi ha un tuo dado di Ispirazione bardica può aggiungerlo anche ai danni di un colpo con un'arma, oppure, con la sua reazione, alla CA contro un attacco che sta per colpirlo."]],
    6: [["Attacco extra", "Due attacchi quando usi l'azione di attacco."]],
    14: [["Magia da battaglia", "Azione bonus, nel turno in cui usi l'azione per lanciare un incantesimo da bardo: un attacco con un'arma."]],
  },
}) };

const eloquenza = { fonte: "Calderone di Tasha", ...compatta({
  nome: "Collegio dell'Eloquenza", testo: "La parola giusta al momento giusto: convinci chiunque, fai vacillare i nemici, e la tua ispirazione non va mai sprecata.",
  per: {
    3: [["Arte oratoria", "Nelle prove di Persuasione e di Inganno un 9 o meno sul d20 vale come un 10."],
      ["Parole inquietanti", "Azione bonus e un uso di Ispirazione bardica: una creatura sottrae il dado al suo prossimo tiro salvezza.",
        L => `Azione bonus e un uso di Ispirazione bardica: una creatura che vedi entro 18 m sottrae 1d${dadoIsp(L)} al suo prossimo tiro salvezza, se lo fa prima dell'inizio del tuo prossimo turno.`]],
    6: [["Ispirazione infallibile", "Se il tiro a cui una creatura aggiunge la tua Ispirazione bardica fallisce lo stesso, il dado non è perso: lo tiene."],
      ["Linguaggio universale", "Azione: per 1 ora le creature che scegli ti capiscono, qualunque lingua parlino.",
        (L, X) => `Azione: ${almeno1(X.M.car) === 1 ? "una creatura a tua scelta" : `fino a ${almeno1(X.M.car)} creature a tua scelta`} entro 18 m ti ${almeno1(X.M.car) === 1 ? "capisce" : "capiscono"} per 1 ora, qualunque lingua ${almeno1(X.M.car) === 1 ? "parli" : "parlino"}. Una volta per riposo lungo, poi spendendo uno slot.`]],
    14: [["Ispirazione contagiosa", "Reazione: quando la tua ispirazione fa riuscire un tiro, passa subito a un'altra creatura.",
      (L, X) => `Reazione, quando una creatura entro 18 m riesce in un tiro grazie alla tua Ispirazione bardica: un'altra creatura entro 18 m che ti sente (non tu) riceve un dado di Ispirazione bardica, senza spenderne un uso. ${perRiposo(almeno1(X.M.car))}`]],
  },
  risorse: (L, X) => [...(L >= 6 ? [{ k: "linguaggioUniversale", nome: "Linguaggio universale", testo: "Azione: tutti ti capiscono per 1 ora · riposo lungo", max: 1, riposo: "lungo" }] : []),
    ...(L >= 14 ? [{ k: "ispirazioneContagiosa", nome: "Ispirazione contagiosa", testo: "Reazione: un'Ispirazione bardica gratis a un altro · riposo lungo", max: almeno1(X.M.car), riposo: "lungo" }] : [])],
}) };

const taglia = l => l >= 14 ? "Enorme" : l >= 6 ? "Grande" : "Medio";
const creazione = { fonte: "Calderone di Tasha", ...compatta({
  nome: "Collegio della Creazione", testo: "Una nota del canto che ha creato il mondo: la tua musica fa comparire oggetti, e poi li fa ballare.",
  per: {
    3: [["Granello di potenziale", "Chi riceve la tua Ispirazione bardica riceve anche una nota che gli ronza intorno: quando usa il dado succede qualcosa in più.",
        (L, X) => `Chi usa la tua Ispirazione bardica ha un effetto in più. In una prova: tira il dado due volte e tiene il migliore. In un tiro per colpire: il bersaglio e chi vuoi entro 1,5 m da lui, tiro salvezza su Costituzione CD ${cdDi(X, "car")} o danni da tuono pari al dado. In un tiro salvezza: PF temporanei pari al dado${X.M.car > 0 ? `+${X.M.car}` : ""}.`],
      ["Compimento della creazione", "Azione: fai comparire un oggetto non magico, che dura qualche ora.",
        (L, X) => `Azione: un oggetto non magico, ${taglia(L)} o più piccolo${L >= 14 ? "" : ` e che valga al massimo ${20 * L} mo`}, compare entro 3 m da te e dura ${X.P} ore. ${L >= 14 ? "" : "Uno alla volta. "}Una volta per riposo lungo, poi spendendo uno slot dal 2° livello in su.`]],
    6: [["Creazione animata", "Azione: un oggetto si anima, ti ubbidisce e combatte con te per 1 ora.",
      (L, X) => `Azione: un oggetto non magico entro 9 m, Grande o più piccolo, si anima per 1 ora e ti ubbidisce. CA 16, ${10 + 5 * L} PF, cammina e vola a 9 m; colpisce con +${X.P + X.M.car} per colpire, ${conMod("1d10", X.P)} danni da forza; chi comincia il turno entro 3 m da lui guadagna o perde 3 m di velocità, come vuoi tu. Agisce subito dopo di te: schiva da solo, e con l'azione bonus (anche la stessa di un'Ispirazione bardica) gli ordini di attaccare. Una volta per riposo lungo, poi spendendo uno slot dal 3° livello in su.`]],
    14: [["Crescendo creativo", "Con Compimento della creazione fai comparire più oggetti insieme, senza limiti di valore.",
      (L, X) => `Con Compimento della creazione gli oggetti possono essere ${Math.max(2, X.M.car)} insieme, senza limiti di valore: uno solo della taglia più grande, gli altri Piccoli o Minuscoli.`]],
  },
  risorse: L => [{ k: "compimento", nome: "Compimento della creazione", testo: "Azione: un oggetto dal nulla · riposo lungo", max: 1, riposo: "lungo" },
    ...(L >= 6 ? [{ k: "creazioneAnimata", nome: "Creazione animata", testo: "Azione: un oggetto combatte con te per 1 ora · riposo lungo", max: 1, riposo: "lungo" }] : [])],
}) };

export const BARDO = { valore, creazione, eloquenza };
