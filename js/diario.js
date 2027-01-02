/* Il Diario del gruppo sullo schermo. Chi gioca lo legge nelle Note (js/pagine/gioco.js) e manda al master una proposta; il master, nella pagina
   Campagna (js/altro.js), legge le proposte, sceglie che cosa pubblicare e scrive le sue voci. Che cosa è una voce e come si salva sta in
   regole/diario.js, chi può farlo in firestore.rules. */
import { gruppoAttuale, nomeDi, suGruppo } from "./personaggi/index.js";
import { aggiungi, esc, FREGIO, lista, riga, testa } from "./disegno/pezzi.js";
import { finestra } from "./passi.js";
import { moduloHtml, moduloScritto } from "./modulo.js";
import { accessi } from "./regole/gruppo.js";
import { daLeggere, DIARIO, manca, MASSIMO, proponi, PROPOSTE, pubblica, rifiuta, togli, voci } from "./regole/diario.js";

/* D: ciò che dà l'app { archivio, profilo, avvisa, cambiata() }. tutte: le voci, null finché non arrivano · mandate: le proposte per accesso
   chiuso: l'archivio non fa leggere il Diario (le sue regole non ci sono ancora) · quante: le voci mostrate */
let D = null, tutte = null, mandate = {}, ascolti = {}, chiuso = false, quante = 10;

const ascolta = (r, cb) => { ascolti[r] = D.archivio.ascoltaRaccolta(r, l => { if (D) { cb(l); D.cambiata(); } }, () => { if (D && r === DIARIO) { chiuso = true; D.cambiata(); } }); };
export function avviaDiario(d) { fermaDiario(); D = d; ascolta(DIARIO, l => { tutte = voci(l); }); ascoltaProposte(); }
export function fermaDiario() { Object.values(ascolti).forEach(stop => stop()); D = null; tutte = null; mandate = {}; ascolti = {}; chiuso = false; quante = 10; }
/* chi gioca vede le sue, il master quelle di tutti: anche di chi è appena entrato nel gruppo */
function ascoltaProposte() {
  if (!D) return;
  for (const a of D.profilo.master ? accessi(gruppoAttuale()).filter(a => a !== D.profilo.id) : [D.profilo.id]) if (!ascolti[PROPOSTE(a)]) ascolta(PROPOSTE(a), l => { mandate[a] = l; });
}
suGruppo(ascoltaProposte);

const giorno = t => new Date(t).toLocaleDateString("it-IT", { day: "numeric", month: "long", ...(new Date(t).getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });
const righe = t => t.split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join("");
const sotto = v => [giorno(v.t), v.da && nomeDi(v.da) && `proposta da ${nomeDi(v.da)}`].filter(Boolean).map(esc).join(", ");
/* lo spunto per ripartire vale per l'ultima volta che si è giocato: nelle voci di prima non serve più */
const voce = (v, prima) => `<article class="voce-d" data-mk="d${esc(v.id)}"><h2>${esc(v.titolo)}</h2><p class="poco">${sotto(v)}</p>${righe(v.testo)}${prima && v.spunto ? `${FREGIO}<h3>Da qui si riparte</h3>${righe(v.spunto)}` : ""}</article>`;
const MANCA = `<p class="sotto">Il Diario non è ancora attivo in questa campagna. Le tue note personali funzionano come sempre.</p>`;
const altre = () => tutte.length > quante ? `<button type="button" class="b" data-di="altre">Mostra le voci precedenti</button>` : "";

/* ---------- chi gioca: la vista «Diario del gruppo» delle Note ---------- */
const COM_E = { proposta: "aspetta il master", no: "non pubblicata" };   // quelle pubblicate si leggono qui sopra
export function diarioDelGruppo() {
  if (chiuso) return MANCA;
  if (!tutte) return `<p class="poco" role="status">Carico il Diario…</p>`;
  const mie = D.profilo.master ? [] : voci(mandate[D.profilo.id] || []).filter(v => COM_E[v.stato]).slice(0, 3);
  return `${tutte.length ? tutte.slice(0, quante).map((v, i) => voce(v, !i)).join("") + altre() : `<div class="vuota"><h2>Ancora nessuna voce</h2><p class="sotto">Qui il gruppo ritrova che cosa è successo e da dove si riparte. Le scrive il master, e chi gioca può proporne una.</p></div>`}
    ${D.profilo.master ? "" : `<button type="button" class="b grande-d" data-di="proponi">Proponi una nota al master</button>`}
    ${mie.length ? `<section data-mk="mie"><header><h2>Le tue proposte</h2></header>${lista(mie.map(v => riga({ n: esc(v.titolo), s: `${esc(giorno(v.t))}, ${COM_E[v.stato]}` })))}</section>` : ""}`;
}

/* ---------- il master: la parte «Diario del gruppo» della pagina Campagna ---------- */
const attese = () => D ? daLeggere(Object.fromEntries(Object.entries(mandate).filter(([a]) => a !== D.profilo.id))) : [];
/** Quante proposte aspettano il master, per gli avvisi del Tavolo. */
export const proposteDaLeggere = () => attese().length;
/** La riga dell'indice, sotto «Diario del gruppo». */
export const diarioInBreve = () => { const n = attese().length; return chiuso ? "non ancora attivo" : n ? `${n} ${n === 1 ? "proposta" : "proposte"} da leggere` : !tutte ? "carico…" : tutte.length ? `${tutte.length} ${tutte.length === 1 ? "voce" : "voci"}` : "ancora nessuna voce"; };
export function diarioDelMaster() {
  const p = attese();
  return `${testa("Diario del gruppo", chiuso ? "" : aggiungi(`data-di="nuova"`, "Nuova voce"))}${chiuso ? `<p class="sotto">Non è ancora attivo: servono le regole nuove dell'archivio, da pubblicare nella console di Firebase.</p>` : `
    <p class="sotto">Lo leggono tutti quelli del gruppo. Ci entra solo quello che pubblichi tu.</p>
    ${p.length ? `<section data-mk="proposte"><h2>Da leggere</h2>${lista(p.map(v => riga({ apre: `data-di="proposta" data-k="${esc(v.da)}/${esc(v.id)}"`, n: esc(v.titolo), s: `${esc(nomeDi(v.da) || "Un giocatore")}, ${esc(giorno(v.t))}` })))}</section>` : ""}
    <section data-mk="voci"><h2>Pubblicate</h2>${!tutte ? `<p class="poco" role="status">Carico…</p>` : tutte.length ? `${lista(tutte.slice(0, quante).map(v => riga({ apre: `data-di="voce" data-k="${esc(v.id)}"`, n: esc(v.titolo), s: sotto(v) })))}${altre()}` : `<p class="poco">Ancora nessuna voce.</p>`}</section>`}`;
}

/* ---------- scrivere ---------- */
const CAMPI = [{ id: "titolo", etichetta: "Titolo", tipo: "testo", max: MASSIMO.titolo }, { id: "testo", etichetta: "Che cosa è successo", tipo: "area", max: MASSIMO.testo, righe: 5 },
  { id: "spunto", etichetta: "Da qui si riparte", tipo: "area", max: MASSIMO.spunto, righe: 2, aiuto: "Facoltativo: la domanda o la pista da cui ricominciare." }];
/* titolo e aiuto della finestra; v: i valori; si: [nome, mentre lavora, che cosa fa, che cosa dice dopo]; no: lo stesso, per il comando rosso (chiede conferma) */
function scrivi({ titolo, aiuto, v, si, no }) {
  const d = D, prima = JSON.stringify(v); let fa = "", sicuro = false, fatto = false;
  const fondo = () => `${no ? `<button type="button" class="btn rosso" data-di="no"${fa ? " disabled" : ""}>${fa === "no" ? no[1] : sicuro ? "Sì, " + no[0].toLowerCase() : no[0]}</button>` : ""}<button type="button" class="btn up" data-di="si"${fa ? " disabled" : ""}>${fa === "si" ? si[1] : si[0]}</button>`;
  const dice = t => f.pezzo(".m-manca", esc(t)), disegna = () => f.pezzo(".fondo", fondo());
  const f = finestra({ chiave: "diario", titolo: "Diario del gruppo", modificata: () => !fatto && JSON.stringify(v) !== prima, onInput: e => { if (moduloScritto(CAMPI, v, e.target)) dice(""); }, onClick: async e => {
    const b = e.target.closest("[data-di]"); if (!b || fa) return;
    const che = b.dataset.di, c = che === "no" ? no : si;
    if (che === "no" && !sicuro) { sicuro = true; return disegna(); }
    if (che === "si" && manca(v)) return dice(manca(v));
    fa = che; disegna();
    /* «fatto» si dice solo quando l'archivio ha risposto: se no quello che si è scritto resta qui */
    let guaio = "Intanto è cambiata: chiudi e guarda com'è adesso.";
    try { fatto = await c[2](d.archivio, v); } catch (x) { guaio = x && x.solaLettura ? "L'archivio non lo permette ancora: servono le regole nuove del Diario." : "Non è partita: controlla la connessione e riprova. Quello che hai scritto resta qui."; }
    fa = ""; if (fatto) { if (f.aperta) f.chiudi(); return d.avvisa(c[3], 4000); }
    if (f.aperta) { disegna(); dice(guaio); }
  } });
  f.mostra(`<h2 class="domanda">${titolo}</h2><p class="aiuto">${aiuto}</p><div class="di-modulo">${moduloHtml(CAMPI, v)}</div><p class="pinmsg err m-manca" role="alert"></p><div class="fondo">${fondo()}</div>`);
}
const valori = (x = {}) => ({ titolo: x.titolo || "", testo: x.testo || "", spunto: x.spunto || "" });
document.addEventListener("click", e => {
  const b = D && e.target.closest(".app [data-di]"); if (!b || b.closest("#passi")) return;
  const che = b.dataset.di, k = b.dataset.k;
  if (che === "altre") { quante += 10; return D.cambiata(); }
  if (che === "proponi") return scrivi({ titolo: "Proponi una nota", aiuto: "La legge il master, che decide se pubblicarla nel Diario del gruppo. Le tue note personali non si toccano.", v: valori(),
    si: ["Manda al master", "La mando…", (a, v) => proponi(a, D.profilo.id, v), "Mandata al master"] });
  if (che === "nuova") return scrivi({ titolo: "Nuova voce", aiuto: "La leggono tutti quelli del gruppo.", v: valori(), si: ["Pubblica", "Pubblico…", (a, v) => pubblica(a, v), "Pubblicata nel Diario"] });
  if (che === "proposta") {
    const p = attese().find(x => `${x.da}/${x.id}` === k); if (!p) return;
    return scrivi({ titolo: `Da ${esc(nomeDi(p.da) || "un giocatore")}`, aiuto: "Puoi correggerla prima di pubblicarla: la leggeranno tutti quelli del gruppo.", v: valori(p),
      si: ["Pubblica", "Pubblico…", (a, v) => pubblica(a, v, { proposta: p }), "Pubblicata nel Diario"], no: ["Non pubblicarla", "Un momento…", a => rifiuta(a, p), "Non pubblicata"] });
  }
  if (che === "voce") {
    const x = tutte && tutte.find(y => y.id === k); if (!x) return;
    return scrivi({ titolo: "Una voce del Diario", aiuto: esc(sotto(x)), v: valori(x), si: ["Salva", "Salvo…", (a, v) => pubblica(a, v, { voce: x }), "Salvata nel Diario"], no: ["Toglila dal Diario", "La tolgo…", a => togli(a, x), "Tolta dal Diario"] });
  }
});
