/* La barra in alto della versione per computer: la campagna, dove si può andare, la ricerca, se la scheda è salvata, i tasti, chi sei.
     chi gioca con più personaggi passa dall'uno all'altro da qui;
     il master ci trova le sue sezioni e, mentre guarda una scheda, gli stemmi degli altri personaggi.
   Che cosa mostrare e che cosa fare glielo dice js/scheda.js con avviaBarraPc({…}); la ricerca e i tasti li aggiunge js/computer.js.
   L'aspetto: css/pc.css. */
import { avatar, stemma } from "../stemmi.js";
import { icona } from "../icone.js";
import { $, attr, esc, pezzo } from "./disegno.js";

export const MAC = /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
/* { campagna: () => nome, voci: () => [{ k, nome, qui, avviso }] le sezioni del master, personaggi: () => [{ k, nome, stemma, qui }],
     io: () => { nome, stemma }, scheda: () => c'è una scheda davanti, vai: sezione →, passa: id →, conto: () => apre «Chi sei» } */
let F = null;

const GUSCIO = `<header class="pc pcb" id="pcBarra">
  <b class="pcb-nome" id="pcbNome"></b>
  <nav class="pcb-voci" id="pcbVoci" aria-label="Sezioni"></nav>
  <nav class="pcb-pg" id="pcbPg" aria-label="Personaggi"></nav>
  <button type="button" class="pcb-cerca" data-cerca>${icona("cerca")}<span>Cerca</span><kbd>${MAC ? "⌘" : "Ctrl "}K</kbd></button>
  <span class="pcb-salva" id="pcSync" role="status"></span>
  <button type="button" class="pcb-ico" data-tasti title="Tasti rapidi" aria-label="Tasti rapidi">${icona("tastiera")}</button>
  <button type="button" class="pcb-io" id="pcbIo" data-pcb-io aria-haspopup="dialog"></button>
</header>`;

export function avviaBarraPc(f) {
  F = f;
  $("vistaScheda").insertAdjacentHTML("afterbegin", GUSCIO);
  $("pcBarra").addEventListener("click", e => {
    const v = e.target.closest("[data-sez]"), p = e.target.closest("[data-pcb-pg]");
    if (v) F.vai(v.dataset.sez); else if (p) F.passa(p.dataset.pcbPg); else if (e.target.closest("[data-pcb-io]")) F.conto();
  });
}
export function disegnaBarraPc() {
  if (!F) return;
  const io = F.io(), voci = F.voci(), pg = F.personaggi();
  pezzo("pcbNome", esc(F.campagna()));
  $("pcbVoci").hidden = !voci.length;
  pezzo("pcbVoci", voci.map(v => `<button type="button" data-sez="${v.k}"${v.qui ? ` aria-current="page"` : ""}${v.avviso ? ` class="avviso"` : ""}>${esc(v.nome)}</button>`).join(""));
  $("pcbPg").hidden = pg.length < 2; $("pcbPg").classList.toggle("soli", voci.length > 0);
  pezzo("pcbPg", pg.map(p => `<button type="button" data-pcb-pg="${attr(p.k)}" title="${attr(p.nome)}"${p.qui ? ` aria-current="true"` : ""}><i aria-hidden="true">${stemma(p.stemma)}</i><span>${esc(p.nome)}</span></button>`).join(""));
  $("pcSync").hidden = !F.scheda();
  if (io) pezzo("pcbIo", () => `${avatar(io.stemma)}<span>${esc(io.nome)}</span>`, JSON.stringify([io.nome, io.stemma]));
}
/** Se la scheda è salvata: «ok», «busy» o «err», con la parola che lo dice. */
export function segnaSalvata(stato, testo) { const el = $("pcSync"); if (el) { el.dataset.stato = stato; el.textContent = testo; } }
