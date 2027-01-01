/* L'inventario come si legge: sezione per sezione, che cosa dice ogni riga e che cosa vuol dire il suo interruttore. Funzioni pure, provate da
   test/inventario.test.js. Come si disegna sta in js/pagine/gioco.js, i fogli in js/cose/. */
import { conMano } from "./aMano.js";
import { armaDellInventario, danniDetti } from "./attacchi.js";
import { sg } from "./base.js";
import { definizione } from "./oggetti.js";
import { figuraOggetto, sagoma } from "./qualeFigura.js";
import { SEZIONI, zainoASezioni } from "./sezioni.js";
import { maxSintonia, rigaZaino, righeZaino } from "./zaino.js";

const inFila = (...v) => v.filter(Boolean).join(", "), virgole = t => t.replaceAll(" · ", ", ");

/* una riga: { apri, i, nome, n, d, figura, detto, comando, acceso }. comando: "pronta" per un'arma, "addosso" per ciò che si porta, "" se non c'è
   niente da accendere. detto: la riga piccola, senza la parola dell'interruttore */
function riga(S, X, r, tenuto) {
  const a = r.arma ? armaDellInventario(S, X, r.t) : null, comando = a ? "pronta" : r.indossa ? "addosso" : "", numeri = a && a.n;
  const che = tenuto(r) ? "il gruppo non sa che cos'è" : numeri ? inFila(`${sg(numeri.hit)}, ${danniDetti(numeri)}`, virgole(r.resto)) : virgole(r.sotto);
  return { apri: r.i < 0 ? `atk:${r.atk}` : `ogg:${r.i}`, i: r.i, t: r.t, nome: r.nome, n: r.n, d: r.d, figura: a ? sagoma(S, r.t, !!(numeri && numeri.ranged)) : figuraOggetto(r.nome, r.d),
    detto: inFila(che, r.sintonia && "in sintonia"), comando, acceso: a ? a.pronta : r.addosso };
}
const PAROLE = ["nessuno", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci"], aParole = n => PAROLE[n] || String(n);
/* i posti della sintonia: chi c'è, e quanti sono liberi */
function postiSintonia(C, S) {
  const max = maxSintonia(S, C), suoi = (S.attuned || []).map(t => { const nome = rigaZaino(t, []).nome; return { nome, figura: figuraOggetto(nome, definizione(S, t)) }; }), n = suoi.length, oltre = n - max;
  const detto = oltre > 0 ? `${oltre === 1 ? "una" : aParole(oltre)} di troppo: ${max === 1 ? "il posto è uno" : max ? `i posti sono ${aParole(max)}` : "non ci sono posti"}` : n ? suoi.map(x => x.nome).join(", ") : !max ? "nessun posto" : max === 1 ? "un posto libero" : `${aParole(max)} posti liberi`;
  return { n, max, troppe: oltre > 0, detto, posti: [...suoi, ...Array(Math.max(0, -oltre)).fill(null)] };
}
/** Quanti oggetti in sintonia si reggono, corretto a mano: la scheda nuova. Se torna quello che le regole danno già, la correzione sparisce. */
export function conPosti(S, C, n) { const suoi = maxSintonia({ ...S, mano: null }, C), v = Math.max(0, Math.min(20, n)); return conMano(S, "sintonia", "max", v === suoi ? null : v); }
/* una sezione di partenza senza niente dentro non serve vederla; una fatta o chiamata da chi gioca sì, anche appena nata */
const siVede = s => s.righe.length > 0 || !SEZIONI.some(x => x.id === s.id && x.nome === s.nome);
/** Tutto l'inventario: { sezioni: [{ id, nome, parola, righe }], sintonia: { n, max, posti, detto, troppe }, caAMano }.
    parola: che cosa vuol dire l'interruttore, da scrivere una volta accanto al titolo; se nella sezione ce ne sono di due tipi è vuota, e lo dice
    ogni riga accesa. caAMano: la CA scritta a mano, se nessuno ha ancora detto che cosa ha addosso. tenuto(r): il gruppo non sa che cos'è. */
export function inventario(C, S, X, { tenuto = () => false } = {}) {
  const sezioni = zainoASezioni(S).filter(siVede).map(({ id, nome, righe }) => {
    const v = righe.map(r => riga(S, X, r, tenuto)), che = [...new Set(v.map(r => r.comando).filter(Boolean))], parola = che.length === 1 ? che[0] : "";
    return { id, nome, parola, righe: parola ? v : v.map(r => r.acceso ? { ...r, detto: inFila(r.detto, r.comando) } : r) };
  });
  return { sezioni, sintonia: postiSintonia(C, S), caAMano: Array.isArray(S.indossati) ? null : S.ca };
}

/* chi può metterla in sintonia, o come: «solo un druido», «di notte e all'aperto» */
const chiPuo = d => d.sint === true || d.sint === "sì" || !d.sint ? "" : /^sì, /.test(d.sint) ? d.sint.slice(4) : `solo ${d.sint}`;
/** Le cose che si possono mettere in sintonia, o che lo sono già: [{ i, t, nome, d, figura, sintonia, detto }]. */
export const conSintonia = S => righeZaino(S).filter(r => r.sintonia || (r.d && r.d.sint)).map(r => ({ i: r.i, t: r.t, nome: r.nome, d: r.d, figura: figuraOggetto(r.nome, r.d), sintonia: r.sintonia, detto: r.d ? inFila(r.d.raro, chiPuo(r.d)) : "da descrivere" }));
