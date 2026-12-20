// Jediná globální proměnná celé aplikace.
// Všechno ostatní žije uvnitř ní, aby se neznečistil objekt window.
const App = {};

// Elementy vybíráme jednou při startu a držíme je tady.
// Díky tomu se nikde v kódu neopakuje document.querySelector na tentýž prvek.
App.elements = {
    loader: document.querySelector("#loader"),
    setList: document.querySelector("#set-list"),
    openEditorButton: document.querySelector("#open-editor-button"),
    quizBackButton: document.querySelector("#quiz-back-button"),
    editorBackButton: document.querySelector("#editor-back-button"),
};

// Tři obrazovky aplikace. Mezi nimi se jen přepíná, stránka se nikdy nenačítá znovu.
App.screens = {
    home: document.querySelector("#screen-home"),
    quiz: document.querySelector("#screen-quiz"),
    editor: document.querySelector("#screen-editor"),
};

// Dočasná data. V dalším kroku je nahradí sady stažené ze serveru.
App.sets = [
    { id: 1, name: "Pravidla fotbalu", questionCount: 10 },
    { id: 2, name: "Historie Bedřichova", questionCount: 8 },
    { id: 3, name: "Hádej hráče", questionCount: 15 },
];

// Zobrazí jednu obrazovku a ostatní schová.
App.showScreen = (screenName) => {
    Object.keys(App.screens).forEach((key) => {
        App.screens[key].hidden = key !== screenName;
    });
};

// Zapne nebo vypne hlášku o načítání.
App.showLoader = (isVisible) => {
    App.elements.loader.hidden = !isVisible;
};

// Sestaví kartu jedné sady otázek.
App.createSetCard = (set) => {
    const card = document.createElement("article");
    card.classList.add("set-card");

    const title = document.createElement("h3");
    title.textContent = set.name;

    const count = document.createElement("p");
    count.textContent = `Počet otázek: ${set.questionCount}`;

    const playButton = document.createElement("button");
    playButton.type = "button";
    playButton.classList.add("button");
    playButton.textContent = "Hrát";
    playButton.addEventListener("click", () => {
        App.showScreen("quiz");
    });

    card.appendChild(title);
    card.appendChild(count);
    card.appendChild(playButton);
    return card;
};

// Vykreslí všechny sady najednou.
App.renderSets = () => {
    const fragment = document.createDocumentFragment();
    App.sets.forEach((set) => {
        fragment.appendChild(App.createSetCard(set));
    });
    App.elements.setList.innerHTML = "";
    App.elements.setList.appendChild(fragment);
};

// Navěsí obsluhu na tlačítka, která jsou v HTML od začátku.
App.bindEvents = () => {
    App.elements.openEditorButton.addEventListener("click", () => {
        App.showScreen("editor");
    });

    App.elements.quizBackButton.addEventListener("click", () => {
        App.showScreen("home");
    });

    App.elements.editorBackButton.addEventListener("click", () => {
        App.showScreen("home");
    });
};

// Vstupní bod aplikace.
App.init = () => {
    App.bindEvents();
    App.renderSets();
    App.showScreen("home");
};

App.init();
