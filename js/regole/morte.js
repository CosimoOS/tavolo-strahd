/* Tiri salvezza contro la morte (Manuale del giocatore). Funzioni pure, provate da test/morte.test.js.
   A 0 PF, all'inizio di ogni tuo turno tiri un d20 senza modificatori: 10 o più è un successo, meno un fallimento.
   1 naturale: due fallimenti. 20 naturale: ti rialzi con 1 PF. Tre successi: stabile. Tre fallimenti: morto.
   Danni mentre sei a terra: un fallimento (due se il colpo è critico). Danni che, arrivati a 0, avanzano quanto
   il tuo massimo dei PF: morte sul colpo. Una cura riporta in piedi e azzera i tiri (lo fa la scheda).
     S.deathS, S.deathF = successi e fallimenti segnati · S.morteTurno = il turno in cui hai già tirato */
import { danno, cura, riduci, massimo, massimoPieno } from "./pf.js";

/** "in-piedi", "a-terra", "stabile" (tre successi) o "morto" (tre fallimenti). */
export function statoMorte(S) {
  if (S.hp > 0) return "in-piedi";
  if ((S.deathF || 0) >= 3) return "morto";
  return (S.deathS || 0) >= 3 ? "stabile" : "a-terra";
}

/** Il tiro contro la morte con il d20 uscito: { esito, cambia } dove cambia è ciò che va scritto sulla scheda. */
export function tiroMorte(S, d20) {
  const s = S.deathS || 0, f = S.deathF || 0;
  if (d20 === 20) return { esito: "in-piedi", cambia: { hp: 1, deathS: 0, deathF: 0 } };
  if (d20 >= 10) return { esito: s + 1 >= 3 ? "stabile" : "successo", cambia: { deathS: s + 1, deathF: f } };
  const nf = Math.min(3, f + (d20 === 1 ? 2 : 1));
  return { esito: nf >= 3 ? "morto" : d20 === 1 ? "due-fallimenti" : "fallimento", cambia: { deathS: s, deathF: nf } };
}

/** Un colpo da n danni: { cambia, fallimenti, morto }. In piedi toglie i PF (prima i temporanei); se si arriva a 0
    si va a terra, o si muore sul colpo. A terra ogni colpo che passa i temporanei è un fallimento (due se critico). */
export function colpo(S, n, { critico = false } = {}) {
  const dopo = danno(S, n), temp = S.temp || 0, max = massimo(S);
  if (S.hp > 0) {
    if (dopo.hp > 0) return { cambia: dopo, fallimenti: 0, morto: false };
    const morto = n - temp - S.hp >= max;
    return { cambia: { ...dopo, deathS: 0, deathF: morto ? 3 : 0 }, fallimenti: 0, morto };
  }
  const passa = n - temp, s = S.deathS || 0, f = S.deathF || 0;
  if (passa <= 0) return { cambia: { ...dopo, deathS: s, deathF: f }, fallimenti: 0, morto: f >= 3 };
  if (passa >= max) return { cambia: { ...dopo, deathS: 0, deathF: 3 }, fallimenti: 0, morto: true };
  const presi = critico ? 2 : 1, nf = Math.min(3, f + presi);
  return { cambia: { ...dopo, deathS: s >= 3 ? 0 : s, deathF: nf }, fallimenti: presi, morto: nf >= 3 };
}

/** Prima del tiro: che cosa può uscire dal d20 e che cosa succede, contando quelli già segnati. [{ dado, testo }] dal migliore al peggiore. */
export function esitiMorte(S) {
  const s = S.deathS || 0, f = S.deathF || 0, quale = ["Un", "Il secondo", "Il terzo"], muore = "il personaggio muore";
  return [
    { dado: "20", testo: "Ti rialzi con 1 PF, e il turno è tuo." },
    { dado: "10–19", testo: `${quale[s]} successo: ${s === 2 ? "" : "al terzo "}sei stabile.` },
    { dado: "2–9", testo: `${quale[f]} fallimento: ${f === 2 ? "" : "al terzo "}${muore}.` },
    { dado: "1", testo: `Due fallimenti in un colpo${f ? `: ${muore}` : ""}.` },
  ];
}

/** Si può tirare contro la morte in questo turno? Solo a terra (non stabile, non morto) e una volta per turno. */
export const puoTirareMorte = (S, chiave) => statoMorte(S) === "a-terra" && S.morteTurno !== chiave;

/** La carta dei PF a 0 PF: { etichetta, nota }. L'etichetta è lo stato in una parola ("A terra", "Stabile", "Morto"),
    la nota dice che cosa fare; in piedi sono tutte e due vuote. */
export function avvisoMorte(S) {
  return {
    "in-piedi": { etichetta: "", nota: "" },
    "a-terra": { etichetta: "A terra", nota: "A ogni tuo turno tira un d20: 10 o più è un successo, 1 vale due fallimenti, 20 ti rialza con 1 PF." },
    stabile: { etichetta: "Stabile", nota: "Tre successi: sei stabile. Resti a 0 PF, privo di sensi, finché qualcuno non ti cura." },
    morto: { etichetta: "Morto", nota: "Tre fallimenti: il personaggio è morto." },
  }[statoMorte(S)];
}

/** L'avviso dopo un danno segnato a mano: una riga sola, così resta accanto ad "Annulla".
    aTerra: il colpo ti ha portato a 0 PF · fallimenti: quelli presi perché eri già a terra · concentrazione: l'incantesimo perso */
export function notaDanno({ n, aTerra = false, fallimenti = 0, totFallimenti = 0, morto = false, concentrazione = "" }) {
  const esito = morto ? "danni mortali: tre fallimenti contro la morte"
    : fallimenti ? `${fallimenti > 1 ? "due fallimenti" : "un fallimento"} contro la morte (${totFallimenti} su 3)`
    : aTerra ? "sei a terra" : "";
  return [`−${n} PF`, esito, concentrazione ? `concentrazione su ${concentrazione} persa` : ""].filter(Boolean).join(" · ");
}

/** Il tastierino dei PF, prima di confermare: { testo, tono } con che cosa succede scrivendo n ("Da 52 a 45 PF", "a terra"…).
    modo: "danno", "cura", "temp" (i temporanei non si sommano: i nuovi prendono il posto dei vecchi) o "massimo" (il massimo ridotto).
    tono "male" quando il colpo ti manda a terra o ti costa un fallimento; testo vuoto quando non c'è niente da dire.
    altrui: li segna il master sulla scheda di un altro, e il testo parla di lui. */
export function anteprimaPf(S, modo, n, { altrui = false } = {}) {
  const sei = altrui ? "È" : "Sei", hai = altrui ? "ha" : "hai";
  const dice = (testo = "", tono = "") => ({ testo, tono });
  const temp = S.temp || 0;
  if (modo === "danno") {
    if (!n) return dice();
    const r = colpo(S, n), dopo = r.cambia;
    if (S.hp === 0) {
      if (r.morto) return dice(`${sei} a terra: danni mortali`, "male");
      if (r.fallimenti) return dice(`${sei} a terra: ${r.fallimenti > 1 ? "due fallimenti" : "un fallimento"} contro la morte`, "male");
      return dice(`Li assorbono i PF temporanei: ne restano ${dopo.temp}`);
    }
    if (dopo.hp === S.hp) return dice(`Li assorbono i PF temporanei: ne restano ${dopo.temp}`);
    if (dopo.hp === 0) return dice(`Da ${S.hp} a 0 PF: ${r.morto ? "danni mortali" : "a terra"}`, "male");
    return dice(`Da ${S.hp} a ${dopo.hp} PF${temp ? `, ${temp === 1 ? "tolto 1 temporaneo" : `tolti i ${temp} temporanei`}` : ""}`);
  }
  if (modo === "cura") {
    if (!n) return dice();
    const max = massimo(S), dopo = cura(S, n).hp;
    if (S.hp >= max) return dice(`${sei} già al massimo`);
    return dice(`Da ${S.hp} a ${dopo} PF${S.hp === 0 ? `: ${altrui ? "si rialza" : "ti rialzi"}` : dopo === max ? ": il massimo" : ""}`);
  }
  if (modo === "temp" && !temp) return dice(!n ? "" : n === 1 ? "Assorbe il primo danno" : `Assorbono i primi ${n} danni`);
  if (modo === "temp") return dice(n === temp ? `Ne ${hai} già ${n}` : n ? (temp === 1 ? `Al posto di quello che ${hai}` : `Prendono il posto dei ${temp} che ${hai}`) : `Toglie ${temp === 1 ? "quello" : `i ${temp}`} che ${hai}`);
  if (modo === "massimo") {
    const r = riduci(S, n), nuovo = massimoPieno(S) - r.riduzione;
    if (!r.riduzione) return dice(S.riduzione ? `Il massimo torna a ${nuovo} PF` : "");
    if (r.riduzione === S.riduzione) return dice(`Adesso è ${nuovo} invece di ${massimoPieno(S)}`);
    return dice(r.hp < S.hp ? `Massimo e PF scendono a ${nuovo}` : `Massimo da ${massimo(S)} a ${nuovo} PF`);
  }
  return dice();
}
