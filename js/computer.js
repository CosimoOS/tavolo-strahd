/* La versione per computer, la parte che ascolta: i tasti rapidi (quali sono lo dice js/regole/tastiera.js, qui si preme il comando giusto),
   l'elenco che li spiega (tasto «?») e «Cerca», in fondo al menu. */
import { suComputer } from "./schermo.js";
import { elencoTasti, tasto } from "./regole/tastiera.js";
import { apriRicerca } from "./ricerca.js";
import { finestra } from "./passi.js";
import { apriPf } from "./scheda.js";

/** Come si chiama il tasto dei comandi su questo computer. */
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const $ = id => document.getElementById(id);
const siVede = el => !!el && !el.disabled && el.getClientRects().length > 0;
const premi = el => { if (siVede(el)) el.click(); };
const ha = classe => document.body.classList.contains(classe);

/* i numeri: le voci del menu, quelle che si vedono adesso */
const voci = () => [...document.querySelectorAll("#barra [data-vai]")].filter(siVede);
const cuore = () => document.querySelector('#app .grande [data-apri="pf"]');   // c'è quando si ha davanti una scheda
const suoCuore = () => [...document.querySelectorAll("#app [data-cuore]")].find(siVede) || null;   // per il master: quello di chi ha davanti
const scrive = el => !!el && (el.isContentEditable || el.matches("textarea, select, input:not([type=checkbox], [type=radio], [type=file], [type=button])"));
const cePopup = () => ha("passi-aperta") || !!document.querySelector("dialog[open]");
const turni = az => document.querySelector(`#vistaScontro .turno-t ${az}`);
const dove = () => ({ scrive: scrive(document.activeElement), finestra: cePopup(), pannello: ha("pannello-aperto"), sezioni: voci().length, scheda: siVede(cuore()) || !!suoCuore(),
  turni: siVede(turni("[data-az=indietro]")) || siVede(turni("[data-az=fine]")), annullabile: siVede($("undoHp")) });
/* D, C e T: i punti ferita della scheda aperta o, per il master, del personaggio o della creatura che ha davanti nel Tavolo e nello scontro.
   Il foglio si apre dal cuore, e dentro si sceglie che cosa segnare (di un branco il foglio è quello per più d'uno; le creature non hanno i temporanei) */
function arma(modo) {
  if (siVede(cuore())) return apriPf(modo);
  premi(suoCuore()); premi(document.querySelector(`#passi [data-pf-modo="${modo}"], #passi [data-ins-modo="${modo}"]`));
}
const FAI = {
  sezione: ({ n }) => voci()[n - 1].click(),
  danno: () => arma("danno"), cura: () => arma("cura"), temp: () => arma("temp"), annulla: () => premi($("undoHp")),
  avanti: () => premi(turni("[data-az=fine]")), indietro: () => premi(turni("[data-az=indietro]")),
  cerca: apriRicerca, aiuto: apriTasti,
  /* le finestre a passi e la pagina di fianco non rispondono da sole a Esc: è come premere la loro × (che, se c'è qualcosa da salvare, chiede;
     un secondo Esc vuol dire «continua a modificare»). Le altre finestre ci pensano da sé */
  chiudi: () => { if (ha("passi-aperta") || ha("pannello-aperto")) premi(document.querySelector("#passi .passi-chiedi:not([hidden]) [data-passi-resta]") || document.querySelector("#passi .passi-x")); },
};
document.addEventListener("keydown", e => {
  if (!suComputer() || e.defaultPrevented || e.isComposing || $("vistaScheda").hidden) return;
  const c = tasto(e, dove()); if (!c) return;
  if (c.fa !== "chiudi") e.preventDefault();
  FAI[c.fa](c);
});
/* con una finestra davanti Tab gira lì dentro: nella pagina sotto non si vedrebbe dove si è. «Annulla» di un avviso resta raggiungibile */
const davanti = () => ha("passi-aperta") ? $("passi") : null;
document.addEventListener("keydown", e => {
  if (e.key !== "Tab" || !suComputer() || e.defaultPrevented || document.querySelector("dialog[open]")) return;
  const f = davanti(), a = document.activeElement; if (!f) return;
  const l = [...f.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]"), $("undoHp")].filter(x => siVede(x) && x.tabIndex >= 0);
  const primo = l[0], ultimo = l[l.length - 1], fuori = !f.contains(a) && !l.includes(a);
  if (!l.length) e.preventDefault();
  else if (fuori || a === (e.shiftKey ? primo : ultimo)) { e.preventDefault(); (e.shiftKey ? ultimo : primo).focus(); }
});
function apriTasti() {
  const f = finestra({ chiave: "tasti", titolo: "Tasti rapidi" });
  const gruppi = elencoTasti({ sezioni: voci().map(b => b.textContent.trim()), master: ha("master"), mac: MAC });
  f.mostra(`<div class="tasti-gruppi">${gruppi.map(g => `<section><h3>${g.titolo}</h3><dl>${g.voci.map(v => `<div><dt>${v.testo}</dt><dd>${v.tasti.map(t => `<kbd>${t}</kbd>`).join("")}</dd></div>`).join("")}</dl></section>`).join("")}</div>`);
  document.querySelector("#passi .passi-x").focus();
}
export function avviaComputer() {
  $("vistaScheda").addEventListener("click", e => { if (e.target.closest("[data-cerca]")) apriRicerca(); });
}
