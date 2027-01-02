/* La testata del telefono («il Sigillo»): aperta in cima alla Scheda è la copertina di chi gioca, e scorrendo si stringe nella barra che sta sopra a tutte
   le altre pagine. È una sola: nella Scheda sta dentro la pagina che scorre (così il dito la trascina), nelle altre sta fuori, già chiusa.
   Qui si scrive e si muove; i conti di dove sta ogni pezzo sono in js/regole/sigillo.js. Il disegno non si tocca: si toccano i quattro pulsanti
   trasparenti che lo seguono, uno per cosa. */
import { massimo } from "../regole/pf.js";
import { chiE } from "../regole/ritratti.js";
import { ALTA, avanzamento, chiSopra, contorno, fotogramma, misureAperte, tocchi } from "../regole/sigillo.js";
import { ritrattoDi } from "../disegno/ritratti.js";
import { cuore, esc, scudo, tinte } from "../disegno/pezzi.js";
import { segnoSolo } from "../stemmi.js";

let alta = ALTA, M = null, p = 0, attesa = 0;   // alta: quanto è alta aperta, per chi è davanti adesso

/* il ritratto cambia sagoma, non inquadratura. Sotto c'è sempre lo stemma: si vede quando la foto manca o non arriva */
function volto(C) {
  const foto = ritrattoDi(chiE(C.stemma)), { colore, segno } = segnoSolo(C.stemma);
  return `<svg class="s-volto" viewBox="0 0 122 144"><defs><clipPath id="s-taglio"><path data-c="ritaglio" d="${contorno(0)}"/></clipPath><linearGradient id="s-oro" x2=".8" y2="1"><stop stop-color="#fff0c9"/><stop offset=".3" stop-color="#ce9140"/><stop offset=".55" stop-color="#f6db9a"/><stop offset=".8" stop-color="#bd8442"/><stop offset="1" stop-color="#ebcd8d"/></linearGradient></defs>
    <path data-c="esterno" d="${contorno(0, "esterno")}" fill="url(#s-oro)"/><g clip-path="url(#s-taglio)"><rect width="122" height="144" fill="url(#t-${colore})"/><g transform="translate(8.500 9)scale(1.050)">${segno}</g>${foto ? `<rect width="122" height="144" fill="#1b161f"/><image href="${foto}" x="-11" width="144" height="144" preserveAspectRatio="xMidYMid slice"/>` : ""}</g>
    <path data-c="interno" d="${contorno(0, "interno")}" fill="none" stroke="url(#s-oro)" stroke-width="1" opacity=".8"/></svg>`;
}
const classe = ({ nome, livello }) => { const n = esc(nome).split(" "), u = n.pop(); return `<span class="cl">${n.length ? `${n.join(" ")} ` : ""}<span>${u}${livello ? ` <b>${livello}</b>` : ""}</span></span>`; };
/** La testata. aperta: in cima alla Scheda. pen: il gagliardetto dell'altro personaggio, se c'è. */
export function sigillo({ C, S, X }, { aperta = false, pen = "", scrive = false } = {}) {
  const mx = massimo(S), chi = chiSopra(C, S, X), detto = `Punti ferita: ${S.hp} su ${mx}${S.temp ? `, più ${S.temp} temporanei` : ""}${scrive ? ". Segna danni e cure" : ""}`;
  const parole = [`livello ${chi.livello}`, chi.sopra, ...chi.sotto.map(c => `${c.nome}${c.livello ? ` ${c.livello}` : ""}`)].filter(Boolean).join(", ");
  return `<header class="sigillo${aperta ? "" : " chiuso"}${S.hp === 0 ? " a-terra" : ""}" data-mk="sigillo" style="${tinte(C.stemma)};--alta:${alta}px"><div class="s-fondo" aria-hidden="true"><div><i class="s-scena"></i><i class="s-velo"></i><i class="s-barra"></i></div></div>
    <div class="s-vedi" aria-hidden="true">${volto(C)}<span class="s-liv${chi.sopra ? "" : " solo"}"><b>Livello ${chi.livello}</b>${chi.sopra ? `<span>${esc(chi.sopra)}</span>` : ""}</span><span class="s-nome">${esc(C.name)}</span><span class="s-cl"><span>${chi.sotto.map(classe).join("")}</span></span>
      <i class="s-filo"></i>${cuore(S.hp / Math.max(1, mx))}<b class="s-hp">${S.hp}</b><span class="s-max">/${mx}</span><small class="s-e1">Punti ferita${S.temp ? ` <b>+${S.temp}</b>` : ""}</small>${scudo("")}<b class="s-ca">${esc(X.ca)}</b><small class="s-e2">Armatura</small></div>
    <button type="button" data-apri="io" aria-label="${esc(C.name)}, ${esc(parole)}: chi sei"></button><button type="button" data-apri="pf" aria-label="${detto}"></button><button type="button" data-apri="num:ca" aria-label="Classe Armatura: ${esc(X.ca)}"></button>${pen}<i class="s-righe" aria-hidden="true"></i></header>`;
}

const qui = () => document.querySelector("#app .sigillo"), fermi = matchMedia("(prefers-reduced-motion: reduce)");
/** Si rimisura quando cambiano le parole, i caratteri o lo schermo; mai mentre si scorre. */
function misura(t) {
  const q = s => t.querySelector(s), nome = q(".s-nome"), w = t.clientWidth; nome.className = "s-nome"; nome.style.maxWidth = "";
  let largo = nome.offsetWidth;
  /* un nome lungo va su due righe prima di diventare piccolo */
  if (largo > (w - 135) / .72 && /\s/.test(nome.textContent.trim())) { nome.className = "s-nome due"; nome.style.maxWidth = `${w - 135}px`; if (nome.scrollWidth > w - 134) nome.style.maxWidth = `${nome.scrollWidth}px`; largo = nome.offsetWidth; }
  M = misureAperte({ w, hp: q(".s-hp").offsetWidth, max: q(".s-max").offsetWidth, ca: q(".s-ca").offsetWidth, nome: largo, nomeAlto: nome.offsetHeight, classiAlte: q(".s-cl").offsetHeight });
  M.largo = largo; if (alta !== M.aperta) t.style.setProperty("--alta", `${alta = M.aperta}px`);
}
function posa(t) {
  const f = fotogramma(p, M), q = s => t.querySelector(s), metti = (s, x, y, k, opaco) => { const e = q(s); e.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)${k === undefined ? "" : ` scale(${k.toFixed(4)})`}`; if (opaco !== undefined) e.style.opacity = opaco.toFixed(3); return e; };
  for (const e of t.querySelectorAll("[data-c]")) e.setAttribute("d", contorno(p, e.dataset.c));
  metti(".s-volto", f.xVolto, f.yVolto, f.volto);
  const nome = metti(".s-nome", f.xNome, f.yNome, f.nome), posto = f.spazioNome / f.nome, tronca = !nome.classList.contains("due") && M.largo > posto + 1; nome.classList.toggle("tronca", tronca); if (!nome.classList.contains("due")) nome.style.maxWidth = tronca ? `${posto.toFixed(1)}px` : "";
  metti(".s-liv", f.xNome, f.yLivello, undefined, f.dettagli); metti(".s-cl", f.xNome, f.yClassi, undefined, f.dettagli);
  metti(".cuore", f.xCuore, f.yValori, f.simbolo); metti(".s-hp", f.xHp, f.yValori, f.cifra); metti(".s-max", f.xMassimo, f.yValori + f.yMassimo, f.massimo);
  metti(".scudo", f.xScudo, f.yValori, f.simbolo); metti(".s-ca", f.xCa, f.yValori, f.cifra);
  metti(".s-e1", (f.xCuore + f.xMassimo) / 2 + 2, f.yValori + f.yEtichette, undefined, f.etichette); metti(".s-e2", (f.xScudo + f.xCa) / 2 + 8, f.yValori + f.yEtichette, undefined, f.etichette);
  metti(".s-filo", M.w / 2, M.yValori, undefined, f.etichette);
  const su = M.aperta - f.altezza, fondo = q(".s-fondo"); fondo.style.transform = `translateY(${-su}px)`; fondo.firstElementChild.style.transform = `translateY(${su}px)`;
  metti(".s-scena", 0, f.yScena, undefined, f.scena); q(".s-velo").style.opacity = (1 - f.barra).toFixed(3); q(".s-barra").style.opacity = f.barra.toFixed(3); q(".s-righe").style.opacity = f.righe.toFixed(3);
  t.style.setProperty("--ora", `${f.altezza.toFixed(1)}px`);
  const altro = q(".altro"); if (altro) { altro.style.transform = `translateY(${f.yGagliardetto.toFixed(1)}px)`; altro.style.opacity = f.gagliardetto.toFixed(3); altro.style.visibility = f.gagliardetto ? "" : "hidden"; }
  const dove = tocchi(f, M, !!altro && f.gagliardetto > 0); for (const [k, n] of [["io", "io"], ["pf", "pf"], ["ca", "num:ca"]]) { const [x, y, l, a] = dove[k], s = q(`[data-apri="${n}"]`).style; s.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; s.width = `${l.toFixed(1)}px`; s.height = `${a.toFixed(1)}px`; }
}
/** Rimette la testata dov'è la pagina: dopo ogni ridisegno (misurando), e a ogni passo dello scorrimento (senza). */
export function accorda(conMisure = true) {
  attesa = 0; const t = qui(); if (!t) { M = null; return; }
  const y = t.classList.contains("chiuso") ? Infinity : t.closest(".corpo").scrollTop; if (conMisure || !M) misura(t);
  const ora = avanzamento(y, M.aperta); if (!conMisure && ora === p) return;
  /* chi ha chiesto meno movimento: la copertina se ne va con la pagina, e quando è passata c'è la barra */
  p = fermi.matches && ora < 1 ? 0 : ora; t.classList.toggle("sciolto", fermi.matches && ora < 1);
  posa(t);
}
/** Ascolta lo scorrimento della Scheda e tutto ciò che cambia le misure. Una volta sola. */
export function avviaSigillo(app) {
  app.addEventListener("scroll", e => { if (e.target.id === "corpo" && !attesa) attesa = requestAnimationFrame(() => accorda(false)); }, { capture: true, passive: true });
  addEventListener("resize", () => accorda()); fermi.addEventListener("change", () => accorda());
  if (document.fonts) document.fonts.addEventListener("loadingdone", () => accorda());
}
