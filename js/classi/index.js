/* Le classi disponibili. Per una classe nuova: un file qui accanto e una riga in questo elenco.
   L'ordine è quello in cui compaiono nella creazione del personaggio; i seguaci restano in fondo (nascono da js/creazioneSeguace.js). */
import artefice from "./artefice.js";
import barbaro from "./barbaro.js";
import bardo from "./bardo.js";
import chierico from "./chierico.js";
import druido from "./druido.js";
import guerriero from "./guerriero.js";
import ladro from "./ladro.js";
import mago from "./mago.js";
import monaco from "./monaco.js";
import paladino from "./paladino.js";
import ranger from "./ranger.js";
import stregone from "./stregone.js";
import warlock from "./warlock.js";
import seguaceEsperto from "./seguace-esperto.js";
import seguaceIncantatore from "./seguace-incantatore.js";
import seguaceGuerriero from "./seguace-guerriero.js";

export const CLASSI = { artefice, barbaro, bardo, chierico, druido, guerriero, ladro, mago, monaco, paladino, ranger, stregone, warlock, "seguace-guerriero": seguaceGuerriero, "seguace-esperto": seguaceEsperto, "seguace-incantatore": seguaceIncantatore };
