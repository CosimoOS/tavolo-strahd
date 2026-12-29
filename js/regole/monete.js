/* Le monete nello zaino, provate da test/monete.test.js.
   IL DISEGNO È QUESTO, sul telefono e sul computer: lo ha scelto Cosimo (versioni 37 e 38) e non si cambia.
   Cinque tessere, ognuna con il disco e quante ne hai; toccandone una, sotto compaiono il campo e i pulsanti di quella.
   I colori e le misure stanno in css/monete.css, e solo lì. */
import { COINS } from "./base.js";

const etichetta = (nome, n) => `${nome}: ${n} monete. Tocca per cambiarle`;
const pulsante = (k, nome, p) => `<button class="btn" type="button" data-coin="${k}" data-step="${p}" aria-label="${p > 0 ? "Aggiungi" : "Togli"} ${Math.abs(p)} ${nome.toLowerCase()}">${p > 0 ? "+" : "−"}${Math.abs(p)}</button>`;

/** Le cinque tessere. monete: { mo: 151, … }. */
export const htmlMonete = (monete = {}) => COINS.map(([k, nome, passi]) => {
  const n = monete[k] || 0;
  return `<div class="coin${k === "mo" ? " big" : ""}" data-moneta="${k}">
  <button class="coin-testa" type="button" data-coin-apri="${k}" aria-expanded="false" aria-label="${etichetta(nome, n)}"><span class="disc ${k}" aria-hidden="true">${k.toUpperCase()}</span><b class="coin-n${n ? "" : " zero"}" id="cn_${k}">${n}</b></button>
  <div class="coin-mod">
  <input id="c_${k}" type="number" inputmode="numeric" min="0" value="${n}" aria-label="Monete di ${nome.toLowerCase()}">
  <div class="act">${passi.map(p => pulsante(k, nome, p)).join("")}</div></div></div>`;
}).join("");

/** Quale tessera è aperta dopo un tocco su k: una per volta, e toccando quella aperta si chiude. */
export const apri = (aperta, k) => aperta === k ? null : k;

/** Aggiorna le tessere già disegnate: i numeri e quale è aperta. Il campo in cui si sta scrivendo non si tocca. */
export function segnaMonete(radice, monete, aperta) {
  COINS.forEach(([k, nome]) => {
    const c = radice.querySelector(`[data-moneta="${k}"]`), testa = c.querySelector(".coin-testa"), n = monete[k] || 0;
    const numero = c.querySelector(".coin-n"), campo = c.querySelector("input"), su = aperta === k;
    numero.textContent = n; numero.classList.toggle("zero", !n);
    if (campo !== radice.ownerDocument.activeElement) campo.value = n;
    testa.setAttribute("aria-label", etichetta(nome, n)); testa.setAttribute("aria-expanded", su);
    c.classList.toggle("aperta", su);
  });
}
