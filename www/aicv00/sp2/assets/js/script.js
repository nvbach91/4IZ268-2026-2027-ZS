const QuizApp = (() => {
  // localStorage klíč
  const storageKey = "quizAppState";
  let questions = [];
  let currentIndex = 0;

  // DOM proměnné
  let $setupView;
  let $quizView;
  let $resultView;
  let $quizForm;
  let $amount;
  let $stats;
  let $loader;
  let $questionBox;
  let $nextBtn;
  let $restartBtn;

  // výběr elementů
  function cacheElements() {
    $setupView = $("#setup-view");
    $quizView = $("#quiz-view");
    $resultView = $("#result-view");
    $quizForm = $("#quiz-form");
    $amount = $("#amount");
    $stats = $("#stats");
    $loader = $("#loader");
    $questionBox = $("#question-box");
    $nextBtn = $("#next-btn");
    $restartBtn = $("#restart-btn");
  }

  // načtení dat
  function loadState() {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : { history: [], wrongQuestions: [] };
  }

  // uložení dat
  function saveState(state) {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  // HTML entity -> text
  function decodeHtml(html) {
    const txt = document.createElement("textarea");
    txt.innerHTML = html;
    return txt.value;
  }

  // výpis statistik
  function renderStats() {
    const state = loadState();
    $stats.text(`Saved games: ${state.history.length}`);
  }

  // aktuální otázka
  function renderQuestion() {
    const item = questions[currentIndex];
    if (!item) {
      $questionBox.text("No questions");
      return;
    }
    $questionBox.text(`${currentIndex + 1} / ${questions.length}: ${decodeHtml(item.question)}`);
  }

  // AJAX dotaz + loader
  function fetchQuestions(amount) {
    $loader.prop("hidden", false);
    return $.ajax({
      url: "https://opentdb.com/api.php",
      method: "GET",
      data: { amount, type: "multiple" },
      dataType: "json"
    }).always(() => {
      $loader.prop("hidden", true);
    });
  }

  // události + navigace
  function bindEvents() {
    $quizForm.on("submit", (event) => {
      event.preventDefault();
      const amount = Number($amount.val());
      $setupView.prop("hidden", true);
      $quizView.prop("hidden", false);
      history.pushState({ view: "quiz" }, "", "#quiz");
      fetchQuestions(amount).done((data) => {
        questions = data.results || [];
        currentIndex = 0;
        renderQuestion();
      });
    });

    $nextBtn.on("click", () => {
      currentIndex += 1;
      if (currentIndex < questions.length) {
        renderQuestion();
        return;
      }
      $quizView.prop("hidden", true);
      $resultView.prop("hidden", false);
      history.pushState({ view: "result" }, "", "#result");
      const state = loadState();
      state.history.push({ date: Date.now() });
      saveState(state);
    });

    $restartBtn.on("click", () => {
      $resultView.prop("hidden", true);
      $setupView.prop("hidden", false);
      history.pushState({ view: "setup" }, "", "#setup");
      renderStats();
    });

    window.addEventListener("popstate", () => {
      $resultView.prop("hidden", true);
      $quizView.prop("hidden", true);
      $setupView.prop("hidden", false);
      renderStats();
    });
  }

  // start
  function init() {
    cacheElements();
    renderStats();
    bindEvents();
  }

  return { init };
})();

$(QuizApp.init);