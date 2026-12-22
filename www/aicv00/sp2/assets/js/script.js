const QuizApp = (() => {
  // localStorage klíč
  const storageKey = "quizAppState";
  let questions = [];
  let currentIndex = 0;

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
    $("#stats").text(`Saved games: ${state.history.length}`);
  }

  // aktuální otázka
  function renderQuestion() {
    const item = questions[currentIndex];
    if (!item) {
      $("#question-box").text("No questions");
      return;
    }
    $("#question-box").text(`${currentIndex + 1} / ${questions.length}: ${decodeHtml(item.question)}`);
  }

  // AJAX dotaz + loader
  function fetchQuestions(amount) {
    $("#loader").prop("hidden", false);
    return $.ajax({
      url: "https://opentdb.com/api.php",
      method: "GET",
      data: { amount, type: "multiple" },
      dataType: "json"
    }).always(() => {
      $("#loader").prop("hidden", true);
    });
  }

  // události + navigace
  function bindEvents() {
    $("#quiz-form").on("submit", (event) => {
      event.preventDefault();
      const amount = Number($("#amount").val());
      $("#setup-view").prop("hidden", true);
      $("#quiz-view").prop("hidden", false);
      history.pushState({ view: "quiz" }, "", "#quiz");
      fetchQuestions(amount).done((data) => {
        questions = data.results || [];
        currentIndex = 0;
        renderQuestion();
      });
    });

    $("#next-btn").on("click", () => {
      currentIndex += 1;
      if (currentIndex < questions.length) {
        renderQuestion();
        return;
      }
      $("#quiz-view").prop("hidden", true);
      $("#result-view").prop("hidden", false);
      history.pushState({ view: "result" }, "", "#result");
      const state = loadState();
      state.history.push({ date: Date.now() });
      saveState(state);
    });

    $("#restart-btn").on("click", () => {
      $("#result-view").prop("hidden", true);
      $("#setup-view").prop("hidden", false);
      history.pushState({ view: "setup" }, "", "#setup");
      renderStats();
    });

    window.addEventListener("popstate", () => {
      $("#result-view, #quiz-view").prop("hidden", true);
      $("#setup-view").prop("hidden", false);
      renderStats();
    });
  }

  // start
  function init() {
    renderStats();
    bindEvents();
  }

  return { init };
})();

$(QuizApp.init);