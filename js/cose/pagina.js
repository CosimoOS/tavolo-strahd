/* Una cosa della scheda, toccandola: prima che cos'è e da dove viene, poi, con «Modifica», il modulo per correggerla.
   Tutte le cose usano questa pagina (un numero, un attacco, una risorsa, un privilegio, un incantesimo, un oggetto), così si impara una volta sola.

   apriPagina(ctx, {
     vedi: p => html della pagina           senza, si parte dal modulo (una cosa nuova)
     comandi: p => [{ id, nome, tono?, spento?, fai(p) }]   i pulsanti in fondo; «modifica» senza fai apre il modulo, tono "up" è quello grande
     tocco(b, p), scritto(el, p), cambio(el, p)             i comandi dentro la pagina; tocco risponde vero se se n'è occupato
     modulo: {
       titolo, aiuto?, campi: [...]          i campi (js/modulo.js)
       valori(): ({…})                       da che cosa si parte
       cambia?(v, id)                        cambiato un campo, ne può cambiare altri
       manca?(v): "" | "che cosa manca"      detto solo quando si prova a salvare
       dopo(v): la scheda nuova              detto(v, N): che cosa si dice dopo («Aggiunto: …»)
       motivo?(v, N)                         se c'è, prima si tiene una copia della scheda nello storico
       anteprima?(v, N): html                sotto ai campi; se non c'è, i numeri che cambiano
       togli?: { nome, dopo(): scheda, detto, tono? }   di suo è rosso
       si?: «Salva», «Aggiungi»
     }
     subito: true                           ci si arriva da un «Modifica»: si parte dal modulo, e «Indietro» torna da dove si veniva
     indietro(): …                          da dove si è arrivati (il menu «Aggiungi», un'altra pagina)
     finito(v): …                           salvato, si torna lì invece di chiudere (l'elenco degli incantesimi)
     chiuso(): …                            la pagina è stata chiusa
   }) → p: { disegna(), modulo(), chiudi(), fatto(N, detto) }

   ctx: la scheda aperta. salva(N) scrive; conAnnulla(N, testo) scrive e lascia «Annulla» per qualche secondo. */
import { finestra, finestraAlLavoro, finestraAperta } from "../passi.js";
import { moduloAggiorna, moduloHtml, moduloScritto, moduloTocco } from "../modulo.js";
import { confronta, inBreve } from "../regole/confronta.js";
import { aiPunti } from "../regole/testo.js";

export function esc(t) { const e = document.createElement("span"); e.textContent = t ?? ""; return e.innerHTML.replace(/"/g, "&quot;"); }
/** Il titolo della pagina: il nome, sotto che genere di cosa è, a destra un numero se ce l'ha (o una parola, «finite», che resta una parola). */
export const testa = (nome, sotto = "", valore = "") => `<div class="cosa-testa"><div><h2 class="domanda">${esc(nome)}</h2>${sotto ? `<p class="aiuto">${esc(aiPunti(sotto))}</p>` : ""}</div>${valore ? `<b class="cosa-valore${/\d/.test(valore) ? " num" : ""}">${esc(valore)}</b>` : ""}</div>`;
/** Un testo com'è scritto, con gli a capo. */
export const testo = t => String(t || "").split(/\n+/).filter(x => x.trim()).map(x => `<p class="cosa-testo">${esc(aiPunti(x))}</p>`).join("");
/** Una parte della pagina con il suo titoletto. */
export const parte = (titolo, dentro) => dentro ? `<section class="cosa-parte"><h3>${esc(titolo)}</h3>${dentro}</section>` : "";
/** Coppie nome e valore, una riga l'una: da dove viene un numero, quanti usi, quando tornano. Le cifre hanno il loro carattere, le parole no. */
export const voci = coppie => `<dl class="cosa-voci">${coppie.map(([n, q]) => `<div><dt>${esc(n)}</dt><dd${/^[+−-]?\d[\d.,]*( m)?$/.test(q) ? ` class="num"` : ""}>${esc(q)}</dd></div>`).join("")}</dl>`;
/** Che cosa cambia nei numeri, detto in una riga: «Cambia: CA da 18 a 20.» */
export function cheCambia(ctx, N) {
  const v = N ? confronta(ctx.C, ctx.S, N) : [];
  return v.length ? `Cambia: <b>${esc(inBreve(v, 3))}</b>.` : "";
}

let adesso = null;   // la pagina aperta
/** La scheda è cambiata sotto la pagina aperta (un altro telefono, il master, «Annulla», un tocco al centro mentre lei è di fianco): la si
    ridisegna, se non è un modulo che si sta compilando e se non è stata lei a cambiarla (allora ci pensa da sé). Se quello che mostrava non
    c'è più, si chiude. Le altre finestre che sanno aggiornarsi (js/passi.js) lo fanno da sole. */
export function rinfresca() {
  if (finestraAlLavoro()) return;
  const f = finestraAperta(); if (f && f.rinfresca) return f.rinfresca();
  if (!adesso || !adesso.aperta() || adesso.scrive()) return;
  try { adesso.disegna(); } catch (_) { adesso.chiudi(); }
}

export function apriPagina(ctx, c) {
  const S0 = { v: null, prima: "", msg: "" }, m = c.modulo;      // il modulo: i valori, com'erano, che cosa manca
  const corpo = () => document.querySelector("#passi .passi-corpo");
  const comando = x => `<button type="button" class="btn${x.tono ? ` ${x.tono}` : ""}" data-cosa="${x.id}"${x.spento ? " disabled" : ""}>${esc(x.nome)}</button>`;
  /* ridisegnare senza muoversi: resta dov'era lo scorrimento, e il fuoco sul campo o sul comando di prima */
  function fermo(html, opz) {
    const y = corpo() ? corpo().scrollTop : 0, a = document.activeElement, qui = a && a.closest && a.closest("#passi"), dati = qui ? JSON.stringify(a.dataset) : "";
    d.mostra(html, { ...opz, nuovoPasso: false }); corpo().scrollTop = y;
    const di = dati && dati !== "{}" ? [...document.querySelectorAll("#passi button, #passi input, #passi select")].find(x => JSON.stringify(x.dataset) === dati) : null;
    if (di) di.focus({ preventScroll: true });
  }
  function disegna(nuovo = false) {
    if (!d.aperta && !nuovo) return;
    const html = S0.v ? disegnaModulo() : `${c.vedi(p)}${fondo()}`, opz = { indietro: (!!S0.v && !!c.vedi && !c.subito) || !!c.indietro };
    if (nuovo) d.mostra(html, opz); else fermo(html, opz);
  }
  const fondo = () => { const v = (c.comandi ? c.comandi(p) : []).filter(Boolean); return v.length ? `<div class="fondo">${v.map(comando).join("")}</div>` : ""; };
  /* la scheda come sarebbe salvando adesso; null finché manca qualcosa */
  const nuova = () => m.manca && m.manca(S0.v) ? null : m.dopo(S0.v);
  function sotto() { const N = nuova(); return N ? (m.anteprima ? m.anteprima(S0.v, N) : cheCambia(ctx, N)) : ""; }
  function disegnaModulo() {
    return `<h2 class="domanda">${esc(typeof m.titolo === "function" ? m.titolo(S0.v) : m.titolo)}</h2>${m.aiuto ? `<p class="aiuto">${esc(m.aiuto)}</p>` : ""}${moduloHtml(m.campi, S0.v)}
      <p class="cambia-num" role="status">${sotto()}</p><p class="pinmsg err m-manca" role="alert">${esc(S0.msg)}</p>
      <div class="fondo">${m.togli ? comando({ id: "togli", nome: m.togli.nome || "Togli", tono: m.togli.tono ?? "rosso" }) : ""}${comando({ id: "salva", nome: m.si || (c.vedi ? "Salva" : "Aggiungi"), tono: "up" })}</div>`;
  }
  /* cambiato un campo: gli altri seguono sul posto, senza ridisegnare */
  function cambiato(id, finito = false) {
    if (m.cambia) m.cambia(S0.v, id);
    moduloAggiorna(m.campi, S0.v, corpo(), finito); d.pezzo(".cambia-num", sotto()); if (S0.msg) manca("");
  }
  function manca(msg) {
    S0.msg = msg; const el = document.querySelector("#passi .m-manca"); if (!el) return;
    el.textContent = msg; if (msg) el.scrollIntoView({ block: "nearest" });
  }
  const p = {
    disegna,
    modulo() { S0.v = m.valori(); S0.prima = JSON.stringify(S0.v); S0.msg = ""; disegna(true); },
    chiudi: () => d.chiudi(),
    /* fatto: si chiude e la scheda cambia, con «Annulla» per qualche secondo */
    fatto(N, detto, motivo) { if (c.finito) { ctx.salva(N, motivo); return c.finito(S0.v); } d.chiudi(true); ctx.conAnnulla(N, detto, motivo); },
  };
  const d = finestra({
    chiave: "cosa", titolo: ctx.C.name, onChiudi: () => c.chiuso && c.chiuso(),
    modificata: () => !!S0.v && JSON.stringify(S0.v) !== S0.prima,
    onIndietro: () => { if (S0.v && c.vedi && !c.subito) { S0.v = null; disegna(true); } else if (c.indietro) c.indietro(); },
    onInput: e => {
      if (S0.v) { const id = moduloScritto(m.campi, S0.v, e.target); if (id) cambiato(id); } else if (c.scritto) c.scritto(e.target, p);
    },
    onCambio: e => { if (S0.v) { const id = moduloScritto(m.campi, S0.v, e.target); if (id) cambiato(id, true); } else if (c.cambio) c.cambio(e.target, p); },
    onClick: e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return;
      const id = b.dataset.cosa;
      if (S0.v) {
        const campo = moduloTocco(m.campi, S0.v, b); if (campo) return cambiato(campo, true);
        if (id === "togli") return p.fatto(m.togli.dopo(), m.togli.detto);
        if (id !== "salva") return;
        const msg = m.manca ? m.manca(S0.v) : "", N = msg ? null : m.dopo(S0.v);
        return N ? p.fatto(N, m.detto(S0.v, N), m.motivo && m.motivo(S0.v, N)) : manca(msg || "Manca qualcosa: controlla i campi.");
      }
      if (c.tocco && c.tocco(b, p)) return;
      const x = id && c.comandi(p).filter(Boolean).find(k => k.id === id); if (!x) return;
      if (x.id === "modifica" && !x.fai) p.modulo(); else x.fai(p);
    },
  });
  adesso = { disegna: () => disegna(), chiudi: p.chiudi, aperta: () => d.aperta, scrive: () => !!S0.v };
  if (c.vedi && !c.subito) disegna(true); else p.modulo();
  return p;
}
