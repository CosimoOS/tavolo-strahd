/* Le versioni nuove. L'app si apre dalla copia sul telefono (sw.js), quindi la versione appena pubblicata arriva un attimo dopo:
   se si è appena aperta e nessuno ha toccato niente, la pagina si ricarica subito; altrimenti la prossima volta che l'app torna davanti. */
import { ricaricaOra } from "./regole/aggiornamento.js";

export function avviaAggiornamenti({ occupata }) {
  if (!("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker, giaCopia = !!sw.controller, da = performance.now();
  let pronta = false, toccata = false, fatto = false;
  const scrive = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
  const prova = tornata => {
    if (!pronta || fatto || !ricaricaOra({ aperta: performance.now() - da, tornata, toccata, occupata: occupata() || scrive() })) return;
    fatto = true; location.reload();
  };
  document.addEventListener("pointerdown", () => { toccata = true; }, { once: true, capture: true });
  /* la prima volta in assoluto non c'è niente da ricaricare: la pagina è già quella di adesso */
  sw.addEventListener("controllerchange", () => { if (giaCopia) { pronta = true; prova(false); } });
  sw.register("sw.js", { updateViaCache: "none" }).then(r => {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") return;
      prova(true); if (!fatto) r.update().catch(() => {});   // l'app sul telefono resta aperta per giorni: ogni volta che torna davanti si guarda
    });
  }).catch(() => {});
}
