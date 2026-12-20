/*
 * api.js – komunikace s externími službami (AJAX)
 *
 * Bude obsahovat:
 * - načtení seznamu aut ze souboru data/auta.json
 * - Nominatim: vyhledání adresy (/search) po Enteru nebo tlačítku Hledat,
 *   zpětné vyhledání adresy po kliknutí do mapy (/reverse)
 *   (max. 1 dotaz za sekundu, bez našeptávání, výsledky do mezipaměti)
 * - OSRM: výpočet trasy domov -> práce (vzdálenost, doba jízdy, geometrie)
 *
 * Dokumentace:
 *   https://nominatim.org/release-docs/latest/api/Search/
 *   https://project-osrm.org/docs/v5.24.0/api/
 */
