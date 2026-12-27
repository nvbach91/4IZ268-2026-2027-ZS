/*
  Kontrola složení kosmetiky: celá logika stránky index.html

  Co aplikace dělá: najde kosmetický produkt, ukáže jeho složení a označí složky,
  kterým se chce uživatel vyhnout. Produkty si může uložit do seznamu Moje produkty.
  API: Open Beauty Facts (https://world.openbeautyfacts.org), bez klíče, odpověď je JSON.
  localStorage: dva seznamy, nežádoucí složky (texty) a uložené produkty (objekty).

  Průběh: uživatel napíše text → kontrola (validace) → fetch → karty
  → klik na kartu → detail se složením → Uložit → seznam v localStorage

  Obsah souboru:
  1. Nastavení (adresa API, klíče pro localStorage, regulární výrazy)
  2. Prvky stránky (podle id z index.html)
  3. Pomocné funkce (localStorage, tvorba prvků)
  4. Hledání (kontrola, fetch, karty)
  5. Detail produktu (složení a zvýraznění)
  6. Moje produkty (uložené produkty)
  7. Nežádoucí složky
  8. Spuštění
*/

// (() => { ... })() = funkce, která se hned sama spustí (IIFE)
// Proč: proměnné a funkce zůstanou uvnitř, nejsou ve window a nemíchají se s jinými skripty
(() => {
  // ===== 1. Nastavení =====
  // Hodnoty, které se za běhu nemění. Jsou na jednom místě, aby se daly snadno najít

  // Adresa databáze Open Beauty Facts (bez API klíče)
  const API = "https://world.openbeautyfacts.org";
  // Pole, která chci od API: kód, název, značka, složení a fotka (nic dalšího nestahuji)
  const API_FIELDS = "code,product_name,brands,ingredients_text,image_front_url";
  // Klíče, pod kterými jsou seznamy uložené v localStorage
  // (texty klíčů neměním, jinak by se ztratila už uložená data)
  const UNWANTED_KEY = "kosmetika-nezadouci";
  const PRODUCTS_KEY = "kosmetika-produkty";
  // Regulární výraz pro samé číslice: ^ = začátek, \d = číslice, + = jedna nebo víc, $ = konec
  const ONLY_DIGITS = /^\d+$/;
  // Čárový kód: {8,14} = 8 až 14 číslic, díky ^ a $ nesmí být v textu nic jiného
  const BARCODE = /^\d{8,14}$/;

  // ===== 2. Prvky stránky =====
  // querySelector("#id") vrátí prvek s daným id, hledám ho jen jednou a pak používám proměnnou

  // Sekce Vyhledat produkt: formulář, pole, tlačítko, chyba, spinner, zpráva a místo pro karty
  const search = {
    form: document.querySelector("#search-form"),
    input: document.querySelector("#search-input"),
    button: document.querySelector("#search-button"),
    error: document.querySelector("#search-error"),
    loading: document.querySelector("#loading"),
    message: document.querySelector("#search-message"),
    results: document.querySelector("#results"),
  };
  // Sekce Detail produktu
  const detail = {
    section: document.querySelector("#detail"),
    image: document.querySelector("#detail-image"),
    name: document.querySelector("#detail-name"),
    meta: document.querySelector("#detail-meta"),
    summary: document.querySelector("#detail-summary"),
    ingredients: document.querySelector("#detail-ingredients"),
    save: document.querySelector("#detail-save"),
    close: document.querySelector("#detail-close"),
  };
  // Sekce Nežádoucí složky
  const unwanted = {
    form: document.querySelector("#unwanted-form"),
    input: document.querySelector("#unwanted-input"),
    error: document.querySelector("#unwanted-error"),
    list: document.querySelector("#unwanted-list"),
  };
  // Sekce Moje produkty
  const saved = {
    list: document.querySelector("#saved-list"),
    empty: document.querySelector("#saved-empty"),
  };

  // ===== 3. Pomocné funkce =====
  // Malé funkce, které používá víc částí stránky, a data, která si stránka pamatuje

  // Načte seznam z localStorage
  // Dostane: klíč (text). Vrátí: pole, a když tam nic není nebo jsou data poškozená, prázdné pole []
  // Proč JSON.parse: localStorage umí jen text, JSON.parse z něj udělá zpátky pole
  // Proč try/catch: JSON.parse u poškozeného textu vyhodí chybu, stránka ale musí fungovat dál
  function loadList(key) {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      // Když je to pole, vrátím ho, jinak vrátím prázdné (prázdný klíč dá null, to pole není)
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  // Co si stránka pamatuje: nežádoucí složky a uložené produkty (načtené z localStorage)
  // let = po odebrání položky se do proměnné uloží nové pole
  // filter = nechám jen správné položky, poškozená data by jinak rozbila stránku
  // Nežádoucí složky: jen texty
  let unwantedIngredients = loadList(UNWANTED_KEY).filter(
    (item) => typeof item === "string",
  );
  // Produkty: jen objekty, které mají složení jako text
  // null musím vyloučit zvlášť, protože typeof null je taky "object"
  let savedProducts = loadList(PRODUCTS_KEY).filter(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      typeof item.ingredients === "string",
  );
  let openProduct = null; // produkt, který je teď v detailu (null = detail je zavřený)

  // Vytvoří nový prvek, na stránku ho ale ještě nevloží
  // Dostane: značku (např. "li"), třídu a text. Vrátí: hotový prvek
  // Proč textContent a ne innerHTML: text z API se vloží jako obyčejný text, cizí HTML se nespustí
  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
  }

  // Vytvoří tlačítko
  // Dostane: třídu, text a funkci, která se spustí po kliknutí. Vrátí: hotové tlačítko
  // type="button" = tlačítko neodešle formulář
  function createButton(className, text, onClick) {
    const button = makeElement("button", className, text);
    button.type = "button";
    button.addEventListener("click", onClick);
    return button;
  }

  // Vytvoří fotku produktu pro kartu i detail
  // Dostane: produkt. Vrátí: prvek img, nebo šedý blok „Bez obrázku“, když fotka chybí
  function createImage(product) {
    if (product.image === "") {
      return makeElement("span", "card-image", "Bez obrázku");
    }
    const image = document.createElement("img");
    image.className = "card-image";
    // error = fotku se nepodařilo načíst, místo rozbitého obrázku dám šedý blok
    image.addEventListener("error", () => {
      image.replaceWith(makeElement("span", "card-image", "Bez obrázku"));
    });
    image.src = product.image;
    // alt popisuje obrázek pro čtečku
    image.alt = `Fotografie produktu ${product.name}`;
    // loading="lazy" = prohlížeč fotku načte, až když je blízko viditelné části stránky
    image.loading = "lazy";
    return image;
  }

  // ===== 4. Hledání =====
  // Od odeslání formuláře po karty výsledků: validateSearch → findProducts → createCard

  // Zkontroluje text z pole hledání
  // Dostane: text bez mezer na krajích. Vrátí: text chyby, nebo "", když je vše v pořádku
  function validateSearch(text) {
    if (text === "") {
      return "Zadejte název, značku nebo čárový kód.";
    }
    // Samá čísla, ale ne 8 až 14 číslic = špatný čárový kód
    if (ONLY_DIGITS.test(text) && !BARCODE.test(text)) {
      return "Čárový kód musí mít 8–14 číslic.";
    }
    if (text.length < 2) {
      return "Název musí mít alespoň 2 znaky.";
    }
    return "";
  }

  // Převede produkt z API na jednodušší objekt, se kterým pracuje zbytek stránky
  // Dostane: produkt z API. Vrátí: objekt { code, name, brand, ingredients, image }
  // || = když je hodnota vlevo prázdná nebo chybí, použije se ta vpravo
  function simplifyProduct(data) {
    return {
      code: data.code,
      name: data.product_name || "Neznámý název",
      brand: data.brands || "Neznámá značka",
      ingredients: data.ingredients_text || "",
      image: data.image_front_url || "",
    };
  }

  // Stáhne produkty z API
  // Dostane: zkontrolovaný text. Vrátí: pole produktů (může být prázdné), při chybě vyhodí Error
  // Proč async/await: na odpověď se čeká, ale stránka se mezitím nezasekne
  async function findProducts(text) {
    // Podmínka ? A : B = čárový kód se ptá na jeden produkt (A), jiný text hledá nejvýš 20 produktů (B)
    // encodeURIComponent upraví mezery, diakritiku a znaky jako &, aby nerozbily adresu
    const url = BARCODE.test(text)
      ? `${API}/api/v2/product/${text}.json?fields=${API_FIELDS}`
      : `${API}/cgi/search.pl?search_simple=1&action=process&json=1&page_size=20&fields=${API_FIELDS}&search_terms=${encodeURIComponent(text)}`;
    // fetch pošle dotaz, await počká na odpověď serveru, bez internetu fetch vyhodí chybu
    const response = await fetch(url);
    // response.ok = stav 200 až 299. Stav 404 vrací API u neznámého čárového kódu,
    // to není chyba, produkt jen neexistuje, proto 404 pustím dál
    // Jiná chyba serveru = Error("api"), zachytí ho catch v onSearch a ukáže hlášku o databázi
    if (!response.ok && response.status !== 404) {
      throw new Error("api");
    }
    // Odpověď je JSON, json() z ní udělá objekt
    const data = await response.json();
    // Čárový kód: status 1 = produkt nalezen, vrátím pole s jedním produktem, jinak prázdné pole
    if (BARCODE.test(text)) {
      return data.status === 1 ? [simplifyProduct(data.product)] : [];
    }
    // Hledání: map zavolá simplifyProduct pro každý produkt a vrátí nové pole
    // Když v odpovědi pole products chybí, vrátím prázdné pole (= nic nenalezeno)
    return Array.isArray(data.products) ? data.products.map(simplifyProduct) : [];
  }

  // Obslouží odeslání formuláře hledání (Enter nebo tlačítko Hledat)
  // Dostane: událost submit. Nic nevrací, mění karty, zprávy, spinner a detail na stránce
  // Proč async: uvnitř čekám pomocí await na data z API
  async function onSearch(event) {
    // preventDefault = stránka se po odeslání znovu nenačte
    event.preventDefault();
    // Úklid: replaceChildren() bez parametrů smaže staré karty, smažu i starou zprávu
    // Dělám to před kontrolou, takže staré výsledky zmizí i při chybě v textu
    search.results.replaceChildren();
    search.message.textContent = "";
    search.message.classList.remove("error");
    // trim = odstraní mezery na začátku a na konci
    // Chyba se vypíše pod pole (prázdný text starou chybu smaže), při chybě dál nepokračuji
    const text = search.input.value.trim();
    const errorText = validateSearch(text);
    search.error.textContent = errorText;
    if (errorText !== "") {
      return;
    }
    // Nové hledání zavře starý detail
    closeDetail();
    // Ukážu spinner „Načítám data…“ a vypnu pole i tlačítko,
    // aby nešel poslat další dotaz, dokud nepřijde odpověď
    search.loading.hidden = false;
    search.input.disabled = true;
    search.button.disabled = true;
    // try = stažení a výpis dat, catch = hláška při chybě
    // Proč finally: proběhne po úspěchu i po chybě, spinner se tak vždy schová a formulář zapne
    try {
      const products = await findProducts(text);
      // map udělá z každého produktu kartu, ... (spread) předá karty z pole jednu po druhé
      // Proč až po map: replaceChildren zavolám jen jednou, stránka se nemění po každé kartě
      search.results.replaceChildren(...products.map(createCard));
      if (products.length === 0) {
        search.message.textContent = `Pro „${text}“ nebyl nalezen žádný produkt. Zkuste název latinkou, kratší dotaz nebo čárový kód.`;
      } else if (BARCODE.test(text)) {
        showDetail(products[0]); // u čárového kódu je jen jeden produkt, detail ukážu hned
      }
    } catch (error) {
      // "api" = server odpověděl chybou, všechno ostatní beru jako chybu sítě (hlavně offline)
      search.message.textContent =
        error.message === "api"
          ? "Databáze Open Beauty Facts teď neodpovídá. Zkuste to prosím za chvíli."
          : "Nepodařilo se načíst data. Zkontrolujte připojení k internetu a zkuste to znovu.";
      search.message.classList.add("error");
    } finally {
      search.loading.hidden = true;
      search.input.disabled = false;
      search.button.disabled = false;
    }
  }

  // Vytvoří kartu produktu: fotka, název a značka
  // Dostane: produkt. Vrátí: kartu, která po kliknutí otevře detail
  // Proč je karta button: jde sama ovládat klávesnicí (Tab a Enter)
  function createCard(product) {
    // () => showDetail(product) = funkce se spustí až po kliknutí, ne hned při tvorbě karty
    const card = createButton("card", "", () => showDetail(product));
    card.append(
      createImage(product),
      makeElement("span", "card-title", product.name),
      makeElement("span", "card-text", product.brand),
    );
    return card;
  }

  // ===== 5. Detail produktu =====
  // Ukázání a zavření detailu, výpis složení a označení nežádoucích složek

  // Ukáže detail produktu a posune k němu stránku
  // Dostane: produkt (z hledání i z Moje produkty). Nic nevrací, mění sekci detailu a openProduct
  function showDetail(product) {
    openProduct = product;
    detail.image.replaceChildren(createImage(product));
    detail.name.textContent = product.name;
    // Značka a čárový kód na jednom řádku
    detail.meta.textContent = `Značka: ${product.brand} · Čárový kód: ${product.code}`;
    renderIngredients();
    updateSaveButton();
    detail.section.hidden = false;
    // smooth = stránka sjede k detailu plynule
    detail.section.scrollIntoView({ behavior: "smooth" });
  }

  // Zavře detail (tlačítko Zavřít detail a nové hledání)
  // Nic nedostane ani nevrací, schová sekci a nastaví openProduct na null
  function closeDetail() {
    openProduct = null;
    detail.section.hidden = true;
  }

  // Zjistí, jestli složka obsahuje hledaný text
  // Dostane: složku a nežádoucí složku. Vrátí: true / false
  // Proč includes: stačí část názvu, „paraffinum“ najde i „Paraffinum Liquidum“
  // Proč toLowerCase: obojí převedu na malá písmena, takže na velikosti nezáleží
  function containsIngredient(ingredient, term) {
    return ingredient.toLowerCase().includes(term.toLowerCase());
  }

  // Zjistí, jestli je složka nežádoucí
  // Dostane: jednu složku produktu. Vrátí: true / false
  // some = true, když podmínka platí aspoň pro jednu položku mého seznamu
  function isUnwanted(ingredient) {
    return unwantedIngredients.some((term) => containsIngredient(ingredient, term));
  }

  // Vypíše složení otevřeného produktu, označí nežádoucí složky a napíše souhrn
  // Nic nedostane ani nevrací, produkt bere z openProduct a mění seznam a souhrn v detailu
  function renderIngredients() {
    // Složení je jeden text: split ho rozdělí podle čárek na pole,
    // map u každého kusu odstraní mezery na krajích, filter vyřadí prázdné kusy
    const ingredients = openProduct.ingredients
      .split(",")
      .map((ingredient) => ingredient.trim())
      .filter((ingredient) => ingredient !== "");
    // Z každé složky udělám li, nežádoucí dostane třídu unwanted a slovo „(nežádoucí)“
    const items = ingredients.map((ingredient) =>
      isUnwanted(ingredient)
        ? makeElement("li", "unwanted", `${ingredient} (nežádoucí)`)
        : makeElement("li", "", ingredient),
    );
    // Produkt bez složení dostane jen informační řádek
    if (ingredients.length === 0) {
      items.push(
        makeElement("li", "", "Složení u tohoto produktu v databázi chybí."),
      );
    }
    // Všechny řádky vložím na stránku najednou, ... rozdělí pole na jednotlivé prvky
    detail.ingredients.replaceChildren(...items);
    // Pro souhrn: filter nechá ty moje nežádoucí složky,
    // které some našlo aspoň v jedné složce produktu
    const found = unwantedIngredients.filter((term) =>
      ingredients.some((ingredient) => containsIngredient(ingredient, term)),
    );
    detail.summary.textContent = createSummary(ingredients.length, found);
  }

  // Složí větu souhrnu „Nalezeno X z Y vašich nežádoucích složek: …“
  // Dostane: počet složek produktu a pole nalezených nežádoucích složek. Vrátí: text
  // Bez složení vrátí prázdný text, bez nežádoucích složek radu, ať je uživatel přidá
  function createSummary(ingredientCount, found) {
    if (ingredientCount === 0) {
      return "";
    }
    if (unwantedIngredients.length === 0) {
      return "Nemáte zadané žádné nežádoucí složky. Přidejte je v sekci níže.";
    }
    // join spojí názvy do jednoho textu s čárkami, seznam přidám jen, když se něco našlo
    const list = found.length > 0 ? `: ${found.join(", ")}` : "";
    return `Nalezeno ${found.length} z ${unwantedIngredients.length} vašich nežádoucích složek${list}.`;
  }

  // Nastaví tlačítko Uložit v detailu podle toho, jestli je produkt už uložený
  // Nic nedostane ani nevrací, mění text tlačítka a jeho vypnutí (disabled)
  // Proč: stejný produkt tak nejde uložit dvakrát, odebírá se v seznamu Moje produkty
  function updateSaveButton() {
    // some = je v uložených produktech aspoň jeden se stejným kódem?
    const isSaved = savedProducts.some(
      (product) => product.code === openProduct.code,
    );
    detail.save.disabled = isSaved;
    detail.save.textContent = isSaved
      ? "Uloženo v Moje produkty"
      : "Uložit do Moje produkty";
  }

  // ===== 6. Moje produkty =====
  // Uložení, odebrání a výpis uložených produktů

  // Vytvoří řádek seznamu pro Moje produkty i pro Nežádoucí složky
  // Dostane: pole prvků a funkci pro tlačítko Odebrat. Vrátí: hotový řádek li
  function createRow(content, onRemove) {
    const row = document.createElement("li");
    // ...content vloží prvky z pole jeden po druhém a za ně přijde tlačítko Odebrat
    row.append(...content, createButton("button", "Odebrat", onRemove));
    return row;
  }

  // Uloží produkty do localStorage a znovu vypíše seznam Moje produkty
  // Nic nedostane ani nevrací, pracuje s polem savedProducts
  // Proč JSON.stringify: localStorage umí jen text, pole proto převedu na text
  function renderSavedProducts() {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(savedProducts));
    // Věta „Zatím nemáte uložené žádné produkty“ jen u prázdného seznamu
    saved.empty.hidden = savedProducts.length > 0;
    // map udělá z každého produktu řádek: název (tlačítko), značka a kód, Odebrat
    // Klik na název otevře detail z uložených dat, na API se znovu neptám
    const rows = savedProducts.map((product) =>
      createRow(
        [
          createButton("link-button", product.name, () => showDetail(product)),
          makeElement("span", "list-meta", `${product.brand} · ${product.code}`),
        ],
        () => removeProduct(product.code),
      ),
    );
    saved.list.replaceChildren(...rows);
    // Když je detail otevřený, opravím stav tlačítka Uložit
    if (openProduct !== null) {
      updateSaveButton();
    }
  }

  // Uloží otevřený produkt (tlačítko Uložit v detailu)
  // Nic nedostane ani nevrací, přidá celý objekt i se složením do savedProducts a vypíše seznam
  function saveProduct() {
    savedProducts.push(openProduct);
    renderSavedProducts();
  }

  // Odebere produkt ze seznamu (tlačítko Odebrat)
  // Dostane: čárový kód. Nic nevrací, změní savedProducts a vypíše seznam
  // filter = nové pole se všemi produkty kromě toho s daným kódem
  function removeProduct(code) {
    savedProducts = savedProducts.filter((product) => product.code !== code);
    renderSavedProducts();
  }

  // ===== 7. Nežádoucí složky =====
  // Kontrola, přidání, odebrání a výpis nežádoucích složek

  // Zkontroluje novou nežádoucí složku
  // Dostane: text bez mezer na krajích. Vrátí: text chyby, nebo "", když je vše v pořádku
  function validateUnwanted(text) {
    if (text.length < 2) {
      return "Název složky musí mít alespoň 2 znaky.";
    }
    // some = je stejný název už v seznamu? Velikost písmen nevadí
    if (unwantedIngredients.some((item) => item.toLowerCase() === text.toLowerCase())) {
      return "Tato složka už v seznamu je.";
    }
    return "";
  }

  // Obslouží odeslání formuláře Přidat
  // Dostane: událost submit. Nic nevrací, při chybě ukáže hlášku, jinak složku přidá a pole vymaže
  function onAddUnwanted(event) {
    event.preventDefault();
    const text = unwanted.input.value.trim();
    unwanted.error.textContent = validateUnwanted(text);
    // Prázdná chyba = text je v pořádku
    if (unwanted.error.textContent === "") {
      unwantedIngredients.push(text);
      unwanted.input.value = "";
      renderUnwanted();
    }
  }

  // Odebere nežádoucí složku (tlačítko Odebrat)
  // Dostane: název složky. Nic nevrací, změní unwantedIngredients a vypíše seznam
  function removeUnwanted(ingredient) {
    unwantedIngredients = unwantedIngredients.filter(
      (item) => item !== ingredient,
    );
    renderUnwanted();
  }

  // Uloží nežádoucí složky do localStorage a znovu vypíše jejich seznam
  // Nic nedostane ani nevrací, pracuje s polem unwantedIngredients
  function renderUnwanted() {
    localStorage.setItem(UNWANTED_KEY, JSON.stringify(unwantedIngredients));
    // map udělá z každé složky řádek, funkce za ním se spustí až po kliknutí na Odebrat
    const rows = unwantedIngredients.map((ingredient) =>
      createRow([makeElement("span", "", ingredient)], () =>
        removeUnwanted(ingredient),
      ),
    );
    unwanted.list.replaceChildren(...rows);
    // Když je detail otevřený, složení vypíšu znovu, aby zvýraznění odpovídalo seznamu
    if (openProduct !== null) {
      renderIngredients();
    }
  }

  // ===== 8. Spuštění =====
  // Tahle část běží hned po načtení skriptu, funkce nahoře čekají, až je někdo zavolá

  // Napojím formuláře a tlačítka v detailu na funkce
  // Píšu jen jméno funkce bez závorek, prohlížeč ji zavolá až při události
  search.form.addEventListener("submit", onSearch);
  unwanted.form.addEventListener("submit", onAddUnwanted);
  detail.save.addEventListener("click", saveProduct);
  detail.close.addEventListener("click", closeDetail);
  // Vypíšu oba seznamy z localStorage, aby byly vidět hned po načtení stránky
  renderUnwanted();
  renderSavedProducts();
})();
