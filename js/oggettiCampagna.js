/* Gli oggetti della campagna, per il master. Li scrive lui (o parte da uno dell'app, o li legge da un file) e decide quando il gruppo sa
   che cosa sono: fino ad allora chi li ha nello zaino ne legge solo il nome. Li dà a un personaggio, anche con un altro nome («un corno
   di bronzo»). In cima ci sono le cose che qualcuno ha e che nessuno ha ancora descritto.
   I conti stanno in regole/catalogo.js. Le pagine sono quelle degli oggetti della scheda (js/cose/): qui la scheda è finta.

   dm/oggetti → { elenco }        tutto, con le note: lo leggono solo i master
   campagna/oggetti → { elenco }  solo quello che il gruppo conosce: lo leggono tutti (js/campagna.js) */
import { impostaOggetti } from "./campagna.js";
import { icona } from "./icone.js";
import { chiudiCosa } from "./passi.js";
import { apriOggettoNuovo, cheDa, moduloNuovo, moduloOggetto, tornano } from "./cose/oggetto.js";
import { apriPagina, esc, isola, rinfresca, testa, testaCon } from "./cose/pagina.js";
import { aggiungi, interr, lista, riga } from "./disegno/pezzi.js";
import { apriOggetti } from "./sceltaOggetti.js";
import { differenze, rimetti } from "./regole/annulla.js";
import { chiave } from "./regole/armature.js";
import { clone } from "./regole/base.js";
import { conNomiDiPrima, conNoto, consegna, daDescrivere, daScheda, importaOggetti, perIlGruppo, righeCatalogo, schedaFinta, segreto, senzaVoce } from "./regole/catalogo.js";
import { aiPunti } from "./regole/testo.js";
import { elencoNomi } from "./regole/gruppo.js";
import { cercaOggetti, sottoOggetto } from "./regole/oggetti.js";
import { scriviOggetto, valoriOggetto } from "./regole/oggettoMio.js";

const TUTTI = "dm/oggetti", NOTI = "campagna/oggetti", FRECCIA = icona("destra", "freccia");
/* D: ciò che dà l'app. E: il catalogo, null finché non è arrivato (e allora non si scrive niente). S: la scheda finta che ne viene */
let D = null, E = null, S = schedaFinta({}), smetti = null;
const ascoltatori = new Set();
export const suCatalogo = f => { ascoltatori.add(f); return () => ascoltatori.delete(f); };

function arrivato(elenco) { E = elenco; S = schedaFinta(E); ascoltatori.forEach(f => f()); rinfresca(); }
/** Quando entra un master. D: { archivio, avvisa(testo, ms), conAnnulla(testo, fai), personaggi(): [{ k, nome, S }], riepilogo(k), modifica(k, fn) } */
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
  catalogo: true, C: { name: "Oggetti della campagna", stemma: "dm" }, X: null, get S() { return S; },
  salva(N) { scrivi(salvata(N)); }, conAnnulla(N, detto) { cambia(salvata(N), detto); },
  ricorda() {}, daParte() {}, avvisa: (t, ms) => D.avvisa(t, ms),
};

/* ---------- per il resto dell'app ---------- */
/** Quanti sono, per la pagina Campagna: { tutti, noti, mancano }; null finché non è arrivato. */
export const contaCatalogo = () => E && { tutti: Object.keys(E).length, noti: Object.keys(perIlGruppo(E)).length, mancano: daDescrivere(E, D.personaggi()).length };
/** Un oggetto di una scheda che il gruppo non conosce ma il master sì: { k, d }, o null. */
export const segretoDi = t => E ? segreto(E, t) : null;
/** Da adesso il gruppo sa che cos'è. */
export const svela = k => cambia(conNoto(E, k, true), `Adesso il gruppo sa che cos'è: ${E[k].n}`);

/* ---------- per la pagina Oggetti (js/pagine/oggetti.js): l'elenco sta lì ---------- */
/** Le righe da mostrare e le cose che qualcuno ha e nessuno ha descritto; null finché il catalogo non è arrivato. */
export const elencoCatalogo = parola => E && { righe: righeCatalogo(E, D.personaggi(), parola), mancano: cercaOggetti(parola, daDescrivere(E, D.personaggi())) };
/** Quale oggetto è aperto lo decide la pagina, ma cambia anche da qui: un nome corretto, un oggetto appena scritto. */
let aperta = () => {};
export const suAperta = f => { aperta = f; };
/** Un oggetto del catalogo: { d, figura, chi: i nomi, righe: che cosa dà, tocco(b) }. indietro: dove si torna da ciò che si apre da lì. */
export function voceCatalogo(k, indietro = null) {
  const d = E && E[k]; if (!d) return null;
  const da = cheDa(ctx, () => S.inv.findIndex(t => chiave(t) === k), indietro), { figura, chi } = righeCatalogo(E, D.personaggi()).find(r => r.k === k);
  return { d, figura, sotto: sottoOggetto(d), chi, righe: da.righe(), torna: d.usi && d.usi.max ? tornano(d, d.usi.max) : "", tocco: (b, p = { disegna() {} }) => da.tocco(b, p) };
}
const regola = (n, t, dopo) => `<div class="regola"><div><h3>${n}</h3><p>${t}</p></div>${dopo}</div>`;
const testi = t => String(t || "").split(/\n+/).filter(x => x.trim()).map(x => `<p>${esc(aiPunti(x))}</p>`).join("");
/** Quello che si legge di un oggetto sotto il suo nome, uguale accanto all'elenco e nel foglio del telefono. o: la sua voceCatalogo. */
export const corpoVoce = ({ d, chi, righe, torna }) => `<div class="leggi">${testi(d.t) || `<p class="poco">Ancora nessuna descrizione: scrivila con «Modifica».</p>`}</div>
    <div class="regole">${regola("Il gruppo lo conosce", d.noto ? "Chi ce l'ha legge questa pagina." : "Per ora se ne legge solo il nome.", interr(`data-og="noto"`, d.noto, "Il gruppo lo conosce"))}
      ${regola("Ce l'ha", chi.length ? esc(elencoNomi(chi)) : "Nessuno.", `<button type="button" class="b piccolo" data-og="dai">Dallo a qualcuno</button>`)}
      ${(d.di || []).length ? regola("Si riconosce anche come", esc(elencoNomi(d.di.map(x => `«${x}»`))), "") : ""}
      ${torna ? regola("Quante volte si usa", esc(torna), "") : ""}</div>
    ${d.nota ? `<section><h2>Lo sai solo tu</h2><div class="leggi">${testi(d.nota)}</div></section>` : ""}
    <section><header class="capo"><h2>Che cosa dà a chi lo porta</h2>${aggiungi("data-o-piu")}</header>
      ${righe.length ? lista(righe.map(([apre, n, s]) => riga({ apre, n: esc(n), s: esc(s) }))) : `<p class="poco">Niente che cambi i numeri della scheda.</p>`}</section>`;
export const faiSapere = (k, sa) => sa ? svela(k) : cambia(conNoto(E, k, false), `Il gruppo non legge più che cos'è: ${E[k].n}`);
export const elimina = k => cambia(senzaVoce(E, k), `Tolto dal catalogo: ${E[k].n}`);
/** Il modulo per descrivere una cosa che qualcuno ha già nello zaino. poi: dove si va quando è scritta; se no alla sua pagina nel catalogo. */
export const descrivi = (nome, { indietro = null, poi = null } = {}) => apriOggettoNuovo(ctx, { nome, indietro, finito: v => { if (poi) return poi(); apriVoce(chiave(v.nome), { indietro: null }); aperta(chiave(v.nome)); } });

/* da dove si parte per un oggetto nuovo. scrivi: dove si scrive, se non è questo foglio (sul computer, js/pagine/editorOggetto.js) */
export function apriAggiungi({ indietro = null, nome = "", scrivi = null } = {}) {
  const qui = () => apriAggiungi({ indietro, nome, scrivi }), finito = v => { apriVoce(chiave(v.nome), { indietro }); aperta(chiave(v.nome)); };
  const riga = (dati, titolo, sotto) => `<button type="button" class="riga riga-scelta" ${dati}><span class="riga-t"><b>${titolo}</b><small>${sotto}</small></span>${FRECCIA}</button>`;
  apriPagina(ctx, {
    indietro,
    vedi: () => `<h2 class="domanda">Un oggetto della campagna</h2><div class="cosa-menu">
      ${riga(`data-cat-da="mano"`, "Scrivilo da zero", "Il nome, com'è fatto, che cosa fa")}
      ${riga(`data-cat-da="app"`, "Parti da uno dell'app", "Ne ha già i numeri: cambi il nome, la storia e quello che vuoi")}
      <label class="riga riga-scelta"><span class="riga-t"><b>Leggili da un file</b><small>Quelli già nel catalogo si aggiornano, gli altri si aggiungono</small></span>${icona("file", "freccia")}<input type="file" accept=".json,application/json" hidden></label></div>`,
    tocco(b) {
      const nuovo = scrivi || (x => apriOggettoNuovo(ctx, { ...x, indietro: qui, finito }));
      if (b.dataset.catDa === "mano") nuovo({ nome });
      else if (b.dataset.catDa === "app") apriOggetti(ctx, { cerca: nome, indietro: qui, questo: "Parti da questo", scegli: o => nuovo({ nome: o.n, da: o }) });
      else return false;
      return true;
    },
    cambio(el) { if (el.type === "file" && el.files[0]) importa(el.files[0], indietro || chiudiCosa); },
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
/* il modulo per correggere una voce che c'è già */
function moduloVoce(k) {
  const posto = () => S.inv.findIndex(t => chiave(t) === k);
  return { ...moduloOggetto(ctx, k), valori: () => valoriOggetto(S, posto()), dopo: v => scriviOggetto(S, posto(), v) };
}
export function apriVoce(k, { indietro = null, subito = false } = {}) {
  const via = indietro || chiudiCosa, d = () => E[k], qui = () => apriVoce(k, { indietro });
  if (!d()) return via();
  return apriPagina(ctx, {
    indietro, subito, finito: v => { if (!v) return via(); aperta(chiave(v.nome)); if (subito) via(); else apriVoce(chiave(v.nome), { indietro }); },
    vedi() {
      const o = voceCatalogo(k); if (!o) return `${testa("Non c'è più")}<p class="cosa-nota">Questo oggetto non è più nel catalogo.</p>`;
      return `${testaCon(ctx, o.figura, o.d.n, { sotto: o.sotto, usi: o.d.noto ? null : 0 })}${isola(ctx, corpoVoce(o))}`;
    },
    tocco(b, p) {
      const { og } = b.dataset;
      if (og === "noto") { faiSapere(k, !d().noto); p.disegna(); }
      else if (og === "dai") apriDai(k, { indietro: qui });
      else return voceCatalogo(k, qui).tocco(b, p);
      return true;
    },
    comandi: () => !d() ? [] : [
      { id: "togli", nome: "Elimina", tono: "rosso", fai: () => { cambia(senzaVoce(E, k), `Tolto dal catalogo: ${d().n}`); via(); } },
      { id: "modifica", nome: "Modifica", tono: "up" },
    ],
    modulo: { ...moduloVoce(k), titolo: () => d().n, aiuto: d().noto ? "Il gruppo lo conosce già: legge subito quello che cambi." : "", detto: () => "" },
  });
}

/* N: il catalogo com'è adesso, o con un oggetto appena scritto. «Annulla» riporta tutti e due: il catalogo e l'inventario */
function dai(N, k, { chi, come, noto = false }) {
  const p = D.personaggi().find(x => x.k === chi), era = E, prima = clone(p.S), { elenco, nome } = consegna(N, k, prima, come, noto); let com = null;
  if (JSON.stringify(elenco) !== JSON.stringify(E)) scrivi(elenco);
  D.modifica(chi, St => { Object.assign(St, consegna(N, k, St, come, noto).S); com = differenze(prima, St); });
  D.conAnnulla(`Nell'inventario di ${p.nome}: ${nome}`, () => { D.modifica(chi, St => rimetti(St, com)); if (E !== era) scrivi(era); });
}
/** L'oggetto che si scrive sul computer, in una pagina sua (js/pagine/editorOggetto.js). k: quello da correggere; se no nome e da, come per
    uno nuovo. elenco(v): il catalogo come sarebbe salvando; salva(v, a): lo scrive, e con a { chi, come } lo mette anche in un inventario. Risponde con la sua chiave. */
export function schedaEditor({ k = null, nome = "", da = null }) {
  const mio = D, m = k ? moduloVoce(k) : moduloNuovo(ctx, { nome, da }), elenco = v => conNoto(salvata(m.dopo(v)), chiave(v.nome), v.noto);
  return { ...m, nuovo: !k, elenco, vivo: () => !!E && D === mio && (!k || !!E[k]), valori: () => ({ ...m.valori(), noto: !!(k && E[k].noto) }),
    riepilogo: D.riepilogo, personaggi: () => { const suo = k && righeCatalogo(E, D.personaggi()).find(r => r.k === k); return D.personaggi().map(p => ({ ...p, ha: !!suo && suo.chi.includes(p.nome) })); },
    salva(v, a = null) { const N = elenco(v), K = chiave(v.nome); if (a) dai(N, K, a); else cambia(N, `${k ? "Salvato" : "Nel catalogo"}: ${N[K].n}`); return K; } };
}

/* nello zaino di qualcuno. Se il gruppo non sa che cos'è gli si può dare con il nome di quello che si vede */
export function apriDai(k, { indietro = null } = {}) {
  const d = E[k], pg = D.personaggi(), hanno = righeCatalogo(E, pg).find(r => r.k === k).chi;
  if (!pg.length) return D.avvisa("In questa campagna non c'è ancora un personaggio in gioco.", 4000);
  return apriPagina(ctx, { indietro, finito: v => {
    dai(E, k, v); (indietro || chiudiCosa)();
  }, modulo: {
    titolo: `A chi va ${d.n}?`, si: "Mettilo nel suo inventario",
    campi: [
      { id: "chi", tipo: "scelta", etichetta: "Personaggio", opzioni: pg.map(p => [p.k, `${p.nome}${hanno.includes(p.nome) ? " (ce l'ha già)" : ""}`]) },
      { id: "noto", tipo: "si", etichetta: "Sa che cos'è", aiuto: v => v.noto ? "Il gruppo legge la descrizione, e sulla scheda conta subito." : "Legge solo il nome che scrivi qui sotto. Quando lo farai conoscere, la descrizione arriva da sola.", se: () => !d.noto },
      { id: "come", tipo: "testo", etichetta: "Che nome legge nell'inventario", max: 80, segnaposto: "Es. un corno di bronzo", se: v => !d.noto && !v.noto },
    ],
    valori: () => ({ chi: (pg.find(p => !hanno.includes(p.nome)) || pg[0]).k, noto: !!d.noto, come: d.n }),
    cambia: (v, id) => { if (id === "noto" && v.noto) v.come = d.n; },
    manca: v => v.come.trim() ? "" : "Scrivi il nome che leggerà nell'inventario.", dopo: () => S, detto: () => "", anteprima: () => "",
  } });
}
