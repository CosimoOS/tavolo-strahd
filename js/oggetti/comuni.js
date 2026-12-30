/* Le cose che non sono magiche: che cosa sono e a che cosa servono in gioco, dette in poche parole. I numeri sono quelli delle regole
   libere (SRD 5.1); le frasi sono scritte per l'app. Le armi e le armature non stanno qui: le descrive elenco.js dai loro numeri.
   Una voce: { n: nome, di: [altri nomi con cui la si può trovare scritta], tipo, costo, t }. Provate da test/oggetti.test.js. */
const voce = tipo => (n, costo, t, di = [], altro = {}) => ({ n, tipo, ...(costo ? { costo } : {}), t, ...(di.length ? { di } : {}), ...altro });
const D = voce("dotazione"), F = voce("focus"), M = voce("munizioni");

export const DOTAZIONE = [
  /* luce e fuoco */
  D("Torcia", "1 mr", "Brucia per un'ora: luce intensa per 6 m e fioca per altri 6 m. Se la usi per colpire fa 1 danno da fuoco.", ["Torch"]),
  D("Candela", "1 mr", "Per un'ora fa luce intensa per 1,5 m e fioca per altri 1,5 m.", ["Candle"]),
  D("Lampada", "5 ma", "Con un'ampolla d'olio dura 6 ore: luce intensa per 4,5 m e fioca per altri 9 m.", ["Lampada a olio", "Lamp"]),
  D("Lanterna schermabile", "5 mo", "Con un'ampolla d'olio dura 6 ore: luce intensa per 9 m e fioca per altri 9 m. Con un'azione abbassi lo schermo e resta solo luce fioca per 1,5 m.", ["Lanterna", "Hooded lantern"]),
  D("Lanterna a lente sporgente", "10 mo", "Con un'ampolla d'olio dura 6 ore e illumina un cono: luce intensa per 18 m, fioca per altri 18 m.", ["Lanterna a occhio di bue", "Bullseye lantern"]),
  D("Acciarino e pietra focaia", "5 ma", "Accende un fuoco: una torcia, o altro che prende subito, con un'azione; un fuoco da campo in un minuto.", ["Acciarino", "Esca e acciarino", "Tinderbox"]),
  D("Ampolla d'olio", "1 ma", "Alimenta una lampada o una lanterna per 6 ore. Con un'azione la lanci entro 6 m: chi è colpito, se entro un minuto subisce danni da fuoco, ne subisce 5 in più. Versata a terra copre un quadretto di 1,5 m e, accesa, brucia per 2 round: 5 danni da fuoco a chi ci entra o ci finisce il turno.", ["Olio", "Olio per lanterne", "Fiasca d'olio", "Oil"]),
  /* ricordi e carte che si portano da prima dell'avventura (i background) */
  D("Lettera della gilda", "", "La presentazione della tua gilda: apre le porte delle sue sedi."),
  D("Attrezzi del raggiro", "", "Quello che serve al tuo imbroglio preferito: bottiglie di liquido colorato, dadi truccati, carte segnate o un anello con un sigillo falso."),
  D("Appunti di studio", "", "I fogli dei tuoi studi o delle tue preghiere, scritti in solitudine."),
  D("Trofeo di caccia", "", "Un pezzo di un animale che hai abbattuto."), D("Trofeo di un nemico", "", "Preso a un nemico caduto: un pugnale, una lama spezzata, un brandello di stendardo."),
  D("Pegno di un ammiratore", "", "Una lettera d'amore, una ciocca di capelli o un gingillo."), D("Portafortuna", "", "Una zampa di coniglio, un sasso forato: qualcosa a cui tieni."),
  D("Mappa della città natale", "", "Le strade in cui sei cresciuto."), D("Topolino", "", "Un topolino addomesticato."), D("Ricordo dei genitori", "", "Un piccolo oggetto che ti parla di loro."),
  D("Pergamena genealogica", "", "L'albero della tua famiglia, con i suoi nomi e i suoi titoli."), D("Lettera di un collega", "", "Di un collega morto: contiene una domanda a cui non hai ancora saputo rispondere."),
  D("Insegna del grado", "", "Dice che grado avevi nel tuo esercito."), D("Paletto di legno", "", "Appuntito. Contro certi non morti è meglio averne uno."), D("Ninnolo", "", "Un piccolo oggetto con qualcosa di strano, e una storia sua."),
  /* da lanciare o da spalmare */
  D("Acqua santa", "25 mo", "Con un'azione la spruzzi addosso a chi è entro 1,5 m o la lanci entro 6 m, come un'arma improvvisata: 2d6 danni radianti, solo a immondi e non morti.", ["Ampolla di acqua santa", "Fiala di acqua santa", "Boccetta di acqua santa", "Holy water"]),
  D("Acido", "25 mo", "Con un'azione lo versi addosso a chi è entro 1,5 m o lo lanci entro 6 m, come un'arma improvvisata: 2d6 danni da acido.", ["Fiala di acido", "Ampolla di acido", "Acid"]),
  D("Fuoco dell'alchimista", "50 mo", "Con un'azione lo lanci entro 6 m, come un'arma improvvisata. Chi è colpito subisce 1d4 danni da fuoco all'inizio di ogni suo turno, finché non usa un'azione e supera una prova di Destrezza CD 10 per spegnerlo.", ["Fuoco alchemico", "Alchemist's fire"]),
  D("Veleno semplice", "100 mo", "Con un'azione ne copri un'arma tagliente o perforante, o fino a tre munizioni. Per un minuto chi è colpito fa un tiro salvezza su Costituzione CD 10 o subisce 1d4 danni da veleno.", ["Fiala di veleno", "Veleno base", "Basic poison"]),
  D("Antitossina", "50 mo", "Bevuta, per un'ora dà vantaggio ai tiri salvezza contro il veleno. A non morti e costrutti non serve.", ["Antidoto", "Antitoxin"]),
  D("Triboli", "1 mo", "Con un'azione un sacchetto copre un quadretto di 1,5 m. Chi ci entra fa un tiro salvezza su Destrezza CD 15 o si ferma, subisce 1 danno perforante e perde 3 m di velocità finché non recupera almeno 1 PF. A metà velocità si passa senza tirare.", ["Triboli (sacchetto da 20)", "Caltrops"]),
  D("Sfere metalliche", "1 mo", "Con un'azione un sacchetto copre un quadrato di 3 m. Chi ci passa fa un tiro salvezza su Destrezza CD 10 o cade prono; a metà velocità non serve tirare.", ["Biglie", "Biglie di metallo", "Ball bearings"]),
  D("Trappola da caccia", "5 mo", "Si monta con un'azione. Chi ci mette il piede fa un tiro salvezza su Destrezza CD 13 o subisce 1d4 danni perforanti e resta bloccato; si libera con un'azione e una prova di Forza CD 13, e ogni tentativo fallito gli costa 1 danno.", ["Tagliola", "Hunting trap"]),
  /* per curarsi e per vivere all'aperto */
  D("Borsa da guaritore", "5 mo", "Bende, unguenti e stecche per dieci usi. Con un'azione stabilizzi una creatura a 0 PF senza fare la prova di Medicina.", ["Borsa del guaritore", "Kit da guaritore", "Healer's kit"], { usi: { max: 10, riposo: "", nome: "Usi della borsa da guaritore" } }),
  D("Razioni", "5 ma", "Cibo secco per un giorno: carne, frutta, gallette e noci.", ["Razione", "Razioni da viaggio", "Razioni secche", "Rations"]),
  D("Otre", "2 ma", "Tiene circa 2 litri d'acqua.", ["Borraccia", "Waterskin"]),
  D("Giaciglio", "1 mo", "Un letto da arrotolare, per dormire all'aperto.", ["Sacco a pelo", "Bedroll"]),
  D("Coperta", "5 ma", "Di lana pesante: tiene caldo la notte.", ["Coperta di lana", "Coperta invernale", "Blanket"]),
  D("Tenda", "2 mo", "Un riparo da viaggio per due persone.", ["Tenda da due", "Tent"]),
  D("Gavetta", "2 ma", "Una scatola di latta con dentro scodella e posate.", ["Mess kit"]),
  D("Pentola di ferro", "2 mo", "Tiene circa 4 litri: ci si cucina per tutto il gruppo.", ["Pentola", "Iron pot"]),
  D("Attrezzatura da pesca", "1 mo", "Canna, lenza, ami, piombini e una piccola rete.", ["Fishing tackle"]),
  D("Sapone", "2 mr", "Un pezzo di sapone."),
  D("Fiala di profumo", "5 mo", "Un'essenza da indossare in società.", ["Profumo", "Perfume"]),
  /* corde e attrezzi */
  D("Corda di canapa", "1 mo", "Quindici metri. Ha 2 PF e si spezza con una prova di Forza CD 17.", ["Corda", "Hempen rope"]),
  D("Corda di seta", "10 mo", "Quindici metri, e pesa la metà di quella di canapa. Ha 2 PF e si spezza con una prova di Forza CD 17.", ["Silk rope"]),
  D("Rampino", "2 mo", "Un gancio a più punte da legare a una corda e lanciare.", ["Grappling hook"]),
  D("Chiodi da rocciatore", "5 mr", "Chiodi di ferro da piantare nella pietra: reggono una corda, o bloccano una porta.", ["Chiodo da rocciatore", "Pitoni", "Spuntoni di ferro", "Pitons"]),
  D("Equipaggiamento da scalatore", "25 mo", "Ramponi, guanti e imbracatura. Con un'azione ti ancori: da lì non cadi per più di 7,5 m, ma per allontanarti di più devi sganciarti.", ["Kit da scalatore", "Climber's kit"]),
  D("Piede di porco", "2 mo", "Vantaggio alle prove di Forza dove fare leva aiuta.", ["Crowbar"]),
  D("Ariete portatile", "4 mo", "+4 alla prova di Forza per sfondare una porta; se un altro ti aiuta, hai anche vantaggio.", ["Portable ram"]),
  D("Martello", "1 mo", "Un attrezzo da lavoro: pianta chiodi e picchetti.", ["Hammer"]),
  D("Mazza da fabbro", "2 mo", "Un martello pesante, da usare con due mani per rompere la pietra.", ["Sledgehammer"]),
  D("Pala", "2 mo", "Per scavare.", ["Shovel"]),
  D("Piccone da minatore", "2 mo", "Per rompere la roccia.", ["Miner's pick"]),
  D("Asta da 3 metri", "5 mr", "Un palo di legno: tasta il terreno e tocca le cose restando lontani.", ["Pertica", "Pertica da 3 m", "Palo da 3 metri", "Ten-foot pole"]),
  D("Scala a pioli", "1 ma", "Alta 3 metri.", ["Scala", "Ladder"]),
  D("Carrucola e paranco", "1 mo", "Con una corda e un gancio solleva fino a quattro volte il peso che solleveresti da solo.", ["Paranco", "Block and tackle"]),
  D("Catena", "5 mo", "Tre metri di anelli. Ha 10 PF e si spezza con una prova di Forza CD 20.", ["Chain"]),
  D("Manette", "2 mo", "Per una creatura Piccola o Media. Liberarsi chiede Destrezza CD 20, romperle Forza CD 20; con gli arnesi da scasso basta Destrezza CD 15. Hanno 15 PF.", ["Ceppi", "Manacles"]),
  D("Serratura", "10 mo", "Con la sua chiave. Senza, si apre con gli arnesi da scasso e una prova di Destrezza CD 15.", ["Lucchetto", "Lock"]),
  D("Pietra per affilare", "1 mr", "Tiene il filo alle lame.", ["Cote", "Whetstone"]),
  D("Coltellino", "", "Una lama piccola da lavoro, per le penne e per il cibo."),
  D("Spago", "", "Tre metri di spago robusto.", ["String"]),
  D("Campanella", "1 mo", "Suona quando si muove: legata a uno spago fa da allarme.", ["Campana", "Bell"]),
  D("Fischietto", "5 mr", "Si sente da lontano.", ["Signal whistle"]),
  D("Specchio d'acciaio", "5 mo", "Fa guardare dietro un angolo senza sporgersi.", ["Specchio", "Steel mirror"]),
  D("Cannocchiale", "1000 mo", "Le cose lontane si vedono grandi il doppio.", ["Spyglass"]),
  D("Lente d'ingrandimento", "100 mo", "Vantaggio alle prove per esaminare o stimare una cosa piccola e piena di dettagli. Con il sole accende un fuoco in cinque minuti.", ["Magnifying glass"]),
  D("Clessidra", "25 mo", "Misura il tempo con la sabbia.", ["Hourglass"]),
  D("Abaco", "2 mo", "Aiuta a fare i conti.", ["Abacus"]),
  D("Bilancia da mercante", "5 mo", "Con i suoi pesi misura piccole quantità di metallo, gemme e polveri, per capire quanto valgono.", ["Bilancia", "Merchant's scale"]),
  /* contenitori */
  D("Zaino", "2 mo", "Tiene circa 15 kg di roba; fuori ci si legano il giaciglio e la corda.", ["Backpack"]),
  D("Sacco", "1 mr", "Tiene circa 15 kg di roba.", ["Sack"]),
  D("Borsello", "5 ma", "Una borsa da cintura: tiene monete, proiettili da fionda e altre cose piccole.", ["Borsa", "Borsa da cintura", "Pouch"]),
  D("Forziere", "5 mo", "Tiene circa 150 kg di roba.", ["Baule", "Cassa", "Chest"]),
  D("Barile", "2 mo", "Tiene circa 150 litri.", ["Botte", "Barrel"]),
  D("Cesto", "4 ma", "Tiene circa 20 kg di roba.", ["Basket"]),
  D("Secchio", "5 mr", "Tiene circa 12 litri.", ["Bucket"]),
  D("Bottiglia di vetro", "2 mo", "Tiene circa un litro.", ["Bottiglia", "Glass bottle"]),
  D("Fiala", "1 mo", "Tiene pochi sorsi di liquido.", ["Boccetta", "Fiala di vetro", "Vial"]),
  D("Faretra", "1 mo", "Tiene fino a 20 frecce.", ["Quiver"]),
  D("Custodia per quadrelli", "1 mo", "Tiene fino a 20 quadrelli da balestra.", ["Crossbow bolt case"]),
  D("Custodia per mappe e pergamene", "1 mo", "Un tubo di cuoio: tiene arrotolati dieci fogli di carta o cinque di pergamena.", ["Portapergamene", "Portamappe", "Map case"]),
  /* scrivere e studiare */
  D("Boccetta d'inchiostro", "10 mo", "Inchiostro nero, circa 30 ml.", ["Inchiostro", "Ink"]),
  D("Pennino", "2 mr", "Per scrivere con l'inchiostro.", ["Penna", "Penna d'oca", "Ink pen"]),
  D("Foglio di carta", "2 ma", "Un foglio bianco.", ["Fogli di carta", "Carta", "Paper"]),
  D("Foglio di pergamena", "1 ma", "Un foglio robusto: dura più della carta.", ["Fogli di pergamena", "Parchment"]),
  D("Ceralacca", "5 ma", "Chiude una lettera con il tuo sigillo.", ["Sealing wax"]),
  D("Anello con sigillo", "5 mo", "Porta il simbolo di una famiglia o di un ordine: impresso nella ceralacca dice da chi viene una lettera.", ["Anello sigillo", "Signet ring"]),
  D("Gesso", "1 mr", "Per lasciare segni sui muri.", ["Chalk"]),
  D("Sacchetto di sabbia", "", "Asciuga l'inchiostro ancora fresco."),
  D("Libro", "25 mo", "Racconti, preghiere, appunti, o tutto quello che si sa su un argomento.", ["Book"]),
  D("Libro di studio", "", "Un libro su ciò che stai studiando."),
  D("Libro di preghiere", "", "Le preghiere e i riti della tua fede."),
  D("Libro degli incantesimi", "50 mo", "Cento pagine di pergamena dove un mago scrive gli incantesimi che conosce: senza, non può prepararne di diversi.", ["Spellbook"]),
  /* fede e vestiti */
  D("Bastoncini d'incenso", "", "Bruciano piano, durante le preghiere.", ["Incenso", "Blocchi d'incenso", "Incense"]),
  D("Incensiere", "", "Un braciere piccolo, da appendere, dove far bruciare l'incenso."),
  D("Cassetta per le offerte", "", "Raccoglie le offerte dei fedeli."),
  D("Paramenti", "", "Le vesti di chi celebra un rito.", ["Vesti sacre"]),
  D("Abiti comuni", "5 ma", "I vestiti di tutti i giorni.", ["Vestiti comuni", "Vestiti", "Common clothes"]),
  D("Abiti da viaggiatore", "2 mo", "Stivali, mantello e panni robusti, per stare in strada.", ["Vestiti da viaggiatore", "Abiti da viaggio", "Traveler's clothes"]),
  D("Abito pregiato", "15 mo", "Stoffe fini: servono per farsi ricevere in società.", ["Abiti pregiati", "Abiti eleganti", "Abito elegante", "Vestiti pregiati", "Fine clothes"]),
  D("Costume", "5 mo", "Un abito di scena.", ["Costumi"]),
  D("Veste", "1 mo", "Una tunica lunga, da studioso o da sacerdote.", ["Tunica", "Robes"]),
  /* cavalcature e mezzi */
  D("Cavallo da sella", "75 mo", "Velocità 18 m, porta circa 240 kg.", ["Cavallo", "Riding horse"]),
  D("Cavallo da guerra", "400 mo", "Velocità 18 m, porta circa 270 kg, ed è addestrato a combattere.", ["Destriero", "Warhorse"]),
  D("Pony", "30 mo", "Velocità 12 m, porta circa 110 kg."),
  D("Mulo", "8 mo", "Velocità 12 m, porta circa 210 kg.", ["Asino", "Mule"]),
  D("Sella", "10 mo", "Da cavallo. Con una sella militare hai vantaggio alle prove per restare in groppa.", ["Sella militare", "Saddle"]),
  D("Bisacce", "4 mo", "Due borse da mettere in groppa a una cavalcatura.", ["Saddlebags"]),
  D("Carro", "35 mo", "Quattro ruote, tirato da animali.", ["Carretto", "Wagon"]),
  D("Barca a remi", "50 mo", "Va a circa 2,5 km l'ora.", ["Rowboat"]),
];

export const FOCUS = [
  F("Simbolo sacro", "5 mo", "Un amuleto, un emblema o una reliquia: chierici e paladini ci lanciano gli incantesimi senza i componenti che non hanno un prezzo. Va tenuto in mano, portato in vista o messo sullo scudo.", ["Amuleto sacro", "Emblema sacro", "Reliquiario", "Holy symbol"]),
  F("Focus druidico", "1 mo", "Un rametto di vischio, un totem, un bastone o una bacchetta di tasso: un druido ci lancia gli incantesimi senza i componenti che non hanno un prezzo.", ["Totem", "Rametto di vischio", "Druidic focus"]),
  F("Focus arcano", "10 mo", "Un cristallo, un globo, una verga, un bastone o una bacchetta: maghi, stregoni e warlock ci lanciano gli incantesimi senza i componenti che non hanno un prezzo.", ["Cristallo arcano", "Globo arcano", "Arcane focus"]),
  F("Borsa per componenti", "25 mo", "Una borsa a scomparti con dentro i componenti degli incantesimi, tranne quelli che hanno un prezzo.", ["Borsa dei componenti", "Component pouch"]),
];

export const MUNIZIONI = [
  M("Frecce", "1 mo ogni 20", "Per gli archi. Finito lo scontro, cercandole per un minuto se ne ritrova la metà.", ["Freccia", "Arrows"]),
  M("Quadrelli", "1 mo ogni 20", "Per le balestre. Finito lo scontro, cercandoli per un minuto se ne ritrova la metà.", ["Quadrello", "Dardi da balestra", "Bolts"]),
  M("Proiettili da fionda", "4 mr ogni 20", "Sfere di piombo per la fionda.", ["Pietre da fionda", "Sling bullets"]),
  M("Aghi da cerbottana", "1 mo ogni 50", "Per la cerbottana: fanno 1 danno, ma portano bene il veleno.", ["Dardi da cerbottana", "Blowgun needles"]),
];

/* gli strumenti: chi ci ha la competenza la aggiunge alle prove fatte con loro */
const conCompetenza = "Con la competenza, aggiungi il bonus alle prove fatte con questi strumenti.";
const S = voce("strumento");
export const STRUMENTI = [
  S("Arnesi da scasso", "25 mo", "Lime, grimaldelli e uno specchietto. Con la competenza, aggiungi il bonus alle prove per aprire serrature e disattivare trappole.", ["Attrezzi da scasso", "Arnesi da ladro", "Strumenti da ladro", "Strumenti da scasso", "Thieves' tools"]),
  S("Trucchi per il camuffamento", "25 mo", "Cosmetici, tinture e qualche abito. Con la competenza, aggiungi il bonus alle prove per travestirti.", ["Kit per il camuffamento", "Trucchi per il travestimento", "Disguise kit"]),
  S("Borsa da erborista", "5 mo", "Forbici, mortaio e fiale. Con la competenza, aggiungi il bonus alle prove per riconoscere e usare le erbe. Serve per preparare antitossine e pozioni di guarigione.", ["Kit da erborista", "Borsa dell'erborista", "Herbalism kit"]),
  S("Sostanze da avvelenatore", "50 mo", "Fiale e sostanze per preparare i veleni. Con la competenza, aggiungi il bonus alle prove per crearli e usarli.", ["Kit da avvelenatore", "Borsa da avvelenatore", "Poisoner's kit"]),
  S("Arnesi da falsario", "15 mo", "Carte, inchiostri e sigilli. Con la competenza, aggiungi il bonus alle prove per copiare un documento.", ["Kit da falsario", "Forgery kit"]),
  S("Strumenti da navigatore", "25 mo", "Con la competenza, aggiungi il bonus alle prove per tenere la rotta in mare.", ["Navigator's tools"]),
  ...[["alchimista", 50, "Scorte"], ["mescitore", 20, "Scorte"], ["calligrafo", 10, "Scorte"], ["calzolaio", 5], ["cartografo", 15], ["conciatore", 5], ["fabbro", 20], ["falegname", 8], ["gioielliere", 25], ["intagliatore", 1],
    ["inventore", 50], ["muratore", 10], ["pittore", 10, "Scorte"], ["soffiatore", 30], ["tessitore", 1], ["vasaio", 10]].map(([di, costo, come = "Strumenti"]) => S(`${come} da ${di}`, `${costo} mo`, conCompetenza, come === "Scorte" ? [`Strumenti da ${di}`] : [])),
  S("Utensili da cuoco", "1 mo", conCompetenza, ["Strumenti da cuoco", "Cook's utensils"]),
  ...[["Liuto", 35], ["Flauto", 2], ["Tamburo", 6], ["Lira", 30], ["Corno", 3], ["Cornamusa", 30], ["Flauto di Pan", 12], ["Ciaramella", 2], ["Viola", 30], ["Dulcimer", 25]]
    .map(([n, costo]) => S(n, `${costo} mo`, "Uno strumento musicale. Con la competenza, aggiungi il bonus alle prove per suonarlo; un bardo ci può lanciare i suoi incantesimi.")),
  S("Dadi", "1 ma", "Un gioco d'azzardo. Con la competenza, aggiungi il bonus alle prove per vincere.", ["Set di dadi", "Dadi da gioco"]),
  S("Mazzo di carte", "5 ma", "Un gioco d'azzardo. Con la competenza, aggiungi il bonus alle prove per vincere.", ["Carte da gioco"]),
  S("Scacchi dei draghi", "1 mo", "Un gioco di strategia. Con la competenza, aggiungi il bonus alle prove per vincere.", ["Scacchi"]),
];
