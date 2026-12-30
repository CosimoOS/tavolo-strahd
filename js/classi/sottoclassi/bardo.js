/* I collegi del bardo oltre a quello della Sapienza: Valore (Manuale del Giocatore), Creazione ed Eloquenza (Calderone di Tasha),
   Fascino, Spade e Sussurri (Guida di Xanathar).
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

/* ---------- Guida di Xanathar ---------- */
const XANATHAR = "Guida di Xanathar";
const pfManto = l => l >= 15 ? 14 : l >= 10 ? 11 : l >= 5 ? 8 : 5, car = X => almeno1(X.M.car), quanti = (n, chi) => n === 1 ? `una ${chi[0]}` : `fino a ${n} ${chi[1]}`;
const fascino = { fonte: XANATHAR, ...compatta({
  nome: "Collegio dell'Incanto", testo: "L'arte imparata nella Selva Fatata: chi ti ascolta ti adora, e chi vuole colpirti non ne ha il coraggio. In inglese: Glamour.",
  per: {
    3: [["Manto di ispirazione", "Azione bonus e un uso di Ispirazione bardica: i compagni ricevono PF temporanei e si spostano subito, senza rischi.",
        (L, X) => `Azione bonus e un uso di Ispirazione bardica: ${quanti(car(X), ["creatura che vedi", "creature che vedi"])} entro 18 m ${car(X) === 1 ? "riceve" : "ricevono"} ${pfManto(L)} PF temporanei, e con la reazione ${car(X) === 1 ? "può" : "possono"} muoversi subito della loro velocità senza attacchi di opportunità.`],
      ["Esibizione estasiante", "Dopo almeno un minuto di spettacolo, chi ti ha ascoltato può restare affascinato per un'ora. Una volta per riposo breve.",
        (L, X) => `Dopo esserti esibito per almeno 1 minuto: ${quanti(car(X), ["persona", "umanoidi"])} entro 18 m che ti ${car(X) === 1 ? "ha" : "hanno"} visto e sentito fino alla fine, tiro salvezza su Saggezza CD ${cdDi(X, "car")}, o affascinati per 1 ora: parlano bene di te e ostacolano chi ti si oppone, senza arrivare a combattere. Una volta per riposo breve.`]],
    6: [["Manto di maestà", "Azione bonus: lanci Comando senza slot, e per un minuto puoi rifarlo a ogni turno. Una volta per riposo lungo.",
      "Azione bonus (concentrazione): lanci Comando senza slot, e per 1 minuto puoi rilanciarlo così a ogni tuo turno. Chi è affascinato da te fallisce il tiro salvezza da solo. Una volta per riposo lungo."]],
    14: [["Maestà inviolabile", "Azione bonus: per un minuto chi prova ad attaccarti deve prima vincere la tua presenza. Una volta per riposo breve.",
      (L, X) => `Azione bonus: per 1 minuto, chi ti attacca per la prima volta in un turno fa un tiro salvezza su Carisma CD ${cdDi(X, "car")}. Se fallisce deve scegliere un altro bersaglio, o perde l'attacco; se riesce, ha svantaggio al prossimo tiro salvezza contro un tuo incantesimo, fino alla fine del tuo prossimo turno. Una volta per riposo breve.`]],
  },
  risorse: L => [{ k: "esibizioneIncantevole", nome: "Esibizione estasiante", testo: "Dopo 1 minuto di spettacolo · riposo breve", max: 1, riposo: "breve" },
    ...(L >= 6 ? [{ k: "mantoMaesta", nome: "Manto di maestà", testo: "Azione bonus: Comando senza slot per 1 minuto · riposo lungo", max: 1, riposo: "lungo" }] : []),
    ...(L >= 14 ? [{ k: "maestaInfrangibile", nome: "Maestà inviolabile", testo: "Azione bonus: attaccarti diventa difficile · riposo breve", max: 1, riposo: "breve" }] : [])],
}) };

const spade = { fonte: XANATHAR, armature: ["media"], attacchi: l => l >= 6 ? 2 : 1, stileExtraAl: 3, ...compatta({
  nome: "Collegio delle Spade", testo: "La lama è lo strumento e il duello è lo spettacolo: ogni colpo diventa una figura di danza. In inglese: Swords.",
  per: {
    3: [["Competenze bonus", "Competenza nelle armature medie e nella scimitarra. Un'arma da mischia semplice o da guerra che sai usare vale come focus per i tuoi incantesimi. In più scegli uno stile di combattimento, tra Duellare e Combattere con due armi."],
      ["Virtuosismo della lama", "Quando attacchi con l'azione ti muovi 3 m in più, e una volta per turno un colpo a segno può spendere un uso di Ispirazione bardica per diventare un virtuosismo.",
        (L, X) => `Quando colpisci con l'azione di attacco, una volta per turno, spendi un uso di Ispirazione bardica: +1d${dadoIsp(L)} danni e un effetto a scelta. Difensiva: aggiungi il dado anche alla CA, fino all'inizio del tuo prossimo turno. Tagliente: lo stesso numero di danni va a un'altra creatura entro 1,5 m da te. Mobile: spingi il bersaglio di 1,5 m più 30 cm per ogni punto del dado, e con la reazione lo segui. In quel turno hai anche +3 m di velocità.`]],
    6: [["Attacco extra", "Due attacchi quando usi l'azione di attacco."]],
    14: [["Virtuosismo del maestro", "Quando usi il Virtuosismo della lama puoi tirare un d6 al posto del dado di Ispirazione bardica, senza spenderne un uso."]],
  },
  extraDanni: l => [{ id: "fioritura", nome: "Virtuosismo della lama", parti: [{ n: 1, f: dadoIsp(l), t: "arma" }], volte: "turno", nota: `un uso di Ispirazione bardica${l >= 14 ? ", o un d6 gratis" : ""}, una volta per turno` }],
}) };

const dadiSussurri = l => l >= 15 ? 8 : l >= 10 ? 5 : l >= 5 ? 3 : 2;
const sussurri = { fonte: XANATHAR, ...compatta({
  nome: "Collegio dei Sussurri", testo: "Sembri un bardo come gli altri, ma raccogli segreti e paure, e sai quando usarli. In inglese: Whispers.",
  per: {
    3: [["Lame psichiche", "Una volta per turno, quando colpisci con un'arma, un uso di Ispirazione bardica fa 2d6 danni psichici in più; i dadi crescono al 5°, 10° e 15° livello.",
        L => `Una volta per turno, quando colpisci con un'arma, un uso di Ispirazione bardica: +${dadiSussurri(L)}d6 danni psichici.`],
      ["Parole di terrore", "Parli da solo con un umanoide per almeno un minuto, e gli lasci addosso la paura. Una volta per riposo breve.",
        (L, X) => `Dopo almeno 1 minuto a tu per tu con un umanoide: tiro salvezza su Saggezza CD ${cdDi(X, "car")}, o per 1 ora è spaventato da te o da un'altra creatura che scegli tu, finché non viene attaccato o ferito. Se riesce, non si accorge di niente. Una volta per riposo breve.`]],
    6: [["Manto di sussurri", "Reazione, quando un umanoide muore entro 9 m da te: ne catturi l'ombra, fino al prossimo riposo lungo. Con l'azione la indossi: per 1 ora hai il suo aspetto e i ricordi di tutti i giorni, non i segreti. Chi sospetta ti smaschera con Intuizione contro il tuo Inganno, che ha +5. Una volta per riposo breve."]],
    14: [["Conoscenze dell'ombra", "Azione: fai credere a qualcuno di conoscere il suo segreto più terribile, e per otto ore ti ubbidisce. Una volta per riposo lungo.",
      (L, X) => `Azione: sussurri a una creatura entro 9 m, che ti sente e capisce la tua lingua. Tiro salvezza su Saggezza CD ${cdDi(X, "car")}: se fallisce, per 8 ore è affascinata, crede che tu conosca il suo segreto più terribile e ti asseconda per non farlo uscire, ma non rischia la vita. Finisce se tu o i tuoi alleati la attaccate. Se riesce, sente solo un mormorio. Una volta per riposo lungo.`]],
  },
  extraDanni: l => [{ id: "lame-psichiche-bardo", nome: "Lame psichiche", parti: [{ n: dadiSussurri(l), f: 6, t: "psichici" }], volte: "turno", nota: "un uso di Ispirazione bardica, una volta per turno" }],
  risorse: L => [{ k: "paroleTerrore", nome: "Parole di terrore", testo: "Dopo 1 minuto da soli con qualcuno · riposo breve", max: 1, riposo: "breve" },
    ...(L >= 6 ? [{ k: "mantoSussurri", nome: "Manto di sussurri", testo: "Reazione: catturi l'ombra di chi muore · riposo breve", max: 1, riposo: "breve" }] : []),
    ...(L >= 14 ? [{ k: "tradizioneOmbra", nome: "Conoscenze dell'ombra", testo: "Azione: una creatura ti asseconda per 8 ore · riposo lungo", max: 1, riposo: "lungo" }] : [])],
}) };

export const BARDO = { valore, creazione, eloquenza, fascino, spade, sussurri };
