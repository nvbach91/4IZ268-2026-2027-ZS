"use strict";

App.quiz = {
  titles: [],
  questions: [],
  index: 0,
  correct: 0,
  missed: [],
  isRetry: false,
};

App.shuffle = (items) => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

App.getQuizTitles = (images) => {
  const titles = [];
  images.forEach((image) => {
    const title = App.getImageTitle(image).trim();
    const known = titles.some((entry) => entry.toLocaleLowerCase("cs") === title.toLocaleLowerCase("cs"));
    if (title && !known) titles.push(title);
  });
  return titles;
};

App.formatPercent = (result) => `${(result.correct / result.total * 100).toLocaleString("cs-CZ", { maximumFractionDigits: 1 })} %`;

App.getSelectedQuizCollection = () => App.quiz.collections.find((entry) => entry.id === App.quiz.collectionSelect.val());

App.renderQuizEligibility = () => {
  const collection = App.getSelectedQuizCollection();
  App.quiz.startButton.prop("disabled", true);
  if (!collection) {
    App.showMessage(App.quiz.message, App.quiz.collections.length ? "Vyberte kolekci." : "Nejprve vytvořte kolekci a přidejte fotografie.");
    return;
  }

  const count = App.getQuizTitles(collection.images).length;
  const eligible = count >= App.config.numOfItemsRequiredForAQuiz;
  const message = eligible ? "Kvíz je připraven." : `Kvíz potřebuje aspoň ${App.config.numOfItemsRequiredForAQuiz} různé názvy, kolekce má ${count}.`;
  App.quiz.startButton.prop("disabled", !eligible);
  App.showMessage(App.quiz.message, message, !eligible);
};

App.renderQuizResults = () => {
  const results = App.getSelectedQuizCollection()?.results;
  App.quiz.latestScore.text(results ? `${results.latest.correct} / ${results.latest.total}` : "–");
  App.quiz.latestPercent.text(results ? App.formatPercent(results.latest) : "–");
  App.quiz.bestPercent.text(results ? App.formatPercent(results.best) : "–");
};

App.resetQuiz = () => {
  App.quiz.heading.text("Otázka");
  App.quiz.score.prop("hidden", true);
  App.quiz.questionEmpty.prop("hidden", false);
  App.quiz.questionContent.prop("hidden", true);
  App.quiz.feedback.empty();
  App.quiz.info.prop("hidden", true);
  App.quiz.nextButton.prop("hidden", true);
  App.quiz.finished.prop("hidden", true);
};

App.showQuestionInfo = (image) => {
  App.quiz.note.text(`Poznámka: ${image.note}`).prop("hidden", !image.note);
  App.quiz.original.text(`Původní název: ${image.title || "Bez názvu"}`);
  App.quiz.meta.text(`Datum: ${App.formatDate(image.date)} | ${App.formatSource(image)}`);
  App.quiz.description.text(image.description || "Bez popisu.");
  App.quiz.info.prop("hidden", false);
};

App.renderQuestion = () => {
  const image = App.quiz.questions[App.quiz.index];
  const correctTitle = App.getImageTitle(image).trim();
  const distractors = App.quiz.titles.filter((title) => title.toLocaleLowerCase("cs") !== correctTitle.toLocaleLowerCase("cs"));
  const answers = App.shuffle([correctTitle, ...App.shuffle(distractors).slice(0, 3)]).map((title) => {
    const button = $(`<button class="btn btn-outline-primary" type="button">`);
    button.text(title).on("click", () => App.answerQuestion(button, title));
    return button;
  });

  App.quiz.heading.text(`Otázka ${App.quiz.index + 1} z ${App.quiz.questions.length}`);
  App.quiz.score.text(`Skóre: ${App.quiz.correct} / ${App.quiz.index}`).prop("hidden", false);
  App.quiz.questionEmpty.prop("hidden", true);
  App.quiz.questionContent.prop("hidden", false);
  App.quiz.image.empty().append(App.createImage({ thumbnail: image.thumbnail, title: "Fotografie z kvízu" }, "quiz-image"));
  App.quiz.answers.empty().append(answers);
  App.quiz.feedback.empty();
  App.quiz.info.prop("hidden", true);
  App.quiz.nextButton.prop("hidden", true);
};

App.answerQuestion = (button, title) => {
  const image = App.quiz.questions[App.quiz.index];
  const correctTitle = App.getImageTitle(image).trim();
  const buttons = App.quiz.answers.children();
  buttons.prop("disabled", true);
  buttons.filter((index, element) => $(element).text() === correctTitle).removeClass("btn-outline-primary").addClass("btn-success");

  if (title === correctTitle) {
    App.quiz.correct++;
    App.showMessage(App.quiz.feedback, "Správně!");
  } else {
    App.quiz.missed.push(image);
    button.removeClass("btn-outline-primary").addClass("btn-danger");
    App.showMessage(App.quiz.feedback, `Špatně. Správná odpověď je ${correctTitle}.`, true);
  }

  App.showQuestionInfo(image);
  const isLast = App.quiz.index === App.quiz.questions.length - 1;
  App.quiz.score.text(`Skóre: ${App.quiz.correct} / ${App.quiz.index + 1}`);
  App.quiz.nextButton.text(isLast ? "Zobrazit výsledek" : "Další otázka").prop("hidden", false).trigger("focus");
};

App.finishQuiz = () => {
  const result = { correct: App.quiz.correct, total: App.quiz.questions.length };
  let summary = `Výsledek: ${result.correct} / ${result.total} (${App.formatPercent(result)}).`;
  if (App.quiz.isRetry) summary += " Opakování chybných odpovědí se neukládá.";

  App.quiz.nextButton.prop("hidden", true);
  App.quiz.finalScore.text(summary);
  App.quiz.missedList.empty().append(App.quiz.missed.map((image) => $("<li>").text(App.getImageTitle(image))));
  App.quiz.missedBlock.prop("hidden", !App.quiz.missed.length);
  App.quiz.retryButton.prop("hidden", !App.quiz.missed.length);
  App.quiz.finished.prop("hidden", false);
  if (App.quiz.isRetry) return;

  const saved = App.storage.saveQuizResult(App.quiz.collectionSelect.val(), result);
  if (!saved.ok) App.showMessage(App.quiz.feedback, saved.message, true);

  App.quiz.collections = App.storage.read();
  App.renderQuizResults();
};

App.startQuiz = (images, isRetry = false) => {
  App.resetQuiz();
  App.quiz.questions = App.shuffle(images).slice(0, App.config.numOfQuestionsInAQuiz);
  App.quiz.isRetry = isRetry;
  App.quiz.index = 0;
  App.quiz.correct = 0;
  App.quiz.missed = [];
  App.renderQuestion();
};

App.startNewQuiz = () => {
  const collection = App.getSelectedQuizCollection();
  App.quiz.titles = App.getQuizTitles(collection.images);
  App.startQuiz(collection.images.filter((image) => App.getImageTitle(image).trim()));
};

App.nextQuestion = () => {
  App.quiz.index++;
  if (App.quiz.index < App.quiz.questions.length) App.renderQuestion();
  else App.finishQuiz();
};

App.bindQuizEvents = () => {
  App.view.on("change.view", "#quiz-collection", () => {
    const params = new URLSearchParams({ view: "quiz" });
    if (App.quiz.collectionSelect.val()) params.set("collection", App.quiz.collectionSelect.val());

    App.updateUrl(params, true);
    App.resetQuiz();
    App.renderQuizEligibility();
    App.renderQuizResults();
  });
  App.view.on("click.view", "#quiz-start, #quiz-restart", App.startNewQuiz);
  App.view.on("click.view", "#quiz-retry", () => App.startQuiz(App.quiz.missed, true));
  App.view.on("click.view", "#question-next", App.nextQuestion);
};

App.initQuiz = (params) => {
  App.view.find("#quiz-question-count").text(App.config.numOfQuestionsInAQuiz);
  App.quiz.collections = App.storage.read();
  App.quiz.collectionSelect = App.view.find("#quiz-collection");
  App.quiz.startButton = App.view.find("#quiz-start");
  App.quiz.message = App.view.find("#quiz-eligibility");
  App.quiz.heading = App.view.find("#question-heading");
  App.quiz.score = App.view.find("#quiz-score");
  App.quiz.questionEmpty = App.view.find("#question-empty");
  App.quiz.questionContent = App.view.find("#question-content");
  App.quiz.image = App.view.find("#question-image");
  App.quiz.answers = App.view.find("#question-answers");
  App.quiz.feedback = App.view.find("#question-feedback");
  App.quiz.info = App.view.find("#question-info");
  App.quiz.note = App.view.find("#question-note");
  App.quiz.original = App.view.find("#question-original");
  App.quiz.meta = App.view.find("#question-meta");
  App.quiz.description = App.view.find("#question-description");
  App.quiz.nextButton = App.view.find("#question-next");
  App.quiz.finished = App.view.find("#quiz-finished");
  App.quiz.finalScore = App.view.find("#quiz-final-score");
  App.quiz.missedBlock = App.view.find("#quiz-missed-block");
  App.quiz.missedList = App.view.find("#quiz-missed");
  App.quiz.retryButton = App.view.find("#quiz-retry");
  App.quiz.latestScore = App.view.find("#result-latest-score");
  App.quiz.latestPercent = App.view.find("#result-latest-percent");
  App.quiz.bestPercent = App.view.find("#result-best-percent");
  App.renderCollectionOptions(App.quiz.collectionSelect, App.quiz.collections);
  App.quiz.collectionSelect.prop("disabled", !App.quiz.collections.length);
  App.quiz.collectionSelect.val(params.get("collection") || "");
  App.bindQuizEvents();
  App.renderQuizEligibility();
  App.renderQuizResults();
};
