/* I punti ferita: danno, cura e temporanei in un foglio solo, lo stesso sul telefono e sul computer. Si apre toccando il cuore.
   Sotto al numero che si sta scrivendo c'è già il risultato («52 → 42 PF»), con lo stesso conto della conferma; la scheda cambia solo confermando,
   e «Annulla» la rimette com'era. «Dimezza» è un interruttore: il numero scritto resta quello del colpo.
     apriPf(ctx)              dal cuore: parte da Danno, o da Cura per chi è a terra
     apriPf(ctx, "temp")      da un comando preciso: danno, cura, temp, massimo (il massimo ridotto: un morso, una maledizione)
     apriPf(ctx, "cura", { con: { nome, nota, cambia } })    da un potere che cura: il foglio porta il suo nome e dice che cosa tirare;
                              confermando si segna anche l'uso (cambia), con un «Annulla» solo
   Una creatura del master (ctx.creatura) ha solo danni e cure: ai temporanei e al massimo ridotto pensa chi la gioca.
   Con il dito c'è un tastierino grande, con il mouse si scrive: D, C e T cambiano che cosa si segna, Invio conferma.
   Che cosa cambia lo dice regole/segnaPf.js, che cosa succederà regole/morte.js. */
import { massimo } from "../regole/pf.js";
import { anteprimaPf } from "../regole/morte.js";
import { anteprimaCreatura } from "../regole/nemici.js";
import { battuta, presi, segnaPf } from "../regole/segnaPf.js";
import { maiuscola } from "../regole/testo.js";
import { CANCELLA, FREGIO, cuore, esc, ico, scelta } from "../disegno/pezzi.js";
import { conMouse } from "../schermo.js";
import { apriPagina, isola, titolo } from "./pagina.js";

const MODI = [["danno", "Danno"], ["cura", "Cura"], ["temp", "Temporanei"]], FINO = [["", "Finché non lo togli"], ["riposo", "Fino al riposo lungo"]];
const LETTERE = { d: "danno", c: "cura", t: "temp" }, ETICHETTE = { danno: "Danni subiti", cura: "PF recuperati", temp: "PF temporanei", massimo: "Di quanto si riduce" }, TINTA = { danno: "rosso", cura: "verde" };
export const TASTI = `<div class="tasti-n">${["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(n => `<button type="button" data-pf-t="${n}">${n}</button>`).join("")}<button type="button" class="c" data-pf-t="c" aria-label="Ricomincia">C</button><button type="button" data-pf-t="0">0</button><button type="button" class="c" data-pf-t="x" aria-label="Togli l'ultima cifra">${CANCELLA}</button></div>`;

/* il pulsante che conferma, dal foglio aperto o con Invio */
let conferma = null;
if (typeof document !== "undefined") document.addEventListener("submit", e => { if (e.target.closest("[data-pf-form]")) { e.preventDefault(); if (conferma) conferma(); } });

export function apriPf(ctx, modo = "", { indietro = null, con = null } = {}) {
  modo ||= ctx.S.hp > 0 ? "danno" : "cura";
  const tu = (a, b) => ctx.master ? b : a, solo = modo === "massimo", corto = !!ctx.creatura;
  let v = solo && ctx.S.riduzione ? String(ctx.S.riduzione) : "", meta = false, intatto = true, fino = ctx.S.riduzioneFino === "riposo" ? "riposo" : "";
  const n = () => modo === "danno" ? presi(+v || 0, meta) : +v || 0, regola = () => v || modo === "temp" || solo ? segnaPf(ctx.S, modo, n(), { fino }) : null;

  function nota({ S, X }) {
    if (modo === "danno" && X.res.length) return `<p>${X.res.length > 1 ? "Resistenze" : "Resistenza"}: ${esc(X.res.map(r => r.toLowerCase()).join(", "))}</p><button type="button" class="b piccolo" data-pf-meta aria-pressed="${meta}"${meta || +v > 1 ? "" : " disabled"}>${meta ? "Dimezzati" : "Dimezza"}</button>`;
    if (modo === "danno") return S.temp ? "<p>Prima si consumano i temporanei.</p>" : "";
    if (modo === "temp") return `<p>Si consumano per primi. Non si sommano: se ne arrivano altri, ${tu("tieni", "valgono")} i più alti.</p>`;
    return "";
  }
  function fare(S) {
    const q = n(), uno = q === 1;
    if (modo === "danno") return q ? `Segna ${q} ${uno ? "danno" : "danni"}` : "Segna il danno";
    if (modo === "cura") return q ? `Cura ${q} PF` : "Cura";
    if (modo === "temp") return q ? `Metti ${q} ${uno ? "temporaneo" : "temporanei"}` : S.temp ? "Togli i temporanei" : "Metti i temporanei";
    return q ? `Riduci di ${q}` : S.riduzione ? "Riporta il massimo com'era" : "Riduci il massimo";
  }
  const p = apriPagina(ctx, {
    indietro, sulPosto: true, chiuso: () => { conferma = null; },
    vedi() {
      const { S } = ctx, r = regola(), D = { ...S, ...(v && r ? r.cambia : {}) }, mx = massimo(D), a = !v ? { testo: modo === "cura" && S.hp >= massimo(S) ? tu("Sei già al massimo", "È già al massimo") : "" } : corto ? anteprimaCreatura({ pf: S.hp, max: mx }, modo, n()) : anteprimaPf(S, modo, n(), { altrui: !!ctx.master }), vuoto = modo === "temp" ? S.temp || 0 : 0;
      /* da quanto a quanto: i PF, i temporanei o il massimo. Accanto, di quanto cambiano i PF */
      const [era, sara, che] = modo === "temp" ? [S.temp || 0, D.temp || 0, "temporanei"] : solo ? [massimo(S), mx, "PF"] : [S.hp, D.hp, "PF"], di = sara - era, detto = maiuscola(a.testo.replace(/^Da \d+ a \d+ PF[,:]?\s*/, ""));
      const num = conMouse() ? `<input class="n" inputmode="numeric" placeholder="${vuoto}" aria-label="${ETICHETTE[modo]}" data-pf-n value="${v}">` : `<b class="n${v ? "" : " vuoto"}" role="status" aria-label="${ETICHETTE[modo]}: ${v || vuoto}">${v || vuoto}</b>`;
      return isola(ctx, `<form data-pf-form autocomplete="off">${titolo(ctx, con ? esc(con.nome) : solo ? "Massimo dei PF" : "Punti ferita")}
        ${con ? `<p class="sotto">${esc(con.nota)}.</p>` : solo ? `<p class="sotto">Un morso o una maledizione può abbassarlo: finché dura, ${tu("non ti curi", "non si cura")} più in su.</p>` : scelta(x => `data-pf-modo="${x}"`, corto ? MODI.slice(0, 2) : MODI, modo)}
        <div class="pf-n"><b>${ETICHETTE[modo]}</b><div><button type="button" class="b" data-pf-p="-1" aria-label="Uno in meno"${+v ? "" : " disabled"}>−</button>${num}<button type="button" class="b" data-pf-p="1" aria-label="Uno in più">+</button></div></div>
        ${solo ? scelta(x => `data-pf-fino="${x}"`, FINO, fino) : con || corto ? "" : `<div class="pf-nota">${nota(ctx)}</div>`}
        ${conMouse() ? "" : TASTI}
        <div class="pf-fai"><div class="pf-esito" role="status">${FREGIO}<span class="pf-c" aria-hidden="true">${cuore(D.hp / mx)}</span><p><b>${r && di ? `<span>${era}</span>${ico("verso")}<span class="sr">diventano</span>` : ""}${sara} <small>${r && di || modo === "temp" ? che : `su ${mx} PF`}</small></b>${detto ? `<span${a.tono === "male" ? ` class="male"` : ""}>${esc(detto)}</span>` : ""}</p>${r && di && modo !== "temp" ? `<span class="di ${di < 0 ? "giu" : "su"}">${di < 0 ? "−" : "+"}${Math.abs(di)} PF</span>` : ""}</div><button type="submit" class="b largo ${TINTA[modo] || "pieno"}"${r ? "" : " disabled"}>${fare(S)}</button></div>
        ${solo || con || corto ? "" : `<div class="pf-max"><span>Massimo dei PF${S.riduzione ? `<small class="poco">ridotto di ${S.riduzione}${S.riduzioneFino === "riposo" ? ", fino al riposo lungo" : ""}</small>` : ""}</span><button type="button" class="b piccolo" data-pf-massimo>${S.riduzione ? "Cambia" : "Riduci"}</button></div>`}</form>`);
    },
    scritto(el, p) {
      if (!("pfN" in el.dataset)) return;
      const l = !solo && !con && LETTERE[(/[dct]/i.exec(el.value) || [""])[0].toLowerCase()]; if (l && !(corto && l === "temp")) { modo = l; meta = false; }
      v = [...el.value.replace(/\D/g, "")].reduce(battuta, ""); el.value = v; p.disegna();
    },
    tocco(b, p) {
      const d = b.dataset;
      if (d.pfT) { v = battuta(intatto && d.pfT !== "x" ? "" : v, d.pfT); intatto = false; }
      else if (d.pfP) { scrivi(String(Math.max(0, Math.min(999, (+v || 0) + +d.pfP)) || "")); intatto = false; }
      else if (d.pfModo) { modo = d.pfModo; meta = false; }
      else if (d.pfFino != null) fino = d.pfFino;
      else if ("pfMeta" in d) meta = !meta;
      else if ("pfMassimo" in d) { apriPf(ctx, "massimo", { indietro: () => apriPf(ctx, modo) }); return true; }
      else return false;
      p.disegna(); fuoco(); return true;
    },
  });
  const campo = () => document.querySelector("#passi [data-pf-n]");
  const scrivi = t => { v = t; if (campo()) campo().value = t; };
  const fuoco = () => { const i = campo(); if (i) i.focus({ preventScroll: true }); };
  fuoco(); if (solo && campo()) campo().select();
  /* si conferma una volta sola, anche toccando due volte in fretta. Prima il foglio scende, poi il numero cambia: così il cuore si vede vuotarsi o riempirsi */
  conferma = () => { const q = n(); if (!regola()) return fuoco(); conferma = null; p.via(); ctx.applicaPf(modo, q, { fino, con }); };
  return p;
}
