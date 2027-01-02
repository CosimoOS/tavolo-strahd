/* Gli oggetti della campagna, per il master: a sinistra l'elenco, accanto quello scelto. Sul telefono l'elenco è la pagina e l'oggetto si
   apre in un foglio. Il catalogo, i moduli e la pagina di un oggetto stanno in js/oggettiCampagna.js. */
import { metti } from "../disegno/morph.js";
import { aggiungi, cerca as campoCerca, esc, FR, ico, medaglio, scelta, testa } from "../disegno/pezzi.js";
import { apriAggiungi, apriDai, apriVoce, contaCatalogo, corpoVoce, descrivi, elencoCatalogo, elimina, faiSapere, suAperta, suCatalogo, voceCatalogo } from "../oggettiCampagna.js";
import { chiudiCosa, lasciando } from "../passi.js";
import { dettoChi } from "../regole/catalogo.js";
import { figuraOggetto } from "../regole/qualeFigura.js";
import { aiPunti, parolaPiuLunga } from "../regole/testo.js";
import { alCambioSchermo, suComputer } from "../schermo.js";
import { aggiornaEditor, apriEditor, editorAperto } from "./editorOggetto.js";

const el = document.getElementById("vistaOggetti");
const QUALI = [["tutti", "Tutti"], ["segreti", "Segreti"], ["noti", "Conosciuti"]];
let cerca = "", quali = "tutti", scelto = "", via = "";   // via: l'oggetto che si sta per eliminare, in attesa del secondo tocco

const seSiVede = () => { if (!el.hidden) mostraOggetti(); };
const capo = t => `<li class="capo-e" data-mk="capo:${t}">${t}</li>`;
/* il medaglione è quello dell'inventario: pieno se il gruppo sa che cos'è, spento finché è un segreto, tratteggiato se è ancora da scrivere */
const voce = (att, segno, nome, sotto, su) => `<button type="button" class="riga mossa" ${att}${su ? ` aria-current="true"` : ""}>${segno}<span><b>${esc(nome)}</b><small>${esc(sotto)}</small></span>${FR}</button>`;
function righe() {
  const v = elencoCatalogo(cerca.trim()); if (!v) return null;
  return { mancano: quali === "noti" ? [] : v.mancano, sue: v.righe.filter(r => quali === "tutti" || r.noto === (quali === "noti")) };
}

function foglio(k) {
  const o = k && voceCatalogo(k); if (!o) return "";
  const { d } = o;
  return `<div class="ste-t capo-c">${medaglio(o.figura, "luna", { usi: d.noto ? null : 0 })}<div><h1 style="--lettere:${Math.max(1, parolaPiuLunga(d.n))}">${esc(d.n)}</h1><p class="poco">${esc(aiPunti(o.sotto))}</p></div></div>
    ${corpoVoce(o)}
    <div class="azioni"><button type="button" class="b" data-og="elimina">${via === k ? "Tocca ancora per eliminarlo" : "Elimina"}</button><button type="button" class="b pieno" data-og="modifica">Modifica</button></div>`;
}
/* finché non c'è niente non c'è nemmeno da cercare o da dividere: si legge che cosa ci va, e il tasto per cominciare */
const deserto = () => `<div class="pag deserta">${testa("Oggetti")}<div class="vuota" style="padding-top:clamp(40px,14cqh,120px)"><h2>Ancora nessun oggetto</h2>
    <p class="sotto">Qui stanno gli oggetti della vostra storia: una spada con un nome, una reliquia, una lettera. Scrivi che cosa fanno: il gruppo lo legge solo quando decidi tu.</p>
    <button type="button" class="b pieno" data-og="nuovo">Scrivi il primo</button></div></div>`;
function aVuoto(conta) {
  if (!conta) return "Carico il catalogo…";
  if (cerca.trim()) return `Nessun oggetto con «${esc(cerca.trim())}».`;
  return quali === "noti" ? "Il gruppo non ne conosce ancora nessuno." : quali === "segreti" ? "Il gruppo li conosce tutti." : "Ancora niente nel catalogo.";
}
export function mostraOggetti() {
  if (editorAperto()) return aggiornaEditor();
  const pc = suComputer(), conta = contaCatalogo(), v = righe() || { mancano: [], sue: [] };
  if (conta && !conta.tutti && !conta.mancano) { cerca = scelto = ""; quali = "tutti"; return metti(el, deserto()); }
  if (pc && !v.sue.some(r => r.k === scelto)) scelto = (v.sue[0] || {}).k || "";
  const nuovo = `data-og="nuovo"${conta ? "" : " disabled"}`;
  const elenco = `${v.mancano.length ? capo("Da descrivere") + v.mancano.map(o => `<li data-mk="manca:${esc(o.n)}">${voce(`data-og="descrivi" data-k="${esc(o.n)}"`, medaglio(figuraOggetto(o.n), "luna", { poi: true }), o.n, dettoChi(o.chi))}</li>`).join("") + (v.sue.length ? capo("Nel catalogo") : "") : ""}
    ${v.sue.map(r => `<li data-mk="${esc(r.k)}">${voce(`data-og="vedi" data-k="${esc(r.k)}"`, medaglio(r.figura, "luna", { piatto: true, usi: r.noto ? null : 0 }), r.n, r.detto, pc && r.k === scelto)}</li>`).join("")}
    ${v.sue.length || v.mancano.length ? "" : `<li class="poco">${aVuoto(conta)}</li>`}`;
  metti(el, `<div class="pag"><div class="doppia"><div class="elenco">${testa("Oggetti", pc ? "" : aggiungi(nuovo, "Nuovo"))}${campoCerca("data-og-cerca", cerca, "Cerca un oggetto")}
      ${scelta(k => `data-og="quali" data-k="${k}"`, QUALI, quali)}<ul class="bestie" data-mk="${quali}">${elenco}</ul>
      ${pc ? `<div class="sotto-e"><button type="button" class="b" ${nuovo}>${ico("piu")}Nuovo oggetto</button></div>` : ""}</div>
    ${pc ? `<div class="foglio" data-mk="${esc(scelto) || "nessuno"}"><div>${foglio(scelto)}</div></div>` : ""}</div></div>`);
}

/* sul computer un oggetto si scrive a tutta pagina (js/pagine/editorOggetto.js); finito, si torna all'elenco su quello */
const scrive = cosa => apriEditor(cosa, k => {
  if (k) scelto = k; el.replaceChildren(); mostraOggetti();
  const b = [...el.querySelectorAll(`[data-og="vedi"]`)].find(x => x.dataset.k === scelto) || el.querySelector(`[data-og="nuovo"]`); if (b) b.focus({ preventScroll: true });
});
/** Apre un oggetto del catalogo (la usa anche la ricerca): sul computer accanto all'elenco, sul telefono in un foglio. */
export function apriOggetto(k) {
  if (editorAperto()) return;   // prima si finisce quello che si sta scrivendo: la pagina lo mostra
  scelto = k; via = "";
  if (!suComputer()) return lasciando(() => apriVoce(k));
  const v = righe(); if (v && !v.sue.some(r => r.k === k)) { cerca = ""; quali = "tutti"; }
  mostraOggetti();
  const b = [...el.querySelectorAll(`[data-og="vedi"]`)].find(x => x.dataset.k === k); if (b) b.scrollIntoView({ block: "nearest" });
}
export const nuovoOggetto = (nome = "") => { if (!editorAperto()) lasciando(() => apriAggiungi({ nome, scrivi: suComputer() ? cosa => { chiudiCosa(); scrive(cosa); } : null })); };

suAperta(k => { scelto = k; seSiVede(); });
suCatalogo(seSiVede); alCambioSchermo(seSiVede);
document.addEventListener("schede:cambiate", seSiVede);   // chi ce l'ha: uno zaino è cambiato
el.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b || editorAperto()) return;
  const { og, k } = b.dataset;
  if (og !== "elimina" && via) { via = ""; mostraOggetti(); }
  if (og === "vedi") return apriOggetto(k);
  if (og === "descrivi") return lasciando(() => suComputer() ? scrive({ nome: k }) : descrivi(k));
  if (og === "quali") { quali = k; return mostraOggetti(); }
  if (og === "nuovo") return nuovoOggetto(cerca.trim());
  const o = voceCatalogo(scelto); if (!o) return;
  if (og === "noto") return faiSapere(scelto, !o.d.noto);
  if (og === "elimina") { if (via !== scelto) { via = scelto; return mostraOggetti(); } via = ""; return elimina(scelto); }
  if (og === "dai") return lasciando(() => apriDai(scelto));
  if (og === "modifica" || b.dataset.cosa === "modifica") return lasciando(() => suComputer() ? scrive({ k: scelto }) : apriVoce(scelto, { subito: true }));
  lasciando(() => o.tocco(b));
});
el.addEventListener("input", e => { if (e.target.matches("[data-og-cerca]")) { cerca = e.target.value; mostraOggetti(); } });
/* le frecce passano da un oggetto all'altro */
el.addEventListener("keydown", e => {
  const verso = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!verso || e.metaKey || e.ctrlKey || e.altKey || !suComputer() || !e.target.closest(".elenco")) return;
  const v = (righe() || { sue: [] }).sue, i = v.findIndex(r => r.k === scelto), r = v[Math.min(v.length - 1, Math.max(0, i + verso))]; if (!r) return;
  e.preventDefault(); apriOggetto(r.k);
  const n = [...el.querySelectorAll(`[data-og="vedi"]`)].find(x => x.dataset.k === r.k); if (n && !e.target.matches("input")) n.focus({ preventScroll: true });
});
