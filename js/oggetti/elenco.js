/* Il dizionario degli oggetti: tutto quello che l'app sa descrivere da sola. Le cose comuni e quelle magiche stanno nei loro elenchi;
   armi e armature si descrivono dai loro numeri (regole/armi.js, oggetti/armature.js), le dotazioni da quello che hanno dentro.
   Chi le cerca è regole/oggetti.js. Provato da test/oggetti.test.js. */
import { INFUSI } from "./infusioni.js";
import { ARMI } from "../regole/armi.js";
import { ARMATURE, comeDifende } from "./armature.js";
import { DOTAZIONI } from "../regole/equipaggiamento.js";
import { DOTAZIONE, FOCUS, MUNIZIONI, STRUMENTI } from "./comuni.js";
import { ARMI_MAGICHE, BACCHETTE, DA_PORTARE, DEL_GRUPPO, DIFESE, INDOSSATI, POZIONI } from "./magici.js";
import { MAGICI_ALTRI } from "./magiciAltri.js";
import { MAGICI_MANUALI } from "./magiciManuali.js";

/* quanto costano, in monete d'oro se non è scritto altro, e come si chiamano in inglese */
const PREZZI = { "Ascia": [5, "Handaxe"], "Bastone ferrato": ["2 ma", "Quarterstaff"], "Falcetto": [1, "Sickle"], "Giavellotto": ["5 ma", "Javelin"], "Lancia": [1, "Spear"], "Martello leggero": [2, "Light hammer"], "Mazza": [5, "Mace"], "Pugnale": [2, "Dagger"],
  "Randello": ["1 ma", "Club"], "Randello pesante": ["2 ma", "Greatclub"], "Arco corto": [25, "Shortbow"], "Balestra leggera": [25, "Light crossbow"], "Dardo": ["5 mr", "Dart"], "Fionda": ["1 ma", "Sling"], "Alabarda": [20, "Halberd"], "Ascia bipenne": [30, "Greataxe"],
  "Ascia da battaglia": [10, "Battleaxe"], "Falcione": [20, "Glaive"], "Frusta": [2, "Whip"], "Lancia da cavaliere": [10, "Lancia da giostra"], "Maglio": [10, "Maul"], "Martello da guerra": [15, "Warhammer"], "Mazzafrusto": [10, "Flail"], "Morning star": [15, "Stella del mattino"],
  "Picca": [5, "Pike"], "Piccone da guerra": [5, "War pick"], "Scimitarra": [25, "Scimitar"], "Spada corta": [10, "Shortsword"], "Spada lunga": [15, "Longsword"], "Spadone": [50, "Greatsword"], "Stocco": [25, "Rapier"], "Tridente": [5, "Trident"],
  "Arco lungo": [50, "Longbow"], "Balestra a mano": [75, "Hand crossbow"], "Balestra pesante": [50, "Heavy crossbow"], "Cerbottana": [10, "Blowgun"] };
const PREZZI_ARMATURE = { "Armatura imbottita": [5, "Padded armor"], "Armatura di cuoio": [10, "Leather armor"], "Cuoio borchiato": [45, "Studded leather", "Armatura di cuoio borchiato"], "Armatura di pelle": [10, "Hide armor"], "Giaco di maglia": [50, "Chain shirt"], "Corazza di scaglie": [50, "Scale mail"],
  "Corazza di piastre": [400, "Breastplate"], "Mezza armatura": [750, "Half plate"], "Corazza ad anelli": [30, "Ring mail"], "Cotta di maglia": [75, "Chain mail"], "Corazza a strisce": [200, "Splint armor"], "Armatura completa": [1500, "Plate armor"] };
const mo = c => typeof c === "number" ? `${c} mo` : c;
const danni = a => a.dice[1] === 1 ? "1 danno" : `${a.dice[0]}d${a.dice[1]} danni`;

const armi = ARMI.filter(a => PREZZI[a.n]).map(a => ({ n: a.n, tipo: "arma", costo: mo(PREZZI[a.n][0]), di: PREZZI[a.n].slice(1), arma: { da: a.n, magic: 0 },
  t: `Arma ${a.cat}: ${danni(a)} ${a.t.toLowerCase()}.${a.ab === "fin" ? " Accurata: usi Forza o Destrezza, la migliore." : ""}${a.note ? ` ${a.note.charAt(0).toUpperCase()}${a.note.slice(1)}.` : ""}` }));
const armature = ARMATURE.map(([n, , base, des]) => ({ n, tipo: "armatura", costo: mo(PREZZI_ARMATURE[n][0]), di: PREZZI_ARMATURE[n].slice(1), t: comeDifende({ tipo: "armatura", nome: n, base, des, bonus: 0 }) }));
const scudo = { n: "Scudo", tipo: "scudo", costo: "10 mo", di: ["Scudo di legno", "Shield"], t: comeDifende({ tipo: "scudo", base: 2 }) };
const dotazioni = Object.entries(DOTAZIONI).map(([n, dentro]) => ({ n, tipo: "dotazione", t: `Dentro ci sono: ${dentro.map(x => x.charAt(0).toLowerCase() + x.slice(1)).join(", ")}.`, di: [n.replace("Dotazione", "Zaino")], dentro }));

export const ELENCO_OGGETTI = [...DEL_GRUPPO, ...DOTAZIONE, ...FOCUS, ...MUNIZIONI, ...STRUMENTI, ...dotazioni, ...armi, ...armature, scudo, ...POZIONI, ...INDOSSATI, ...DA_PORTARE, ...BACCHETTE, ...ARMI_MAGICHE, ...DIFESE, ...INFUSI, ...MAGICI_ALTRI, ...MAGICI_MANUALI];
