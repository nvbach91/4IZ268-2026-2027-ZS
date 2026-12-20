// ===== NASTAVENÍ =====
const FIREBASE_URL = '';   
const VELIKOST = 20;       // hrací plocha 20 x 20 políček
const POLICKO = 20;        // velikost políčka v pixelech

// ===== PROMĚNNÉ HRY =====
let had = [];              // políčka hada, první je hlava
let smerX = 1;
let smerY = 0;
let jidlo = {};
let skore = 0;
let rychlost = 120;
let casovac = null;
let jmeno = '';
let rekord = 0;            // načíst z localStorage



