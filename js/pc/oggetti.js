/* Gli oggetti della campagna sul computer: una sezione del master (sul telefono la stessa cosa è una finestra, dalla pagina Campagna:
   js/oggettiCampagna.js, dove stanno il catalogo e le pagine di un oggetto).
     al centro    le cose che qualcuno ha nello zaino e nessuno ha descritto, poi la tabella: che cos'è, chi ce l'ha, se il gruppo lo conosce
     a destra     la pagina dell'oggetto scelto, che si apre di fianco senza coprire l'elenco (js/passi.js)
   L'aspetto: css/pc-tavolo.css. */
import { icona } from "../icone.js";
import { apriAggiungi, apriVoce, contaCatalogo, descrivi, elencoCatalogo, suAperta, suCatalogo } from "../oggettiCampagna.js";
import { chiudiPannello, lasciando } from "../passi.js";
import { dettoCatalogo } from "../regole/catalogo.js";
import { elencoNomi } from "../regole/gruppo.js";
import { aiPunti } from "../regole/testo.js";
import { alCambioSchermo, conMouse, suComputer } from "../schermo.js";
import { $, attr, esc, pezzo, testaMaster, titolo, vuoto } from "./disegno.js";

const QUALI = [["tutti", "Tutti"], ["segreti", "Li conosci solo tu"], ["noti", "Li conosce il gruppo"]];
let cerca = "", quali = "tutti";
let scelto = "";   // la riga accesa: la chiave dell'oggetto aperto di fianco, o «nuovo:nome» mentre se ne descrive uno

const GUSCIO = `<div class="pag pag-oggetti"><div id="ogTesta"></div>
  <div class="pag-corpo"><div class="pag-centro" data-scorre="oggetti"><div class="pag-largo">
      <div class="og-cerca" id="ogCerca"><label class="campo-cerca">${icona("cerca")}<input type="search" id="ogParola" placeholder="Cerca per nome" aria-label="Cerca tra gli oggetti della campagna" autocomplete="off" spellcheck="false"></label><div class="seg" id="ogQuali" role="group" aria-label="Quali oggetti"></div></div>
      <div id="ogManca"></div><div id="ogElenco"></div></div></div>
    <aside class="pag-des" id="ogDes" aria-label="L'oggetto scelto">${titolo("Nessun oggetto aperto")}
      ${vuoto("Cliccane uno per leggerlo, correggerlo, darlo a qualcuno o farlo conoscere al gruppo.")}
      <p class="pc-nota">Finché è segreto, chi ce l'ha nello zaino ne legge solo il nome.</p></aside></div></div>`;

/* ---------- la pagina ---------- */
const visibile = () => { const el = $("vistaOggetti"); return !!el && !el.hidden && suComputer(); };
/** Si apre dalla barra in alto. */
export function mostraOggetti() { disegna(); }
function disegna() {
  if (!visibile()) return;
  const suRiga = document.activeElement && document.activeElement.closest("#vistaOggetti tr[data-og], #vistaOggetti tr[data-og-manca]"), era = suRiga && chiave(suRiga);
  riempi();
  if (era && !suRiga.isConnected) fuocoSu(era);   // la tabella è nuova, ma chi si muoveva con le frecce resta dov'era
}
function riempi() {
  if (!$("ogTesta")) { $("vistaOggetti").innerHTML = GUSCIO; $("ogParola").value = cerca; }
  const conta = contaCatalogo(), v = elencoCatalogo(cerca.trim());
  const testa = { titolo: "Oggetti", sotto: conta ? dettoCatalogo(conta) : "Carico il catalogo…", comandi: conta ? `<button class="btn up" type="button" data-og-piu>Aggiungi un oggetto</button>` : "" };
  pezzo("ogTesta", () => testaMaster(testa), JSON.stringify(testa));
  const niente = !!conta && !conta.tutti && !conta.mancano;
  $("ogCerca").hidden = !conta || !conta.tutti; $("ogDes").hidden = !conta || niente;
  if (!v) { pezzo("ogManca", ""); pezzo("ogElenco", vuoto("Un momento: arrivano dal database.")); return; }
  const noti = v.righe.filter(r => r.noto).length, quante = { tutti: v.righe.length, segreti: v.righe.length - noti, noti };
  pezzo("ogQuali", QUALI.map(([k, n]) => `<button type="button" data-og-quali="${k}" aria-pressed="${k === quali}">${n}<small>${quante[k]}</small></button>`).join(""));
  pezzo("ogManca", v.mancano.length && quali !== "noti" ? `${titolo("Da descrivere", "qualcuno li ha nello zaino, e nessuno sa ancora che cosa sono")}${tabella(v.mancano.map(rigaManca).join(""))}` : "");
  const righe = v.righe.filter(r => quali === "tutti" || r.noto === (quali === "noti"));
  pezzo("ogElenco", niente ? htmlVuoto() : `${v.mancano.length ? titolo("Nel catalogo") : ""}${righe.length ? tabella(righe.map(riga).join(""), true) : !conta.tutti ? vuoto(PRIMO) : htmlNiente()}`);
}
const PRIMO = "Ancora niente. Descrivi una delle cose qui sopra, oppure con «Aggiungi un oggetto» scrivine uno da zero, parti da uno dell'app o leggili tutti da un file.";
const htmlVuoto = () => `<div class="pag-vuota"><h2>Qui stanno gli oggetti della vostra storia</h2><p>Una spada con un nome, una reliquia, una lettera. Scrivi che cosa fanno: il gruppo lo legge solo quando decidi tu.</p>
  <p>Puoi partire da un oggetto che l'app conosce già e cambiargli il nome, scriverne uno da zero o leggerli tutti da un file.</p></div>`;
const htmlNiente = () => cerca.trim() ? `<p class="pc-vuoto">Nessun oggetto con «${esc(cerca.trim())}»${quali === "tutti" ? "" : " in questa parte"}. <button type="button" class="btn link" data-og-piu>Aggiungilo</button></p>`
  : vuoto(quali === "noti" ? "Il gruppo non ne conosce ancora nessuno. Si decide dalla pagina di un oggetto, con «Fallo conoscere al gruppo»." : "Il gruppo li conosce tutti.");

/* ---------- le tabelle: le stesse colonne nelle due, così i nomi e chi ce l'ha restano in fila ---------- */
const tabella = (righe, testa = false) => `<table class="tb og-tab"><colgroup><col class="og-c1"><col><col class="og-c3"><col class="og-c4"></colgroup>${testa ? `<thead><tr><th scope="col">Nome</th><th scope="col">Che cos'è</th><th scope="col">Chi ce l'ha</th><th scope="col">Il gruppo</th></tr></thead>` : ""}<tbody>${righe}</tbody></table>`;
const chi = v => v.length ? esc(elencoNomi(v)) : `<span class="tb-poco">nessuno</span>`;
const cella = (dove, k, nome) => `<tr ${dove}="${attr(k)}"${(dove === "data-og" ? k : `nuovo:${k}`) === scelto ? " data-aperta" : ""}><th scope="row"><button type="button" class="tb-nome">${esc(nome)}</button></th>`;
const riga = r => `${cella("data-og", r.k, r.n)}<td class="tb-testo">${esc(aiPunti(r.sotto))}</td><td>${chi(r.chi)}</td><td class="${r.noto ? "og-noto" : "tb-poco"}">${r.noto ? "lo conosce" : "segreto"}</td></tr>`;
const rigaManca = o => `${cella("data-og-manca", o.n, o.n)}<td></td><td>${chi(o.chi)}</td><td><span class="og-descrivi">Descrivi</span></td></tr>`;

/* ---------- aprire ---------- */
const accendi = k => { scelto = k; disegna(); };
/** Apre la pagina di un oggetto del catalogo (la usa anche la ricerca). */
export function apriOggetto(k) { lasciando(() => { accendi(k); apriVoce(k, { indietro: null }); }); }
export function nuovoOggetto(nome = "") { lasciando(() => { accendi(""); apriAggiungi({ nome }); }); }
const descriviOggetto = n => lasciando(() => { accendi(`nuovo:${n}`); descrivi(n); });

suAperta(k => { if (visibile()) accendi(k); });
suCatalogo(disegna); alCambioSchermo(disegna);
document.addEventListener("schede:cambiate", disegna);   // chi ce l'ha: uno zaino è cambiato
/* chiusa la pagina il fuoco torna sulla riga da cui si era partiti */
document.addEventListener("pannello:chiuso", () => {
  if (!visibile() || !scelto) return;
  const era = scelto; accendi("");
  requestAnimationFrame(() => { if (!scelto && (!document.activeElement || document.activeElement === document.body)) fuocoSu(era); });
});
const righe = () => [...$("vistaOggetti").querySelectorAll("tr[data-og], tr[data-og-manca]")];
const chiave = r => "og" in r.dataset ? r.dataset.og : `nuovo:${r.dataset.ogManca}`;
const fuocoSu = k => { const r = righe().find(x => chiave(x) === k); if (r) r.querySelector(".tb-nome").focus({ preventScroll: true }); return r; };
const apriRiga = r => "og" in r.dataset ? apriOggetto(r.dataset.og) : descriviOggetto(r.dataset.ogManca);

$("vistaOggetti").addEventListener("click", e => {
  const b = e.target.closest("[data-og-piu]"); if (b) return nuovoOggetto(cerca.trim());
  const q = e.target.closest("[data-og-quali]"); if (q) { quali = q.dataset.ogQuali; return disegna(); }
  const r = e.target.closest("tr[data-og], tr[data-og-manca]"); if (!r) return;
  if (chiave(r) === scelto && document.body.classList.contains("pannello-aperto")) return lasciando(chiudiPannello);   // un secondo clic la richiude
  apriRiga(r);
});
$("vistaOggetti").addEventListener("input", e => { if (e.target.id === "ogParola") { cerca = e.target.value; disegna(); } });
/* le frecce passano da una riga all'altra; se una pagina è aperta, mostra quella su cui si arriva */
$("vistaOggetti").addEventListener("keydown", e => {
  const verso = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!verso || e.metaKey || e.ctrlKey || e.altKey) return;
  const v = righe(), da = e.target.closest("tr"), i = da ? v.indexOf(da) + verso : e.target.id === "ogParola" && verso > 0 ? 0 : -1, r = v[i]; if (!r) return;
  const k = chiave(r); e.preventDefault(); if (scelto && conMouse()) apriRiga(r);
  const n = fuocoSu(k); if (n) n.scrollIntoView({ block: "nearest" });
});
