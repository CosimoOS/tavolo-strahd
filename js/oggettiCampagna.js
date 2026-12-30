/* Gli oggetti della campagna, per il master. Li scrive lui (o parte da uno dell'app, o li legge da un file) e decide quando il gruppo sa
   che cosa sono: fino ad allora chi li ha nello zaino ne legge solo il nome. Li dà a un personaggio, anche con un altro nome («un corno
   di bronzo»). In cima ci sono le cose che qualcuno ha e che nessuno ha ancora descritto.
   I conti stanno in regole/catalogo.js. Le pagine sono quelle degli oggetti della scheda (js/cose/): qui la scheda è finta.

   dm/oggetti → { elenco }        tutto, con le note: lo leggono solo i master
   campagna/oggetti → { elenco }  solo quello che il gruppo conosce: lo leggono tutti (js/campagna.js) */
import { impostaOggetti } from "./campagna.js";
import { icona } from "./icone.js";
import { chiudiPannello, finestra } from "./passi.js";
import { conMouse } from "./schermo.js";
import { apriOggettoNuovo, cheDa, moduloOggetto, tornano } from "./cose/oggetto.js";
import { apriPagina, esc, parte, rinfresca, testa, testo } from "./cose/pagina.js";
import { apriOggetti } from "./sceltaOggetti.js";
import { differenze, rimetti } from "./regole/annulla.js";
import { chiave } from "./regole/armature.js";
import { clone } from "./regole/base.js";
import { conAltroNome, conNomiDiPrima, conNoto, daDescrivere, daScheda, daiA, importaOggetti, perIlGruppo, righeCatalogo, schedaFinta, segreto, senzaVoce } from "./regole/catalogo.js";
import { elencoNomi } from "./regole/gruppo.js";
import { cercaOggetti, sottoOggetto } from "./regole/oggetti.js";
import { scriviOggetto, valoriOggetto } from "./regole/oggettoMio.js";
import { conMassimo } from "./regole/pf.js";
import { aiPunti } from "./regole/testo.js";

const TUTTI = "dm/oggetti", NOTI = "campagna/oggetti", FRECCIA = icona("destra", "freccia");
/* D: ciò che dà l'app. E: il catalogo, null finché non è arrivato (e allora non si scrive niente). S: la scheda finta che ne viene */
let D = null, E = null, S = schedaFinta({}), smetti = null, aperto = null;
const ascoltatori = new Set();
export const suCatalogo = f => { ascoltatori.add(f); return () => ascoltatori.delete(f); };

function arrivato(elenco) { E = elenco; S = schedaFinta(E); ascoltatori.forEach(f => f()); if (aperto) aperto(); rinfresca(); }
/** Quando entra un master. D: { archivio, avvisa(testo, ms), conAnnulla(testo, fai), personaggi(): [{ k, nome, S }], modifica(k, fn) } */
export function avviaCatalogo(d) {
  /* uno zaino cambiato da qui non torna da solo: chi elenca chi ha che cosa (la tabella, il Tavolo) va avvisato */
  fermaCatalogo(); D = { ...d, modifica(k, fn) { d.modifica(k, fn); document.dispatchEvent(new Event("schede:cambiate")); } };
  smetti = d.archivio.ascolta(TUTTI, (x, info) => { if (x !== null || !(info && info.daCache)) arrivato((x || {}).elenco || {}); }, null, { anchePropri: true });
}
export function fermaCatalogo() { if (smetti) smetti(); smetti = null; D = null; E = null; S = schedaFinta({}); }

async function scrivi(N) {
  const dopo = perIlGruppo(N), cambia = JSON.stringify(perIlGruppo(E)) !== JSON.stringify(dopo), via = D; arrivato(N);
  if (cambia) impostaOggetti({ elenco: dopo });   // qui si vede subito, senza aspettare che torni dal database
  try { await Promise.all([via.archivio.scrivi(TUTTI, { elenco: N }), ...(cambia ? [via.archivio.scrivi(NOTI, { elenco: dopo })] : [])]); }
  catch (_) { via.avvisa("Il catalogo non è stato salvato: controlla la connessione e riprova.", 5000); }
}
/* cambia il catalogo e lascia «Annulla» per qualche secondo */
function cambia(N, detto) { const era = E; scrivi(N); D.conAnnulla(detto, () => scrivi(era)); }

/* la scheda finta: le pagine degli oggetti la leggono e la salvano come quella di un personaggio */
const salvata = N => conNomiDiPrima(E, daScheda({ ...S, ...N }), D.personaggi());
const ctx = {
  catalogo: true, C: { name: "Oggetti della campagna" }, X: null, get S() { return S; },
  salva(N) { scrivi(salvata(N)); }, conAnnulla(N, detto) { cambia(salvata(N), detto); },
  ricorda() {}, daParte() {}, avvisa: (t, ms) => D.avvisa(t, ms),
};
const chiCe = v => v.length ? `${v.length > 1 ? "ce l'hanno" : "ce l'ha"} ${elencoNomi(v)}` : "";

/* ---------- per il resto dell'app ---------- */
/** Quanti sono, per la pagina Campagna: { tutti, noti, mancano }; null finché non è arrivato. */
export const contaCatalogo = () => E && { tutti: Object.keys(E).length, noti: Object.keys(perIlGruppo(E)).length, mancano: daDescrivere(E, D.personaggi()).length };
/** Un oggetto di una scheda che il gruppo non conosce ma il master sì: { k, d }, o null. */
export const segretoDi = t => E ? segreto(E, t) : null;
/** Da adesso il gruppo sa che cos'è. */
export const svela = k => cambia(conNoto(E, k, true), `Adesso il gruppo sa che cos'è: ${E[k].n}`);

/* ---------- per la pagina del computer (js/pc/oggetti.js): l'elenco sta lì, e le pagine si aprono di fianco, senza un «indietro» ---------- */
/** Le righe da mostrare e le cose che qualcuno ha e nessuno ha descritto; null finché il catalogo non è arrivato. */
export const elencoCatalogo = parola => E && { righe: righeCatalogo(E, D.personaggi(), parola), mancano: cercaOggetti(parola, daDescrivere(E, D.personaggi())) };
/** Quale oggetto è aperto lo decide la pagina, ma cambia anche da qui: un nome corretto, un oggetto appena scritto. */
let aperta = () => {};
export const suAperta = f => { aperta = f; };
/** Il modulo per descrivere una cosa che qualcuno ha già nello zaino. poi: dove si va quando è scritta; se no alla sua pagina nel catalogo. */
export const descrivi = (nome, { indietro = null, poi = null } = {}) => apriOggettoNuovo(ctx, { nome, indietro, finito: v => { if (poi) return poi(); apriVoce(chiave(v.nome), { indietro: null }); aperta(chiave(v.nome)); } });

/* ---------- l'elenco ---------- */
export function apriCatalogo({ prima = null } = {}) {
  const z = prima || { cerca: "", y: 0 }, corpo = () => document.querySelector("#passi .passi-corpo"), torna = () => apriCatalogo({ prima: z });
  const riga = (dati, nome, sotto, segno = FRECCIA) => `<button type="button" class="riga riga-scelta" ${dati}><span class="riga-t"><b>${esc(nome)}</b>${sotto ? `<small>${esc(aiPunti(sotto))}</small>` : ""}</span>${segno}</button>`;
  const gruppo = (titolo, nota, v) => v.length ? `<h2 class="sez">${titolo}<span>${v.length}</span></h2>${nota ? `<p class="mag-nota">${nota}</p>` : ""}<div class="mag-gruppo">${v.join("")}</div>` : "";
  function lista() {
    if (!E) return `<p class="mag-niente" role="status">Carico il catalogo…</p>`;
    const chi = D.personaggi(), parola = z.cerca.trim(), righe = righeCatalogo(E, chi, parola), v = noto => righe.filter(r => r.noto === noto).map(r => riga(`data-cat="${esc(r.k)}"`, r.n, [r.sotto, chiCe(r.chi)].filter(Boolean).join(" · ")));
    const manca = cercaOggetti(parola, daDescrivere(E, chi)).map(o => riga(`data-cat-nuovo="${esc(o.n)}"`, o.n, chiCe(o.chi), `<span class="cosa-q si">Descrivi</span>`));
    const vuoto = !Object.keys(E).length && !manca.length ? `<p class="mag-niente">Qui stanno gli oggetti della vostra storia: una spada con un nome, una reliquia, una lettera. Scrivi che cosa fanno; il gruppo lo legge solo quando decidi tu.</p>`
      : parola && !righe.length && !manca.length ? `<p class="mag-niente">Nessun oggetto con «${esc(parola)}» nel catalogo.</p>` : "";
    return `${vuoto}${gruppo("Da descrivere", "Qualcuno li ha nello zaino, e nessuno sa ancora che cosa sono.", manca)}${gruppo("Li conosci solo tu", "Chi li ha nello zaino ne legge solo il nome.", v(false))}${gruppo("Li conosce il gruppo", "", v(true))}
      <button type="button" class="bv mag-scrivi" data-cat-piu>${icona("piu")}Aggiungi un oggetto</button>`;
  }
  const d = finestra({
    chiave: "catalogo", titolo: ctx.C.name, onChiudi: () => { aperto = null; },
    onInput: e => { if (e.target.matches("[data-cat-cerca]")) { z.cerca = e.target.value; d.pezzo(".mag-lista", lista()); } },
    onClick: e => {
      const b = e.target.closest("button"); if (!b || !E) return; const k = b.dataset; z.y = corpo().scrollTop;
      if (k.cat) apriVoce(k.cat, { indietro: torna });
      else if ("catNuovo" in k) apriOggettoNuovo(ctx, { nome: k.catNuovo, indietro: torna, finito: v => apriVoce(chiave(v.nome), { indietro: torna }) });
      else if ("catPiu" in k) apriAggiungi({ indietro: torna, nome: z.cerca.trim() });
    },
  });
  d.mostra(`<div class="mag mag-cat"><div class="mag-testa"><label class="mag-cerca">${icona("cerca")}<input type="search" data-cat-cerca value="${esc(z.cerca)}" placeholder="Cerca nel catalogo" aria-label="Cerca nel catalogo" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"></label></div>
    <div class="mag-lista">${lista()}</div></div>`);
  aperto = () => { if (d.aperta && document.querySelector("#passi .mag-cat")) d.pezzo(".mag-lista", lista()); };
  if (prima) corpo().scrollTop = z.y; else if (conMouse()) document.querySelector("#passi [data-cat-cerca]").focus();
}

/* da dove si parte per un oggetto nuovo */
export function apriAggiungi({ indietro = null, nome = "" } = {}) {
  const qui = () => apriAggiungi({ indietro, nome }), finito = v => { apriVoce(chiave(v.nome), { indietro }); aperta(chiave(v.nome)); };
  const riga = (dati, titolo, sotto) => `<button type="button" class="riga riga-scelta" ${dati}><span class="riga-t"><b>${titolo}</b><small>${sotto}</small></span>${FRECCIA}</button>`;
  apriPagina(ctx, {
    indietro,
    vedi: () => `<h2 class="domanda">Un oggetto della campagna</h2><div class="cosa-menu">
      ${riga(`data-cat-da="mano"`, "Scrivilo da zero", "Il nome, com'è fatto, che cosa fa")}
      ${riga(`data-cat-da="app"`, "Parti da uno dell'app", "Ne ha già i numeri: cambi il nome, la storia e quello che vuoi")}
      <label class="riga riga-scelta"><span class="riga-t"><b>Leggili da un file</b><small>Quelli già nel catalogo si aggiornano, gli altri si aggiungono</small></span>${icona("file", "freccia")}<input type="file" accept=".json,application/json" hidden></label></div>`,
    tocco(b) {
      if (b.dataset.catDa === "mano") apriOggettoNuovo(ctx, { nome, indietro: qui, finito });
      else if (b.dataset.catDa === "app") apriOggetti(ctx, { cerca: nome, indietro: qui, questo: "Parti da questo", scegli: o => apriOggettoNuovo(ctx, { nome: o.n, da: o, indietro: qui, finito }) });
      else return false;
      return true;
    },
    cambio(el) { if (el.type === "file" && el.files[0]) importa(el.files[0], indietro || chiudiPannello); },
  });
}
async function importa(file, dopo) {
  let dati; try { dati = JSON.parse(await file.text()); } catch (_) { return D.avvisa("Questo file non si legge: serve quello degli oggetti, che finisce in .json.", 5000); }
  if (!aggiungiOggetti(dati)) return D.avvisa("In questo file non ci sono oggetti.", 5000);
  dopo();
}
/** Gli oggetti di un file entrano nel catalogo, con «Annulla». Falso se non ce ne sono, o se il catalogo non è ancora arrivato. */
export function aggiungiOggetti(dati) {
  const q = E && importaOggetti(E, dati); if (!q) return false;
  cambia(q.elenco, [q.nuovi && (q.nuovi === 1 ? "Un oggetto nuovo" : `${q.nuovi} oggetti nuovi`), q.cambiati && (q.cambiati === 1 ? "uno aggiornato" : `${q.cambiati} aggiornati`)].filter(Boolean).join(", ") || "Nel file non c'era niente di nuovo");
  return true;
}

/* ---------- un oggetto ---------- */
export function apriVoce(k, { indietro = apriCatalogo } = {}) {
  const via = indietro || chiudiPannello, d = () => E[k], posto = () => S.inv.findIndex(t => chiave(t) === k), qui = () => apriVoce(k, { indietro }), da = cheDa(ctx, posto, qui), m = moduloOggetto(ctx, k);
  const chi = () => righeCatalogo(E, D.personaggi()).find(r => r.k === k).chi;
  if (!d()) return via();
  return apriPagina(ctx, {
    indietro, finito: v => { if (!v) return via(); apriVoce(chiave(v.nome), { indietro }); aperta(chiave(v.nome)); },
    vedi() {
      const o = d(); if (!o) return `${testa("Non c'è più")}<p class="cosa-nota">Questo oggetto non è più nel catalogo.</p>`;
      const v = chi(), usi = o.usi && o.usi.max;
      return `${testa(o.n, sottoOggetto(o))}
        ${testo(o.t) || `<p class="cosa-nota">Nessuna descrizione: scrivila con «Modifica».</p>`}
        ${o.nota ? parte("Lo sai solo tu", testo(o.nota)) : ""}
        <section class="cosa-parte"><h3>Il gruppo</h3><p class="cosa-nota cat-chi">${o.noto ? `Sa che cos'è: lo legge chi ce l'ha, e lo trova chi lo cerca. <button type="button" class="btn link" data-cat-nascondi>Nascondilo di nuovo</button>` : "Non sa che cos'è: chi ce l'ha nello zaino legge solo il nome."}</p>
          <p class="cosa-nota">${v.length ? `${esc(chiCe(v).replace(/^c/, "C"))}.` : "Nessuno ce l'ha."}${(o.di || []).length ? ` Si riconosce anche come ${esc(elencoNomi(o.di.map(x => `«${x}»`)))}.` : ""}</p>
          <button type="button" class="bv" data-cat-dai>Dallo a un personaggio</button></section>
        ${usi ? parte("Quante volte si usa", `<p class="cosa-nota">${esc(tornano(o, usi))}</p>`) : ""}
        ${da.html()}`;
    },
    tocco(b, p) {
      if ("catNascondi" in b.dataset) cambia(conNoto(E, k, false), `Il gruppo non legge più che cos'è: ${d().n}`);
      else if ("catDai" in b.dataset) apriDai(k, { indietro: qui });
      else return da.tocco(b, p);
      return true;
    },
    comandi: () => !d() ? [] : [
      { id: "togli", nome: "Elimina", tono: "rosso", fai: () => { cambia(senzaVoce(E, k), `Tolto dal catalogo: ${d().n}`); via(); } },
      { id: "modifica", nome: "Modifica", tono: d().noto ? "up" : "" },
      !d().noto && { id: "svela", nome: "Fallo conoscere al gruppo", tono: "up", fai: () => svela(k) },
    ],
    modulo: { ...m, titolo: () => d().n, aiuto: d().noto ? "Il gruppo lo conosce già: legge subito quello che cambi." : "", valori: () => valoriOggetto(S, posto()), dopo: v => scriviOggetto(S, posto(), v), detto: () => "" },
  });
}

/* nello zaino di qualcuno. Se il gruppo non sa che cos'è gli si può dare con il nome di quello che si vede */
function apriDai(k, { indietro }) {
  const d = E[k], pg = D.personaggi(), hanno = righeCatalogo(E, pg).find(r => r.k === k).chi;
  if (!pg.length) return D.avvisa("In questa campagna non c'è ancora un personaggio in gioco.", 4000);
  return apriPagina(ctx, { indietro, finito: v => {
    const p = pg.find(x => x.k === v.chi), nome = v.come.replace(/\s+/g, " ").trim(), era = E, sa = !!d.noto || v.noto, prima = clone(p.S); let com = null;
    const N = conNoto(conAltroNome(E, k, nome), k, sa); if (JSON.stringify(N) !== JSON.stringify(E)) scrivi(N);
    D.modifica(v.chi, St => { Object.assign(St, conMassimo(St, daiA(St, nome, sa ? d : null))); com = differenze(prima, St); });
    indietro(); D.conAnnulla(`Nello zaino di ${p.nome}: ${nome}`, () => { D.modifica(v.chi, St => rimetti(St, com)); if (E !== era) scrivi(era); });
  }, modulo: {
    titolo: `A chi va ${d.n}?`, si: "Mettilo nel suo zaino",
    campi: [
      { id: "chi", tipo: "scelta", etichetta: "Personaggio", opzioni: pg.map(p => [p.k, `${p.nome}${hanno.includes(p.nome) ? " (ce l'ha già)" : ""}`]) },
      { id: "noto", tipo: "si", etichetta: "Sa che cos'è", aiuto: v => v.noto ? "Il gruppo legge la descrizione, e nello zaino conta subito." : "Legge solo il nome che scrivi qui sotto. Quando lo farai conoscere, la descrizione arriva da sola.", se: () => !d.noto },
      { id: "come", tipo: "testo", etichetta: "Che nome legge nello zaino", max: 80, segnaposto: "Es. un corno di bronzo", se: v => !d.noto && !v.noto },
    ],
    valori: () => ({ chi: (pg.find(p => !hanno.includes(p.nome)) || pg[0]).k, noto: !!d.noto, come: d.n }),
    cambia: (v, id) => { if (id === "noto" && v.noto) v.come = d.n; },
    manca: v => v.come.trim() ? "" : "Scrivi il nome che leggerà nello zaino.", dopo: () => S, detto: () => "", anteprima: () => "",
  } });
}
