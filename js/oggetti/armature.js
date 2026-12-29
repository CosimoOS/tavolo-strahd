/* Le armature delle regole libere (SRD): solo i dati, senza dipendere da niente. Le usano regole/armature.js e il dizionario degli oggetti.
   [nome, come si riconosce in un testo, CA di base, Destrezza]. des: "si" tutta la Destrezza · "max2" al massimo +2 · "no" niente.
   L'ordine conta: prima i nomi più lunghi. */
export const ARMATURE = [
  ["Cuoio borchiato", /cuoio\s+borchiato/, 12, "si"],
  ["Armatura di cuoio", /\bcuoio\b/, 11, "si"],
  ["Armatura imbottita", /\bimbottita\b/, 11, "si"],
  ["Armatura di pelle", /\bpelle\b/, 12, "max2"],
  ["Giaco di maglia", /giaco\s+di\s+maglia/, 13, "max2"],
  ["Corazza di scaglie", /corazza\s+(di|a)\s+scaglie/, 14, "max2"],
  ["Corazza di piastre", /corazza\s+di\s+piastre/, 14, "max2"],
  ["Mezza armatura", /mezza\s+armatura/, 15, "max2"],
  ["Corazza ad anelli", /corazza\s+ad\s+anelli/, 14, "no"],
  ["Cotta di maglia", /cotta\s+di\s+maglia/, 16, "no"],
  ["Corazza a strisce", /corazza\s+a\s+strisce/, 17, "no"],
  ["Armatura completa", /armatura\s+completa/, 18, "no"],
];

/** A parole, che CA dà un'armatura o uno scudo: «La tua CA diventa 14 più la Destrezza, fino a +2.» */
export function comeDifende({ tipo, base, des, bonus = 0 }) {
  if (tipo === "scudo") return `+${base + bonus} alla Classe Armatura finché lo imbracci. Occupa una mano.`;
  const ca = base + bonus;
  if (des === "si") return `Armatura leggera: la tua CA diventa ${ca} più la Destrezza.`;
  if (des === "max2") return `Armatura media: la tua CA diventa ${ca} più la Destrezza, che conta al massimo +2.`;
  return `Armatura pesante: la tua CA diventa ${ca}. La Destrezza non conta.`;
}
