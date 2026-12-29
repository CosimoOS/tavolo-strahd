/* La versione per computer: ciò che il foglio di stile (css/computer.css) da solo non può fare.
   - l'ordine dei blocchi nella pagina «Azioni»: con il mouse gli attacchi vengono prima delle risorse;
   - i tasti rapidi: quali sono lo dice js/regole/tastiera.js, qui si ascolta la tastiera e si preme il comando giusto;
   - in fondo alla barra di sinistra la ricerca (js/ricerca.js) e l'elenco dei tasti. */
import { alCambioSchermo, suComputer } from "./schermo.js";
import { elencoTasti, tasto } from "./regole/tastiera.js";
import { apriRicerca } from "./ricerca.js";
import { finestra } from "./passi.js";
import { chiSeiAperto } from "./chiSei.js";
import { icona } from "./icone.js";

const $ = id => document.getElementById(id);
const siVede = el => !!el && !el.disabled && el.getClientRects().length > 0;
const premi = el => { if (siVede(el)) el.click(); };

/* sul telefono «Scheda» mostra prima ciò che cambia durante la partita; sul computer i vitali sono già accanto,
   e la pagina «Azioni» comincia da ciò che si usa di più */
const ORDINE = { telefono: ["testa", "effetti", "risorse", "attacchi", "riposi"], computer: ["testa", "attacchi", "risorse", "effetti", "riposi"] };
function ordinaBlocchi() {
  const casa = $("pzAzioni"); if (!casa) return;
  /* si spostano gli elementi veri, non solo la loro posizione: con il tasto Tab si va nell'ordine che si vede */
  ORDINE[suComputer() ? "computer" : "telefono"].forEach(k => { const b = casa.querySelector(`:scope > [data-blocco="${k}"]`); if (b) casa.appendChild(b); });
}

/* ---------- i tasti ---------- */
const MAC = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
const voci = () => [...document.querySelectorAll("#barra .tab")].filter(b => !b.hidden);
const nomeVoce = b => ([...b.querySelectorAll(".tab-nm > span")].find(siVede) || b.querySelector(".tab-nm") || b).textContent.trim();
const scrive = el => !!el && (el.isContentEditable || el.matches("textarea, select, input:not([type=checkbox], [type=radio], [type=file], [type=button])"));
const passiAperti = () => document.body.classList.contains("passi-aperta");
const cePopup = () => passiAperti() || chiSeiAperto() || !!document.querySelector("dialog[open]") || [...document.querySelectorAll(".veil")].some(v => !v.hidden);
const dove = () => ({ scrive: scrive(document.activeElement), finestra: cePopup(), sezioni: voci().length, scheda: siVede($("bDmg")),
  turni: siVede(document.querySelector("#vistaScontro .sc-comandi [data-az=indietro]")) || siVede(document.querySelector("#vistaScontro .sc-comandi [data-az=fine]")), annullabile: siVede($("undoHp")) });
const FAI = {
  sezione: ({ n }) => voci()[n - 1].click(),
  danno: () => premi($("bDmg")), cura: () => premi($("bHeal")), temp: () => premi($("bTemp")), annulla: () => premi($("undoHp")),
  avanti: () => premi(document.querySelector("#vistaScontro .sc-comandi .btn.up")), indietro: () => premi(document.querySelector("#vistaScontro .sc-comandi [data-az=indietro]")),
  cerca: apriRicerca, aiuto: apriTasti,
  /* le finestre a passi non rispondono da sole a Esc: è come premere la loro × (che, se c'è qualcosa da salvare, chiede). Le altre ci pensano da sé */
  chiudi: () => { if (passiAperti()) premi(document.querySelector("#passi .passi-x")); },
};
document.addEventListener("keydown", e => {
  if (!suComputer() || e.defaultPrevented || e.isComposing || $("vistaScheda").hidden) return;
  const c = tasto(e, dove()); if (!c) return;
  if (c.fa !== "chiudi") e.preventDefault();
  FAI[c.fa](c);
});
function apriTasti() {
  const f = finestra({ chiave: "tasti", titolo: "Tasti rapidi" });
  const gruppi = elencoTasti({ sezioni: voci().map(nomeVoce), master: document.body.classList.contains("master"), mac: MAC });
  f.mostra(`<div class="tasti-gruppi">${gruppi.map(g => `<section><h3>${g.titolo}</h3><dl>${g.voci.map(v => `<div><dt>${v.testo}</dt><dd>${v.tasti.map(t => `<kbd>${t}</kbd>`).join("")}</dd></div>`).join("")}</dl></section>`).join("")}</div>`);
  document.querySelector("#passi .passi-x").focus();
}

/* fermandosi con il mouse su un comando si legge il suo tasto */
function suggerisci() {
  for (const [id, t] of [["bDmg", "D"], ["bHeal", "C"], ["bTemp", "T"]]) suComputer() ? $(id).title = `Tasto ${t}` : $(id).removeAttribute("title");
}

export function avviaComputer() {
  ordinaBlocchi(); alCambioSchermo(ordinaBlocchi); suggerisci(); alCambioSchermo(suggerisci);
  $("railFondo").innerHTML = `<button type="button" data-cerca title="${MAC ? "⌘" : "Ctrl+"}K">${icona("cerca")}<span>Cerca</span></button>
    <button type="button" data-tasti title="?">${icona("tastiera")}<span>Tasti</span></button>`;
  $("railFondo").addEventListener("click", e => { if (e.target.closest("[data-cerca]")) apriRicerca(); else if (e.target.closest("[data-tasti]")) apriTasti(); });
}
