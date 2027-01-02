/* I domini del chierico oltre a quello della Vita: Conoscenza, Guerra, Inganno, Luce, Natura e Tempesta (Manuale del Giocatore),
   Crepuscolo, Ordine e Pace (Calderone di Tasha), Forgia e Tomba (Guida di Xanathar).
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, conPronti, colpiBenedetti, scelta, scelteElenco, cdDi, perRiposo, almeno1 } from "../comune.js";
import { perNome, trucchettiDi } from "../incantesimi.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha", DMG = "Guida del Dungeon Master";
const conDominio = (pronti, per) => conPronti("Incantesimi di dominio", pronti, per);
const sag = X => almeno1(X.M.sag), canale = nome => `Incanalare divinità: ${nome}`, PESANTI = "Competenza nelle armature pesanti.", GUERRA = "Competenza nelle armature pesanti e nelle armi da guerra.";

/** Colpo divino: dall'8° livello, una volta per turno, danni in più con un'arma. Il tipo cambia da un dominio all'altro. */
const colpoDivino = (tipo, detto, nota = "una volta per turno, con un'arma") => ({
  extra: (l, X, S, opz) => l >= 8 && !colpiBenedetti(S, opz) ? [{ id: "colpo-divino", nome: "Colpo divino", parti: [{ n: l >= 14 ? 2 : 1, f: 8, t: tipo }], volte: "turno", nota }] : [],
  a8: ["Colpo divino", `Una volta per turno, quando colpisci con un'arma: +1d8 danni ${detto}.`,
    (L, X, S, opz) => colpiBenedetti(S, opz) ? null : `Una volta per turno, quando colpisci con un'arma: +${L >= 14 ? 2 : 1}d8 danni ${detto}.`],
  a14: ["Colpo divino: 2d8", "I danni in più diventano 2d8.", null],
});
/** Incantesimi potenti: dall'8° livello la Saggezza si somma ai danni dei trucchetti da chierico. */
const potenti = (nome, X, S, l, opz) => l >= 8 && !colpiBenedetti(S, opz) && trucchettiDi("chierico", { tasha: true }).some(i => i.n === nome) ? Math.max(0, X.M.sag) : 0;
const POTENTI = ["Incantesimi potenti", "I tuoi trucchetti da chierico fanno danni in più, quanto la tua Saggezza.",
  (L, X, S, opz) => colpiBenedetti(S, opz) ? null : `+${Math.max(0, X.M.sag)} (la tua Saggezza) ai danni dei tuoi trucchetti da chierico. Già nei numeri.`];

const conoscenza = { fonte: PHB, bonusIncantesimo: potenti, ...compatta({
  nome: "Dominio della Conoscenza", testo: "Sapere prima di tutto: lingue, segreti, i pensieri degli altri e la memoria dei luoghi.",
  ...conDominio({ 1: ["Comando", "Identificare"], 3: ["Presagio", "Suggestione"], 5: ["Anti-individuazione", "Parlare con i morti"], 7: ["Occhio arcano", "Confusione"], 9: ["Conoscenza delle leggende", "Scrutare"] }, {
    1: [["Benedizioni della conoscenza", "Due lingue in più, e due abilità di sapere in cui il bonus di competenza conta doppio.",
      (L, X, S) => { const due = scelteElenco(S, "abilita-doppia"), l = scelta(S, "lingue-conoscenza"); return `Lingue in più: ${l || "ancora da scegliere"}. Competenza doppia in ${due.length ? due.join(" e ") : "due abilità, ancora da scegliere"}${due.length ? " (già nei numeri)" : ""}.`; }]],
    2: [[canale("Conoscenza delle ere"), "Azione: per 10 minuti hai competenza in un'abilità o in uno strumento, a tua scelta."]],
    6: [[canale("Leggere i pensieri"), "Azione: leggi i pensieri di chi non supera un tiro salvezza su Saggezza, e volendo gli dai una Suggestione.",
      (L, X) => `Azione: una creatura che vedi entro 18 m, tiro salvezza su Saggezza CD ${cdDi(X, "sag")}. Se fallisce, per 1 minuto leggi ciò che pensa finché resta entro 18 m; in quel tempo, con un'altra azione, puoi chiudere l'effetto lanciandole Suggestione senza slot: fallisce da sola. Se riesce, non puoi riprovare su di lei fino a dopo un riposo lungo.`]],
    8: [POTENTI],
    17: [["Visioni del passato", "Meditando rivedi ciò che è successo da poco a un oggetto che tieni, o nel luogo in cui sei.",
      (L, X, S) => `Mediti almeno 1 minuto, mantenendo la concentrazione, e fino a ${S.scores ? S.scores.sag : 10} minuti (il tuo punteggio di Saggezza): vedi in ombra gli ultimi fatti legati a un oggetto che tieni in mano, o al luogo in cui ti trovi. Una volta per riposo breve.`]],
  }),
  scelte: l => l === 1 ? [
    { id: "lingue-conoscenza", tipo: "testo", titolo: "Quali due lingue impari?", breve: "due lingue", segnaposto: "Per esempio: Celestiale e Draconico" },
    { id: "abilita-doppia", tipo: "abilita", comunque: true, quante: 2, tra: ["Arcano", "Natura", "Religione", "Storia"], titolo: "In quali due abilità la competenza conta doppio?", breve: "due abilità" }] : [],
  risorse: L => L >= 17 ? [{ k: "visioni", nome: "Visioni del passato", testo: "Un oggetto o un luogo · riposo breve", max: 1, riposo: "breve" }] : [],
}) };

const dGuerra = colpoDivino("arma", "dello stesso tipo dell'arma");
const guerra = { fonte: PHB, armature: ["pesante"], extraDanni: dGuerra.extra, ...compatta({
  nome: "Dominio della Guerra", testo: "Il braccio armato del dio: attacchi in più, colpi guidati e la benedizione per chi combatte con te.",
  ...conDominio({ 1: ["Favore divino", "Scudo della fede"], 3: ["Arma magica", "Arma spirituale"], 5: ["Manto del crociato", "Guardiani spirituali"], 7: ["Libertà di movimento", "Pelle di pietra"], 9: ["Colpo infuocato", "Blocca mostri"] }, {
    1: [["Competenze bonus", GUERRA],
      ["Sacerdote di guerra", "Quando attacchi con l'azione, un attacco in più con l'azione bonus, poche volte al giorno.",
        (L, X) => `Azione bonus, nel turno in cui usi l'azione per attaccare: un altro attacco con un'arma. ${perRiposo(sag(X))}`]],
    2: [[canale("Colpo guidato"), "Quando tiri per colpire: +10 al tiro, deciso dopo aver visto il dado ma prima di sapere com'è andata."]],
    6: [[canale("Benedizione del dio della guerra"), "Reazione, quando una creatura entro 9 m tira per colpire: +10 al suo tiro, deciso dopo aver visto il dado ma prima di sapere com'è andata."]],
    8: [dGuerra.a8], 14: [dGuerra.a14],
    17: [["Avatar della battaglia", "Resisti ai danni contundenti, perforanti e taglienti delle armi non magiche."]],
  }),
  risorse: (L, X) => [{ k: "sacerdoteGuerra", nome: "Sacerdote di guerra", testo: "Azione bonus: un attacco in più · riposo lungo", max: sag(X), riposo: "lungo" }],
}) };

const dInganno = colpoDivino("veleno", "da veleno");
const inganno = { fonte: PHB, extraDanni: dInganno.extra, ...compatta({
  nome: "Dominio dell'Inganno", testo: "Scherzi, travestimenti e sotterfugi: un doppio di te che confonde i nemici, e l'invisibilità quando serve.",
  ...conDominio({ 1: ["Charme su persone", "Camuffare se stesso"], 3: ["Immagine speculare", "Passare senza tracce"], 5: ["Intermittenza", "Dissolvi magie"], 7: ["Porta dimensionale", "Metamorfosi"], 9: ["Dominare persone", "Modificare memoria"] }, {
    1: [["Benedizione dell'ingannatore", "Azione: tocchi un'altra creatura consenziente, che per 1 ora ha vantaggio alle prove di Furtività. Se la dai a qualcun altro, la prima finisce."]],
    2: [[canale("Invocare duplicità"), "Azione: un'illusione identica a te per 1 minuto (concentrazione). Lanci incantesimi dal suo posto, e i nemici accanto a tutti e due sono più facili da colpire.",
      "Azione, per 1 minuto (concentrazione): un'illusione identica a te in uno spazio libero che vedi entro 9 m. Con l'azione bonus la sposti di 9 m, al massimo a 36 m da te; puoi lanciare incantesimi come se fossi al suo posto; hai vantaggio ai tiri per colpire contro chi la vede e si trova entro 1,5 m da te e da lei."]],
    6: [[canale("Manto d'ombra"), "Azione: diventi invisibile fino alla fine del tuo prossimo turno, o finché non attacchi o lanci un incantesimo."]],
    8: [dInganno.a8], 14: [dInganno.a14],
    17: [["Duplicità migliorata", "Con Invocare duplicità crei fino a quattro illusioni; con l'azione bonus ne sposti quante vuoi, fino a 9 m e al massimo a 36 m da te."]],
  }),
}) };

const luce = { fonte: PHB, bonusIncantesimo: potenti, ...compatta({
  nome: "Dominio della Luce", testo: "Fuoco e splendore: incantesimi che bruciano, bagliori che accecano chi ti attacca, buio che si dissolve.",
  ...conDominio({ 1: ["Mani brucianti", "Luminescenza"], 3: ["Sfera infuocata", "Raggio rovente"], 5: ["Luce diurna", "Palla di fuoco"], 7: ["Guardiano della fede", "Muro di fuoco"], 9: ["Colpo infuocato", "Scrutare"] }, {
    1: [["Un trucchetto in più", "Conosci il trucchetto Luce.", null],
      ["Bagliore protettivo", "Reazione: chi ti attacca entro 9 m ha svantaggio al tiro, accecato per un attimo dalla tua luce.",
        (L, X) => `Reazione, quando una creatura che vedi entro 9 m attacca te${L >= 6 ? " o un'altra creatura" : ""}: ha svantaggio a quel tiro. Non funziona su chi non può essere accecato. ${perRiposo(sag(X))}`]],
    2: [[canale("Splendore dell'alba"), "Azione: dissolvi il buio magico entro 9 m e bruci i nemici con danni radianti.",
      (L, X) => `Azione: il buio magico entro 9 m si dissolve; ogni creatura ostile entro 9 m fa un tiro salvezza su Costituzione CD ${cdDi(X, "sag")}, 2d10+${L} danni radianti, o la metà se riesce. Chi ha copertura totale non subisce niente.`]],
    6: [["Bagliore migliorato", "Il Bagliore protettivo difende anche gli altri: lo usi quando una creatura che vedi entro 9 m attacca qualcun altro.", null]],
    8: [POTENTI],
    17: [["Corona di luce", "Azione: per 1 minuto emani luce del sole, intensa per 18 m e fioca per altri 9. Nella luce intensa i tuoi nemici hanno svantaggio ai tiri salvezza contro incantesimi di fuoco e radianti. La spegni con un'altra azione."]],
  }),
  prontiScelti: () => ["Luce"],
  risorse: (L, X) => [{ k: "bagliore", nome: "Bagliore protettivo", testo: "Reazione: svantaggio a chi attacca · riposo lungo", max: sag(X), riposo: "lungo" }],
}) };

const dNatura = colpoDivino("fuoco", "da freddo, fulmine o fuoco, a tua scelta", "una volta per turno, con un'arma: freddo, fulmine o fuoco");
const natura = { fonte: PHB, armature: ["pesante"], extraDanni: dNatura.extra, ...compatta({
  nome: "Dominio della Natura", testo: "Il chierico dei boschi: magia dei druidi, animali che ti danno retta, elementi che si smorzano.",
  ...conDominio({ 1: ["Amicizia con gli animali", "Parlare con gli animali"], 3: ["Pelle di corteccia", "Crescita spinosa"], 5: ["Crescita vegetale", "Muro di vento"], 7: ["Dominare bestie", "Vite afferrante"], 9: ["Piaga degli insetti", "Passo arboreo"] }, {
    1: [["Accolito della natura", "Un trucchetto da druido, e una competenza tra Addestrare animali, Natura e Sopravvivenza.",
        (L, X, S) => `Trucchetto da druido: ${scelta(S, "trucchetto-natura") || "ancora da scegliere"}. Competenza in ${scelteElenco(S, "abilita-natura")[0] || "un'abilità, ancora da scegliere"}.`],
      ["Competenza bonus", PESANTI]],
    2: [[canale("Ammaliare animali e piante"), "Azione: bestie e vegetali entro 9 m che non superano un tiro salvezza su Saggezza ti sono amici per 1 minuto.",
      (L, X) => `Azione: ogni bestia o vegetale entro 9 m che ti vede fa un tiro salvezza su Saggezza CD ${cdDi(X, "sag")}, o è affascinato per 1 minuto (o finché non subisce danni): è amico tuo e di chi indichi.`]],
    6: [["Smorzare gli elementi", "Reazione, quando tu o una creatura entro 9 m subite danni da acido, freddo, fulmine, fuoco o tuono: resistenza a quei danni."]],
    8: [dNatura.a8], 14: [dNatura.a14],
    17: [["Signore della natura", "Azione bonus: dai un ordine alle creature che hai ammaliato con Incanalare divinità, e lo eseguono nel loro prossimo turno."]],
  }),
  prontiScelti: (L, S) => [scelta(S, "trucchetto-natura")].filter(Boolean),
  scelte: (l, S, opz) => l === 1 ? [
    { id: "trucchetto-natura", titolo: "Quale trucchetto da druido impari?", breve: "trucchetto", opzioni: trucchettiDi("druido", opz).map(i => ({ id: i.n, nome: i.n, testo: i.t })) },
    { id: "abilita-natura", tipo: "abilita", quante: 1, tra: ["Addestrare animali", "Natura", "Sopravvivenza"], titolo: "Un'abilità in più" }] : [],
}) };

const dTempesta = colpoDivino("tuono", "da tuono");
const tempesta = { fonte: PHB, armature: ["pesante"], extraDanni: dTempesta.extra, ...compatta({
  nome: "Dominio della Tempesta", testo: "Tuoni e fulmini: chi ti colpisce viene folgorato, e quando serve i tuoi fulmini fanno il danno massimo.",
  ...conDominio({ 1: ["Nube di nebbia", "Onda tonante"], 3: ["Folata di vento", "Frantumare"], 5: ["Invocare il fulmine", "Tempesta di nevischio"], 7: ["Controllare acqua", "Tempesta di ghiaccio"], 9: ["Onda distruttiva", "Piaga degli insetti"] }, {
    1: [["Competenze bonus", GUERRA],
      ["Ira della tempesta", "Reazione: chi ti colpisce da vicino subisce danni da fulmine o da tuono.",
        (L, X) => `Reazione, quando una creatura che vedi entro 1,5 m ti colpisce: tiro salvezza su Destrezza CD ${cdDi(X, "sag")}, 2d8 danni da fulmine o da tuono, o la metà se riesce. ${perRiposo(sag(X))}`]],
    2: [[canale("Ira distruttiva"), "Quando tiri danni da fulmine o da tuono: invece di tirare fai il massimo."]],
    6: [["Colpo fulminante", "Quando fai danni da fulmine a una creatura Grande o più piccola, puoi anche spingerla lontano da te fino a 3 m."]],
    8: [dTempesta.a8], 14: [dTempesta.a14],
    17: [["Figlio della tempesta", "All'aperto (non sottoterra né al chiuso) voli alla tua velocità normale."]],
  }),
  risorse: (L, X) => [{ k: "iraTempesta", nome: "Ira della tempesta", testo: "Reazione: 2d8 a chi ti colpisce · riposo lungo", max: sag(X), riposo: "lungo" }],
}) };

/* ---------- Calderone di Tasha ---------- */
const dCrepuscolo = colpoDivino("radianti", "radianti");
const crepuscolo = { fonte: TASHA, armature: ["pesante"], extraDanni: dCrepuscolo.extra, ...compatta({
  nome: "Dominio del Crepuscolo", testo: "Chi veglia sugli altri tra la luce e il buio: vista nell'oscurità, un santuario che cura, il volo nella notte.",
  ...conDominio({ 1: ["Luminescenza", "Sonno"], 3: ["Raggio di luna", "Vedere invisibilità"], 5: ["Aura di vitalità", "Capanna"], 7: ["Aura di vita", "Invisibilità superiore"], 9: ["Cerchio di potere", "Fuorviare"] }, {
    1: [["Competenze bonus", GUERRA],
      ["Occhi della notte", "Vedi al buio fino a 90 m, e per 1 ora puoi condividere questa vista con chi ti sta vicino.",
        (L, X) => `Vedi al buio fino a 90 m: la luce fioca come intensa, il buio come luce fioca. Azione: per 1 ora danno la stessa vista ${sag(X) === 1 ? "anche a una creatura consenziente" : `anche a ${sag(X)} creature consenzienti`} entro 3 m; una volta per riposo lungo, poi spendendo uno slot.`],
      ["Benedizione vigile", "Azione: tocchi una creatura (anche te), che ha vantaggio al suo prossimo tiro per l'iniziativa. Se la dai a qualcun altro, la prima finisce."]],
    2: [[canale("Santuario del crepuscolo"), "Azione: per 1 minuto una sfera di luce fioca ti segue, e chi ci finisce il turno riceve PF temporanei o si libera dalla paura e dal fascino.",
      L => `Azione: per 1 minuto una sfera di luce fioca di 9 m di raggio ti segue. Quando una creatura (anche tu) ci finisce il turno, scegli: 1d6+${L} PF temporanei, oppure smette di essere affascinata o spaventata. Finisce prima se sei incapacitato.`]],
    6: [["Passi nella notte", "Nella luce fioca o al buio, con l'azione bonus voli per 1 minuto.",
      (L, X) => `Azione bonus, nella luce fioca o al buio: per 1 minuto voli alla tua velocità normale. ${perRiposo(X.P)}`]],
    8: [dCrepuscolo.a8], 14: [dCrepuscolo.a14],
    17: [["Sudario del crepuscolo", "Tu e i tuoi alleati avete mezza copertura (+2 alla CA e ai tiri salvezza su Destrezza) dentro il Santuario del crepuscolo."]],
  }),
  risorse: (L, X) => [{ k: "occhiNotte", nome: "Occhi della notte", testo: "Azione: la tua vista al buio agli altri per 1 ora · riposo lungo", max: 1, riposo: "lungo" },
    ...(L >= 6 ? [{ k: "passiNotte", nome: "Passi nella notte", testo: "Azione bonus: voli per 1 minuto al buio · riposo lungo", max: X.P, riposo: "lungo" }] : [])],
}) };

const dOrdine = colpoDivino("psichici", "psichici");
const ordine = { fonte: TASHA, armature: ["pesante"], extraDanni: dOrdine.extra, ...compatta({
  nome: "Dominio dell'Ordine", testo: "La disciplina che muove la squadra: i tuoi incantesimi danno il via agli attacchi degli altri e piegano la volontà dei nemici.",
  ...conDominio({ 1: ["Comando", "Eroismo"], 3: ["Blocca persone", "Zona di verità"], 5: ["Parola guaritrice di massa", "Lentezza"], 7: ["Compulsione", "Localizzare creatura"], 9: ["Comunione", "Dominare persone"] }, {
    1: [["Competenze bonus", "Competenza nelle armature pesanti e in un'abilità tra Intimidire e Persuasione.",
        (L, X, S) => `Competenza nelle armature pesanti e in ${scelteElenco(S, "abilita-ordine")[0] || "un'abilità tra Intimidire e Persuasione, ancora da scegliere"}.`],
      ["Voce dell'autorità", "Quando lanci con uno slot un incantesimo su un alleato, quell'alleato può subito attaccare con un'arma, con la sua reazione, una creatura che vedi e che indichi tu."]],
    2: [[canale("Pretesa dell'ordine"), "Azione: le creature che scegli entro 9 m sono affascinate se non superano un tiro salvezza su Saggezza, e puoi farle disarmare.",
      (L, X) => `Azione: ogni creatura a tua scelta entro 9 m che ti vede o ti sente fa un tiro salvezza su Saggezza CD ${cdDi(X, "sag")}, o è affascinata fino alla fine del tuo prossimo turno (o finché non subisce danni). Chi fallisce, se vuoi, lascia cadere ciò che tiene in mano.`]],
    6: [["Incarnazione della legge", "Un incantesimo di ammaliamento che costa l'azione puoi lanciarlo con l'azione bonus, poche volte al giorno.",
      (L, X) => `Azione bonus: ci lanci un incantesimo di ammaliamento con slot che di solito costa l'azione. ${perRiposo(sag(X))}`]],
    8: [dOrdine.a8], 14: [dOrdine.a14],
    17: [["Ira dell'ordine", "Quando fai i danni del Colpo divino, puoi maledire il bersaglio fino al tuo prossimo turno: il primo alleato che lo colpisce gli fa altri 2d8 danni psichici. Una volta per turno."]],
  }),
  scelte: l => l === 1 ? [{ id: "abilita-ordine", tipo: "abilita", quante: 1, tra: ["Intimidire", "Persuasione"], titolo: "Un'abilità in più" }] : [],
  risorse: (L, X) => L >= 6 ? [{ k: "leggeIncarnata", nome: "Incarnazione della legge", testo: "Azione bonus: un incantesimo di ammaliamento · riposo lungo", max: sag(X), riposo: "lungo" }] : [],
}) };

const lontano = L => L >= 17 ? "18 m" : "9 m";
const pace = { fonte: TASHA, bonusIncantesimo: potenti, ...compatta({
  nome: "Dominio della Pace", testo: "Un legame tra compagni che li aiuta a colpire e a resistere, e una pace che cura al solo passaggio.",
  ...conDominio({ 1: ["Eroismo", "Santuario"], 3: ["Aiuto", "Legame protettivo"], 5: ["Faro di speranza", "Inviare"], 7: ["Aura di purezza", "Sfera elastica"], 9: ["Ristorare superiore", "Legame telepatico"] }, {
    1: [["Strumento di pace", "Competenza in un'abilità tra Intrattenere, Intuizione e Persuasione.",
        (L, X, S) => `Competenza in ${scelteElenco(S, "abilita-pace")[0] || "un'abilità tra Intrattenere, Intuizione e Persuasione, ancora da scegliere"}.`],
      ["Legame incoraggiante", "Azione: leghi alcune creature per 10 minuti; finché sono vicine tra loro, una volta per turno ognuna aggiunge 1d4 a un tiro.",
        (L, X) => `Azione: per 10 minuti leghi fino a ${X.P} creature consenzienti entro 9 m (anche te). Finché una di loro è entro ${lontano(L)} da un'altra, una volta per turno aggiunge 1d4 a un tiro per colpire, a una prova o a un tiro salvezza. ${perRiposo(X.P)}`]],
    2: [[canale("Balsamo della pace"), "Azione: ti muovi senza provocare attacchi di opportunità, e curi chi ti passa accanto.",
      (L, X) => `Azione: ti muovi fino alla tua velocità senza provocare attacchi di opportunità. Ogni creatura a cui arrivi entro 1,5 m può recuperare 2d6${X.M.sag ? `${X.M.sag > 0 ? "+" : "−"}${Math.abs(X.M.sag)}` : ""} PF, una volta sola per azione.`]],
    6: [["Legame protettivo", "Quando una creatura legata sta per subire danni, un'altra può teletrasportarsi accanto a lei e prenderli al suo posto.",
      L => `Reazione di una creatura legata, quando un'altra entro ${lontano(L)} sta per subire danni: si teletrasporta in uno spazio libero entro 1,5 m da lei e subisce i danni al suo posto${L >= 17 ? ", dimezzati (ha resistenza)" : ""}.`]],
    8: [POTENTI],
    17: [["Legame espansivo", "Il legame vale fino a 18 m, e chi prende i danni al posto di un altro con Legame protettivo ha resistenza a quei danni.", null]],
  }),
  scelte: l => l === 1 ? [{ id: "abilita-pace", tipo: "abilita", quante: 1, tra: ["Intrattenere", "Intuizione", "Persuasione"], titolo: "Un'abilità in più" }] : [],
  risorse: (L, X) => [{ k: "legamePace", nome: "Legame incoraggiante", testo: "Azione: 10 minuti, 1d4 in più a un tiro · riposo lungo", max: X.P, riposo: "lungo" }],
}) };

/* ---------- Guida del Dungeon Master: per i chierici malvagi, se il master è d'accordo ---------- */
const NECROMANZIA = ["Tocco gelido", "Salvare i morenti", "Rintocco funebre"], dMorte = colpoDivino("necrotici", "necrotici");
const morte = { fonte: DMG, extraDanni: dMorte.extra, ...compatta({
  nome: "Dominio della Morte", testo: "Al servizio di un dio della morte, della malattia o dei non morti: un tocco che toglie la vita. Serve l'accordo del master.",
  ...conDominio({ 1: ["Raggio di infermità", "Vita falsata"], 3: ["Cecità/Sordità", "Raggio di affaticamento"], 5: ["Animare morti", "Tocco del vampiro"], 7: ["Inaridire", "Interdizione alla morte"], 9: ["Guscio anti-vita", "Nube mortale"] }, {
    1: [["Competenza bonus", "Competenza nelle armi da guerra."],
      ["Mietitore", "Un trucchetto di necromanzia in più, e i tuoi trucchetti di necromanzia colpiscono due creature vicine.",
        (L, X, S) => `Trucchetto di necromanzia: ${scelta(S, "trucchetto-morte") || "ancora da scegliere"}. Un trucchetto di necromanzia che colpisce una creatura sola può colpirne due, se sono entro 1,5 m l'una dall'altra.`]],
    2: [[canale("Tocco di morte"), "Quando colpisci in mischia: molti danni necrotici in più.", L => `Quando colpisci una creatura con un attacco in mischia: +${5 + 2 * L} danni necrotici.`]],
    6: [["Distruzione ineluttabile", "I danni necrotici dei tuoi incantesimi da chierico e di Incanalare divinità ignorano la resistenza."]],
    8: [dMorte.a8], 14: [dMorte.a14],
    17: [["Mietitore migliorato", "Un incantesimo di necromanzia dal 1° al 5° livello che ha un solo bersaglio può averne due, se sono entro 1,5 m l'uno dall'altro. I componenti che si consumano servono per tutti e due."]],
  }),
  prontiScelti: (L, S) => [scelta(S, "trucchetto-morte")].filter(Boolean),
  scelte: l => l === 1 ? [{ id: "trucchetto-morte", titolo: "Quale trucchetto di necromanzia impari?", breve: "trucchetto", opzioni: perNome(NECROMANZIA).map(i => ({ id: i.n, nome: i.n, testo: i.t })) }] : [],
}) };

/* ---------- Guida di Xanathar ---------- */
const XANATHAR = "Guida di Xanathar", dForgia = colpoDivino("fuoco", "da fuoco");
const forgia = { fonte: XANATHAR, armature: ["pesante"], extraDanni: dForgia.extra, resiste: l => l >= 6 ? ["Fuoco"] : [],
  /* Anima della forgia: +1 alla CA con addosso un'armatura pesante */
  caInPiu: l => l >= 6 ? { nome: "Anima della forgia", n: 1, con: "pesante" } : null,
  ...compatta({
    nome: "Dominio della Forgia", testo: "Il dio del fuoco e del martello: benedici armi e armature, e il calore non ti tocca. In inglese: Forge.",
    ...conDominio({ 1: ["Identificare", "Punizione incandescente"], 3: ["Arma magica", "Riscaldare il metallo"], 5: ["Arma elementale", "Protezione dall'energia"], 7: ["Fabbricare", "Muro di fuoco"], 9: ["Animare oggetti", "Creazione"] }, {
      1: [["Competenze bonus", "Competenza nelle armature pesanti e negli strumenti da fabbro."],
        ["Benedizione della forgia", "Dopo un riposo lungo tocchi un'arma o un'armatura non magica: fino al prossimo riposo lungo diventa magica, con +1 alla CA se è un'armatura, o a colpire e ai danni se è un'arma. Per vederlo nei numeri scrivi +1 in fondo al suo nome."]],
      2: [[canale("Benedizione dell'artigiano"), "Un rituale di 1 ora: crei un oggetto non magico, fatto almeno in parte di metallo, che valga al massimo 100 mo. Consuma altro metallo dello stesso valore. Può essere la copia di un oggetto che hai con te."]],
      6: [["Anima della forgia", "Resisti ai danni da fuoco, e con l'armatura pesante hai +1 alla CA.", "Resisti ai danni da fuoco e, con addosso un'armatura pesante, hai +1 alla CA: sono già nei numeri."]],
      8: [dForgia.a8], 14: [dForgia.a14],
      17: [["Santo della forgia e del fuoco", "Sei immune ai danni da fuoco. Con addosso un'armatura pesante resisti ai danni contundenti, perforanti e taglienti degli attacchi non magici."]],
    }),
  }) };

const tomba = { fonte: XANATHAR, bonusIncantesimo: potenti, ...compatta({
  nome: "Dominio della Tomba", testo: "Vegli sul confine tra la vita e la morte: tieni di qua chi non deve passare, e rimandi di là chi è tornato. In inglese: Grave.",
  ...conDominio({ 1: ["Anatema", "Vita falsata"], 3: ["Raggio di affaticamento", "Riposo inviolato"], 5: ["Rinascita", "Tocco del vampiro"], 7: ["Inaridire", "Interdizione alla morte"], 9: ["Guscio anti-vita", "Rianimare morti"] }, {
    1: [["Cerchio di mortalità", "Quando curi una creatura che è a 0 PF, i dadi della cura fanno il massimo. Conosci anche il trucchetto Salvare i morenti: per te arriva a 9 m e lo lanci anche con l'azione bonus."],
      ["Occhi della tomba", "Azione: senti dove sono i non morti intorno a te.", (L, X) => `Azione: fino alla fine del tuo prossimo turno senti dove si trova ogni non morto entro 18 m che non sia dietro una copertura totale o protetto dalla divinazione. ${perRiposo(sag(X))}`]],
    2: [[canale("Verso la tomba"), "Azione: una creatura che vedi entro 9 m è segnata fino alla fine del tuo prossimo turno. Il primo attacco che la colpisce, tuo o di un alleato, le fa il doppio dei danni, come se fosse vulnerabile."]],
    6: [["Sentinella alla porta della morte", "Reazione: un colpo critico contro te o un compagno diventa un colpo normale.",
      (L, X) => `Reazione, quando tu o una creatura che vedi entro 9 m subite un colpo critico: diventa un colpo normale, e finiscono gli effetti legati al critico. ${perRiposo(sag(X))}`]],
    8: [POTENTI],
    17: [["Custode delle anime", "Una volta per round, quando un nemico che vedi muore entro 18 m da te: tu o una creatura entro 18 m recuperate tanti PF quanti erano i suoi dadi vita. Non vale se sei incapacitato."]],
  }),
  prontiScelti: () => ["Salvare i morenti"],
  risorse: (L, X) => [{ k: "occhiTomba", nome: "Occhi della tomba", testo: "Azione: senti i non morti entro 18 m · riposo lungo", max: sag(X), riposo: "lungo" },
    ...(L >= 6 ? [{ k: "sentinellaMorte", nome: "Sentinella alla porta della morte", testo: "Reazione: un critico diventa un colpo normale · riposo lungo", max: sag(X), riposo: "lungo" }] : [])],
}) };

export const CHIERICO = { conoscenza, guerra, inganno, luce, natura, tempesta, crepuscolo, ordine, pace, morte, forgia, tomba };
