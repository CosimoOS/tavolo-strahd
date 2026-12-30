/* Gli oggetti della campagna, per il master: a sinistra l'elenco, accanto quello scelto. Sul telefono l'elenco è la pagina e l'oggetto si
   apre in un foglio. Il catalogo, i moduli e la pagina di un oggetto stanno in js/oggettiCampagna.js. */
import { metti } from "../disegno/morph.js";
import { aggiungi, cerca as campoCerca, esc, FR, ico, interr, lista, riga, scelta, testa } from "../disegno/pezzi.js";
import { apriAggiungi, apriDai, apriVoce, contaCatalogo, descrivi, elencoCatalogo, elimina, faiSapere, suAperta, suCatalogo, voceCatalogo } from "../oggettiCampagna.js";
import { lasciando } from "../passi.js";
import { elencoNomi } from "../regole/gruppo.js";
import { aiPunti } from "../regole/testo.js";
import { alCambioSchermo, suComputer } from "../schermo.js";

const el = document.getElementById("vistaOggetti");
const QUALI = [["tutti", "Tutti"], ["segreti", "Segreti"], ["noti", "Conosciuti"]];
let cerca = "", quali = "tutti", scelto = "", via = "";   // via: l'oggetto che si sta per eliminare, in attesa del secondo tocco

const seSiVede = () => { if (!el.hidden) mostraOggetti(); };
const capo = t => `<li class="capo-e" data-mk="capo:${t}">${t}</li>`;
const chiCe = v => v.length ? elencoNomi(v) : "";
const voce = (att, nome, dopo, su) => `<button type="button" class="voce" ${att}${su ? ` aria-current="true"` : ""}><span>${esc(nome)}</span><span class="dopo">${dopo ? `<span>${esc(dopo)}</span>` : ""}${FR}</span></button>`;
function righe() {
  const v = elencoCatalogo(cerca.trim()); if (!v) return null;
  return { mancano: quali === "noti" ? [] : v.mancano, sue: v.righe.filter(r => quali === "tutti" || r.noto === (quali === "noti")) };
}
const regola = (n, t, dopo) => `<div class="regola"><div><h3>${n}</h3><p>${t}</p></div>${dopo}</div>`;
const testi = t => String(t || "").split(/\n+/).filter(x => x.trim()).map(x => `<p>${esc(aiPunti(x))}</p>`).join("");

function foglio(k) {
  const o = k && voceCatalogo(k); if (!o) return "";
  const { d } = o;
  return `<h1>${esc(d.n)}</h1>${o.sotto ? `<p class="sotto">${esc(aiPunti(o.sotto))}</p>` : ""}
    <div class="leggi">${testi(d.t) || `<p class="poco">Ancora nessuna descrizione: scrivila con «Modifica».</p>`}</div>
    <div class="regole">${regola("Il gruppo lo conosce", d.noto ? "Chi ce l'ha legge questa pagina." : "Per ora se ne legge solo il nome.", interr(`data-og="noto"`, d.noto, "Il gruppo lo conosce"))}
      ${regola("Ce l'ha", o.chi.length ? esc(chiCe(o.chi)) : "Nessuno.", `<button type="button" class="b piccolo" data-og="dai">Dallo a qualcuno</button>`)}
      ${(d.di || []).length ? regola("Si riconosce anche come", esc(elencoNomi(d.di.map(x => `«${x}»`))), "") : ""}
      ${o.torna ? regola("Quante volte si usa", esc(o.torna), "") : ""}</div>
    ${d.nota ? `<section><h2>Lo sai solo tu</h2><div class="leggi">${testi(d.nota)}</div></section>` : ""}
    <section><header class="capo"><h2>Che cosa dà a chi lo porta</h2>${aggiungi("data-o-piu")}</header>
      ${o.righe.length ? lista(o.righe.map(([apre, n, s]) => riga({ apre, n: esc(n), s: esc(s) }))) : `<p class="poco">Niente che cambi i numeri della scheda.</p>`}</section>
    <div class="azioni"><button type="button" class="b" data-og="elimina">${via === k ? "Tocca ancora per eliminarlo" : "Elimina"}</button><button type="button" class="b pieno" data-og="modifica">Modifica</button></div>`;
}
const PRIMO = "Qui stanno gli oggetti della vostra storia: una spada con un nome, una reliquia, una lettera. Scrivi che cosa fanno: il gruppo lo legge solo quando decidi tu.";
function aVuoto(conta) {
  if (!conta) return "Carico il catalogo…";
  if (!conta.tutti && !conta.mancano) return PRIMO;
  if (cerca.trim()) return `Nessun oggetto con «${esc(cerca.trim())}».`;
  return quali === "noti" ? "Il gruppo non ne conosce ancora nessuno." : quali === "segreti" ? "Il gruppo li conosce tutti." : "Ancora niente nel catalogo.";
}
export function mostraOggetti() {
  const pc = suComputer(), conta = contaCatalogo(), v = righe() || { mancano: [], sue: [] };
  if (pc && !v.sue.some(r => r.k === scelto)) scelto = (v.sue[0] || {}).k || "";
  const nuovo = `data-og="nuovo"${conta ? "" : " disabled"}`;
  const elenco = `${v.mancano.length ? capo("Da descrivere") + v.mancano.map(o => `<li data-mk="manca:${esc(o.n)}">${voce(`data-og="descrivi" data-k="${esc(o.n)}"`, o.n, chiCe(o.chi))}</li>`).join("") + (v.sue.length ? capo("Nel catalogo") : "") : ""}
    ${v.sue.map(r => `<li data-mk="${esc(r.k)}">${voce(`data-og="vedi" data-k="${esc(r.k)}"`, r.n, chiCe(r.chi), pc && r.k === scelto)}</li>`).join("")}
    ${v.sue.length || v.mancano.length ? "" : `<li class="poco">${aVuoto(conta)}</li>`}`;
  metti(el, `<div class="pag"><div class="doppia"><div class="elenco">${testa("Oggetti", pc ? "" : aggiungi(nuovo, "Nuovo"))}${campoCerca("data-og-cerca", cerca, "Cerca un oggetto")}
      ${scelta(k => `data-og="quali" data-k="${k}"`, QUALI, quali)}<ul data-mk="${quali}">${elenco}</ul>
      ${pc ? `<div class="sotto-e"><button type="button" class="b" ${nuovo}>${ico("piu")}Nuovo oggetto</button></div>` : ""}</div>
    ${pc ? `<div class="foglio" data-mk="${esc(scelto) || "nessuno"}"><div>${foglio(scelto)}</div></div>` : ""}</div></div>`);
}

/** Apre un oggetto del catalogo (la usa anche la ricerca): sul computer accanto all'elenco, sul telefono in un foglio. */
export function apriOggetto(k) {
  scelto = k; via = "";
  if (!suComputer()) return lasciando(() => apriVoce(k));
  const v = righe(); if (v && !v.sue.some(r => r.k === k)) { cerca = ""; quali = "tutti"; }
  mostraOggetti();
  const b = [...el.querySelectorAll(`[data-og="vedi"]`)].find(x => x.dataset.k === k); if (b) b.scrollIntoView({ block: "nearest" });
}
export const nuovoOggetto = (nome = "") => lasciando(() => apriAggiungi({ nome }));

suAperta(k => { scelto = k; seSiVede(); });
suCatalogo(seSiVede); alCambioSchermo(seSiVede);
document.addEventListener("schede:cambiate", seSiVede);   // chi ce l'ha: uno zaino è cambiato
el.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const { og, k } = b.dataset;
  if (og !== "elimina" && via) { via = ""; mostraOggetti(); }
  if (og === "vedi") return apriOggetto(k);
  if (og === "descrivi") return lasciando(() => descrivi(k));
  if (og === "quali") { quali = k; return mostraOggetti(); }
  if (og === "nuovo") return nuovoOggetto(cerca.trim());
  const o = voceCatalogo(scelto); if (!o) return;
  if (og === "noto") return faiSapere(scelto, !o.d.noto);
  if (og === "elimina") { if (via !== scelto) { via = scelto; return mostraOggetti(); } via = ""; return elimina(scelto); }
  if (og === "dai") return lasciando(() => apriDai(scelto));
  if (og === "modifica" || b.dataset.cosa === "modifica") return lasciando(() => apriVoce(scelto, { subito: true }));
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
