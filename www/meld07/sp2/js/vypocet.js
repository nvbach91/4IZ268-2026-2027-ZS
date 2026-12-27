/*
 * vypocet.js – výpočty bez práce s DOM
 *
 * Bude obsahovat:
 * - týdenní kilometry
 * - reálnou spotřebu: spodní hodnota WLTP z auta.json (spotrebaWltpKwh)
 *   × koeficient reálného provozu (výchozí 1,2) × koeficient ročního období
 *   (jaro 1,1 / léto 1,0 / podzim 1,1 / zima 1,3)
 * - počet nabíjení za týden a dobu jednoho nabíjení
 * - náklady za týden, měsíc a rok a srovnání s benzinovým autem
 * - simulaci stavu baterie po dnech pro graf
 */
