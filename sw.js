/* Service worker: un piccolo programma che il telefono tiene accanto all'app.
   Fa due cose:
   1. permette di "installare" l'app sulla schermata Home (serve per avere l'icona e lo schermo intero);
   2. tiene una copia dei file, così l'app si apre anche con il segnale debole.

   Strategia: l'app si apre dalla copia, tutta della stessa versione, senza aspettare la rete (sono quasi duecento file: chiederli
   uno per uno a ogni apertura, dal telefono, si sentiva). Intanto il telefono guarda se sw.js è cambiato: se sì scarica la versione
   nuova per intero, e js/aggiorna.js la fa comparire. Per questo a ogni pubblicazione VERSIONE deve cambiare, o nessuno la riceve.
   Sul computer dove l'app si scrive (localhost) vale il contrario: prima i file veri. Le librerie di Firebase e i caratteri di Google
   hanno l'indirizzo con la versione e non cambiano mai: stanno in una copia a parte, che resta. I dati (Firestore) non passano mai di qui. */
const VERSIONE = "tavolo-v62", LIBRERIE = "tavolo-librerie";
const IN_CASA = ["localhost", "127.0.0.1"].includes(self.location.hostname);
const FILE = [
  "./", "index.html", "manifest.webmanifest",
  "css/tema.css", "css/scheda.css", "css/scontro.css", "css/nemici.css", "css/passi.css", "css/altro.css", "css/vetro.css", "css/monete.css", "css/finestre.css", "css/cosa.css", "css/oggetti.css", "css/turno.css", "css/pc.css", "css/pc-tavolo.css",
  "js/app.js", "js/aggiorna.js", "js/regole/trascina.js", "js/regole/aggiornamento.js", "js/config.js", "js/archivio.js", "js/accesso.js", "js/scheda.js", "js/scontro.js", "js/nemici.js", "js/oggettiCampagna.js", "js/regole/catalogo.js",
  "js/attacco.js", "js/possibilita.js", "js/passi.js", "js/stemmi.js", "js/campagna.js",
  "js/classi/index.js", "js/classi/componi.js", "js/classi/comune.js", "js/classi/guerriero.js", "js/classi/paladino.js",
  "js/classi/ranger.js", "js/classi/seguace-guerriero.js", "js/classi/seguace-esperto.js", "js/classi/seguace-incantatore.js", "js/regole/seguace.js", "js/creazioneSeguace.js", "js/classi/druido.js", "js/personaggi/petrus.js", "js/regole/talenti.js", "js/regole/morte.js", "js/regole/modifiche.js", "js/regole/origine.js", "js/regole/identita.js", "js/regole/armature.js", "js/regole/stili.js", "js/regole/magia.js", "js/regole/turno.js", "js/regole/datiTurno.js", "js/regole/possibilita.js", "js/regole/privilegi.js", "js/regole/pf.js", "js/regole/effetti.js", "js/regole/livelli.js", "js/regole/multiclasse.js", "js/regole/munizioni.js", "js/regole/zaino.js", "js/regole/monete.js", "js/regole/losanghe.js", "js/regole/schermo.js", "js/regole/tabelle.js", "js/regole/tavolo.js", "js/regole/tocchi.js", "js/regole/battaglia.js", "js/regole/annidati.js", "js/schermo.js", "js/computer.js", "js/ricerca.js", "js/regole/tastiera.js", "js/regole/cerca.js", "js/icone.js", "js/copie.js", "js/altro.js", "js/tavolo.js", "js/personaggi/index.js", "js/personaggi/rombosogliola.js", "js/personaggi/ireena.js",
  "js/personaggi/rex.js", "js/regole/base.js", "js/regole/combattimento.js", "js/regole/nemici.js", "js/regole/attacco.js", "js/regole/condizioni.js",
  "js/gruppo.js", "js/gruppoMaster.js", "js/chiSei.js", "js/campagne.js", "js/creazioneGuidata.js", "js/regole/gruppo.js", "js/regole/campagne.js", "js/regole/campi.js", "js/regole/creazione.js", "js/regole/razze.js", "js/regole/background.js", "js/regole/scelte.js", "js/regole/salita.js", "js/salita.js",
  "js/regole/armi.js", "js/regole/equipaggiamento.js", "js/classi/incantesimi.js", "js/classi/incantesimiManuali.js", "js/classi/incantesimiXanathar.js", "js/classi/terzi.js",
  "js/regole/magieScelte.js", "js/regole/percorso.js", "js/regole/abilita.js", "js/regole/aMano.js", "js/regole/aumenti.js", "js/regole/classiAMano.js", "js/regole/annulla.js", "js/regole/attesa.js", "js/regole/attacchi.js", "js/regole/chi.js", "js/regole/confronta.js", "js/regole/numeri.js", "js/regole/consegne.js", "js/consegne.js", "js/regole/nomiVecchi.js", "js/regole/oggetti.js", "js/regole/oggettoMio.js", "js/regole/riposo.js", "js/regole/testo.js", "js/oggetti/armature.js", "js/oggetti/comuni.js", "js/oggetti/elenco.js", "js/oggetti/magici.js", "js/modulo.js", "js/aumento.js",
  "js/cose/pagina.js", "js/cose/apri.js", "js/cose/numero.js", "js/cose/origine.js", "js/cose/effetto.js", "js/cose/attacco.js", "js/cose/risorsa.js", "js/cose/privilegio.js", "js/cose/competenza.js", "js/cose/incantesimo.js", "js/cose/chi.js", "js/cose/aggiungi.js", "js/cose/oggetto.js", "js/cose/usare.js",
  "js/sceltaIncantesimi.js", "js/sceltaOggetti.js", "js/scelteFinestra.js",
  "js/classi/artefice.js", "js/classi/sottoclassi/artefice.js", "js/oggetti/infusioni.js", "js/oggetti/voci.js", "js/oggetti/magiciAltri.js", "js/oggetti/magiciManuali.js",
  "js/classi/barbaro.js", "js/classi/bardo.js", "js/classi/chierico.js",
  "js/classi/ladro.js", "js/classi/mago.js", "js/classi/monaco.js", "js/classi/stregone.js", "js/classi/warlock.js",
  "js/classi/sottoclassi/barbaro.js", "js/classi/sottoclassi/bardo.js", "js/classi/sottoclassi/chierico.js", "js/classi/sottoclassi/druido.js", "js/classi/sottoclassi/guerriero.js", "js/classi/sottoclassi/ladro.js",
  "js/classi/sottoclassi/mago.js", "js/classi/sottoclassi/monaco.js", "js/classi/sottoclassi/paladino.js", "js/classi/sottoclassi/ranger.js", "js/classi/sottoclassi/stregone.js", "js/classi/sottoclassi/warlock.js",
  "css/pezzi.css", "css/disposizione.css", "css/telaio.css", "css/fogli.css", "css/lotta.css", "js/telaio.js", "js/pagine/gioco.js", "js/pagine/sigillo.js", "js/regole/sigillo.js", "js/pagine/gruppo.js", "js/pagine/oggetti.js", "js/pagine/editorOggetto.js", "js/disegno/figure.js", "js/disegno/gesti.js", "js/disegno/creature.js", "js/disegno/immagini.js", "js/disegno/ritratti.js", "js/regole/ritratti.js", "js/cose/ritratto.js", "js/regole/specie.js", "js/disegno/dadi.js", "js/disegno/morph.js", "js/disegno/mosse.js", "js/disegno/pezzi.js", "js/disegno/sceltaStemma.js", "js/cose/stato.js", "js/regole/cammino.js", "js/regole/sezioni.js",
  "js/sincronia.js", "js/diario.js", "js/regole/diario.js", "js/regole/azioni.js", "js/regole/gemme.js", "js/regole/inventario.js", "js/regole/insieme.js", "js/insieme.js", "js/regole/magiaBreve.js", "js/regole/qualeFigura.js", "js/regole/segnaPf.js", "js/classi/gittate.js", "js/classi/inUnaRiga.js", "js/cose/pf.js",
  "img/scene/fortezza.webp", "img/scene/accampamento.webp",
  "icone/icona-192.png", "icone/icona-512.png", "icone/apple-touch-icon.png",
];

/* «reload»: GitHub lascia tenere un file per dieci minuti, e qui serve proprio quello appena pubblicato */
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERSIONE && n !== LIBRERIE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

const dallaCopia = r => caches.open(VERSIONE).then(c => c.match(r, { ignoreSearch: true }));
const dallaRete = (r, dove) => fetch(r).then(res => { if (res.ok) { const copia = res.clone(); caches.open(dove).then(c => c.put(r, copia)); } return res; });

self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.hostname === "www.gstatic.com" || u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.match(r).then(c => c || fetch(r).then(res => { const copia = res.clone(); caches.open(LIBRERIE).then(x => x.put(r, copia)); return res; })));
    return;
  }
  if (u.origin !== self.location.origin) return;            // Firebase e il resto: direttamente in rete
  if (u.pathname.includes("/privato/")) return;             // il bestiario privato non si tiene in copia
  const senzaRete = () => dallaCopia(r).then(c => c || dallaCopia("index.html"));
  e.respondWith(IN_CASA ? dallaRete(r, VERSIONE).catch(senzaRete) : dallaCopia(r).then(c => c || dallaRete(r, VERSIONE).catch(senzaRete)));
});
