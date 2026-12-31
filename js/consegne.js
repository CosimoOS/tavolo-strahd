/* Un file dal computer di un giocatore al master, dentro l'app: creature per il bestiario, oggetti per il catalogo della campagna.
   Chi manda (avatar, «Manda un file al master») sceglie il file, legge quante cose ci sono e lo manda; non ne vede i nomi. Il master, quando ha l'app aperta e
   non sta giocando uno scontro, trova una finestra: aggiungerle, più tardi, scartarle. «Più tardi» resta tra gli avvisi del Tavolo e nella pagina Campagna.
   La parte senza schermo (che cosa c'è nel file, dove sta) è in regole/consegne.js. */
import { PERSONAGGI, nomeDi, suGruppo } from "./personaggi/index.js";
import { finestra, occupata } from "./passi.js";
import { VISTE, detto, leggiConsegna, percorso, prossima } from "./regole/consegne.js";

function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
const quando = t => new Date(t).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/* D: ciò che dà l'app. Il master: viste (fin dove è arrivato), ascolti e arrivate per scheda, dopo (quelle rimandate), W la finestra aperta */
let D = null, viste = null, stopViste = null, ascolti = {}, arrivate = {}, dopo = new Set(), W = null, tFinestra = null;

/** D: { archivio, profilo, avvisa, cambiata(): ridisegna la pagina, inScontro(), mostri(dati), quantiCiSono(dati), oggetti(dati) } */
export function avviaConsegne(d) {
  fermaConsegne(); D = d;
  if (d.profilo.master) stopViste = d.archivio.ascolta(VISTE, (x, info) => { if (x === null && info && info.daCache) return; viste = x || {}; ascoltaSchede(); }, () => {}, { anchePropri: true });
}
export function fermaConsegne() {
  if (stopViste) stopViste(); stopViste = null; Object.values(ascolti).forEach(a => a.stop()); clearInterval(tFinestra); tFinestra = null;
  if (W) W.f.chiudi(true);
  D = null; viste = null; ascolti = {}; arrivate = {}; dopo = new Set(); W = null;
}

/* ---------- chi manda ---------- */
const mia = () => D.profilo.personaggi[0];
/* si leggono una dopo l'altra finché ce n'è: così si sa anche il primo numero libero */
async function leggiMandate(d) {
  const v = []; for (let c; (c = await d.archivio.leggi(percorso(d.profilo.personaggi[0], v.length + 1)));) v.push({ quando: c.quando, tipo: c.tipo, quanti: c.quanti, gruppi: c.gruppi });
  return v;
}
/** Si può mandare qualcosa? Serve una scheda propria: la consegna sta lì accanto. */
export const puoMandare = () => !!D && !D.profilo.master && !!mia();
/** La finestra di chi manda: si sceglie il file, si legge quante cose ci sono, si manda. */
export function apriManda() {
  if (!puoMandare()) return;
  const d = D; let file = null, parte = false, mandate = null, fatto = "";
  const f = finestra({ chiave: "manda", titolo: "Manda al master",
    onCambio: async e => {
      const x = e.target.closest("[data-manda-file]"); if (!x || !x.files[0]) return;
      const c = leggiConsegna(await x.files[0].text()); if (!f.aperta) return;
      if (c.errore) d.avvisa(c.errore, 6000); else { file = c; fatto = ""; }
      disegna(!c.errore);
    },
    onClick: async e => {
      const b = e.target.closest("[data-manda]"); if (!b || parte) return;
      if (b.dataset.manda === "chiudi") return f.chiudi();
      if (b.dataset.manda === "no") { file = null; return disegna(true); }
      parte = true; disegna();
      try {
        const v = await leggiMandate(d), una = { quando: Date.now(), tipo: file.tipo, quanti: file.quanti, gruppi: file.gruppi };
        await d.archivio.scrivi(percorso(d.profilo.personaggi[0], v.length + 1), { ...una, da: d.profilo.id, file: file.dati });
        mandate = [...v, una]; fatto = detto(una); file = null;
      } catch (_) { d.avvisa("Non è partito: controlla la connessione e riprova.", 5000); }
      parte = false; if (f.aperta) disegna(!!fatto);
    } });
  const scegli = nome => `<label class="btn grande${nome === "Scegli il file" ? " up" : ""}">${nome}<input type="file" accept=".json,application/json" data-manda-file></label>`;
  const elenco = () => mandate && mandate.length ? `<p class="lbl-sez">Già mandati</p><ul class="al-versioni">${mandate.map(m => `<li><span><b>${detto(m)}</b><small>${esc(quando(m.quando))}</small></span></li>`).reverse().join("")}</ul>` : "";
  const disegna = nuovoPasso => { const spento = parte ? " disabled" : "";
    f.mostra(file ? `<p class="domanda">Nel file ci sono ${detto(file)}</p>
      <p class="aiuto">${file.tipo === "oggetti" ? "Al master arrivano nascosti: il gruppo saprà che cosa sono solo quando lo decide il master." : "Finiscono nel bestiario del master, che nessun altro legge."}</p>
      <div class="fondo colonna"><button type="button" class="btn up grande" data-manda="si"${spento}>${parte ? "Lo mando…" : "Manda al master"}</button><button type="button" class="btn" data-manda="no"${spento}>Annulla</button></div>`
      : fatto ? `<p class="domanda">Mandato: ${fatto}</p><p class="aiuto">Al master compare una finestra la prossima volta che apre l'app, o subito se ce l'ha aperta. Con un tocco li aggiunge.</p>${elenco()}
      <div class="fondo colonna"><button type="button" class="btn up grande" data-manda="chiudi">Fatto</button>${scegli("Mandane un altro")}</div>`
      : `<p class="domanda">Creature o oggetti, da un file</p><p class="aiuto">Li legge solo il master, che decide se aggiungerli. Tu qui vedi quanti sono, non quali.</p>${elenco()}
      <div class="fondo colonna">${scegli("Scegli il file")}</div>`, { nuovoPasso: !!nuovoPasso }); };
  disegna(true);
  leggiMandate(d).then(v => { if (!mandate && f.aperta && !file) { mandate = v; if (v.length) disegna(); } }).catch(() => {});
}

/* ---------- il master ---------- */
/* di ogni scheda si ascolta solo la consegna dopo l'ultima vista: quando se ne chiude una, si passa a quella dopo */
function ascoltaSchede() {
  if (!D || !viste) return;
  const chi = Object.keys(PERSONAGGI);
  for (const k of Object.keys(ascolti)) if (!chi.includes(k)) lascia(k);
  for (const k of chi) {
    const n = prossima(viste, k); if (ascolti[k] && ascolti[k].n === n) continue;
    lascia(k);
    ascolti[k] = { n, stop: D.archivio.ascolta(percorso(k, n), d => arrivata(k, n, d), () => {}) };
  }
  D.cambiata();
}
suGruppo(() => ascoltaSchede());   // un personaggio nuovo può mandare anche lui
function lascia(k) { if (ascolti[k]) ascolti[k].stop(); delete ascolti[k]; delete arrivate[k]; if (W && W.k === k) { const f = W.f; W = null; f.chiudi(true); } }
function arrivata(k, n, d) {
  if (!D || !d || !ascolti[k] || ascolti[k].n !== n) return;
  const c = leggiConsegna(JSON.stringify(d.file || {}));   // ricontrollato anche da questa parte
  arrivate[k] = { k, n, da: nomeDi(d.da) || "Un giocatore", quando: d.quando, ...(c.errore ? { rotta: true } : c) };
  D.cambiata(); proponi();
}
const inAttesa = () => Object.values(arrivate).sort((a, b) => a.quando - b.quando);
const titolo = c => c.rotta ? `${esc(c.da)} ti ha mandato un file che non si legge` : `${esc(c.da)} ti ha mandato ${detto(c)}`;
/* la finestra aspetta che non ce ne sia un'altra e che non si stia giocando uno scontro */
function proponi() {
  const c = inAttesa().find(x => !dopo.has(`${x.k}/${x.n}`));
  if (!c || W) { clearInterval(tFinestra); tFinestra = null; return; }
  if (occupata() || D.inScontro() || [...document.querySelectorAll(".veil")].some(v => !v.hidden)) { tFinestra = tFinestra || setInterval(proponi, 1500); return; }
  clearInterval(tFinestra); tFinestra = null; apriConsegna(c.k);
}
export function apriConsegna(k) {
  const c = arrivate[k]; if (!c) return;
  const f = finestra({ chiave: "consegna", titolo: "Da un giocatore", onChiudi: () => { dopo.add(`${c.k}/${c.n}`); W = null; D.cambiata(); proponi(); }, onClick: async e => {
    const b = e.target.closest("[data-consegna]"); if (!b || !W || W.fa) return;
    if (b.dataset.consegna === "dopo") { f.chiudi(); return; }
    if (b.dataset.consegna === "scarta" && !W.sicuro && !c.rotta) { W.sicuro = true; return disegna(); }
    const d = D; W.fa = true; disegna();
    try {
      if (b.dataset.consegna === "si" && !await (c.tipo === "oggetti" ? d.oggetti : d.mostri)(c.dati)) throw new Error();
      await d.archivio.scrivi(VISTE, { ...viste, viste: { ...(viste.viste || {}), [c.k]: c.n } });   // da qui la finestra si chiude, su tutti i suoi schermi
      if (b.dataset.consegna === "scarta" && d === D) d.avvisa("Scartato: non è entrato niente.");
    } catch (_) { if (d === D) d.avvisa("Non riuscito: controlla la connessione e riprova.", 5000); if (W) { W.fa = false; disegna(); } }
  } });
  W = { f, k, sicuro: false, fa: false };
  const disegna = primo => { const spento = W.fa ? " disabled" : "", gia = c.tipo === "bestiario" ? D.quantiCiSono(c.dati) : 0;
    f.mostra(`<p class="domanda">${titolo(c)}</p>
      <p class="aiuto">${c.rotta ? "Digli di mandarlo di nuovo: questo lo puoi togliere." : c.tipo === "oggetti" ? "Finisce tutto negli oggetti della campagna, nascosto: il gruppo legge una cosa solo quando la fai conoscere tu."
        : `Finisce tutto nel tuo bestiario, che vedi solo tu.${gia ? ` ${gia === 1 ? "Una c'è già, e si aggiorna" : `${gia} ci sono già, e si aggiornano`}: prima si salva una copia del bestiario di adesso.` : ""}`}</p>
      <div class="fondo colonna">${c.rotta ? `<button type="button" class="btn up grande" data-consegna="scarta"${spento}>Toglilo</button>` : `<button type="button" class="btn up grande" data-consegna="si"${spento}>${W.fa ? "Un momento…" : c.tipo === "oggetti" ? "Aggiungi agli oggetti" : "Aggiungi al bestiario"}</button>
        <button type="button" class="btn" data-consegna="dopo"${spento}>Più tardi</button><button type="button" class="btn${W.sicuro ? " rosso" : " link"}" data-consegna="scarta"${spento}>${W.sicuro ? "Sì, scarta tutto" : "Scarta"}</button>`}</div>`, { nuovoPasso: !!primo }); };
  disegna(true);
}
/** Le consegne ancora da vedere, per il Tavolo e la pagina Campagna: [{ k, titolo, quando }]. */
export const daVedere = () => inAttesa().map(c => ({ k: c.k, titolo: titolo(c), quando: quando(c.quando) }));
