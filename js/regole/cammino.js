/* La pagina «Privilegi» come un cammino: per ogni classe i suoi poteri in ordine di livello, e in fondo il prossimo che arriva.
   Quello che non sale di livello (stili, talenti, razza, background, «Altro») sta sotto, gruppo per gruppo. Funzioni pure. */
import { livelloPrivilegio, livelliDellaClasse, nudo } from "./origine.js";

/* la figura di un potere si sceglie dalle parole del suo nome; se nessuna dice niente, vale il gruppo a cui appartiene */
const PAROLE = [
  [/critic|preda|mira|bersagli|nemico prescelto|colpo (furtivo|preciso)|frecc|arcier|tiro/, "bersaglio"], [/recuper|energie|second[oa] vita|vitalit|resistenza draconica|ristor|cura|guari|robust|tenac/, "battito"],
  [/mani|tocco|guanto/, "mano"], [/impet|fulmin|scatto|raffica|tempest|rapid|velo[cz]/, "fulmine"], [/punizion|fuoco|fiamm|ira\b|furia|draco|infern/, "fiamma"],
  [/divin|sacr|luce|radios|aura|benedi|canalizz|voto|giurament|sole|celest/, "sole"], [/difes|protez|scudo|scherm|armatur|parat|indomit|resist/, "scudo"],
  [/duell|arm[ai] (singol|a due)|spad|attacco extra|attaccant|combatt|manovr|marzial|lame|maestr/, "spade"], [/atlet|movimento|passo|camminat|agil|schiv|elusi|furtiv|nascond|acrobat/, "stivale"],
  [/incantesim|magi[ac]|trucchett|rituale|libro|conoscenz|sapien|lingu|slot|metamagia/, "libro"], [/druid|natur|terren|bosc|esplorat|primord|verde/, "foglia"], [/selvatic|bestia|animal|compagno|totem|lupo/, "zampa"],
  [/ispirazion|bard|canto|music|parole/, "liuto"], [/scurovision|sensi|percep|vista|occhi|senza sonno|trance|fatat|ascendenz/, "stelle"], [/mort|maledi|tenebr|ombr|necro|spirit/, "teschio"],
  [/supplic|patto|patron|segret|arcanum/, "chiave"], [/nobil|posizion|privilegiat|rango/, "corona"], [/ladr|scassin|inganno|travest|maschera/, "maschera"], [/tempo|riposo|attesa/, "clessidra"],
  [/strument|attrezz|artefic|infusion|fucin/, "martello"], [/pugn|disarmat|ki\b|monac/, "pugno"], [/zaino|viaggi|vagabond/, "zaino"],
];
const DEL_GRUPPO = { stile: "spada", talento: "stella", razza: "sole", background: "pergamena", altro: "stelle" };
/** Il nome di una delle figure (js/disegno/figure.js) per un potere. */
export function figuraDi(nome, gruppo = "") {
  const k = nudo(nome), p = PAROLE.find(([r]) => r.test(k));
  return p ? p[1] : DEL_GRUPPO[gruppo] || "stella";
}
const passaggio = n => /^(aumento dei punteggi|versatilit)/i.test(n);

/** poteri: C.gruppiPrivilegi · risorse: tabellaRisorse · quando: { nome → "azione bonus" }.
    { classi: [{ id, nome, livello, sotto, poteri, poi }], altri: [{ id, titolo, poteri }] }
    potere: { apri, nome, testo, liv, da, quando, figura, usi: la risorsa che lo conta o null } */
export function cammino(C, S, X, { risorse = [], quando = {} } = {}) {
  const gruppi = C.gruppiPrivilegi(X.L, X, S), parti = C.partiDi(S);
  const potere = (g, i, da = "") => ([nome, testo, info], j) => {
    const vero = info.n0 || nome, k = nudo(vero), usi = risorse.find(r => nudo(r.nome) === k) || null, suo = info.d0 || g.id;
    return { apri: `priv:${i}.${j}`, nome, testo, liv: info.da === "scheda" ? livelloPrivilegio(C, S, suo, vero) : 0, da, quando: quando[k] || "", figura: figuraDi(vero, g.id), usi };
  };
  const diClasse = new Set(), classi = parti.map(p => {
    const poteri = gruppi.flatMap((g, i) => { if (g.id.split(".")[0] !== p.id) return []; diClasse.add(g.id); return g.voci.map(potere(g, i, g.id === p.id ? "" : g.titolo)); });
    /* chi non dice il suo livello (scritto a mano, scelto dentro un altro) resta dopo quelli che lo dicono */
    const ordine = poteri.map((x, i) => [x, i]).sort(([a, i], [b, j]) => (a.liv || 99) - (b.liv || 99) || i - j).map(x => x[0]);
    const ne = livelliDellaClasse(C, S, p).filter(v => !v.ora && !passaggio(v.nome)), primo = ne.length ? Math.min(...ne.map(v => v.livello)) : 0, n = ne.find(v => v.livello === primo);
    return { id: p.id, nome: p.cl.nome, livello: p.lv, sotto: p.sub.nome || "", poteri: ordine, poi: n ? { nome: n.nome, testo: n.testo, liv: primo, da: n.da, figura: figuraDi(n.nome, p.id), gruppo: n.gruppo } : null };
  });
  const altri = gruppi.map((g, i) => ({ id: g.id, titolo: g.titolo, poteri: g.voci.map(potere(g, i)) })).filter(g => !diClasse.has(g.id) && g.poteri.length);
  return { classi: classi.filter(c => c.poteri.length || c.poi), altri };
}
