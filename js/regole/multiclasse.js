/* Multiclasse (Manuale del Giocatore): che cosa servirebbe per prendere una classe nuova, e che cosa dà a chi la aggiunge dopo la prima.
   Funzioni pure, provate da test/multiclasse.test.js. */
const NOME = { for: "Forza", des: "Destrezza", cos: "Costituzione", int: "Intelligenza", sag: "Saggezza", car: "Carisma" };
/* nome · requisiti (almeno 13): una lista di gruppi, dentro un gruppo basta una caratteristica, i gruppi servono tutti · una riga per presentarla */
export const CLASSI_MANUALE = {
  artefice: ["Artefice", [["int"]], "Inventa e infonde: oggetti magici, costrutti e magia fatta con gli strumenti."],
  barbaro: ["Barbaro", [["for"]], "Furia in battaglia e pelle dura: picchia forte e incassa."],
  bardo: ["Bardo", [["car"]], "Musica, parole e magia: sa fare un po' di tutto."],
  chierico: ["Chierico", [["sag"]], "Magia divina: cura, protegge e punisce."],
  druido: ["Druido", [["sag"]], "Magia della natura e, più avanti, forme animali."],
  guerriero: ["Guerriero", [["for", "des"]], "Maestro di armi e armature, colpo dopo colpo."],
  ladro: ["Ladro", [["des"]], "Furtivo e preciso: colpisce dove fa più male."],
  mago: ["Mago", [["int"]], "Studia la magia arcana dal suo libro degli incantesimi."],
  monaco: ["Monaco", [["des"], ["sag"]], "Arti marziali e ki, senza armatura."],
  paladino: ["Paladino", [["for"], ["car"]], "Guerriero consacrato: armi, cure e colpi divini."],
  ranger: ["Ranger", [["des"], ["sag"]], "Cacciatore ed esploratore, con un po' di magia."],
  stregone: ["Stregone", [["car"]], "Magia innata, che piega a suo piacere."],
  warlock: ["Warlock", [["car"]], "Magia avuta in dono da un patrono potente."],
};
/** La riga che presenta una classe, qui e nella guida alla creazione. */
export const inBreveClasse = id => (CLASSI_MANUALE[id] || [])[2] || "";
/* i gruppi che non arrivano a 13, scritti per chi gioca: "Forza o Destrezza 13" */
const mancanti = (scores, id) => CLASSI_MANUALE[id][1].filter(g => !g.some(k => scores[k] >= 13)).map(g => g.map(k => NOME[k]).join(" o ") + " 13");

/** Le classi nuove per chi ha già le classi `attuali`: { id, nome, testo, ok, manca, inArrivo }.
    Si possono prendere tutte: `manca` dice che cosa chiederebbe il manuale (anche per lasciare la propria), e decide il master.
    `disponibili` sono quelle che l'app conosce; le altre restano segnaposto ("in arrivo") e non si prendono. */
export function classiPrendibili(scores, attuali, disponibili) {
  const proprie = attuali.filter(id => CLASSI_MANUALE[id]).map(id => [id, mancanti(scores, id)]).find(([, m]) => m.length);
  return Object.keys(CLASSI_MANUALE).filter(id => !attuali.includes(id)).map(id => {
    const [nome, , testo] = CLASSI_MANUALE[id], inArrivo = !disponibili.includes(id), m = mancanti(scores, id);
    const manca = proprie ? `${proprie[1].join(", ")} (per lasciare il ${CLASSI_MANUALE[proprie[0]][0]})` : m.join(", ");
    return { id, nome, testo, ok: !inArrivo, manca, ...(inArrivo ? { inArrivo: true } : {}) };
  });
}

/* Che cosa sa usare chi nasce in quella classe · che cosa ne prende chi la aggiunge dopo: meno, e mai i tiri salvezza · quante abilità */
const LEG = "armature leggere", MED = "armature medie", PES = "armature pesanti", SCU = "scudi", SEM = "armi semplici", GUE = "armi da guerra", CORTE = "spade corte", ARN = "arnesi da scasso", INV = "strumenti da inventore";
const COMPETENZE = {
  artefice: [[LEG, MED, SCU, SEM, ARN, INV], [LEG, MED, SCU, ARN, INV], 0],
  barbaro: [[LEG, MED, SCU, SEM, GUE], [SCU, SEM, GUE], 0],
  bardo: [[LEG, SEM, CORTE], [LEG, "uno strumento musicale a tua scelta"], 1],
  chierico: [[LEG, MED, SCU, SEM], [LEG, MED, SCU], 0],
  druido: [[LEG, MED, SCU], [LEG, MED, SCU], 0],
  guerriero: [[LEG, MED, PES, SCU, SEM, GUE], [LEG, MED, SCU, SEM, GUE], 0],
  ladro: [[LEG, SEM, CORTE, ARN], [LEG, ARN], 1],
  mago: [[], [], 0],
  monaco: [[SEM, CORTE], [SEM, CORTE], 0],
  paladino: [[LEG, MED, PES, SCU, SEM, GUE], [LEG, MED, SCU, SEM, GUE], 0],
  ranger: [[LEG, MED, SCU, SEM, GUE], [LEG, MED, SCU, SEM, GUE], 1],
  stregone: [[], [], 0],
  warlock: [[LEG, SEM], [LEG, SEM], 0],
};
const daClasse = (id, dopo) => (COMPETENZE[id] || [[], []])[dopo ? 1 : 0];
/** Le competenze che dà una classe presa dopo quelle di `prima` (in ordine: la prima è quella con cui si è nati), senza quelle che si hanno già. */
export function competenzeInPiu(prima, nuova) {
  const note = new Set(prima.flatMap((id, i) => daClasse(id, i > 0))); if (note.has(GUE)) note.add(CORTE);
  return daClasse(nuova, true).filter(x => !note.has(x));
}
/** Che cosa sa usare chi ha quella classe: per nascita, o presa dopo un'altra (meno cose). */
export const saUsare = (id, dopo = false) => daClasse(id, dopo);
/** Che cosa chiede il manuale per prenderla come seconda classe: «Forza 13 e Carisma 13». */
export const requisitiClasse = id => ((CLASSI_MANUALE[id] || [])[1] || []).map(g => g.map(k => NOME[k]).join(" o ") + " 13").join(" e ");
/** Quante abilità dà una classe presa dopo la prima. */
export const abilitaInPiu = id => (COMPETENZE[id] || [])[2] || 0;
/** Le armature che dà una classe presa dopo la prima, con i nomi delle regole. */
export const armatureInPiu = id => daClasse(id, true).map(x => ({ [LEG]: "leggera", [MED]: "media" })[x]).filter(Boolean);
