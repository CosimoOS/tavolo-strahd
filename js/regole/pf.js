/* Punti ferita: danni, cure, PF temporanei e massimo ridotto. Funzioni pure, provate da test/pf.test.js.
   S.maxhp è il massimo vero (sale con i livelli). S.riduzione è quanto ne toglie un effetto (un morso, una maledizione):
   la cura arriva solo fino al massimo ridotto e il riposo lungo NON la toglie, perché certe maledizioni durano finché
   qualcuno non le spezza. Si toglie a mano dal tastierino dei PF (tasto "Massimo", zero).
   Un effetto in corso sui PF massimi (Aiuto, un banchetto, un amuleto: regole/modifiche.js) si somma sopra finché dura. */
import { pfInPiu, dopoRiposoLungo as effettiDopoRiposo } from "./modifiche.js";

/** Il massimo senza riduzioni: quello vero più gli effetti in corso. */
export const massimoPieno = S => Math.max(1, S.maxhp + pfInPiu(S));
/** Il massimo che si può avere adesso: quello pieno meno la riduzione, mai sotto 1. */
export const massimo = S => Math.max(1, massimoPieno(S) - (S.riduzione || 0));
/** I PF dopo un effetto che cambia il massimo: se sale salgono anche loro, se scende si fermano al massimo nuovo. */
export const seguiMassimo = (prima, dopo) => { const piu = massimo(dopo) - massimo(prima); return piu > 0 ? dopo.hp + piu : Math.min(dopo.hp, massimo(dopo)); };

/** La scheda dopo una scelta che può cambiare il massimo (un oggetto messo o tolto): i PF lo seguono. Se non cambia è la scheda com'è. */
export const conMassimo = (prima, dopo) => massimo(dopo) === massimo(prima) ? dopo : { ...dopo, hp: seguiMassimo(prima, dopo) };

/** Danno: prima si consumano i PF temporanei, poi quelli veri; mai sotto zero. */
export function danno(S, n) {
  const temp = S.temp || 0, t = Math.min(temp, n);
  return { hp: Math.max(0, S.hp - (n - t)), temp: temp - t };
}

/** Cura: fino al massimo (ridotto, se c'è una riduzione). */
export const cura = (S, n) => ({ hp: Math.min(massimo(S), S.hp + n) });

/** Il massimo si riduce di n (zero toglie la riduzione); resta almeno 1 PF di massimo e i PF non lo superano. */
export function riduci(S, n) {
  const pieno = massimoPieno(S), riduzione = Math.max(0, Math.min(n, pieno - 1));
  return { riduzione, hp: Math.min(S.hp, pieno - riduzione) };
}

/** Riposo lungo: PF fino al massimo ridotto, temporanei a zero. La riduzione resta (una maledizione), a meno che
    sia stata segnata "fino al riposo lungo" (S.riduzioneFino = "riposo"): allora finisce e i PF tornano pieni.
    Gli effetti che finiscono con il riposo non contano già più. */
export const dopoRiposoLungo = S0 => { const S = { ...S0, effetti: effettiDopoRiposo(S0) };
  return S.riduzioneFino === "riposo" && S.riduzione ? { hp: massimoPieno(S), temp: 0, riduzione: 0, riduzioneFino: "" } : { hp: massimo(S), temp: 0 }; };

/** I pezzi della barra dei PF, in percentuale: vita, temporanei, vuoto (PF che mancano) e perso (il massimo ridotto, in grigio).
    La barra misura il massimo pieno; se i temporanei vanno oltre, si allunga e tutto resta in proporzione. */
export function segmentiBarra(S) {
  const hp = Math.max(0, S.hp), temp = S.temp || 0, perso = S.riduzione || 0;
  const vuoto = Math.max(0, massimo(S) - hp - temp), tot = hp + temp + vuoto + perso || 1;
  const p = v => Math.round(v / tot * 1000) / 10;
  return { vita: p(hp), temp: p(temp), vuoto: p(vuoto), perso: p(perso) };
}
