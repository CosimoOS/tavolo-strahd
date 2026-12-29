/* Gli oggetti magici più comuni: che cosa sono e che cosa danno. I numeri li conta la scheda da soli, finché l'oggetto si porta.
   Nomi e numeri sono quelli del manuale; le frasi sono scritte per l'app, corte. Provati da test/oggetti.test.js.
   Una voce: { n, di: [altri nomi], tipo, raro, sint: "" | "sì" | "chi può metterlo in sintonia", su: true se basta indossarlo, t,
     eff: [{ cosa, come: "piu" | "fisso" | "almeno", n, testo, tetto, se }]   i numeri che cambia (regole/modifiche.js)
     usi: { max, riposo, torna: "1d6+1", nome }                               le cariche, e quante ne tornano all'alba
     inc: [{ n, costo, max, riposo, cd, colpire, tempo, nota }]               gli incantesimi che fa lanciare (costo: quante cariche)
     difesa: { base, des, bonus }  arma: { da, magic, altri }                 i numeri di un'armatura o di un'arma
     bevi: { cura: [n, facce, più], eff, dura } }                             che cosa succede a chi lo beve */
const voce = tipo => (n, raro, sint, t, altro = {}, di = []) => ({ n, tipo, ...(raro ? { raro } : {}), ...(sint ? { sint } : {}), t, ...altro, ...(di.length ? { di } : {}) });
const A = voce("anello"), M = voce("meraviglioso"), B = voce("bacchetta"), S = voce("bastone"), V = voce("verga"), W = voce("arma"), R = voce("armatura"), C = voce("scudo"), P = voce("pozione");
const piu = (cosa, n, altro = {}) => ({ cosa, come: "piu", n, ...altro }), almeno = (cosa, n) => ({ cosa, come: "almeno", n }), resiste = testo => ({ cosa: "res", come: "piu", testo });
const cariche = (max, torna = "", nome = "") => ({ usi: { max, riposo: "lungo", ...(torna ? { torna } : {}), ...(nome ? { nome } : {}) } });
const alGiorno = { max: 1, riposo: "lungo" }, su = { su: true };
const INCANTATORE = "chi lancia incantesimi", ARCANO = "uno stregone, un warlock o un mago", FUOCO = "un druido, uno stregone, un warlock o un mago";

/* i tipi di danno: come si scrivono in "resistenza …" */
const DANNI = [["Acido", "all'acido"], ["Freddo", "al freddo"], ["Fuoco", "al fuoco"], ["Forza", "alla forza"], ["Fulmine", "al fulmine"], ["Necrotico", "ai danni necrotici"], ["Psichico", "ai danni psichici"], ["Radioso", "ai danni radiosi"], ["Tuono", "al tuono"], ["Veleno", "al veleno"]];

export const INDOSSATI = [
  A("Anello di protezione", "raro", "sì", "+1 alla Classe Armatura e a tutti i tiri salvezza.", { eff: [piu("ca", 1), piu("ts", 1)] }, ["Ring of protection"]),
  ...DANNI.map(([tipo, come]) => A(`Anello di resistenza ${come}`, "raro", "sì", `Resisti ${come}: quei danni si dimezzano.`, { eff: [resiste(tipo)] })),
  A("Anello dell'ariete", "raro", "sì", "Azione: da 1 a 3 cariche per colpire una creatura che vedi entro 18 m, con +7. Per ogni carica 2d10 danni da forza e 1,5 m di spinta.", cariche(3, "1d3"), ["Ring of the ram"]),
  A("Anello della libertà di azione", "raro", "sì", "Il terreno difficile non ti rallenta, e la magia non può paralizzarti né ridurre la tua velocità.", {}, ["Anello di libertà d'azione", "Ring of free action"]),
  A("Anello del camminare sull'acqua", "non comune", "", "Cammini sui liquidi come se fossero terra.", su, ["Ring of water walking"]),
  A("Anello del nuoto", "non comune", "", "Nuoti alla velocità di 12 m.", su, ["Anello del nuotare", "Ring of swimming"]),
  A("Anello del saltare", "non comune", "sì", "Azione bonus: lanci Saltare su di te, quante volte vuoi.", { inc: [{ n: "Saltare", tempo: "Azione bonus" }] }, ["Ring of jumping"]),
  A("Anello di scudo mentale", "non comune", "sì", "La magia non può leggerti nel pensiero, capire se menti, né scoprire il tuo allineamento o che creatura sei. Se muori portandolo, la tua anima può rifugiarsi nell'anello.", {}, ["Ring of mind shielding"]),
  A("Anello dell'invisibilità", "leggendario", "sì", "Azione: diventi invisibile con tutto quello che porti, finché non attacchi, lanci un incantesimo, togli l'anello o torni visibile con un'azione bonus.", {}, ["Ring of invisibility"]),
  A("Anello della rigenerazione", "molto raro", "sì", "Finché hai almeno 1 PF ne recuperi 1d6 ogni 10 minuti. Una parte del corpo persa ricresce in 1d6 + 1 giorni.", {}, ["Anello di rigenerazione", "Ring of regeneration"]),
  A("Anello del calore", "non comune", "sì", "Resisti al freddo, e stai bene fino a 45 gradi sotto zero.", { eff: [resiste("Freddo")] }, ["Ring of warmth"]),
  A("Anello dell'elusione", "raro", "sì", "Reazione, quando fallisci un tiro salvezza su Destrezza: con una carica lo superi.", cariche(3, "1d3"), ["Anello di elusione", "Ring of evasion"]),
  A("Anello della caduta morbida", "raro", "sì", "Quando cadi scendi di 18 m a round e non subisci danni.", {}, ["Ring of feather falling"]),
  A("Anello accumula incantesimi", "raro", "sì", "Chiunque ci può lanciare dentro degli incantesimi, fino a 5 livelli in tutto. Chi lo porta li usa con la CD e il bonus di chi li ha messi.", {}, ["Anello dell'accumula incantesimi", "Ring of spell storing"]),
  A("Anello di influenza sugli animali", "raro", "", "Ogni incantesimo costa una carica. Paura colpisce solo le bestie poco intelligenti.", { ...cariche(3, "1d3"), inc: [{ n: "Amicizia con gli animali", cd: 13, costo: 1 }, { n: "Paura", cd: 13, costo: 1, nota: "solo bestie con Intelligenza 3 o meno" }, { n: "Parlare con gli animali", costo: 1 }] }, ["Ring of animal influence"]),
  A("Anello della telecinesi", "molto raro", "sì", "Lanci Telecinesi quante volte vuoi, ma solo su oggetti che nessuno indossa o trasporta.", { inc: [{ n: "Telecinesi" }] }, ["Ring of telekinesis"]),
  A("Anello dei tre desideri", "leggendario", "", "Ogni carica è un Desiderio. Finite le tre cariche, l'anello non è più magico.", { usi: { max: 3, riposo: "" }, inc: [{ n: "Desiderio", costo: 1 }] }, ["Ring of three wishes"]),

  M("Amuleto della salute", "raro", "sì", "La tua Costituzione diventa 19. Se è già 19 o più non cambia.", { eff: [almeno("cos", 19)] }, ["Amulet of health"]),
  M("Amuleto contro l'individuazione", "non comune", "sì", "Gli incantesimi di divinazione non ti trovano e i sensori magici non ti vedono.", {}, ["Amuleto anti-individuazione", "Amulet of proof against detection and location"]),
  M("Bracciali della difesa", "raro", "sì", "+2 alla Classe Armatura, se non indossi un'armatura e non usi uno scudo.", { eff: [piu("ca", 2, { se: "senza armatura" })] }, ["Bracers of defense"]),
  M("Bracciali dell'arciere", "non comune", "sì", "Sai usare arco lungo e arco corto, e i loro colpi fanno 2 danni in più.", {}, ["Bracers of archery"]),
  M("Cappello del camuffamento", "non comune", "sì", "Azione: lanci Camuffare se stesso, quante volte vuoi. Finisce se togli il cappello.", { inc: [{ n: "Camuffare se stesso" }] }, ["Hat of disguise"]),
  ...[["delle colline", 21, "raro", "hill"], ["di pietra", 23, "molto raro", "stone"], ["del gelo", 23, "molto raro", "frost"], ["del fuoco", 25, "molto raro", "fire"], ["delle nuvole", 27, "leggendario", "cloud"], ["delle tempeste", 29, "leggendario", "storm"]]
    .map(([di, n, raro, en]) => M(`Cintura della forza dei giganti ${di}`, raro, "sì", `La tua Forza diventa ${n}. Se è già ${n} o più non cambia.`, { eff: [almeno("for", n)] }, [`Cintura della forza del gigante ${di}`, `Belt of ${en} giant strength`])),
  M("Cintura dei nani", "raro", "sì", "+2 alla Costituzione, fino a un massimo di 20. Vantaggio alle prove di Persuasione con i nani; chi non è un nano ha anche scurovisione, resistenza al veleno e parla nanico.", { eff: [piu("cos", 2, { tetto: 20 })] }, ["Belt of dwarvenkind"]),
  M("Collana dell'adattamento", "non comune", "sì", "Respiri ovunque, e hai vantaggio ai tiri salvezza contro gas e vapori nocivi.", {}, ["Necklace of adaptation"]),
  M("Copricapo del respirare sott'acqua", "non comune", "", "Azione, sott'acqua: ti crei attorno alla testa una bolla d'aria in cui respiri normalmente.", su, ["Cap of water breathing"]),
  M("Elmo della comprensione dei linguaggi", "non comune", "", "Azione: lanci Comprensione dei linguaggi, quante volte vuoi.", { ...su, inc: [{ n: "Comprensione dei linguaggi" }] }, ["Helm of comprehending languages"]),
  M("Elmo della telepatia", "non comune", "sì", "Lanci Individuazione dei pensieri quante volte vuoi e, finché ti concentri, mandi messaggi con il pensiero a chi stai ascoltando. Una volta al giorno gli lanci anche Suggestione.", { inc: [{ n: "Individuazione dei pensieri", cd: 13 }, { n: "Suggestione", cd: 13, ...alGiorno }] }, ["Helm of telepathy"]),
  M("Elmo del teletrasporto", "raro", "sì", "Azione: con una carica lanci Teletrasporto.", { ...cariche(3, "1d3"), inc: [{ n: "Teletrasporto", costo: 1 }] }, ["Helm of teleportation"]),
  M("Fascia dell'intelletto", "non comune", "sì", "La tua Intelligenza diventa 19. Se è già 19 o più non cambia.", { eff: [almeno("int", 19)] }, ["Headband of intellect"]),
  M("Fermaglio dello scudo", "non comune", "sì", "Resisti ai danni da forza, e Dardo incantato non ti fa niente.", { eff: [resiste("Forza")] }, ["Brooch of shielding"]),
  M("Guanti catturaproiettili", "non comune", "sì", "Reazione, con una mano libera, quando ti colpisce un'arma a distanza: togli ai danni 1d10 + Destrezza. Se arrivano a zero afferri il proiettile.", {}, ["Gloves of missile snaring"]),
  M("Guanti del nuotare e scalare", "non comune", "sì", "Nuotare e scalare non ti costano movimento in più, e hai +5 alle prove di Atletica per farlo.", {}, ["Gloves of swimming and climbing"]),
  M("Guanti del potere orchesco", "non comune", "sì", "La tua Forza diventa 19. Se è già 19 o più non cambia.", { eff: [almeno("for", 19)] }, ["Guanti del potere ogresco", "Gauntlets of ogre power"]),
  M("Guanti ladreschi", "non comune", "", "Indossati non si vedono. +5 alle prove di Rapidità di mano e a quelle per scassinare una serratura.", { ...su, eff: [piu("ab:Rapidità di mano", 5)] }, ["Gloves of thievery"]),
  M("Lenti dell'aquila", "non comune", "sì", "Vantaggio alle prove di Percezione basate sulla vista. Con buona luce vedi i particolari anche molto lontano.", {}, ["Eyes of the eagle"]),
  M("Lenti dello charme", "non comune", "sì", "Azione: con una carica lanci Charme su persone su chi vedi entro 9 m.", { ...cariche(3), inc: [{ n: "Charme su persone", cd: 13, costo: 1 }] }, ["Eyes of charming"]),
  M("Lenti della visione minuziosa", "non comune", "", "Entro 30 cm vedi ogni particolare: vantaggio alle prove di Indagare che si basano sulla vista.", su, ["Eyes of minute seeing"]),
  M("Mantello della protezione", "non comune", "sì", "+1 alla Classe Armatura e a tutti i tiri salvezza.", { eff: [piu("ca", 1), piu("ts", 1)] }, ["Mantello di protezione", "Cloak of protection"]),
  M("Mantello elfico", "non comune", "sì", "Con il cappuccio alzato hai vantaggio alle prove di Furtività per nasconderti, e chi ti cerca con gli occhi ha svantaggio.", {}, ["Cloak of elvenkind"]),
  M("Mantello distorcente", "raro", "sì", "Chi ti attacca ha svantaggio. Se subisci danni l'effetto si ferma fino al tuo prossimo turno; non c'è se sei incapacitato, trattenuto o fermo.", {}, ["Mantello della distorsione", "Cloak of displacement"]),
  M("Mantello del pipistrello", "raro", "sì", "Vantaggio alle prove di Furtività. In luce fioca o al buio, tenendone i lembi, voli a 12 m. Una volta al giorno puoi trasformarti in un pipistrello restando con la tua mente.", { inc: [{ n: "Metamorfosi", ...alGiorno, nota: "solo su di te, in un pipistrello, e solo in luce fioca o al buio" }] }, ["Cloak of the bat"]),
  M("Mantello della manta", "non comune", "", "Con il cappuccio alzato respiri sott'acqua e nuoti a 18 m.", su, ["Cloak of the manta ray"]),
  M("Mantello dell'invisibilità", "leggendario", "sì", "Con il cappuccio alzato sei invisibile, per 2 ore al giorno in tutto. Le ore tornano piano: una ogni 12 in cui non lo usi.", {}, ["Cloak of invisibility"]),
  M("Mantello dell'aracnide", "molto raro", "sì", "Resisti al veleno, ti arrampichi alla tua velocità anche sui soffitti e le ragnatele non ti fermano. Una volta al giorno lanci Ragnatela, grande il doppio.", { eff: [resiste("Veleno")], inc: [{ n: "Ragnatela", cd: 13, ...alGiorno }] }, ["Cloak of arachnida"]),
  M("Mantello della resistenza agli incantesimi", "raro", "sì", "Vantaggio ai tiri salvezza contro gli incantesimi.", {}, ["Manto della resistenza agli incantesimi", "Mantle of spell resistance"]),
  M("Mantello del saltimbanco", "raro", "", "Una volta al giorno lanci Porta dimensionale, sparendo in uno sbuffo di fumo.", { ...su, inc: [{ n: "Porta dimensionale", ...alGiorno }] }, ["Mantello del ciarlatano", "Cape of the mountebank"]),
  M("Medaglione dei pensieri", "non comune", "sì", "Azione: con una carica lanci Individuazione dei pensieri.", { ...cariche(3, "1d3"), inc: [{ n: "Individuazione dei pensieri", cd: 13, costo: 1 }] }, ["Medallion of thoughts"]),
  M("Occhiali della notte", "non comune", "", "Vedi al buio fino a 18 m. Se hai già scurovisione, 18 m in più.", su, ["Goggles of night"]),
  M("Pantofole del ragno", "non comune", "sì", "Cammini su pareti e soffitti con le mani libere, alla tua velocità. Sulle superfici scivolose no.", {}, ["Slippers of spider climbing"]),
  M("Stivali alati", "non comune", "sì", "Voli alla tua velocità, per 4 ore al giorno in tutto. Tornano 2 ore ogni 12 in cui non li usi.", {}, ["Winged boots"]),
  M("Stivali elfici", "non comune", "", "I tuoi passi non fanno rumore: vantaggio alle prove di Furtività per muoverti in silenzio.", su, ["Boots of elvenkind"]),
  M("Stivali dell'inverno", "non comune", "sì", "Resisti al freddo, neve e ghiaccio non ti rallentano, e stai bene fino a 45 gradi sotto zero.", { eff: [resiste("Freddo")] }, ["Boots of the winterlands"]),
  M("Stivali della levitazione", "raro", "sì", "Azione: lanci Levitazione su di te, quante volte vuoi.", { inc: [{ n: "Levitazione", nota: "solo su di te" }] }, ["Boots of levitation"]),
  M("Stivali della velocità", "raro", "sì", "Azione bonus: batti i tacchi e la tua velocità raddoppia, e chi ti fa un attacco di opportunità ha svantaggio. Dieci minuti in tutto tra un riposo lungo e l'altro.", {}, ["Boots of speed"]),
  M("Stivali molleggiati", "non comune", "sì", "La tua velocità è almeno 9 m, qualunque cosa porti, e salti il triplo del normale.", { eff: [almeno("vel", 9)] }, ["Boots of striding and springing"]),
  M("Talismano della rimarginazione", "non comune", "sì", "Se stai morendo ti stabilizzi da solo all'inizio del tuo turno, e ogni dado vita ti fa recuperare il doppio dei PF.", {}, ["Periapt of wound closure"]),
  M("Talismano della salute", "non comune", "", "Le malattie non ti colpiscono, e quelle che hai non si fanno sentire.", su, ["Periapt of health"]),
  M("Talismano contro il veleno", "raro", "", "Il veleno non ti fa danni e non può avvelenarti.", su, ["Periapt of proof against poison"]),
  M("Veste dell'arcimago", "leggendario", ARCANO, "Senza armatura la tua CA è 15 più la Destrezza. Vantaggio ai tiri salvezza contro la magia, +2 alla CD e ai tiri per colpire dei tuoi incantesimi.", { difesa: { tipo: "armatura", nome: "Veste dell'arcimago", base: 15, des: "si", bonus: 0, veste: true }, eff: [piu("cd", 2), piu("magia", 2)] }, ["Robe of the archmagi"]),
  M("Veste delle stelle", "molto raro", "sì", "+1 a tutti i tiri salvezza. Con un'azione stacchi una stella e lanci Dardo incantato come se fosse di 5° livello.", { usi: { max: 6, riposo: "lungo", torna: "1d6", nome: "Stelle della veste" }, eff: [piu("ts", 1)], inc: [{ n: "Dardo incantato", costo: 1, nota: "come di 5° livello: sette dardi" }] }, ["Robe of stars"]),
];

export const DA_PORTARE = [
  M("Pietra della buona sorte", "non comune", "sì", "+1 a tutte le prove di caratteristica e a tutti i tiri salvezza.", { eff: [piu("prove", 1), piu("ts", 1)] }, ["Pietra fortunata", "Stone of good luck", "Luckstone"]),
  ...[["della protezione", "raro", "+1 alla Classe Armatura.", [piu("ca", 1)], "protection"], ["della forza", "molto raro", "+2 alla Forza, fino a un massimo di 20.", [piu("for", 2, { tetto: 20 })], "strength"], ["dell'agilità", "molto raro", "+2 alla Destrezza, fino a un massimo di 20.", [piu("des", 2, { tetto: 20 })], "agility"],
    ["della tempra", "molto raro", "+2 alla Costituzione, fino a un massimo di 20.", [piu("cos", 2, { tetto: 20 })], "fortitude"], ["dell'intelletto", "molto raro", "+2 all'Intelligenza, fino a un massimo di 20.", [piu("int", 2, { tetto: 20 })], "intellect"], ["dell'intuizione", "molto raro", "+2 alla Saggezza, fino a un massimo di 20.", [piu("sag", 2, { tetto: 20 })], "insight"],
    ["dell'autorità", "molto raro", "+2 al Carisma, fino a un massimo di 20.", [piu("car", 2, { tetto: 20 })], "leadership"], ["della maestria", "leggendario", "+1 al bonus di competenza.", [piu("comp", 1)], "mastery"], ["della consapevolezza", "raro", "Non puoi essere sorpreso.", [], "awareness"], ["del sostentamento", "raro", "Non hai bisogno di mangiare né di bere.", [], "sustenance"]]
    .map(([di, raro, t, eff, en]) => M(`Pietra di Ioun ${di}`, raro, "sì", `Ti gira attorno alla testa. ${t}`, eff.length ? { eff } : {}, [`Ioun stone of ${en}`])),
  M("Perla del potere", "non comune", INCANTATORE, "Azione: recuperi uno slot già speso, fino al 3° livello. Una volta al giorno.", { usi: { max: 1, riposo: "lungo", nome: "Perla del potere" } }, ["Pearl of power"]),
  M("Pietre parlanti", "non comune", "", "Sono due. Chi ne tiene una lancia Inviare verso chi ha l'altra, una volta al giorno tra tutte e due.", { inc: [{ n: "Inviare", ...alGiorno }] }, ["Pietra parlante", "Sending stones"]),
  M("Borsa conservante", "non comune", "", "Dentro ci stanno 250 kg di roba, ma pesa sempre 7,5 kg. Prenderne una cosa è un'azione. Se si buca, o se la metti in un altro spazio magico, quello che c'è dentro si perde.", {}, ["Borsa senza fondo", "Bag of holding"]),
  M("Zaino pratico", "raro", "", "Tiene fino a 60 kg di roba ma ne pesa 2,5, e quello che cerchi è sempre in cima.", {}, ["Zaino pratico di Heward", "Handy haversack"]),
  M("Buco portatile", "raro", "", "Un telo nero: steso su una superficie apre un buco largo quasi 2 m e profondo 3, che si richiude piegandolo.", {}, ["Portable hole"]),
  M("Faretra di Ehlonna", "non comune", "", "Pesa sempre 1 kg e ha tre scomparti: 60 frecce, 18 giavellotti, 6 archi o bastoni. Quello che chiedi ti viene in mano.", {}, ["Quiver of Ehlonna"]),
  M("Corda per scalare", "non comune", "", "Diciotto metri di corda che regge 1500 kg. Con un'azione si muove da sola di 3 m a round, si annoda e si scioglie a comando.", {}, ["Rope of climbing"]),
  M("Corno della distruzione", "raro", "", "Azione: un cono di 9 m. Tiro salvezza su Costituzione CD 15: 5d6 danni da tuono e assordati per un minuto, o metà e basta. Ogni volta ha il 20% di probabilità di esplodere: 10d6 danni da fuoco a chi lo suona, e il corno è perso.", {}, ["Horn of blasting"]),
  M("Giara alchemica", "non comune", "", "Ogni giorno versa un liquido a scelta: acqua, vino, birra, olio, aceto, miele, o un poco di acido o di veleno.", {}, ["Alchemy jug"]),
  M("Caraffa dell'acqua infinita", "non comune", "", "Con un'azione versa acqua dolce o salata: 4 litri, 20, o un getto da 120 che spinge via e butta a terra chi non supera un tiro salvezza su Forza CD 13.", {}, ["Brocca dell'acqua infinita", "Decanter of endless water"]),
  M("Lanterna della rivelazione", "non comune", "", "Fa luce come una lanterna schermabile, e nella sua luce intensa si vedono anche le cose invisibili.", {}, ["Lantern of revealing"]),
  M("Flauto incantatore", "non comune", "", "Azione, con una carica: chi vuoi tu entro 9 m fa un tiro salvezza su Saggezza CD 15 o è spaventato per un minuto.", cariche(3, "1d3"), ["Pipes of haunting"]),
  M("Flauto dei topi", "non comune", "sì", "Azione, da 1 a 3 cariche: ogni carica chiama uno sciame di topi, che poi puoi convincere a ubbidirti.", cariche(3, "1d3"), ["Pipes of the sewers"]),
  M("Gemma della visione", "raro", "sì", "Azione, con una carica: per 10 minuti, guardando attraverso la gemma, vedi il vero fino a 36 m.", cariche(3, "1d3"), ["Gem of seeing"]),
  M("Collana delle palle di fuoco", "raro", "", "Azione: stacchi una perla e la lanci entro 18 m, esplode come una Palla di fuoco. Più perle insieme fanno un'esplosione più forte.", { inc: [{ n: "Palla di fuoco", cd: 15, nota: "una perla per volta: segna tu quante ne restano" }] }, ["Necklace of fireballs"]),
  M("Sfera di cristallo", "molto raro", "sì", "Toccandola lanci Scrutare.", { inc: [{ n: "Scrutare", cd: 17 }] }, ["Crystal ball"]),
  M("Manette dimensionali", "raro", "", "Chi le porta non può teletrasportarsi né cambiare piano. Può provare a romperle una volta ogni 30 giorni, con Forza CD 30.", {}, ["Dimensional shackles"]),
  M("Scopa volante", "non comune", "", "Vola a 15 m e porta fino a 200 kg, ma sopra i 100 va a 9 m. Viene da te se la chiami.", {}, ["Broom of flying"]),
  M("Tappeto volante", "molto raro", "", "Vola a comando, tra 9 e 24 m a round: più è grande, più gente porta e più va piano.", {}, ["Carpet of flying"]),
  M("Polvere della sparizione", "non comune", "", "Azione: tu e tutto ciò che è entro 3 m diventate invisibili per 2d4 minuti. Chi attacca o lancia un incantesimo torna visibile. Un solo uso.", {}, ["Dust of disappearance"]),
  M("Unguento di Keoghtom", "non comune", "", "Un vasetto con 1d4 + 1 dosi. Azione: una dose ridà 2d8 + 2 PF e toglie veleni e malattie.", {}, ["Keoghtom's ointment"]),
  M("Mazzo delle meraviglie", "leggendario", "", "Dici quante carte vuoi e le peschi: ognuna fa succedere qualcosa, spesso per sempre. Parlane con il master prima di toccarlo.", {}, ["Mazzo delle molte cose", "Deck of many things"]),
  M("Statuetta meravigliosa", "", "", "Una statuina che a comando diventa un animale vero, amico tuo e di chi è con te, per un certo tempo.", {}, ["Statuina del potere meraviglioso", "Figurine of wondrous power"]),
  V("Verga inamovibile", "non comune", "", "Premi il pulsante e resta ferma dov'è, anche a mezz'aria. Regge 4000 kg; per spostarla di 3 m serve una prova di Forza CD 30.", {}, ["Bastone inamovibile", "Immovable rod"]),
];

const conRagione = "Se spendi l'ultima carica tira un d20: con 1 si sbriciola.";
export const BACCHETTE = [
  B("Bacchetta dei dardi incantati", "non comune", "", `Azione: lanci Dardo incantato spendendo una carica, o di più per lanciarlo a un livello più alto. ${conRagione}`, { ...cariche(7, "1d6+1"), inc: [{ n: "Dardo incantato", costo: 1 }] }, ["Wand of magic missiles"]),
  B("Bacchetta delle palle di fuoco", "raro", INCANTATORE, `Azione: lanci Palla di fuoco spendendo una carica, o di più per lanciarla a un livello più alto. ${conRagione}`, { ...cariche(7, "1d6+1"), inc: [{ n: "Palla di fuoco", cd: 15, costo: 1 }] }, ["Wand of fireballs"]),
  B("Bacchetta dei fulmini", "raro", INCANTATORE, `Azione: lanci Fulmine spendendo una carica, o di più per lanciarlo a un livello più alto. ${conRagione}`, { ...cariche(7, "1d6+1"), inc: [{ n: "Fulmine", cd: 15, costo: 1 }] }, ["Wand of lightning bolts"]),
  B("Bacchetta della ragnatela", "non comune", INCANTATORE, `Azione: con una carica lanci Ragnatela. ${conRagione}`, { ...cariche(7, "1d6+1"), inc: [{ n: "Ragnatela", cd: 15, costo: 1 }] }, ["Wand of web"]),
  B("Bacchetta della metamorfosi", "molto raro", INCANTATORE, `Azione: con una carica lanci Metamorfosi. ${conRagione}`, { ...cariche(7, "1d6+1"), inc: [{ n: "Metamorfosi", cd: 15, costo: 1 }] }, ["Wand of polymorph"]),
  B("Bacchetta della paralisi", "raro", INCANTATORE, `Azione, con una carica: chi vedi entro 18 m fa un tiro salvezza su Costituzione CD 15 o è paralizzato per un minuto, riprovando alla fine di ogni suo turno. ${conRagione}`, cariche(7, "1d6+1"), ["Wand of paralysis"]),
  B("Bacchetta della paura", "raro", "sì", `Con una carica ordini a qualcuno di fuggire o di prostrarsi, come con Comando. Con un'azione e una carica un cono di 18 m spaventa per un minuto chi fallisce un tiro salvezza su Saggezza CD 15. ${conRagione}`, { ...cariche(7, "1d6+1"), inc: [{ n: "Comando", cd: 15, costo: 1, nota: "solo per far fuggire o prostrare" }] }, ["Wand of fear"]),
  B("Bacchetta individua nemici", "raro", "sì", `Azione, con una carica: per un minuto senti da che parte sta il nemico più vicino entro 18 m, anche nascosto o invisibile. ${conRagione}`, cariche(7, "1d6+1"), ["Wand of enemy detection"]),
  B("Bacchetta di individuazione del magico", "non comune", "", "Azione: con una carica lanci Individuazione del magico.", { ...cariche(3, "1d3"), inc: [{ n: "Individuazione del magico", costo: 1 }] }, ["Wand of magic detection"]),
  B("Bacchetta dei segreti", "non comune", "", "Azione, con una carica: se entro 9 m c'è una porta segreta o una trappola, la bacchetta vibra e indica la più vicina.", cariche(3, "1d3"), ["Wand of secrets"]),
  B("Bacchetta delle meraviglie", "raro", INCANTATORE, "Azione, con una carica: punti qualcuno e succede qualcosa a caso, da una palla di fuoco a una nuvola di farfalle.", cariche(7, "1d6+1"), ["Wand of wonder"]),
  ...[[1, "non comune"], [2, "raro"], [3, "molto raro"]].map(([n, raro]) => B(`Bacchetta del mago da guerra +${n}`, raro, INCANTATORE, `+${n} ai tiri per colpire con gli incantesimi, che ignorano la copertura leggera.`, { eff: [piu("magia", n)] }, [`Wand of the war mage +${n}`])),

  S("Bastone di guarigione", "raro", "un bardo, un chierico o un druido", "Cura ferite costa una carica per ogni livello a cui lo lanci, fino al 4°. Usi il tuo modificatore da incantatore. Se spendi l'ultima carica tira un d20: con 1 il bastone sparisce.", { ...cariche(10, "1d6+4"), inc: [{ n: "Cura ferite", costo: 1 }, { n: "Ristorare inferiore", costo: 2 }, { n: "Cura ferite di massa", costo: 5 }] }, ["Bastone della guarigione", "Staff of healing"]),
  S("Bastone del fuoco", "molto raro", FUOCO, "Resisti al fuoco, e il bastone ti fa lanciare tre incantesimi con la tua CD. Se spendi l'ultima carica tira un d20: con 1 il bastone diventa cenere.", { ...cariche(10, "1d6+4"), eff: [resiste("Fuoco")], inc: [{ n: "Mani brucianti", costo: 1 }, { n: "Palla di fuoco", costo: 3 }, { n: "Muro di fuoco", costo: 4 }] }, ["Staff of fire"]),
  S("Bastone del gelo", "molto raro", FUOCO, "Resisti al freddo, e il bastone ti fa lanciare quattro incantesimi con la tua CD. Se spendi l'ultima carica tira un d20: con 1 il bastone si scioglie in acqua.", { ...cariche(10, "1d6+4"), eff: [resiste("Freddo")], inc: [{ n: "Nube di nebbia", costo: 1 }, { n: "Tempesta di ghiaccio", costo: 4 }, { n: "Muro di ghiaccio", costo: 4 }, { n: "Cono di freddo", costo: 5 }] }, ["Staff of frost"]),
  S("Bastone dello charme", "raro", "chi lancia incantesimi, tranne paladini e ranger", "Il bastone ti fa lanciare tre incantesimi con la tua CD. Una volta al giorno trasformi in un successo un tiro salvezza fallito contro un ammaliamento.", { ...cariche(10, "1d8+2"), inc: [{ n: "Charme su persone", costo: 1 }, { n: "Comando", costo: 1 }, { n: "Comprensione dei linguaggi", costo: 1 }] }, ["Staff of charming"]),
  S("Bastone dei boschi", "raro", "un druido", "+2 ai tiri per colpire con gli incantesimi, e come arma +2 a colpire e ai danni. Con un'azione e una carica, piantato a terra, diventa un albero. Passare senza tracce non costa cariche.", { ...cariche(10, "1d6+4"), eff: [piu("magia", 2)], arma: { da: "Bastone ferrato", magic: 2 }, inc: [{ n: "Passare senza tracce" }, { n: "Amicizia con gli animali", costo: 1 }, { n: "Parlare con gli animali", costo: 1 }, { n: "Pelle di corteccia", costo: 2 }, { n: "Localizzare animali o piante", costo: 2 }, { n: "Parlare con i vegetali", costo: 3 }, { n: "Risveglio", costo: 5 }, { n: "Muro di spine", costo: 6 }] }, ["Staff of the woodlands"]),
  S("Bastone del potere", "molto raro", ARCANO, "+2 alla CA, ai tiri salvezza e ai tiri per colpire con gli incantesimi; come arma +2 a colpire e ai danni. Fa lanciare molti incantesimi con la tua CD.", { ...cariche(20, "2d8+4"), eff: [piu("ca", 2), piu("ts", 2), piu("magia", 2)], arma: { da: "Bastone ferrato", magic: 2 }, inc: [{ n: "Dardo incantato", costo: 1 }, { n: "Raggio di affaticamento", costo: 1 }, { n: "Levitazione", costo: 2 }, { n: "Palla di fuoco", costo: 5, nota: "come di 5° livello" }, { n: "Fulmine", costo: 5, nota: "come di 5° livello" }, { n: "Cono di freddo", costo: 5 }, { n: "Blocca mostri", costo: 5 }, { n: "Muro di forza", costo: 5 }, { n: "Globo di invulnerabilità", costo: 6 }] }, ["Staff of power"]),
  S("Bastone del colpire", "molto raro", "sì", "Come arma ha +3 a colpire e ai danni. Quando colpisci spendi fino a 3 cariche: ognuna fa 1d6 danni da forza in più.", { ...cariche(10, "1d6+4"), arma: { da: "Bastone ferrato", magic: 3 } }, ["Staff of striking"]),
  S("Bastone dell'avvizzimento", "raro", "un druido, un warlock o un chierico", "Si usa come arma. Quando colpisci, con una carica fai 2d10 danni necrotici in più, e il bersaglio supera un tiro salvezza su Costituzione CD 15 o ha svantaggio a Forza e Costituzione per un'ora.", { ...cariche(3, "1d3"), arma: { da: "Bastone ferrato", magic: 0 } }, ["Staff of withering"]),
];

const contro = (n, f, t) => ({ altri: [{ n, f, t }] });
export const ARMI_MAGICHE = [
  W("Lama del sole", "raro", "sì", "Un'elsa da cui esce una lama di luce, con un'azione bonus. È accurata, ha +2 a colpire e ai danni, fa danni radiosi e 1d8 in più contro i non morti. Fa luce del sole per 4,5 m, che puoi allargare fino a 9.", { arma: { da: "Spada lunga", magic: 2, t: "Radiosi", ab: "fin" } }, ["Lama solare", "Sun blade"]),
  W("Lingua di fuoco", "raro", "sì", "Azione bonus: la lama prende fuoco e fa luce. Finché brucia i suoi colpi fanno 2d6 danni da fuoco in più.", { arma: { da: "Spada lunga", magic: 0, ...contro(2, 6, "Fuoco") } }, ["Spada infuocata", "Flame tongue"]),
  W("Marchio del gelo", "molto raro", "sì", "I suoi colpi fanno 1d6 danni da freddo in più e, finché la tieni, resisti al fuoco. Una volta all'ora, sguainandola, spegni le fiamme attorno a te.", { eff: [resiste("Fuoco")], arma: { da: "Spada lunga", magic: 0, ...contro(1, 6, "Freddo") } }, ["Lama del gelo", "Frost brand"]),
  W("Vendicatore sacro", "leggendario", "un paladino", "+3 a colpire e ai danni, e 2d10 danni radiosi in più contro immondi e non morti. Tu e i compagni entro 3 m avete vantaggio ai tiri salvezza contro la magia (9 m dal 17° livello).", { arma: { da: "Spada lunga", magic: 3 } }, ["Vendicatrice sacra", "Holy avenger"]),
  W("Ammazzadraghi", "raro", "", "+1 a colpire e ai danni, e 3d6 danni in più contro i draghi.", { arma: { da: "Spada lunga", magic: 1 } }, ["Uccisore di draghi", "Dragon slayer"]),
  W("Ammazzagiganti", "raro", "", "+1 a colpire e ai danni. Contro i giganti fa 2d6 danni in più, e chi è colpito supera un tiro salvezza su Forza CD 15 o cade prono.", { arma: { da: "Ascia da battaglia", magic: 1 } }, ["Uccisore di giganti", "Giant slayer"]),
  W("Mazza della distruzione", "raro", "sì", "2d6 danni radiosi in più contro immondi e non morti. Se dopo il colpo restano a 25 PF o meno, superano un tiro salvezza su Saggezza CD 15 o sono distrutti. In mano fa luce per 6 m.", { arma: { da: "Mazza", magic: 0 } }, ["Mazza della disgregazione", "Mace of disruption"]),
  W("Pugnale velenoso", "raro", "", "+1 a colpire e ai danni. Una volta al giorno, con un'azione, si copre di veleno per un minuto: chi colpisci fa un tiro salvezza su Costituzione CD 15 o subisce 2d10 danni da veleno ed è avvelenato per un minuto.", { usi: { max: 1, riposo: "lungo", nome: "Veleno del pugnale" }, arma: { da: "Pugnale", magic: 1 } }, ["Pugnale del veleno", "Dagger of venom"]),
  W("Giavellotto del fulmine", "non comune", "", "Una volta al giorno, lanciandolo, diventa un fulmine lungo fino a 36 m: chi è sulla linea fa un tiro salvezza su Destrezza CD 13 o subisce 4d6 danni da fulmine (metà se riesce), e il bersaglio colpito ne subisce altri 4d6.", { usi: { max: 1, riposo: "lungo", nome: "Fulmine del giavellotto" }, arma: { da: "Giavellotto", magic: 0 } }, ["Javelin of lightning"]),
  W("Arma dell'avvertimento", "non comune", "sì", "Vantaggio all'iniziativa. Finché la porti, tu e i compagni entro 9 m non potete essere sorpresi, e ti sveglia se c'è un pericolo.", {}, ["Arma di avvertimento", "Weapon of warning"]),
];

export const DIFESE = [
  R("Cotta elfica", "raro", "", "Un giaco di maglia leggerissimo: +1 alla CA, e la sai portare anche se non sei addestrato alle armature medie.", { difesa: { tipo: "armatura", nome: "Cotta elfica", base: 13, des: "max2", bonus: 1 } }, ["Maglia elfica", "Cotta di maglia elfica", "Giaco di maglia elfico", "Elven chain"]),
  R("Armatura nanica", "molto raro", "", "Un'armatura completa con +2 alla CA. Se qualcosa ti sposta contro la tua volontà, con una reazione accorci di 3 m.", { difesa: { tipo: "armatura", nome: "Armatura nanica", base: 18, des: "no", bonus: 2 } }, ["Armatura completa nanica", "Dwarven plate"]),
  ...DANNI.map(([tipo, come]) => R(`Armatura della resistenza ${come}`, "raro", "sì", `Resisti ${come}. Scrivi con «Modifica» di che armatura si tratta, così la CA torna.`, { eff: [resiste(tipo)] }, [`Armatura di resistenza ${come}`])),
  ...[["nero", "Acido"], ["blu", "Fulmine"], ["d'ottone", "Fuoco"], ["di bronzo", "Fulmine"], ["di rame", "Acido"], ["d'oro", "Fuoco"], ["verde", "Veleno"], ["rosso", "Fuoco"], ["d'argento", "Freddo"], ["bianco", "Freddo"]]
    .map(([di, tipo]) => R(`Corazza di scaglie di drago ${di}`, "molto raro", "sì", `+1 alla CA e resistenza (${tipo.toLowerCase()}). Vantaggio ai tiri salvezza contro il soffio e la presenza dei draghi. Una volta al giorno senti dov'è il drago ${di} più vicino, entro 45 km.`, { eff: [resiste(tipo)], difesa: { tipo: "armatura", nome: "Corazza di scaglie di drago", base: 14, des: "max2", bonus: 1 } })),
  C("Scudo sentinella", "non comune", "", "Finché lo imbracci hai vantaggio all'iniziativa e alle prove di Percezione.", {}, ["Scudo della sentinella", "Sentinel shield"]),
  C("Scudo cattura frecce", "raro", "sì", "+2 alla CA contro gli attacchi a distanza, oltre allo scudo. Con una reazione prendi tu il colpo a distanza diretto a chi ti sta entro 1,5 m.", {}, ["Scudo catturafrecce", "Arrow-catching shield"]),
  C("Scudo guardaincantesimi", "molto raro", "sì", "Vantaggio ai tiri salvezza contro gli incantesimi, e chi ti attacca con un incantesimo ha svantaggio.", {}, ["Scudo della guardia dagli incantesimi", "Spellguard shield"]),
];

const ora = "1 ora";
export const POZIONI = [
  P("Pozione di guarigione", "comune", "", "Azione, per berla o darla a chi ti sta accanto: 2d4 + 2 PF.", { costo: "50 mo", bevi: { cura: [2, 4, 2] } }, ["Pozione curativa", "Potion of healing"]),
  P("Pozione di guarigione superiore", "non comune", "", "Azione, per berla o darla a chi ti sta accanto: 4d4 + 4 PF.", { bevi: { cura: [4, 4, 4] } }, ["Potion of greater healing"]),
  P("Pozione di guarigione maggiore", "raro", "", "Azione, per berla o darla a chi ti sta accanto: 8d4 + 8 PF.", { bevi: { cura: [8, 4, 8] } }, ["Potion of superior healing"]),
  P("Pozione di guarigione suprema", "molto raro", "", "Azione, per berla o darla a chi ti sta accanto: 10d4 + 20 PF.", { bevi: { cura: [10, 4, 20] } }, ["Potion of supreme healing"]),
  ...[["delle colline", 21, "non comune"], ["del gelo", 23, "raro"], ["di pietra", 23, "raro"], ["del fuoco", 25, "raro"], ["delle nuvole", 27, "molto raro"], ["delle tempeste", 29, "leggendario"]]
    .map(([di, n, raro]) => P(`Pozione della forza dei giganti ${di}`, raro, "", `Per un'ora la tua Forza diventa ${n}. Se è già ${n} o più non cambia.`, { bevi: { eff: [almeno("for", n)], dura: ora } }, [`Pozione della forza del gigante ${di}`])),
  ...DANNI.map(([tipo, come]) => P(`Pozione di resistenza ${come}`, "non comune", "", `Per un'ora resisti ${come}.`, { bevi: { eff: [resiste(tipo)], dura: ora } })),
  P("Pozione di eroismo", "raro", "", "Per un'ora hai 10 PF temporanei e l'effetto di Benedizione, senza concentrazione.", {}, ["Potion of heroism"]),
  P("Pozione di velocità", "molto raro", "", "Per un minuto hai l'effetto di Velocità, senza concentrazione: +2 alla CA, velocità doppia e un'azione in più, limitata.", { bevi: { eff: [piu("ca", 2)], dura: "1 minuto" } }, ["Potion of speed"]),
  P("Pozione di invisibilità", "molto raro", "", "Per un'ora sei invisibile con quello che porti. Finisce se attacchi o lanci un incantesimo.", {}, ["Potion of invisibility"]),
  P("Pozione del volo", "molto raro", "", "Per un'ora voli alla tua velocità, e puoi restare fermo in aria.", {}, ["Pozione di volo", "Potion of flying"]),
  P("Pozione di forma gassosa", "raro", "", "Per un'ora, o finché vuoi, hai l'effetto di Forma gassosa, senza concentrazione.", {}, ["Potion of gaseous form"]),
  P("Pozione dello scalare", "comune", "", "Per un'ora ti arrampichi alla tua velocità, e hai vantaggio alle prove di Atletica per farlo.", {}, ["Pozione di scalata", "Potion of climbing"]),
  P("Pozione del respirare sott'acqua", "non comune", "", "Per un'ora respiri sott'acqua.", {}, ["Potion of water breathing"]),
  P("Pozione di crescita", "non comune", "", "Per 1d4 ore hai l'effetto di Ingrandire, senza concentrazione.", {}, ["Potion of growth"]),
  P("Pozione del rimpicciolimento", "raro", "", "Per 1d4 ore hai l'effetto di Ridurre, senza concentrazione.", {}, ["Pozione di rimpicciolimento", "Potion of diminution"]),
  P("Pozione di amicizia con gli animali", "non comune", "", "Per un'ora lanci Amicizia con gli animali quante volte vuoi, con CD 13.", {}, ["Potion of animal friendship"]),
  P("Pozione della lettura del pensiero", "raro", "", "Hai l'effetto di Individuazione dei pensieri, con CD 13.", {}, ["Pozione di lettura della mente", "Potion of mind reading"]),
  P("Pozione di chiaroveggenza", "raro", "", "Hai l'effetto di Chiaroveggenza.", {}, ["Potion of clairvoyance"]),
  P("Pozione del soffio infuocato", "non comune", "", "Nell'ora dopo, tre volte, con un'azione bonus soffi fuoco su chi è entro 9 m: tiro salvezza su Destrezza CD 13, 4d6 danni da fuoco o la metà.", {}, ["Pozione del soffio di fuoco", "Potion of fire breath"]),
  P("Pozione di invulnerabilità", "raro", "", "Per un minuto resisti a tutti i danni.", {}, ["Potion of invulnerability"]),
  P("Pozione di veleno", "non comune", "", "Sembra una pozione di guarigione. Chi la beve subisce 3d6 danni da veleno e supera un tiro salvezza su Costituzione CD 13 o resta avvelenato.", {}, ["Potion of poison"]),
  P("Elisir della salute", "raro", "", "Guarisce da ogni malattia e da cecità, sordità, paralisi e veleno.", {}, ["Elisir di salute", "Elixir of health"]),
  P("Filtro d'amore", "non comune", "", "Chi lo beve, per un'ora è affascinato dalla prima creatura che vede entro 10 minuti.", {}, ["Philter of love"]),
  P("Olio di affilatura", "molto raro", "", "Steso su un'arma tagliente o perforante in un minuto: per un'ora ha +3 a colpire e ai danni.", {}, ["Oil of sharpness"]),
  P("Olio di scivolosità", "non comune", "", "Per 8 ore niente riesce a trattenerti, come con Libertà di movimento. Versato a terra è come Unto.", {}, ["Oil of slipperiness"]),
];

/* cose che il gruppo ha già sulla scheda e che non stanno in un manuale: i loro numeri li ha dati il master */
const daAttacco = { colpire: 5, k: "", riposo: "lungo" };
export const DEL_GRUPPO = [
  R("Armatura completa Cremesi", "", "sì", "Un'armatura completa che resiste al fulmine e ne è piena: finché è in sintonia ti fa lanciare tre incantesimi.", {
    difesa: { tipo: "armatura", nome: "Armatura completa Cremesi", base: 18, des: "no", bonus: 0 }, eff: [resiste("Fulmine")],
    inc: [{ n: "Stretta folgorante", colpire: 5 },
      { ...daAttacco, n: "Dardo caotico", liv: 1, max: 3, k: "dardo", t: "Attacco a distanza con incantesimo entro 36 m: 2d8 + 1d6 danni da fulmine. Se i due d8 sono uguali l'energia balza su un'altra creatura entro 9 m.",
        att: { tipo: "attacco", parti: [{ n: 2, f: 8, t: "fulmine" }, { n: 1, f: 6, t: "fulmine" }], balzo: true, nota: "36 m; se i due d8 sono uguali l'energia balza su un'altra creatura entro 9 m" } },
      { n: "Fulmine", max: 1, riposo: "lungo", k: "fulmine", cd: 13 }] }, ["Armatura Cremesi"]),
  M("Torcia inestinguibile", "comune", "", "Una fiamma che non scalda, non consuma e non si spegne: fa luce come una torcia, per sempre.", {}, ["Torcia perenne", "Everburning torch"]),
  M("Bavero con catene d'argento", "", "", "Un bavero da cui pendono catene d'argento. Se il master vi dice che cosa fa, scrivilo qui con «Modifica»."),
  W("Spada del sole", "", "", "È spezzata: finché resta così non si usa per combattere. Quando cambierà, lo saprete dal master.", {}, ["Spada del sole rotta"]),
];
