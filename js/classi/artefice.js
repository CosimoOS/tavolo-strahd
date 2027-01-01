/* Artefice (Calderone di Tasha): mezzo incantatore con l'Intelligenza, che però ha gli slot già dal 1° livello e nel multiclasse
   conta per eccesso. Le infusioni sono scelte come le suppliche del warlock; ciò che si infonde si mette nello zaino, e i numeri
   li conta l'oggetto (js/oggetti/infusioni.js, o il «+1» scritto dopo il nome di un'arma o di un'armatura).
   Riassunti con parole nostre, non il testo del manuale. Provati da test/artefice.test.js. Le specializzazioni: sottoclassi/artefice.js. */
import { sg } from "../regole/base.js";
import { almeno1, cdDi, compatta, perRiposo, scelteElenco, slotArtefice } from "./comune.js";
import { incantesimiDi, trucchettiDi } from "./incantesimi.js";
import { ARTEFICE } from "./sottoclassi/artefice.js";

const infusi = l => l >= 18 ? 6 : l >= 14 ? 5 : l >= 10 ? 4 : l >= 6 ? 3 : 2;      // quanti oggetti insieme
const nuove = l => l === 2 ? 4 : [6, 10, 14, 18].includes(l) ? 2 : 0;               // quante se ne imparano a quel livello
const int = X => almeno1(X.M.int), meglio = L => L >= 10 ? 2 : 1;
const scrivi = n => `Sulla scheda basta scrivere «+${n}» dopo il suo nome.`;

/* Infusioni: [nome-chiave, nome, livello da artefice, su che cosa, che cosa fa: un testo o (L, X) => testo]. X non c'è mentre si sceglie. */
const INFUSIONI = [
  ["anello-ricarica", "Anello ricarica incantesimi", 6, "un anello, con la sintonia", "Azione, una volta al giorno: chi lo porta recupera uno slot già speso, fino al 3° livello."],
  ["arma-migliorata", "Arma migliorata", 0, "un'arma", L => `+${meglio(L)} a colpire e ai danni, e l'arma conta come magica${L < 10 ? "; +2 dal 10° livello" : ""}. ${scrivi(meglio(L))}`],
  ["arma-splendente", "Arma splendente", 6, "un'arma, con la sintonia", (L, X) => `+1 a colpire e ai danni; con l'azione bonus fa luce intensa per 9 m e fioca per altri 9. Ha 4 cariche, ne tornano 1d4 all'alba. Chi la impugna, con la reazione dopo essere stato colpito, ne spende una: chi l'ha colpito fa un tiro salvezza su Costituzione${X ? ` CD ${cdDi(X, "int")}` : ""} o è accecato fino alla fine del suo prossimo turno.`],
  ["armatura-propulsione", "Armatura a propulsione arcana", 14, "un'armatura, con la sintonia", "+1,5 m di velocità. I guanti sono armi magiche da 1d8 danni da forza, anche da lancio (6/18 m), e tornano da soli. L'armatura non si può togliere a forza e sostituisce gli arti mancanti."],
  ["armatura-forza", "Armatura della forza magica", 0, "un'armatura, con la sintonia", (L, X) => `Ha 6 cariche, ne tornano 1d6 all'alba. Con una carica chi la indossa aggiunge ${X ? sg(int(X)) : "la tua Intelligenza"} a una prova o a un tiro salvezza su Forza; con la reazione e una carica evita di cadere prono.`],
  ["armatura-resistente", "Armatura resistente", 6, "un'armatura, con la sintonia", "Resistenza a un tipo di danno, che scegli infondendola: acido, forza, freddo, fulmine, fuoco, necrotico, psichico, radioso, tuono o veleno."],
  ["colpo-ripetuto", "Colpo ripetuto", 0, "un'arma con munizioni, con la sintonia", `+1 a colpire e ai danni a distanza. Non serve ricaricarla, e se è vuota si crea da sola le munizioni. ${scrivi(1)}`],
  ["difesa-migliorata", "Difesa migliorata", 0, "un'armatura o uno scudo", L => `+${meglio(L)} alla Classe Armatura${L < 10 ? "; +2 dal 10° livello" : ""}. ${scrivi(meglio(L))}`],
  ["elmo-consapevolezza", "Elmo della consapevolezza", 10, "un elmo, con la sintonia", "Vantaggio all'iniziativa, e chi lo porta non può essere sorpreso se non è incapacitato."],
  ["focus-migliorato", "Focus arcano migliorato", 0, "una bacchetta, un bastone o una verga, con la sintonia", L => `+${meglio(L)} ai tiri per colpire con gli incantesimi, che ignorano la mezza copertura${L < 10 ? "; +2 dal 10° livello" : ""}.`],
  ["mente-acuta", "Mente acuta", 0, "un'armatura o una veste", "Ha 4 cariche, ne tornano 1d4 all'alba. Chi la indossa, quando fallisce il tiro salvezza per mantenere la concentrazione, lo supera spendendo la reazione e una carica."],
  ["ritorno-arma", "Ritorno dell'arma", 0, "un'arma da lancio", `+1 a colpire e ai danni, e dopo il lancio torna subito in mano. ${scrivi(1)}`],
  ["scudo-repulsione", "Scudo della repulsione", 6, "uno scudo, con la sintonia", "+1 alla Classe Armatura. Ha 4 cariche, ne tornano 1d4 all'alba: con la reazione e una carica chi lo porta spinge via fino a 4,5 m chi l'ha appena colpito in mischia."],
  ["servo-omuncolo", "Servo omuncolo", 0, "una gemma da almeno 100 mo", (L, X) => `Un piccolo costrutto che vola a 9 m e ti obbedisce: agisce subito dopo di te, e con l'azione bonus gli ordini di fare qualcosa di diverso dallo schivare. ${X ? `CA 13, ${1 + X.M.int + L} PF; colpisce entro 9 m con ${sg(X.P + X.M.int)}, per 1d4+${X.P} danni da forza` : "I suoi numeri crescono con i tuoi"}. Con la sua reazione porta i tuoi incantesimi a contatto, se è entro 36 m. Riparare gli rende 2d6 PF.`],
  ["stivali-sentiero", "Stivali del sentiero tortuoso", 6, "un paio di stivali, con la sintonia", "Azione bonus: chi li porta si teletrasporta fino a 4,5 m, in uno spazio libero che vede e in cui è stato durante quel turno."],
];
/* Replicare un oggetto magico: da che livello, quali. I nomi sono quelli del dizionario degli oggetti, che sa che cosa fanno. */
const REPLICHE = {
  2: ["Bacchetta dei segreti", "Bacchetta di individuazione del magico", "Borsa conservante", "Copricapo del respirare sott'acqua", "Corda per scalare", "Giara alchemica", "Occhiali della notte", "Pietre parlanti"],
  6: ["Anello del camminare sull'acqua", "Flauto incantatore", "Guanti ladreschi", "Lanterna della rivelazione", "Lenti dello charme", "Mantello della manta", "Mantello elfico", "Stivali elfici"],
  10: ["Anello del saltare", "Anello di scudo mentale", "Bracciali dell'arciere", "Cappello del camuffamento", "Collana dell'adattamento", "Elmo della telepatia", "Faretra di Ehlonna", "Fascia dell'intelletto", "Fermaglio dello scudo", "Flauto dei topi", "Guanti catturaproiettili",
    "Guanti del nuotare e scalare", "Guanti del potere orchesco", "Lenti dell'aquila", "Mantello della protezione", "Medaglione dei pensieri", "Pantofole del ragno", "Stivali alati", "Stivali dell'inverno", "Stivali molleggiati", "Talismano della rimarginazione"],
  14: ["Amuleto della salute", "Anello della libertà di azione", "Anello dell'ariete", "Anello di protezione", "Bracciali della difesa", "Cintura della forza dei giganti delle colline", "Corno della distruzione", "Gemma della visione", "Manette dimensionali", "Mantello del pipistrello", "Stivali della levitazione", "Stivali della velocità"],
};
const METTILO = "Mettilo nell'inventario con questo nome: la scheda sa già che cosa fa.";
const TUTTE = [...INFUSIONI, ["replica-comune", "Replicare: un oggetto magico comune", 0, "un oggetto dello stesso tipo", "Un oggetto magico comune a tua scelta, tranne pozioni e pergamene."],
  ...Object.entries(REPLICHE).flatMap(([l, nomi]) => nomi.map(n => [`replica:${n}`, `Replicare: ${n}`, +l === 2 ? 0 : +l, "un oggetto dello stesso tipo", METTILO]))];
const testoDi = (i, L, X) => `Su ${i[3]}. ${typeof i[4] === "function" ? i[4](L, X) : i[4]}`;

const regole = compatta({
  per: {
    1: [["Invenzione magica", "Con gli arnesi da scasso o gli strumenti da artigiano in mano rendi magico un piccolo oggetto comune.",
        (L, X) => `Azione, con gli arnesi da scasso o gli strumenti da artigiano in mano: tocchi un oggetto Minuscolo non magico e gli dai una proprietà, finché non la togli. Può fare luce (1,5 m intensa, altri 1,5 fioca), ripetere un messaggio di 6 secondi a chi lo tocca, mandare un suono o un odore fino a 3 m, o mostrare un'immagine o una scritta. Al massimo ${int(X) === 1 ? "un oggetto" : `${int(X)} oggetti`} insieme: oltre, finisce il più vecchio.`],
      ["Incantesimi da artefice", "Due trucchetti e i primi incantesimi, lanciati con l'Intelligenza attraverso i tuoi strumenti.",
        (L, X) => `Li lanci con l'Intelligenza: CD ${cdDi(X, "int")}, ${sg(X.P + X.M.int)} per colpire. Ogni giorno, dopo un riposo lungo, ne prepari ${almeno1(X.M.int + Math.floor(L / 2))} tra tutti quelli da artefice; quelli con «rituale» li lanci come rituali se li hai preparati. Per lanciarli devi avere in mano gli arnesi da scasso, uno strumento da artigiano che sai usare${L >= 2 ? " o un oggetto che hai infuso" : ""}.`]],
    2: [["Infondere negli oggetti", "Impari quattro infusioni, e alla fine di un riposo lungo ne metti due in altrettanti oggetti comuni, che diventano magici.",
        L => `Alla fine di un riposo lungo tocchi degli oggetti non magici e metti in ognuno una delle tue infusioni: al massimo ${infusi(L)} oggetti insieme, ognuno con un'infusione diversa. Oltre, finisce la più vecchia. Con un oggetto che chiede la sintonia puoi entrarci subito.`]],
    3: [["Lo strumento più adatto", "Con 1 ora di lavoro, anche durante un riposo, crei uno strumento da artigiano: dura finché non ne crei un altro."]],
    5: [["Slot di 2° livello", "Nuovi incantesimi tra cui scegliere i preparati.", null]],
    6: [["Maestria negli strumenti", "Il bonus di competenza vale doppio nelle prove fatte con uno strumento in cui sei competente.",
        (L, X) => `Nelle prove fatte con uno strumento in cui sei competente il bonus di competenza vale doppio: +${2 * X.P}.`],
      ["Due infusioni in più", "Le scegli qui sotto; ora puoi tenere tre oggetti infusi insieme.", null]],
    7: [["Lampo di genio", "Reazione, quando tu o qualcuno vicino fate una prova o un tiro salvezza: aggiungi la tua Intelligenza.",
        (L, X) => `Reazione, quando tu o una creatura che vedi entro 9 m fate una prova di caratteristica o un tiro salvezza: +${int(X)} al tiro. ${perRiposo(int(X))}`]],
    9: [["Slot di 3° livello", "Nuovi incantesimi tra cui scegliere i preparati.", null]],
    10: [["Adepto degli oggetti magici", "Fino a quattro oggetti in sintonia, e crei gli oggetti magici comuni e non comuni in un quarto del tempo e a metà prezzo.",
        L => `Puoi tenere ${L >= 18 ? "sei" : L >= 14 ? "cinque" : "quattro"} oggetti in sintonia (la scheda lo sa già). Crei gli oggetti magici comuni e non comuni in un quarto del tempo e spendendo la metà.`],
      ["Un trucchetto in più", "Il terzo trucchetto da artefice.", null], ["Due infusioni in più", "Le scegli qui sotto; ora puoi tenere quattro oggetti infusi insieme.", null]],
    11: [["Oggetto che custodisce l'incantesimo", "Alla fine di un riposo lungo metti in un oggetto un incantesimo di 1° o 2° livello, che chiunque può lanciare.",
        (L, X) => `Alla fine di un riposo lungo tocchi un'arma o un focus e ci metti un incantesimo da artefice di 1° o 2° livello che si lancia con un'azione, anche non preparato. Chi tiene l'oggetto lo lancia con un'azione e con la tua Intelligenza, ${Math.max(2, 2 * X.M.int)} volte in tutto; se serve, si concentra chi lo lancia.`]],
    13: [["Slot di 4° livello", "Nuovi incantesimi tra cui scegliere i preparati.", null]],
    14: [["Sapiente degli oggetti magici", "Fino a cinque oggetti in sintonia, senza badare a requisiti di classe, razza, livello o incantesimi.", "Usi e metti in sintonia qualsiasi oggetto magico, senza badare ai requisiti di classe, razza, livello o incantesimi."],
      ["Un trucchetto in più", "Il quarto trucchetto da artefice.", null], ["Due infusioni in più", "Le scegli qui sotto; ora puoi tenere cinque oggetti infusi insieme.", null]],
    17: [["Slot di 5° livello", "Nuovi incantesimi tra cui scegliere i preparati.", null]],
    18: [["Maestro degli oggetti magici", "Fino a sei oggetti in sintonia.", null], ["Due infusioni in più", "Le scegli qui sotto; ora puoi tenere sei oggetti infusi insieme.", null]],
    20: [["Anima dell'artificio", "+1 a tutti i tiri salvezza per ogni oggetto in sintonia, e quando cadresti a 0 PF puoi sacrificare un'infusione.",
      "+1 a tutti i tiri salvezza per ogni oggetto in sintonia (già nei numeri). Reazione, quando scendi a 0 PF senza morire sul colpo: fai finire una tua infusione e resti a 1 PF."]],
  },
});

export default {
  id: "artefice", nome: "Artefice", fonte: "Tasha", dadoVita: 8, pfMedia: 5, ts: ["cos", "int"],
  armature: ["leggera", "media"], magia: () => true, incantatore: "artefice", asi: [4, 8, 12, 16, 19], stileAl: 0,
  attacchi: () => 1, sottoclasseAl: 3, nomeSottoclasse: "Specializzazione da artefice",
  creazione: {
    abilita: { quante: 2, tra: ["Arcano", "Indagare", "Medicina", "Natura", "Percezione", "Rapidità di mano", "Storia"] },
    competenze: [["Armature", "Leggere, medie, scudi"], ["Armi", "Semplici"], ["Strumenti", "Arnesi da scasso, strumenti da inventore e uno strumento da artigiano a scelta"]],
    equip: { armi: ["Balestra leggera", "Mazza", "Pugnale"], oggetti: ["Corazza di scaglie", "Quadrelli ×20", "Arnesi da scasso", "Dotazione da avventuriero"], indossa: ["Corazza di scaglie"] },
  },
  /* quanti oggetti si tengono in sintonia (regole/zaino.js) */
  sintonie: l => l >= 18 ? 6 : l >= 14 ? 5 : l >= 10 ? 4 : 3,
  nomeBonusTs: "Anima dell'artificio",
  bonusTs: (l, M, S) => l >= 20 ? ((S || {}).attuned || []).length : 0,

  risorse(L, X) {
    return [...(L >= 7 ? [{ k: "lampo", nome: "Lampo di genio", testo: `Reazione: +${int(X)} a una prova o a un tiro salvezza · riposo lungo`, max: int(X), riposo: "lungo" }] : []),
      ...(L >= 11 ? [{ k: "custodito", nome: "Oggetto che custodisce l'incantesimo", testo: "Quante volte si lancia l'incantesimo dell'oggetto · riposo lungo", max: Math.max(2, 2 * X.M.int), riposo: "lungo" }] : [])];
  },
  carMagia: "int",
  magiaTesto: (L, X) => `CD ${cdDi(X, "int")} · ${sg(X.P + X.M.int)} per colpire`,
  quantiPreparati: (L, X) => almeno1(X.M.int + Math.floor(L / 2)),
  quantiTrucchetti: l => l >= 14 ? 4 : l >= 10 ? 3 : 2,
  maxLivelloIncantesimi: l => slotArtefice(l).length,
  incantesimiClasse: opz => incantesimiDi("artefice", opz),
  trucchettiClasse: opz => trucchettiDi("artefice", opz),

  novita(l) { return [...regole.novita(l), ...(this.asi.includes(l) ? [["Aumento dei punteggi di caratteristica", "+2 a una caratteristica, +1 a due, oppure un talento."]] : [])]; },
  privilegi(L, X, S, opz) {
    const prese = scelteElenco(S, "infusioni");
    return [...regole.privilegi(L, X, S, opz), ...(L >= 2 ? TUTTE.filter(i => prese.includes(i[0])).map(i => [`Infusione: ${i[1]}`, testoDi(i, L, X)]) : [])];
  },
  scelte(l, S) {
    const n = nuove(l), prese = scelteElenco(S, "infusioni");
    return n ? [{ id: "infusioni", titolo: n === 4 ? "Infusioni: scegline quattro" : "Infusioni: scegline altre due", quante: n,
      opzioni: TUTTE.filter(i => i[2] <= l && !prese.includes(i[0])).map(i => ({ id: i[0], nome: i[1], testo: testoDi(i, l) })) }] : [];
  },
  sottoclassi: ARTEFICE,
};
