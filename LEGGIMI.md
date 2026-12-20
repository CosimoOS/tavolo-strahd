# Il tavolo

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
e i PIN sono quelli di prova scritti in `js/config.js`. In prova ogni scheda del browser ha il suo profilo
(sessionStorage) e i dati sono in comune (localStorage): due schede aperte con `?prova` si parlano,
così puoi fare il master in una e il giocatore nell'altra.

Altri interruttori da aggiungere all'indirizzo, anche insieme (`?misura&robusto`):

- `?misura`: quando un giocatore manda l'iniziativa, il master vede quanto ci ha messo ad arrivare.
- `?robusto`: Firebase usa un collegamento più vecchio ma più robusto, utile se un browser
  (per esempio Brave con gli scudi attivi) frena quello normale.

## Il bestiario del master

I modelli dei nemici (CA, PF, attacchi, cosa fanno in combattimento) e i gruppi pronti stanno in
`privato/bestiario.json`. Quel file non viene mai pubblicato. Per caricarlo:
entra come **Master**, apri lo Scontro, tocca **Bestiario** e poi **Importa dal file**, scegli `privato/bestiario.json`.
Da quel momento i modelli sono su Firebase, nella zona che solo il master può leggere, e li ritrova su ogni suo telefono.
Importarlo di nuovo aggiorna i modelli con lo stesso nome e lascia gli altri.

## Test delle regole

```bash
npm test
```

## Dove sta cosa

| Cartella / file | Cosa contiene |
|---|---|
| `index.html` | L'unica pagina dell'app: profili, PIN, scheda |
| `css/` | Tema Cremesi (`tema.css`), scheda, profili, scontro; `vetro.css` (caricato per ultimo) è lo stile "Vetro di Barovia": menu in basso a sole icone, controlli di vetro, carte, pagine |
| `js/app.js` | Avvio: decide quale schermata mostrare |
| `js/config.js` | Prova locale o Firebase; PIN di prova |
| `js/archivio.js` | L'unico file che parla col database |
| `js/accesso.js` | Schermata dei profili e tastierino del PIN |
| `js/scheda.js` | La scheda del personaggio divisa in pagine, il menu in basso, l'avatar e il tastierino dei PF |
| `js/tavolo.js` | Il Tavolo, la pagina di casa del master: scontro in corso, gruppo, strumenti |
| `js/altro.js` | La pagina Campagna del master: copie di sicurezza, regole del tavolo, accessi |
| `js/copie.js` | Storico automatico delle schede e copia su file |
| `js/scontro.js` | Iniziativa e turni, condivisi fra i telefoni |
| `js/classi/` | Le classi come dati (Guerriero, Paladino, Ranger, Seguace): cosa arriva e cosa si sceglie a ogni livello |
| `js/regole/talenti.js`, `stili.js` | Talenti (Manuale del Giocatore e Tasha) e stili di combattimento |
| `js/campagna.js` | Regole del tavolo decise dal master (opzioni di Tasha) |
| `js/attacco.js` | Attacco dal telefono: bersaglio, d20, esito deciso dal telefono del master, danni da applicare |
| `js/nemici.js` | Nemici e alleati del master: bestiario, scheda rapida di turno, PF |
| `privato/` | Il bestiario preparato dai manuali. **Non va su git** (è in `.gitignore`): si carica nell'app dal profilo del master |
| `js/personaggi/` | Le regole di ogni personaggio e l'elenco dei profili |
| `js/regole/` | Conti della 5e, funzioni pure provate dai test |
| `js/regole/zaino.js` | Zaino: sintonia (massimo tre), quantità, togliere un oggetto |
| `js/regole/schermo.js`, `js/schermo.js` | iPhone con l'app installata: tiene la pagina alta quanto lo schermo vero (altrimenti la barra in basso resta sollevata nelle pagine corte) e legge le misure dello schermo; decide anche il titolo della finestra |
| `js/regole/condizioni.js` | Che cosa comporta ogni condizione e ogni livello di indebolimento: i testi che la scheda mostra sotto le condizioni attive |
| `js/regole/morte.js` | Danni a 0 PF e tiri contro la morte; anche i testi della scheda: l'etichetta *A terra / Stabile / Morto* (`avvisoMorte`), l'avviso unico dopo un danno (`notaDanno`) e la riga sotto il numero nel tastierino dei PF (`anteprimaPf`) |
| `js/regole/battaglia.js` | Che cosa mostra lo scontro (completo o leggero); `firmaPf` fa seguire subito al master i PF dei personaggi |
| `js/regole/attacco.js`, `js/regole/nemici.js` | Conti dell'attacco e dei nemici; `primoPasso` salta *Chi attacchi?* se il nemico è uno solo, `nemiciCaduti` conta i nemici davvero sconfitti a fine scontro |
| `js/passi.js` | La finestra a passi (attacco, iniziativa, moduli). Con `modificata` la × chiede prima di chiudere se c'è qualcosa di non salvato (modifica scheda, editor dei mostri) |
| `js/regole/tocchi.js` | Avviso quando si tocca un comando spento (il motivo sta sul comando, in `data-perche`) |
| `js/stemmi.js` | Gli stemmi in SVG |
| `firestore.rules` | Chi può leggere e scrivere cosa su Firebase |
| `strumenti/` | Server locale e pagina di importazione |
| `originali/` | La vecchia scheda e i dati esportati, intatti |
