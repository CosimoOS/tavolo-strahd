/* Un'immagine che diventa un ritratto: la si sposta con il dito, la si ingrandisce con due (o con la rotella, o con il cursore), e se ne tiene
   un quadrato piccolo dentro la cornice. La cornice di un personaggio è lo scudo, quella di una creatura la gemma. Dove va a finire lo dice chi apre
   il foglio: si(testo) lo salva e risponde vero se è andata. Il conto del ritaglio sta in js/regole/ritratti.js. */
import { CORNICI } from "../stemmi.js";
import { INGRANDIMENTO, inizio, pezzo, posa, trascina, zoom } from "../regole/ritratti.js";
import { apriPagina, isola, titolo } from "./pagina.js";

/* quanto resta grande l'immagine, e quanto può pesare: un personaggio si vede anche in grande, le creature sono tante e stanno in un documento solo */
const TAGLIE = { scudo: { punti: 288, peso: 42000 }, gemma: { punti: 176, peso: 17000 } };
export const scegliImmagine = (nome, cl = "b") => `<label class="${cl}">${nome}<input type="file" class="sr" accept="image/*" data-immagine></label>`;

/* l'immagine pronta, oppure (una frase) perché non va */
async function carica(file) {
  const dove = URL.createObjectURL(file), im = new Image(); im.src = dove; let perche = "Questa immagine qui non si apre: salvala come JPG o PNG e riprova";
  try { await im.decode(); if (Math.min(im.naturalWidth, im.naturalHeight) >= 64) return im; perche = "Questa immagine è troppo piccola: scegline una più grande"; } catch (_) { /* un formato che questo browser non conosce */ }
  URL.revokeObjectURL(dove); return perche;
}
function tela(l) {
  const t = document.createElement("canvas"), g = t.getContext("2d"); t.width = t.height = l;
  g.fillStyle = "#1b161f"; g.fillRect(0, 0, l, l); g.imageSmoothingQuality = "high"; return [t, g];   // un'immagine con lo sfondo trasparente lo trova scuro
}
/* il quadrato scelto, piccolo e leggero. Si rimpicciolisce a metà per volta: in un colpo solo i particolari si sgranano */
function riduci(im, q, { punti, peso }) {
  const { sx, sy, lato } = pezzo(q); let l = punti; while (l * 2 <= lato && l < 2000) l *= 2;
  let [t, g] = tela(l); g.drawImage(im, sx, sy, lato, lato, 0, 0, l, l);
  while (l > punti) { l /= 2; const [m, n] = tela(l); n.drawImage(t, 0, 0, l, l); t = m; }
  let testo = ""; for (const k of [.86, .78, .68, .56, .42]) { testo = t.toDataURL("image/jpeg", k); if (testo.length <= peso) break; }
  return testo;
}
/* l'immagine sotto la cornice: grande quanto serve a coprirla, poi spostata e ingrandita */
const posto = q => { const p = posa(q), b = posa({ ...q, z: 1 }); return `width:${b.largo * 100}%;height:${b.alto * 100}%;transform:translate(${p.sinistra / b.largo * 100}%,${p.sopra / b.alto * 100}%) scale(${q.z})`; };

/** Apre il foglio per inquadrare un'immagine. forma: "scudo" o "gemma" · indietro: dove si torna, con o senza ritratto nuovo. */
export async function apriRitratto(ctx, file, { forma = "scudo", si, indietro }) {
  const im = await carica(file); if (typeof im === "string") return ctx.avvisa(im, 6000);
  let q = inizio(im.naturalWidth, im.naturalHeight), salvo = false;
  const c = CORNICI[forma], $ = s => document.querySelector(`#passi ${s}`);
  const mostra = n => { q = n; const i = $(".ritaglio img"), z = $("[data-zoom]"); if (i) i.style.cssText = posto(q); if (z) z.value = q.z; };
  const p = apriPagina(ctx, {
    sulPosto: true, indietro, chiuso: () => URL.revokeObjectURL(im.src),
    vedi: () => isola(ctx, `${titolo(ctx, "Inquadra l'immagine")}<p class="poco aiuta">Trascinala per spostarla, e ingrandiscila finché riempie la cornice.</p>
      <div class="ritaglio" tabindex="0" data-mk="ritaglio" role="group" aria-label="L'immagine nella cornice: con le frecce si sposta, con più e meno si ingrandisce"><img src="${im.src}" alt="" draggable="false" style="${posto(q)}">
        <svg viewBox="${c.riquadro}" aria-hidden="true"><path d="${c.intorno}${c.d}" fill-rule="evenodd" fill="#0a070c" opacity=".72"/><path d="${c.d}" fill="none" stroke="url(#t-${c.filo})" stroke-width="2.400"/></svg></div>
      <label class="zoom"><span>Ingrandisci</span><input type="range" min="1" max="${INGRANDIMENTO}" step=".01" value="${q.z}" data-zoom></label>`),
    comandi: () => [{ id: "usa", nome: salvo ? "Salvo…" : "Usa questa", tono: "up", spento: salvo, fai: usa }],
    scritto(el) { if (el.dataset.zoom !== undefined) mostra(zoom(q, +el.value)); },
  });
  async function usa() {
    salvo = true; p.disegna();
    const fatto = await si(riduci(im, q, TAGLIE[forma])); salvo = false;
    if (!$(".ritaglio")) return;   // intanto il foglio si è chiuso
    if (fatto) indietro(); else p.disegna();
  }
  prendi($(".ritaglio"), () => q, mostra);
}

/* con un dito si sposta; con due si ingrandisce attorno al punto che c'è in mezzo, che intanto si può spostare */
function prendi(el, quale, mostra) {
  const dita = new Map(), qui = (e, r) => ({ x: (e.x - r.left) / r.width, y: (e.y - r.top) / r.height });
  el.onpointerdown = e => { if (e.button) return; try { el.setPointerCapture(e.pointerId); } catch (_) {} dita.set(e.pointerId, { x: e.clientX, y: e.clientY }); el.classList.add("preso"); };
  el.onpointermove = e => {
    const era = dita.get(e.pointerId); if (!era) return;
    const ora = { x: e.clientX, y: e.clientY }, r = el.getBoundingClientRect(), altro = [...dita].find(([id]) => id !== e.pointerId);
    if (!altro) mostra(trascina(quale(), (ora.x - era.x) / r.width, (ora.y - era.y) / r.height));
    else {
      const a = altro[1], tra = t => ({ x: (t.x + a.x) / 2, y: (t.y + a.y) / 2, l: Math.max(1, Math.hypot(t.x - a.x, t.y - a.y)) }), m = tra(era), n = tra(ora);
      mostra(zoom(trascina(quale(), (n.x - m.x) / r.width, (n.y - m.y) / r.height), quale().z * n.l / m.l, qui(n, r)));
    }
    dita.set(e.pointerId, ora);
  };
  el.onpointerup = el.onpointercancel = e => { dita.delete(e.pointerId); if (!dita.size) el.classList.remove("preso"); };
  el.addEventListener("wheel", e => { e.preventDefault(); mostra(zoom(quale(), quale().z * Math.exp(-e.deltaY / (e.ctrlKey ? 90 : 420)), qui({ x: e.clientX, y: e.clientY }, el.getBoundingClientRect()))); }, { passive: false });
  el.onkeydown = e => {
    const v = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, -.04], ArrowDown: [0, .04] }[e.key], z = { "+": 1.1, "=": 1.1, "-": 1 / 1.1 }[e.key];
    if (v || z) { e.preventDefault(); e.stopPropagation(); mostra(v ? trascina(quale(), ...v) : zoom(quale(), quale().z * z)); }
  };
}
