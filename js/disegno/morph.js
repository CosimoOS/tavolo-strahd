/* Ridisegnare senza rifare: si confronta la pagina che c'è con quella nuova e si cambia solo ciò che è diverso. Così chi sta scrivendo
   non perde il cursore, chi ha scorso resta dov'era, e un colore che scende lo fa con calma.
   data-mk="…" dà un nome a un pezzo: con un nome diverso il pezzo si rifà da capo, con lo stesso si ritrova anche se ha cambiato posto.
   data-fermo: quello che c'è dentro lo disegna qualcun altro, qui non si tocca. */
const nome = n => n.nodeType === 1 && n.dataset ? n.dataset.mk : undefined;
export function morph(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  if (a.hasAttribute("data-fermo")) return;
  if (a.nodeName === "INPUT") {
    if (a.type === "checkbox" || a.type === "radio") { if (a.checked !== b.hasAttribute("checked")) a.checked = b.hasAttribute("checked"); }
    else if (b.hasAttribute("value") && a !== document.activeElement && a.value !== b.getAttribute("value")) a.value = b.getAttribute("value");
    return;
  }
  if (a.nodeName === "TEXTAREA") { if (a !== document.activeElement && a.value !== b.value) a.value = b.value; return; }
  figli(a, b);
}
function figli(a, b) {
  const noti = new Map([...a.childNodes].filter(nome).map(n => [n.nodeName + nome(n), n]));
  let qui = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = nome(n), v = k ? noti.get(n.nodeName + k) : qui && qui.nodeName === n.nodeName && !nome(qui) ? qui : null;
    if (!v) { a.insertBefore(n, qui); continue; }
    if (v !== qui) a.insertBefore(v, qui); else qui = qui.nextSibling;
    if (k) noti.delete(n.nodeName + k);
    morph(v, n);
  }
  while (qui) { const p = qui.nextSibling; qui.remove(); qui = p; }
}
/** Mette html dentro el, toccando solo ciò che cambia. */
export function metti(el, html) {
  if (el.ultimoHtml === html) return false;
  const n = document.createElement("div"); n.innerHTML = html; figli(el, n); el.ultimoHtml = html; return true;
}
