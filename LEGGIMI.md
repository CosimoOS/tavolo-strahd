# Rollbound

Schede e combattimento per la campagna di D&D del gruppo. L'app fa i conti; i dadi si tirano sempre al tavolo.

**Come si usa l'app** (giocatori e master): vedi [GUIDA.md](GUIDA.md). Questo file è la parte tecnica.

## Dove si trova online

L'app è pubblicata su <https://cosimoos.github.io/tavolo-strahd/> (GitHub Pages, gratuito).
Per mandare online una modifica salvata con git basta un comando: `git push`. In un minuto arriva sui telefoni.
Le cartelle `privato/` (bestiario) e `originali/` restano solo su questo computer.

### Spostarla su Firebase Hosting (per nascondere il codice)

Serve se si vuole rendere **privato** il progetto su GitHub: GitHub pubblica gratis solo i progetti pubblici,
Firebase Hosting invece è gratis anche così (piano Spark: 10 GB di spazio e 360 MB al giorno; l'app pesa circa 1 MB).
I file di configurazione ci sono già (`firebase.json`, `.firebaserc`). I passi:

1. **Una volta sola, tu:** nel terminale `npx firebase-tools login` ed entri con l'account Google del progetto.
2. Pubblicare: `npm run pubblica-firebase`. L'app arriva su <https://tavolo-strahd.web.app>.
3. Tutti aprono il nuovo indirizzo, rimettono l'icona sulla schermata Home e scrivono il PIN una volta.
4. Solo quando il nuovo indirizzo funziona: progetto GitHub → *Settings → Change visibility → Private*.
   Da quel momento il vecchio indirizzo di GitHub smette di funzionare.

Dopo il passaggio, per ogni aggiornamento: `git push` (copia del codice su GitHub, privata) e `npm run pubblica-firebase`.

## Provarla sul computer

Apri il Terminale nella cartella del progetto e scrivi:

```bash
npm start
```

Poi apri <http://localhost:8080> nel browser. Per fermare il server premi `Ctrl+C` nel Terminale.

L'app usa Firebase: entri con i PIN veri e i dati sono quelli condivisi col gruppo.

Per provare senza toccare i dati veri apri <http://localhost:8080/?prova>: i dati restano solo in quel browser
e i PIN sono quelli di prova scritti in `js/config.js` (`pinLocali`; per gli accessi aggiunti dal master in prova vale
`pinProva`). In prova ogni scheda del browser ha il suo profilo
(sessionStorage) e i dati sono in comune (localStorage): due schede aperte con `?prova` si parlano,
così puoi fare il master in una e il giocatore nell'altra.

Altri interruttori da aggiungere all'indirizzo, anche insieme (`?misura&robusto`):

- `?misura`: quando un giocatore manda l'iniziativa, il master vede quanto ci ha messo ad arrivare.
- `?robusto`: Firebase usa un collegamento più vecchio ma più robusto, utile se un browser
  (per esempio Brave con gli scudi attivi) frena quello normale.

## Campagne, persone e regole del database

Una **persona** entra con il suo accesso (`<nome>@example.com` + PIN); dentro una **campagna** ha uno o più **personaggi**.
Chi fa parte di una campagna, chi ne è il master e di chi è ogni scheda sta nel documento `campagna/gruppo`
(`js/regole/gruppo.js`), che si cambia dall'app.

- La prima campagna (`tavolo`) tiene i dati dove sono sempre stati: `campagna/…`, `personaggi/…`, `scontro/…`, `dm/…`,
  `storico/…`, `accessi/…`, `diario/…`, `proposte/…`. Ogni altra li tiene sotto `campagne/<nome>/`, con gli stessi nomi (`js/regole/campagne.js`).
- `pubblico/<campagna>` è la carta che si legge all'ingresso, prima del PIN: nome, giorno d'inizio, persone, nomi e stemmi
  dei personaggi. Mai le schede. La tiene giusta da solo il telefono del master; quello di un giocatore cambia la sua voce.
- Un giocatore scrive le schede dei suoi personaggi e, nel gruppo, solo il suo nome e i personaggi suoi (crearli, congedarli,
  richiamarli). Tutto il resto del gruppo lo cambia il master.
- Chi gioca nella prima campagna ne può creare un'altra, e ne diventa il master.
- Finché `campagna/gruppo` non esiste valgono i quattro personaggi di partenza: la prima volta che il master entra dopo
  l'aggiornamento, il suo telefono lo salva da solo. Prima di quel momento un giocatore non può cambiare niente del gruppo.

Queste cose le controlla `firestore.rules`, e le regole le prova `test/regole-database.test.js`: `strumenti/regole-firestore.js`
legge il file vero e dice se un'operazione passa. Non è il motore di Google: prima di pubblicare regole nuove conviene
rifare le prove principali nel *Playground* della console.

Cosa va fatto a mano nella console di Firebase (<https://console.firebase.google.com>, progetto `tavolo-strahd`):

1. **Pubblicare le regole** quando `firestore.rules` cambia: *Firestore Database → Regole*, incollare il file, *Pubblica*.
   Le regole nuove funzionano anche con la versione vecchia dell'app: si pubblicano **prima** di mandare online l'app.
2. **Creare l'accesso di un giocatore nuovo:** *Authentication → Users → Add user*, email `<nome d'accesso>@example.com`,
   password = il suo PIN di sei cifre. Il nome d'accesso è quello che l'app mostra accanto al giocatore.
3. **Tenere chiuse le registrazioni:** *Authentication → Settings → User actions* → *Enable create (sign-up)* **spento**.
   Con le registrazioni aperte chiunque potrebbe crearsi da solo un accesso con il nome di un giocatore.

Dopo aver pubblicato le regole conviene fare un giro con due telefoni (il master e un giocatore).

## Il bestiario del master

I modelli dei nemici (CA, PF, attacchi, cosa fanno in combattimento) e i gruppi pronti stanno in
`privato/bestiario.json`. Quel file non viene mai pubblicato. Per caricarlo:
entra come **Master**, apri il **Bestiario**, tocca **Importa** e scegli `privato/bestiario.json`.
Da quel momento i modelli sono su Firebase, nella zona che solo il master può leggere, e li ritrova su ogni suo telefono.
Importarlo di nuovo aggiorna i modelli con lo stesso nome e lascia gli altri.

Gli **oggetti della campagna** funzionano allo stesso modo: stanno in `privato/oggetti.json` e si caricano, sempre come Master, da
*Oggetti → Nuovo → Leggili da un file*. Arrivano tutti nascosti al gruppo.

## Test delle regole

```bash
npm test
```

## Dove sta cosa

| Cartella / file | Cosa contiene |
|---|---|
| `index.html` | L'unica pagina dell'app: profili, PIN, scheda |
| `css/` | I colori stanno in `tema.css`. Le pagine sono fatte con i **pezzi** di `pezzi.css` (cuore, scudo, medaglioni, righe, interruttori), messi al loro posto da `disposizione.css` (telefono e computer); `telaio.css` è la cornice: menu, striscia, fogli che salgono dal basso o arrivano da destra; `fogli.css` l'interno delle finestre; `lotta.css` lo scontro e le creature. Questi cinque si caricano per ultimi e valgono dentro `.app`. Gli altri file sono lo stile di prima e servono solo alle finestre che non sono ancora rifatte (lo scontro completo passo per passo, i moduli): le loro regole finiscono con `:where(:not(.app *))`, così non toccano le pagine nuove. `monete.css` sono le cinque tessere delle monete (il disegno è fermo: lo controlla `test/monete.test.js`) |
| `js/telaio.js`, `js/pagine/` | La cornice (stendardo, menu, striscia dello scontro) e le pagine: `gioco.js` la scheda di chi gioca, `gruppo.js` gli stendardi del gruppo, `oggetti.js` quelli della campagna. Telefono e computer usano gli stessi pezzi: cambia solo dove stanno |
| `js/disegno/` | I pezzi con cui sono fatte le pagine (`pezzi.js`), i medaglioni delle cose che si possono fare (`mosse.js`), le figure (`figure.js`), i dadi (`dadi.js`), i segni delle creature (`creature.js`), i ritratti (`ritratti.js`, `immagini.js`); `morph.js` cambia solo ciò che è cambiato, così niente salta |
| `js/cose/` | Le pagine che si aprono toccando una cosa della scheda (un numero, un attacco, una risorsa, un incantesimo, un oggetto, un privilegio…): che cos'è, da dove viene, *Modifica*, *Togli*. `pf.js` il foglio dei punti ferita, `ritratto.js` l'immagine da mettere nello scudo, `aggiungi.js` il menu *Aggiungi* |
| `js/oggetti/` | Il dizionario degli oggetti: comuni, magici (`magici.js`, `magiciAltri.js` dalle regole libere; `magiciManuali.js` da Guida del Dungeon Master, Tasha e Xanathar), armature. `voci.js` sono le parole con cui si scrive una voce. Nomi, numeri e una riga nostra |
| `js/oggettiCampagna.js`, `js/sceltaOggetti.js` | Gli oggetti della campagna, che il master scrive e fa conoscere quando vuole; la finestra per trovare un oggetto e metterlo nell'inventario |
| `js/app.js` | Avvio: decide quale schermata mostrare |
| `js/config.js` | Prova locale o Firebase; PIN di prova |
| `js/archivio.js` | L'unico file che parla col database |
| `js/accesso.js` | Schermata d'ingresso (la campagna, poi l'ultimo personaggio da riprendere e gli altri in fila) e tastierino del PIN |
| `js/campagne.js` | Le campagne sul telefono: le carte dell'ingresso, quale si sta giocando, la finestra «Nuova campagna» |
| `js/chiSei.js` | Il foglio «Chi sei»: la persona, i suoi personaggi, i congedati, le campagne, *Cambia profilo* |
| `js/gruppo.js` | Il salvataggio del gruppo e le finestre comuni a giocatore e master: il nome della persona, congedare, richiamare |
| `js/pagine/sigillo.js`, `js/regole/sigillo.js` | Sul telefono la testata della scheda: grande con lo stemma, e mentre si scorre si raccoglie nella barra in cima |
| `js/scheda.js` | La scheda aperta: i dati, il salvataggio, «Annulla», che cosa può fare chi la guarda (`ctx`) |
| `js/salita.js`, `js/aumento.js` | Salire di livello: l'annuncio, le scelte, il riassunto finale |
| `js/tavolo.js` | Il Tavolo, la pagina di casa del master: avvisi, stendardi, tutto il gruppo, i numeri a confronto |
| `js/insieme.js`, `js/regole/insieme.js` | Una cosa sola a più persone: riposi, ispirazione, danni e cure divisi |
| `js/altro.js` | La pagina Campagna del master: personaggi, giocatori, regole del tavolo, copie di sicurezza, accessi |
| `js/gruppoMaster.js` | Le finestre di *Personaggi* e *Giocatori* nella pagina Campagna: nome della campagna, giocatori, personaggi (chi li gioca, congedarli, eliminarli) |
| `js/creazioneGuidata.js` | La creazione guidata di un personaggio, un passo per schermata |
| `js/sceltaIncantesimi.js`, `js/scelteFinestra.js` | Le finestre per scegliere trucchetti e incantesimi, e per fare le scelte rimaste indietro (stile, circolo, dominio…) |
| `js/possibilita.js` | La pagina «Tocca a te» dello scontro leggero: che cosa può fare chi gioca, nell'ordine del turno; fuori dal turno, che cosa può fare adesso e che cosa potrà fare |
| `js/regole/azioni.js`, `magiaBreve.js`, `js/classi/inUnaRiga.js`, `gittate.js` | L'ordine della pagina *Azioni*, lo stesso dello scontro; la riga che dice in breve che cosa fa ogni potere e ogni incantesimo, con tempo e distanza |
| `js/computer.js`, `js/ricerca.js` | Sul computer: i tasti rapidi e il loro elenco, il tasto Tab dentro le finestre; la ricerca (⌘K) |
| `js/consegne.js`, `js/regole/consegne.js` | Un file di creature o oggetti da un giocatore al master, dentro l'app: sta in `storico/<scheda>/versioni/consegna-<n>`, il master segna in `dm/consegne` fin dove è arrivato |
| `js/copie.js` | Storico automatico delle schede, del bestiario e del gruppo; il ripristino, che copia e sostituisce in un colpo solo; copia su file |
| `js/sincronia.js` | Il salvataggio di una scheda: manda solo le voci cambiate, controlla che la nota sia ancora quella di partenza, tiene la bozza sul telefono |
| `js/diario.js`, `js/regole/diario.js` | Il Diario del gruppo: le voci pubblicate dal master e le proposte di chi gioca |
| `js/scontro.js` | Iniziativa e turni, condivisi fra i telefoni |
| `js/classi/` | Le dodici classi e l'artefice come dati (più il Seguace): cosa arriva e cosa si sceglie a ogni livello, risorse, incantesimi. `componi.js` le mette insieme (anche in multiclasse); `incantesimi.js` è il catalogo dei 319 incantesimi delle regole libere, `incantesimiManuali.js` quelli degli altri manuali (nomi e una riga nostra), `incantesimiXanathar.js` i 95 della Guida di Xanathar, con il nome inglese per cercarli; `terzi.js` chi lancia incantesimi per un terzo (Cavaliere Mistico, Mistificatore Arcano) |
| `js/classi/sottoclassi/` | Un file per classe con le sottoclassi del Manuale del Giocatore e del Calderone di Tasha e della Guida di Xanathar (nomi del manuale italiano, l'inglese sta in `testo`), più le due della Guida del Dungeon Master (quella delle regole libere sta nel file della classe). Nomi e meccaniche riassunte con parole nostre, mai il testo dei manuali |
| `js/regole/talenti.js`, `stili.js` | Talenti (Manuale del Giocatore, Tasha e quelli di razza di Xanathar) e stili di combattimento |
| `js/campagna.js` | Regole del tavolo decise dal master (opzioni di Tasha) |
| `js/attacco.js` | Attacco dal telefono: bersaglio, d20, esito deciso dal telefono del master, danni da applicare |
| `js/nemici.js` | Nemici e alleati del master: bestiario, scheda rapida di turno, PF |
| `privato/` | Il bestiario preparato dai manuali e gli oggetti della campagna. **Non va su git** (è in `.gitignore`): si carica nell'app dal profilo del master |
| `js/personaggi/` | I quattro personaggi di partenza e il gruppo in uso (`index.js`: unisce quelli scritti nel codice a quelli nati nell'app) |
| `js/regole/gruppo.js` | Il gruppo come dato: persone, personaggi, di chi sono, chi è congedato; `differenza` dice quali campi salvare |
| `js/regole/campagne.js`, `campi.js` | Dove stanno i dati di una campagna e la carta dell'ingresso; cambiare solo alcuni campi di un documento |
| `js/regole/razze.js`, `background.js` | Le razze e i background, scritti come dati |
| `js/regole/creazione.js` | Razze, background e punteggi della creazione guidata; `creaPersonaggio` costruisce la scheda di partenza |
| `js/regole/scelte.js`, `salita.js` | Le scelte di un livello (sottoclasse, maestrie, suppliche…) e che cosa mostra la finestra del passaggio di livello |
| `js/regole/armi.js`, `equipaggiamento.js` | Le armi e le dotazioni di partenza delle classi |
| `js/regole/` | Conti della 5e, funzioni pure provate dai test |
| `js/regole/aMano.js`, `modifiche.js`, `numeri.js` | Quello che si corregge o si aggiunge a mano sopra a ciò che la scheda calcola da sola; gli effetti in corso; da dove viene ogni numero |
| `js/regole/oggetti.js`, `oggettoMio.js`, `catalogo.js` | Che cos'è un oggetto dal suo nome, quando conta e che cosa dà; quello scritto a mano; il catalogo della campagna e che cosa ne sa il gruppo |
| `js/regole/tabelle.js`, `tavolo.js` | Che cosa c'è da mostrare di attacchi, incantesimi, inventario e gruppo; gli avvisi del Tavolo |
| `js/regole/attesa.js` | Le cose che l'app farebbe da sola (passare al personaggio di cui comincia il turno) aspettano che si chiuda la finestra davanti |
| `js/regole/zaino.js`, `inventario.js` | L'inventario: le sezioni, che cosa è addosso o pronto, sintonia e quanti posti, quantità, togliere un oggetto, metterlo da parte e riprenderlo com'era |
| `js/regole/qualeFigura.js`, `gemme.js`, `losanghe.js` | Quale figura va su ogni medaglione, quanto è pieno, e quale losanga cambia quando la si tocca |
| `js/regole/specie.js`, `ritratti.js` | La specie di una creatura dalla sua scheda, e il suo segno; quanto può pesare un ritratto e chi lo vede |
| `js/regole/schermo.js`, `js/schermo.js` | iPhone con l'app installata: tiene la pagina alta quanto lo schermo vero (altrimenti la barra in basso resta sollevata nelle pagine corte) e legge le misure dello schermo; decide anche il titolo della finestra |
| `js/regole/condizioni.js` | Che cosa comporta ogni condizione e ogni livello di indebolimento: i testi che la scheda mostra sotto le condizioni attive |
| `js/regole/morte.js`, `segnaPf.js`, `pf.js` | Danni a 0 PF e tiri contro la morte, con i loro testi (`avvisoMorte`, `notaDanno`, `anteprimaPf`); che cosa succede ai PF segnando un danno, una cura, dei temporanei |
| `js/regole/battaglia.js` | Che cosa mostra lo scontro (completo o leggero); `firmaPf` fa seguire subito al master i PF dei personaggi |
| `js/regole/attacco.js`, `js/regole/nemici.js` | Conti dell'attacco e dei nemici; `primoPasso` salta *Chi attacchi?* se il nemico è uno solo, `dopoBersaglio` salta *Con cosa attacchi?* a metà di un incantesimo a raggi, `nemiciCaduti` conta i nemici davvero sconfitti a fine scontro |
| `js/regole/possibilita.js`, `datiTurno.js` | Che cosa può fare un personaggio nel suo turno e fuori: voci, costi, perché una cosa adesso non si può, «Annulla». `datiTurno.js` dice quando si usa ogni privilegio e incantesimo |
| `js/regole/percorso.js`, `magieScelte.js` | Tutte le scelte di un personaggio livello per livello e quelle che mancano; quanti trucchetti e incantesimi restano da scegliere |
| `js/regole/tastiera.js`, `cerca.js` | Quale tasto fa che cosa; quali voci trova la ricerca e in che ordine |
| `js/regole/turno.js`, `magia.js` | Le azioni del turno (attacco extra, raggi, azione bonus, reazione) e gli incantesimi: slot, trucchetti d'attacco, quali si usano nell'attacco guidato |
| `js/passi.js` | La finestra a passi (attacco, iniziativa, moduli). Con `modificata` la × chiede prima di chiudere se c'è qualcosa di non salvato (modifica scheda, editor dei mostri) |
| `js/regole/tocchi.js` | Avviso quando si tocca un comando spento (il motivo sta sul comando, in `data-perche`) |
| `js/stemmi.js` | Gli stemmi, il cuore, lo scudo e i medaglioni in SVG; il ritratto dentro lo scudo |
| `img/scene/` | I due panorami: la fortezza (testata della scheda) e l'accampamento (ingresso) |
| `img/creature/` | Le immagini delle specie di creature, quando ci sono. I ritratti dei personaggi non stanno nel codice: sono in `campagna/gruppo` (li legge solo il gruppo), quelli delle creature del master in `dm/ritratti` |
| `firestore.rules` | Chi può leggere e scrivere cosa su Firebase |
| `strumenti/` | Server locale e pagina di importazione; `archivio-finto.js` e `regole-firestore.js` servono ai test |
| `originali/` | La vecchia scheda e i dati esportati, intatti |

## Crediti e licenze

Le classi, le razze, gli incantesimi e l'equipaggiamento aggiunti dall'app vengono dalle regole libere di D&D 5ª edizione
(testo ufficiale italiano). Di ciò che viene dagli altri manuali del gruppo (sottoclassi, opzioni di Tasha, incantesimi, oggetti magici, talenti) qui ci sono solo
il nome e riassunti brevi scritti per l'app: il testo dei manuali a pagamento non sta nel progetto pubblico.

Questo lavoro include materiale del System Reference Document 5.1 (“SRD 5.1”) di Wizards of the Coast LLC disponibile
al sito https://dnd.wizards.com/it/resources/systems-reference-document. L'SRD 5.1 è concesso in licenza sotto
l'Attribuzione 4.0 Internazionale di Creative Commons disponibile al sito
https://creativecommons.org/licenses/by/4.0/legalcode.it.

Le icone vengono da due raccolte libere: Phosphor Icons (licenza MIT, © 2023 Phosphor Icons, https://phosphoricons.com) e Lucide (licenza ISC,
© Lucide Contributors, https://lucide.dev). Alcune sono state ritoccate per l'app.
