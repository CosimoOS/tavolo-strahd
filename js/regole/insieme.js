/* Quello che il master fa a tutto il gruppo in una volta: un riposo, l'ispirazione, danni e cure divisi tra più d'uno. Qui che cosa cambia e che
   cosa si dice; i fogli stanno in js/insieme.js. Funzioni pure, provate da test/insieme.test.js. */
import { maxIspirazione } from "./aMano.js";
import { elencoNomi } from "./gruppo.js";
import { cdConcentrazione } from "./tavolo.js";

const maiuscola = t => t[0].toUpperCase() + t.slice(1), CHI_STA = 3;
/** Che cosa torna a uno (cheTorna in riposo.js), in una riga sola: oltre le prime tre cose si contano le altre. */
export const rigaRiposo = v => !v.length ? "Niente da recuperare" : maiuscola(v.length > CHI_STA ? `${v.slice(0, CHI_STA - 1).join(", ")} e altre ${v.length - CHI_STA + 1} cose` : elencoNomi(v));
/** L'avviso dopo averlo fatto: «Riposo breve per tutti», «Riposo breve: Ada e Bruno». quanti: quanti sono nel gruppo. */
export const dettoTutti = (che, nomi, quanti) => nomi.length === quanti && quanti > 1 ? `${che} per tutti` : `${che}: ${elencoNomi(nomi)}`;

/** Un'ispirazione in più: che cosa cambia sulla scheda, o null se non c'è più posto. */
export const conIspirazione = (C, S) => (S.insp || 0) < maxIspirazione(C, S) ? { insp: (S.insp || 0) + 1 } : null;

/** Quanti PF tocca a uno: tutto, metà (chi supera il tiro salvezza, per difetto) o niente. */
export const parteDi = (n, quanto = "tutto") => quanto === "niente" ? 0 : quanto === "meta" ? Math.floor(n / 2) : n;
/** A chi si segna davvero. chi: [{ id, hp, max }] · quanto: { id: "meta" | "niente" }, gli altri tutto. A chi è già al massimo una cura non serve. */
export const daSegnare = (chi, modo, n, quanto) => chi.map(c => ({ id: c.id, n: modo === "cura" && c.hp >= c.max ? 0 : parteDi(n, quanto[c.id]) })).filter(r => r.n);
/** L'avviso dei PF segnati a più d'uno. righe: [{ nome, n, prima: { hp, conc }, dopo: { hp }, fallimenti?, morto? }]. Quando una cosa vale per tutti quelli
    appena nominati i nomi non si ripetono: «Lupo 1 e Lupo 2 −9 PF: a terra». */
export function dettoDivisi(modo, righe) {
  const segno = modo === "danno" ? "−" : "+", quanti = [...new Set(righe.map(r => r.n))], giu = r => r.dopo.hp === 0;
  const nomi = (f, come = r => r.nome) => elencoNomi(righe.filter(f).map(come));
  const parte = (titolo, f, come) => !righe.some(f) ? "" : !come && quanti.length === 1 && righe.every(f) ? `: ${titolo}` : ` · ${titolo}: ${nomi(f, come)}`;
  return quanti.map(n => `${nomi(r => r.n === n)} ${segno}${n} PF`).join(", ") + (modo !== "danno" ? parte("di nuovo in piedi", r => r.prima.hp === 0 && r.dopo.hp > 0)
    : parte("a terra", r => giu(r) && r.prima.hp > 0 && !r.morto) + parte("fallimento contro la morte", r => r.fallimenti && !r.morto) + parte("danni mortali", r => r.morto)
    + parte("concentrazione da tirare", r => r.prima.conc && !giu(r), r => `${r.nome}, CD ${cdConcentrazione(r.n)}`));
}
