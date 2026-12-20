"use strict";

App.quiz = {};

App.renderQuizEligibility = () => {
  const selectedId = App.quiz.collectionSelect.val();
  const collection = App.quiz.collections.find((entry) => entry.id === selectedId);
  if (!collection) {
    let message = "Zatím nemáte žádnou kolekci. Vytvořte ji a přidejte fotografie z galerie.";
    if (App.quiz.collections.length) message = "Vyberte kolekci pro ověření znalostí.";

    App.showMessage(App.quiz.message, message);
    return;
  }

  const titles = collection.images.map((image) => image.title.trim().toLocaleLowerCase("cs"));
  const distinctTitles = new Set(titles.filter(Boolean));
  let message = `Kolekce obsahuje ${distinctTitles.size} různých názvů. Pro kvíz jsou potřeba alespoň ${App.validation.NumOfItemsRequiredForAQuiz}.`;
  if (distinctTitles.size >= App.validation.NumOfItemsRequiredForAQuiz) {
    message = `Kolekce obsahuje ${distinctTitles.size} různých neprázdných názvů a splňuje podmínku čtyř odpovědí. Spuštění kvízu je plánováno pro finální verzi.`;
  }

  App.showMessage(App.quiz.message, message, distinctTitles.size < 4);
};

App.bindQuizEvents = () => {
  App.view.on("change.view", "#quiz-collection", () => {
    const params = new URLSearchParams({ view: "quiz" });
    if (App.quiz.collectionSelect.val()) params.set("collection", App.quiz.collectionSelect.val());

    App.updateUrl(params, true);
    App.renderQuizEligibility();
  });
};

App.initQuiz = (params) => {
  App.quiz.collections = App.readCollections();
  App.quiz.collectionSelect = App.view.find("#quiz-collection");
  App.quiz.message = App.view.find("#quiz-eligibility");
  App.renderCollectionOptions(App.quiz.collectionSelect, App.quiz.collections);
  App.quiz.collectionSelect.prop("disabled", !App.quiz.collections.length);
  const selectedId = params.get("collection");
  if (App.quiz.collections.some((collection) => collection.id === selectedId)) {
    App.quiz.collectionSelect.val(selectedId);
  }
  App.bindQuizEvents();
  App.renderQuizEligibility();
};
