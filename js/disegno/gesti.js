/* Il gesto che fa un'icona del menu quando la si tocca: lo scudo si alza, le spade si incrociano, i dadi rotolano. Uno per icona, sotto il mezzo secondo.
   Si chiama dopo che la pagina è cambiata: ridisegnandola si perderebbe il punto attorno a cui gira.
   Si muovono solo posizione e trasparenza, così il telefono non ridisegna niente e la pagina cambia intanto, senza aspettare.
     parti: quali pezzi del disegno, contati da 0 (se manca, l'icona intera) · da: attorno a che punto gira, nel riquadro 24 × 24 */
const MORBIDO = "cubic-bezier(.4,.1,.35,1)", t = (transform, offset) => offset === undefined ? { transform } : { transform, offset };

export const GESTI = {
  scheda: [{ ms: 420, pose: [t("none"), t("translateY(2px) scale(.88)", .25), t("translateY(-3px) scale(1.14)", .6), t("none")] }],
  scontro: [
    { ms: 420, parti: [0, 1, 2, 3], pose: [t("none"), t("translate(-2.500px,-2.500px) rotate(-10deg)", .35), t("translate(1px,1px) rotate(3deg)", .65), t("none")] },
    { ms: 420, parti: [4, 5, 6, 7], pose: [t("none"), t("translate(2.500px,-2.500px) rotate(10deg)", .35), t("translate(-1px,1px) rotate(-3deg)", .65), t("none")] }],
  magia: [
    { ms: 480, parti: [0], pose: [t("none"), t("rotate(45deg) scale(.72)", .4), t("rotate(98deg) scale(1.08)", .75), t("rotate(90deg)")] },
    { ms: 480, parti: [1, 2, 3, 4], pose: [{ opacity: 1 }, { opacity: 0, offset: .3 }, { opacity: 0, offset: .5 }, { opacity: 1 }] }],
  dadi: [{ ms: 480, pose: [t("none"), t("translateY(-5px) rotate(150deg)", .4), t("translateY(1px) rotate(340deg)", .8), t("translateY(0) rotate(360deg)")] }],
  abilita: [{ ms: 480, pose: [t("none"), t("perspective(120px) rotateY(200deg) scale(1.1)", .55), t("perspective(120px) rotateY(360deg) scale(1)")] }],
  zaino: [{ ms: 440, da: "12px 22px", pose: [t("none"), t("scale(1.1,.86)", .22), t("translateY(-4px) scale(.95,1.07)", .52), t("scale(1.05,.95)", .8), t("none")] }],
  penna: [{ ms: 460, da: "3px 21px", pose: [t("none"), t("translate(-2px,1px) rotate(-9deg)", .2), t("translate(1px,0) rotate(6deg)", .42), t("translate(2px,1px) rotate(-7deg)", .64), t("translate(3px,0) rotate(3deg)", .82), t("none")] }],
  tavolo: [{ ms: 420, da: "12px 22px", pose: [t("none"), t("scale(1.06,.78)", .3), t("scale(.97,1.1)", .65), t("none")] }],
  bestiario: [{ ms: 460, da: "12px 20px", pose: [t("none"), t("rotate(-13deg) scale(1.06)", .25), t("rotate(11deg) scale(1.06)", .52), t("rotate(-5deg)", .77), t("none")] }],
  boccetta: [
    { ms: 480, da: "12px 2px", pose: [t("none"), t("rotate(18deg)", .25), t("rotate(-14deg)", .5), t("rotate(7deg)", .75), t("none")] },
    { ms: 480, parti: [2], da: "12px 16px", pose: [t("none"), t("rotate(-16deg)", .3), t("rotate(13deg)", .56), t("rotate(-6deg)", .8), t("none")] }],
  campagna: [{ ms: 440, pose: [t("none"), t("scale(.62,1.04)", .35), t("scale(1.1,.98)", .7), t("none")] }],
};

/** Fa fare il gesto all'icona di un pulsante del menu. Chi ha chiesto meno movimento non lo vede. */
export function gesto(pulsante, figura) {
  const svg = pulsante && pulsante.querySelector("svg"), g = GESTI[figura];
  if (!svg || !g || !svg.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  svg.getAnimations({ subtree: true }).forEach(a => a.cancel());   // toccata due volte di fila, ricomincia
  for (const { parti, da = "12px 12px", pose, ms } of g) for (const el of parti ? parti.map(i => svg.children[i]) : [svg]) {
    const [x, y] = da.split(" ").map(parseFloat); el.style.transformOrigin = parti ? da : `${x / .24}% ${y / .24}%`;
    el.animate(pose.map(p => ({ easing: MORBIDO, ...p })), ms);   // morbido tra una posa e l'altra: così il gesto riempie tutto il suo tempo
  }
}
