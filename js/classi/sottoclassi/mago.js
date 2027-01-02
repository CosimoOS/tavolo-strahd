/* Le tradizioni arcane del mago oltre alla Scuola di Invocazione: Abiurazione, Ammaliamento, Divinazione, Evocazione, Illusione,
   Necromanzia e Trasmutazione (Manuale del Giocatore), Canto della Lama e Ordine degli Scribi (Calderone di Tasha), Magia della Guerra (Guida di Xanathar).
   Riassunti con parole nostre, non il testo dei manuali. Provati da test/sottoclassi.test.js. */
import { compatta, cdDi, perRiposo, almeno1, scelta } from "../comune.js";

const PHB = "Manuale del Giocatore", TASHA = "Calderone di Tasha";
const cd = X => cdDi(X, "int"), mente = X => almeno1(X.M.int);
/* ogni scuola comincia così: copiare i suoi incantesimi nel libro costa metà */
const esperto = scuola => [`Esperto di ${scuola}`, `Copiare nel libro un incantesimo di ${scuola.toLowerCase()} costa metà del tempo e dell'oro.`,
  `Copiare nel libro un incantesimo di ${scuola.toLowerCase()} costa la metà: 1 ora e 25 mo per livello dell'incantesimo.`];

/* l'interdizione è una riserva di PF: il doppio del livello da mago più l'Intelligenza */
const pfInterdizione = (l, X) => 2 * l + Math.max(0, X ? X.M.int : 0);
const abiurazione = { fonte: PHB, ...compatta({
  nome: "Scuola di Abiurazione", testo: "Scudi e barriere: una protezione che prende i danni al posto tuo, e la magia degli altri che si spegne davanti a te.",
  per: {
    2: [esperto("Abiurazione"),
      ["Interdizione arcana", "Una barriera magica prende i danni al posto tuo: compare con un incantesimo di abiurazione, e gli altri la rinforzano.",
        (L, X) => `Quando lanci un incantesimo di abiurazione dal 1° livello in su compare su di te una barriera da ${pfInterdizione(L, X)} PF, che dura fino a un riposo lungo. I danni li prende lei, e solo ciò che avanza tocca a te. A 0 PF non protegge, ma ogni altro incantesimo di abiurazione le ridà 2 PF per livello dell'incantesimo.`]],
    6: [["Interdizione proiettata", "Reazione, quando una creatura che vedi entro 9 m subisce danni: li prende la tua barriera al posto suo, e solo ciò che avanza tocca a lei."]],
    10: [["Abiurazione migliorata", "La competenza si somma alle prove di caratteristica che ti chiede un incantesimo di abiurazione, come Controincantesimo e Dissolvi magie.",
      (L, X) => `+${X.P} (la tua competenza) alle prove di caratteristica che ti chiede un incantesimo di abiurazione, come Controincantesimo e Dissolvi magie.`]],
    14: [["Resistenza agli incantesimi", "Vantaggio ai tiri salvezza contro gli incantesimi, e resistenza ai danni che fanno."]],
  },
  riserva: (l, X) => l >= 2 ? { k: "interdizione", nome: "Interdizione arcana (PF)", testo: "Prende i danni al posto tuo; un incantesimo di abiurazione le ridà 2 PF per livello · riposo lungo", max: pfInterdizione(l, X), riposo: "lungo" } : null,
}) };

const ammaliamento = { fonte: PHB, ...compatta({
  nome: "Scuola di Ammaliamento", testo: "Piegare la volontà: uno sguardo che blocca, un colpo che cambia bersaglio, un ricordo che svanisce.",
  per: {
    2: [esperto("Ammaliamento"),
      ["Sguardo ipnotico", "Azione: una creatura accanto a te resta incantata a guardarti, ferma, finché non smetti.",
        (L, X) => `Azione: una creatura che vedi entro 1,5 m e che ti vede o ti sente, tiro salvezza su Saggezza CD ${cd(X)}. Se fallisce è affascinata, incapacitata e con velocità 0 fino alla fine del tuo prossimo turno; nei turni dopo la tieni così con un'altra azione. Finisce se vi allontanate, se non ti vede né ti sente più, o se subisce danni. Dopo, o se il tiro le riesce, su di lei non funziona più fino a un riposo lungo.`]],
    6: [["Fascino istintivo", "Reazione, quando una creatura entro 9 m ti attacca: la spingi ad attaccare chi le è più vicino.",
      (L, X) => `Reazione, quando una creatura che vedi entro 9 m ti attacca e ha qualcun altro a portata: tiro salvezza su Saggezza CD ${cd(X)}, o attacca la creatura più vicina a lei. Lo decidi prima di sapere se ti colpisce. Se il tiro le riesce, su di lei non funziona più fino a un riposo lungo. Chi non può essere affascinato è immune.`]],
    10: [["Ammaliamento diviso", "Un incantesimo di ammaliamento dal 1° livello in su che ha un solo bersaglio può averne due."]],
    14: [["Alterare i ricordi", "Chi ammali può non accorgersene, e dimenticare una parte di ciò che è successo.",
      (L, X) => { const ore = almeno1(1 + X.M.car); return `Quando ammali una o più creature con un incantesimo, una di loro non si accorge di niente. Una volta sola, prima che finisca, puoi anche usare un'azione per farle dimenticare fino a ${ore === 1 ? "un'ora" : `${ore} ore`} di quel tempo: tiro salvezza su Intelligenza CD ${cd(X)}.`; }]],
  },
}) };

const portenti = l => l >= 14 ? 3 : 2;
const divinazione = { fonte: PHB, ...compatta({
  nome: "Scuola di Divinazione", testo: "Vedere prima ciò che accadrà: ogni mattina tiri due dadi, e decidi tu quando usarli.",
  per: {
    2: [esperto("Divinazione"),
      ["Portento", "Dopo un riposo lungo tiri due d20 e te li segni: più tardi ne metti uno al posto di un tiro, tuo o di una creatura che vedi.",
        L => `Dopo un riposo lungo tiri ${portenti(L)} d20 e te li segni. Una volta per turno, prima che si tiri, ne metti uno al posto di un tiro per colpire, di una prova o di un tiro salvezza, tuo o di una creatura che vedi. Ognuno vale una volta sola. ${perRiposo(portenti(L))}`]],
    6: [["Divinazione esperta", "Quando lanci con uno slot un incantesimo di divinazione dal 2° livello in su recuperi uno slot già speso, di livello più basso e mai sopra il 5°."]],
    10: [["Terzo occhio", "Azione: fino al prossimo riposo vedi al buio, nel piano etereo, l'invisibile, oppure leggi ogni lingua.",
      "Azione: scegli un potere, che dura fino al prossimo riposo o finché non sei incapacitato: scurovisione entro 18 m, vedere nel Piano Etereo entro 18 m, vedere l'invisibile entro 3 m, oppure leggere qualsiasi lingua. Una volta per riposo breve."]],
    14: [["Portento superiore", "I d20 del Portento diventano tre.", null]],
  },
  risorse: L => [{ k: "portento", nome: "Portento", testo: "Un d20 già tirato, al posto di un altro · riposo lungo", max: portenti(L), riposo: "lungo" },
    ...(L >= 10 ? [{ k: "terzoOcchio", nome: "Terzo occhio", testo: "Azione: vedi ciò che gli altri non vedono · riposo breve", max: 1, riposo: "breve" }] : [])],
}) };

const evocazione = { fonte: PHB, ...compatta({
  nome: "Scuola di Evocazione", testo: "Chiamare oggetti e creature dal nulla, e spostarsi in un lampo da un posto all'altro.",
  per: {
    2: [esperto("Evocazione"),
      ["Evocazione minore", "Azione: un oggetto non magico che hai già visto, al massimo di 90 cm per lato e 5 kg, compare in mano tua o a terra entro 3 m. Emana una luce fioca. Sparisce dopo 1 ora, se subisce danni o se ne evochi un altro."]],
    6: [["Trasposizione benigna", "Azione: ti teletrasporti fino a 9 m, oppure scambi posto con una creatura consenziente Piccola o Media. Torna con un riposo lungo, o appena lanci un incantesimo di evocazione dal 1° livello in su."]],
    10: [["Evocazione concentrata", "I danni non ti fanno perdere la concentrazione su un incantesimo di evocazione."]],
    14: [["Evocazioni durevoli", "Ogni creatura che evochi o crei con un incantesimo di evocazione ha 30 PF temporanei."]],
  },
  risorse: L => L >= 6 ? [{ k: "trasposizione", nome: "Trasposizione benigna", testo: "Azione: ti sposti di 9 m, o scambi posto · riposo lungo, o un incantesimo di evocazione", max: 1, riposo: "lungo" }] : [],
}) };

const illusione = { fonte: PHB, ...compatta({
  nome: "Scuola di Illusione", testo: "Immagini così ben fatte che ingannano chiunque, e alla fine diventano vere.",
  per: {
    2: [esperto("Illusione"),
      ["Illusione minore migliorata", "Conosci il trucchetto Illusione minore, senza contarlo tra i tuoi, e con un lancio solo crei insieme un suono e un'immagine. Se lo conoscevi già, scegline un altro da mago."]],
    6: [["Illusioni malleabili", "Azione: cambi un'illusione che hai creato con un incantesimo, se la vedi e se dura almeno 1 minuto, restando in ciò che l'incantesimo permette."]],
    10: [["Sé illusorio", "Reazione, quando una creatura ti attacca: un tuo doppio si mette in mezzo e il colpo manca, poi l'illusione svanisce. Una volta per riposo breve."]],
    14: [["Realtà illusoria", "Azione bonus: un oggetto inanimato e non magico, che fa parte di una tua illusione dal 1° livello in su, diventa vero per 1 minuto. Non può ferire nessuno."]],
  },
  pronti: { 2: ["Illusione minore"] },
  risorse: L => L >= 10 ? [{ k: "seIllusorio", nome: "Sé illusorio", testo: "Reazione: un attacco contro di te manca · riposo breve", max: 1, riposo: "breve" }] : [],
}) };

const necromanzia = { fonte: PHB, resiste: l => l >= 10 ? ["Necrotico"] : [], ...compatta({
  nome: "Scuola di Necromanzia", testo: "La forza della vita e quella della morte: ti nutri di chi cade, e i morti si rialzano ai tuoi ordini.",
  per: {
    2: [esperto("Necromanzia"),
      ["Mietitura sinistra", "Una volta per turno, quando uccidi con un incantesimo dal 1° livello in su: recuperi PF pari al doppio del suo livello, o al triplo se è di necromanzia. Non vale con costrutti e non morti."]],
    6: [["Servitori non morti", "Animare morti entra nel tuo libro e rianima un corpo in più; i non morti che crei sono più forti.",
      (L, X) => `Hai Animare morti nel libro, e quando lo lanci rianimi un corpo in più. I non morti che crei con la necromanzia hanno +${L} PF massimi e +${X.P} ai danni con le loro armi.`]],
    10: [["Avvezzo alla non morte", "Resisti ai danni necrotici, e i tuoi PF massimi non possono essere ridotti."]],
    14: [["Comandare non morti", "Azione: un non morto che vedi entro 18 m diventa tuo amico e ti ubbidisce, se non supera un tiro salvezza su Carisma.",
      (L, X) => `Azione: un non morto che vedi entro 18 m, tiro salvezza su Carisma CD ${cd(X)}. Se fallisce ti è amico e ti ubbidisce, finché non usi questo privilegio su un altro; se riesce, su di lui non funziona mai più. Con Intelligenza 8 o più ha vantaggio al tiro; con 12 o più lo ripete ogni ora, finché non si libera.`]],
  },
}) };

const trasmutazione = { fonte: PHB, ...compatta({
  nome: "Scuola di Trasmutazione", testo: "Niente resta com'è: la materia cambia, il corpo anche, e una pietra custodisce il tuo potere.",
  per: {
    2: [esperto("Trasmutazione"),
      ["Alchimia minore", "Trasformi per 1 ora un oggetto non magico tutto di legno, pietra, ferro, rame o argento in un altro di questi materiali: 10 minuti di lavoro per ogni cubo di 30 cm. Se perdi la concentrazione torna com'era."]],
    6: [["Pietra del trasmutatore", "In 8 ore crei una pietra che dà un vantaggio a chi la porta, scelto da te.",
      "In 8 ore crei una pietra: chi la porta, tu o un altro, ha un vantaggio a tua scelta: scurovisione entro 18 m, +3 m di velocità se non è ingombrato, competenza nei tiri salvezza su Costituzione, oppure resistenza ai danni da acido, freddo, fulmine, fuoco o tuono. Lo cambi quando lanci un incantesimo di trasmutazione dal 1° livello in su, se l'hai con te. Ne esiste una sola alla volta."]],
    10: [["Mutaforma", "Azione: Metamorfosi su te stesso senza spendere slot (concentrazione), in una bestia di grado di sfida 1 o meno. È anche nel tuo libro, e la lanci pure come tutti. Una volta per riposo breve."]],
    14: [["Maestro trasmutatore", "Azione: consumi la pietra in un colpo solo per un effetto grandioso.",
      "Azione, e la pietra si distrugge (ne crei un'altra solo dopo un riposo lungo). Scegli: un oggetto non magico, al massimo di 1,5 m per lato, diventa un altro di massa simile e di valore uguale o minore, con 10 minuti di lavoro; una creatura che tocchi si libera da maledizioni, malattie e veleni e recupera tutti i PF; Rianimare morti su chi tocchi, senza slot; oppure chi tocchi sembra più giovane di 3d10 anni."]],
  },
  risorse: L => [...(L >= 10 ? [{ k: "mutaforma", nome: "Mutaforma", testo: "Azione: Metamorfosi su di te senza slot · riposo breve", max: 1, riposo: "breve" }] : []),
    ...(L >= 14 ? [{ k: "pietraConsumata", nome: "Maestro trasmutatore", testo: "Azione: consumi la pietra · riposo lungo", max: 1, riposo: "lungo" }] : [])],
}) };

/* ---------- Calderone di Tasha ---------- */
const cantoLama = { fonte: TASHA, armature: ["leggera"], attacchi: l => l >= 6 ? 2 : 1, abilita: () => ["Intrattenere"], ...compatta({
  nome: "Canto della Lama", testo: "La tradizione elfica che unisce spada e magia: una danza veloce, difficile da colpire, con la lama sempre in mano.",
  per: {
    2: [["Arte della guerra e del canto", "Competenza nelle armature leggere, in un tipo di arma da mischia a una mano e in Intrattenere.",
        (L, X, S) => `Competenza nelle armature leggere, in Intrattenere e in un tipo di arma da mischia a una mano: ${scelta(S, "arma-canto") || "ancora da scegliere"}.`],
      ["Melodia della lama", "Azione bonus: per 1 minuto sei più veloce e più difficile da colpire, e la concentrazione regge meglio.",
        (L, X) => `Azione bonus: per 1 minuto hai +${mente(X)} alla CA e ai tiri salvezza su Costituzione per la concentrazione, +3 m di velocità e vantaggio alle prove di Acrobazia${L >= 14 ? `, e fai +${mente(X)} ai danni con le armi da mischia` : ""}. Non con armature medie o pesanti né con lo scudo; finisce se attacchi con due mani o se sei incapacitato. ${perRiposo(X.P)}`]],
    6: [["Attacco extra", "Due attacchi quando usi l'azione di attacco, e al posto di uno dei due puoi lanciare un trucchetto."]],
    10: [["Canzone di difesa", "Reazione e uno slot, quando subisci danni: ne togli 5 per ogni livello dello slot. Solo durante la Melodia della lama."]],
    14: [["Canzone di vittoria", "Durante la Melodia della lama sommi l'Intelligenza ai danni con le armi da mischia.", null]],
  },
  scelte: l => l === 2 ? [{ id: "arma-canto", tipo: "testo", titolo: "Quale arma da mischia a una mano impari a usare?", breve: "arma", segnaposto: "Per esempio: stocco" }] : [],
  risorse: (L, X) => [{ k: "melodia", nome: "Melodia della lama", testo: "Azione bonus: CA e velocità per 1 minuto · riposo lungo", max: X.P, riposo: "lungo" }],
}) };

const scribi = { fonte: TASHA, ...compatta({
  nome: "Ordine degli Scribi", testo: "Il libro degli incantesimi si sveglia e diventa un compagno: scrive da solo, ti presta la sua magia, ti fa da scudo.",
  per: {
    2: [["Calamo incantato", "Azione bonus: un calamo magico compare nella tua mano libera. Scrive senza inchiostro, copia un incantesimo nel libro in 2 minuti per livello, e con un'altra azione bonus cancella ciò che ha scritto."],
      ["Libro degli incantesimi risvegliato", "Il libro fa da focus arcano, cambia il tipo di danno dei tuoi incantesimi e accelera i rituali.",
        "Il libro fa da focus arcano. Quando lanci un incantesimo da mago con uno slot puoi dargli il tipo di danno di un altro incantesimo del libro, dello stesso livello dello slot. Una volta per riposo lungo lanci un rituale nel suo tempo normale, senza i 10 minuti in più. Se lo perdi, con un riposo breve il suo spirito passa in un libro nuovo."]],
    6: [["Mente manifesta", "Azione bonus: la mente del libro prende forma, vede e sente per te, e puoi lanciare incantesimi dal suo posto.",
      (L, X) => `Azione bonus: la mente del libro compare entro 18 m, minuscola e intangibile, con una luce fioca. Vede (anche al buio, entro 18 m) e sente per te, e con un'altra azione bonus la sposti di 9 m. ${X.P} volte per riposo lungo lanci nel tuo turno un incantesimo da mago come se fossi al suo posto. Finisce se si allontana oltre 90 m, o con Dissolvi magie. La fai comparire gratis una volta per riposo lungo, poi spendendo uno slot.`]],
    10: [["Scrivano arcano", "Dopo un riposo lungo il calamo ti prepara una pergamena, e copiare le altre costa la metà.",
      "Dopo un riposo lungo il calamo prepara una pergamena con un incantesimo di 1° o 2° livello del libro, con tempo di lancio di 1 azione: vale come lanciato un livello più in alto, la usi solo tu e svanisce al riposo lungo dopo. Le altre pergamene ti costano metà del tempo e dell'oro."]],
    14: [["Comunione con il testo", "Il libro ti fa da scudo: vantaggio in Arcano, e una volta al giorno eviti tutti i danni di un colpo.",
      "Reazione, quando subisci danni con la Mente manifesta presente: li eviti tutti, e la mente svanisce. Poi tiri 3d6: il libro perde incantesimi per quel totale di livelli, e tornano dopo 1d6 riposi lunghi; se non bastano vai a 0 PF. Con il libro addosso hai anche vantaggio alle prove di Arcano. Una volta per riposo lungo."]],
  },
  risorse: (L, X) => [{ k: "ritualeRapido", nome: "Rituale veloce", testo: "Un rituale nel tempo normale dell'incantesimo · riposo lungo", max: 1, riposo: "lungo" },
    ...(L >= 6 ? [{ k: "menteManifesta", nome: "Mente manifesta", testo: "Azione bonus: la mente del libro prende forma · riposo lungo", max: 1, riposo: "lungo" },
      { k: "menteIncantesimi", nome: "Incantesimi dalla mente", testo: "Un incantesimo da mago lanciato dal posto della Mente manifesta · riposo lungo", max: X.P, riposo: "lungo" }] : []),
    ...(L >= 14 ? [{ k: "comunioneTesto", nome: "Comunione con il testo", testo: "Reazione: eviti tutti i danni di un colpo · riposo lungo", max: 1, riposo: "lungo" }] : [])],
}) };

/* ---------- Guida di Xanathar ---------- */
const metaMago = L => Math.floor(L / 2);
const magiaGuerra = { fonte: "Guida di Xanathar", bonusIni: (l, P, M) => Math.max(0, M.int), ...compatta({
  nome: "Magia della Guerra", testo: "Invocazione e abiurazione insieme: ti difendi con la magia, e la magia degli altri la restituisci. In inglese: War Magic.",
  per: {
    2: [["Deviazione arcana", "Reazione: +2 alla CA contro il colpo che ti ha preso, o +4 al tiro salvezza che hai fallito. Poi, fino alla fine del tuo prossimo turno, solo trucchetti.",
        L => `Reazione, quando un attacco ti colpisce o fallisci un tiro salvezza: +2 alla CA contro quell'attacco, oppure +4 a quel tiro salvezza. Poi, fino alla fine del tuo prossimo turno, puoi lanciare solo trucchetti.${L >= 14 ? ` In più fino a tre creature a tua scelta che vedi entro 18 m subiscono ${metaMago(L)} danni da forza.` : ""}`],
      ["Ingegno tattico", "Sommi l'Intelligenza all'iniziativa.", (L, X) => `+${Math.max(0, X.M.int)} all'iniziativa, già nel numero.`]],
    6: [["Impulso di potere", "Quando annulli una magia con Dissolvi magie o Controincantesimo guadagni un impulso. Una volta per turno ne spendi uno per fare più danni con un incantesimo da mago.",
      (L, X) => `Una volta per turno, quando un tuo incantesimo da mago ferisce una creatura, spendi un impulso: +${metaMago(L)} danni da forza. Ne tieni ${mente(X)} al massimo: ne guadagni uno quando annulli una magia con Dissolvi magie o Controincantesimo. Dopo un riposo lungo ne hai uno solo; dopo uno breve, se li hai finiti, ne torna uno.`]],
    10: [["Magia durevole", "Mentre mantieni la concentrazione su un incantesimo hai +2 alla CA e a tutti i tiri salvezza."]],
    14: [["Sudario di deviazione", "La Deviazione arcana ferisce i nemici vicini: fino a tre creature che vedi entro 18 m subiscono danni da forza pari a metà del tuo livello da mago.", null]],
  },
  /* alLungo: quante ne restano dopo un riposo lungo (non tornano tutte); quando sono finite, un riposo breve ne ridà una (regole/riposo.js) */
  risorse: (L, X) => L >= 6 ? [{ k: "scariche", nome: "Impulso di potere", testo: "Danni in più con un incantesimo · dopo un riposo lungo ne hai uno solo", max: mente(X), riposo: "lungo", alLungo: 1 }] : [],
}) };

export const MAGO = { abiurazione, ammaliamento, divinazione, evocazione, illusione, necromanzia, trasmutazione, "canto-lama": cantoLama, scribi, "magia-guerra": magiaGuerra };
