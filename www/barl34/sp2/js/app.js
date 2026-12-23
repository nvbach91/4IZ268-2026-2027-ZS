const App = {};

App.CATEGORIES_URL = 'https://opentdb.com/api_category.php';
App.QUESTIONS_URL = 'https://opentdb.com/api.php';
App.STORAGE_KEY = 'trivia.history';
App.HISTORY_LIMIT = 50;
App.MIN_AMOUNT = 5;
App.MAX_AMOUNT = 20;
App.LETTERS = ['A', 'B', 'C', 'D'];
App.DIFFICULTY_LABELS = {
  any: 'Any',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard'
};

App.state = {
  categories: [],
  game: null,
  lastGame: null
};

App.elements = {};

App.view = {};

App.chart = null;

App.activeLink = null;

App.currentRoute = '';

App.init = function () {
  App.cacheElements();
  window.addEventListener('hashchange', App.router);
  App.router();
};

App.cacheElements = function () {
  App.elements.view = document.querySelector('#view');
  App.elements.templates = {
    setup: document.querySelector('#view-setup'),
    quiz: document.querySelector('#view-quiz'),
    results: document.querySelector('#view-results'),
    history: document.querySelector('#view-history'),
    stats: document.querySelector('#view-stats')
  };
  App.elements.navLinks = {
    setup: document.querySelector('#nav-setup'),
    history: document.querySelector('#nav-history'),
    stats: document.querySelector('#nav-stats')
  };
};

App.router = function () {
  const name = location.hash.slice(1);
  const route = Object.hasOwn(App.routes, name) ? name : 'setup';

  if (route === 'quiz' && !App.state.game) {
    location.hash = '#setup';
    return;
  }

  App.highlightNav(route);
  App.renderView(route);
};

App.highlightNav = function (route) {
  const linkName = Object.hasOwn(App.elements.navLinks, route) ? route : 'setup';

  if (App.activeLink) {
    App.activeLink.classList.remove('active');
  }

  App.activeLink = App.elements.navLinks[linkName];
  App.activeLink.classList.add('active');
};

App.renderView = function (name) {
  App.destroyChart();
  App.currentRoute = name;
  App.view = {};
  App.elements.view.replaceChildren(App.elements.templates[name].content.cloneNode(true));
  App.routes[name]();
};

App.showError = function (element, message) {
  element.textContent = message;
  element.hidden = false;
};

App.hideError = function (element) {
  element.textContent = '';
  element.hidden = true;
};

App.errorText = function (error) {
  if (error instanceof TypeError) {
    return 'Could not connect to the server. Check your internet connection.';
  }

  return error.message;
};

App.difficultyLabel = function (value) {
  return App.DIFFICULTY_LABELS[value] || value;
};

App.toPercent = function (score, amount) {
  return Math.round((score / amount) * 100);
};

App.shuffle = function (items) {
  const result = [...items];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

App.initSetup = function () {
  const root = App.elements.view;

  App.view.form = root.querySelector('#setup-form');
  App.view.category = root.querySelector('#category');
  App.view.difficulty = root.querySelector('#difficulty');
  App.view.amount = root.querySelector('#amount');
  App.view.startButton = root.querySelector('#start-button');
  App.view.spinner = root.querySelector('#spinner');
  App.view.spinnerText = root.querySelector('#spinner-text');
  App.view.error = root.querySelector('#setup-error');

  App.view.form.addEventListener('submit', App.handleSubmit);
  App.loadCategories();
};

App.loadCategories = async function () {
  const view = App.view;

  if (App.state.categories.length > 0) {
    App.renderCategories(view, App.state.categories);
    return;
  }

  view.spinnerText.textContent = 'Loading categories...';
  view.spinner.hidden = false;

  try {
    const response = await fetch(App.CATEGORIES_URL);

    if (!response.ok) {
      throw new Error(`The server returned error ${response.status}.`);
    }

    const data = await response.json();
    App.state.categories = data.trivia_categories;
    App.renderCategories(view, App.state.categories);
  } catch (error) {
    App.showError(view.error, `Categories could not be loaded (${App.errorText(error)}) You can still play with any category.`);
  } finally {
    view.spinner.hidden = true;
  }
};

App.renderCategories = function (view, categories) {
  const fragment = document.createDocumentFragment();

  categories.forEach((category) => {
    const option = document.createElement('option');
    option.value = String(category.id);
    option.textContent = category.name;
    fragment.append(option);
  });

  view.category.append(fragment);
};

App.readForm = function () {
  const selectedOption = App.view.category.selectedOptions[0];

  return {
    category: App.view.category.value.trim(),
    categoryName: selectedOption ? selectedOption.textContent.trim() : 'Any category',
    difficulty: App.view.difficulty.value.trim(),
    amount: App.view.amount.value.trim()
  };
};

App.validateForm = function (values) {
  const amount = Number(values.amount);

  if (values.amount === '' || !Number.isInteger(amount)) {
    return 'The number of questions must be a whole number.';
  }

  if (amount < App.MIN_AMOUNT || amount > App.MAX_AMOUNT) {
    return `The number of questions must be between ${App.MIN_AMOUNT} and ${App.MAX_AMOUNT}.`;
  }

  if (!Object.hasOwn(App.DIFFICULTY_LABELS, values.difficulty)) {
    return 'Choose a difficulty from the list.';
  }

  return '';
};

App.handleSubmit = function (event) {
  event.preventDefault();

  const values = App.readForm();
  const message = App.validateForm(values);

  if (message) {
    App.showError(App.view.error, message);
    return;
  }

  App.hideError(App.view.error);
  App.startGame(values);
};

App.buildQuestionsUrl = function (values) {
  const params = new URLSearchParams({
    amount: values.amount,
    encode: 'url3986'
  });

  if (values.category !== 'any') {
    params.set('category', values.category);
  }

  if (values.difficulty !== 'any') {
    params.set('difficulty', values.difficulty);
  }

  return `${App.QUESTIONS_URL}?${params.toString()}`;
};

App.describeResponseCode = function (code) {
  const messages = {
    1: 'There are not enough questions for these settings. Try fewer questions or another category.',
    2: 'The server did not accept the chosen settings.',
    5: 'Too many requests in a row. Wait 5 seconds and try again.'
  };

  return messages[code] || `The server returned an error (code ${code}).`;
};

App.parseQuestion = function (item) {
  const correct = decodeURIComponent(item.correct_answer);
  const incorrect = item.incorrect_answers.map((answer) => decodeURIComponent(answer));
  const answers = App.shuffle([correct, ...incorrect]);

  return {
    text: decodeURIComponent(item.question),
    category: decodeURIComponent(item.category),
    difficulty: decodeURIComponent(item.difficulty),
    correct,
    answers,
    correctIndex: answers.indexOf(correct)
  };
};

App.startGame = async function (values) {
  const view = App.view;

  view.spinnerText.textContent = 'Loading questions...';
  view.spinner.hidden = false;
  view.startButton.disabled = true;

  try {
    const response = await fetch(App.buildQuestionsUrl(values));

    if (response.status === 429) {
      throw new Error(App.describeResponseCode(5));
    }

    if (!response.ok) {
      throw new Error(`The server returned error ${response.status}.`);
    }

    const data = await response.json();

    if (data.response_code !== 0) {
      throw new Error(App.describeResponseCode(data.response_code));
    }

    if (view !== App.view) {
      return;
    }

    App.state.game = {
      category: values.categoryName,
      difficulty: values.difficulty,
      questions: data.results.map(App.parseQuestion),
      index: 0,
      results: [],
      isRetry: false
    };

    location.hash = '#quiz';
  } catch (error) {
    App.showError(view.error, App.errorText(error));
  } finally {
    view.spinner.hidden = true;
    view.startButton.disabled = false;
  }
};

App.initQuiz = function () {
  const root = App.elements.view;

  App.view.progress = root.querySelector('#progress');
  App.view.score = root.querySelector('#score');
  App.view.question = root.querySelector('#question');
  App.view.meta = root.querySelector('#meta');
  App.view.answers = root.querySelector('#answers');
  App.view.answersList = root.querySelector('#answers-list');
  App.view.feedback = root.querySelector('#feedback');
  App.view.nextButton = root.querySelector('#next-button');

  App.view.answersList.addEventListener('click', App.handleAnswer);
  App.view.nextButton.addEventListener('click', App.handleNext);

  App.renderQuestion();
};

App.countCorrect = function (game) {
  return game.results.filter(Boolean).length;
};

App.renderQuestion = function () {
  const game = App.state.game;
  const question = game.questions[game.index];
  const fragment = document.createDocumentFragment();

  question.answers.forEach((answer, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'answer';
    button.dataset.index = String(index);
    button.textContent = `${App.LETTERS[index]}) ${answer}`;
    fragment.append(button);
  });

  App.view.progress.textContent = `Question ${game.index + 1} / ${game.questions.length}`;
  App.view.score.textContent = `Score: ${App.countCorrect(game)}`;
  App.view.question.textContent = question.text;
  App.view.meta.textContent = `${question.category}, ${App.difficultyLabel(question.difficulty)}`;
  App.view.answersList.replaceChildren(fragment);
  App.view.answers.disabled = false;
  App.view.feedback.textContent = '';
  App.view.feedback.className = 'feedback';
  App.view.nextButton.hidden = true;
};

App.handleAnswer = function (event) {
  const button = event.target.closest('.answer');

  if (!button || App.view.answers.disabled) {
    return;
  }

  const game = App.state.game;
  const question = game.questions[game.index];
  const isCorrect = Number(button.dataset.index) === question.correctIndex;
  const isLast = game.index === game.questions.length - 1;
  const correctButton = App.view.answersList.querySelector(`[data-index="${question.correctIndex}"]`);

  game.results[game.index] = isCorrect;

  correctButton.classList.add('correct');

  if (!isCorrect) {
    button.classList.add('wrong');
  }

  App.view.answers.disabled = true;
  App.view.score.textContent = `Score: ${App.countCorrect(game)}`;
  App.view.feedback.textContent = isCorrect ? 'Correct!' : `Wrong. The correct answer is: ${question.correct}`;
  App.view.feedback.classList.add(isCorrect ? 'ok' : 'bad');
  App.view.nextButton.textContent = isLast ? 'Show result' : 'Next';
  App.view.nextButton.hidden = false;
  App.view.nextButton.focus();
};

App.handleNext = function () {
  const game = App.state.game;

  game.index += 1;

  if (game.index >= game.questions.length) {
    App.finishGame();
    return;
  }

  App.renderQuestion();
};

App.finishGame = function () {
  const game = App.state.game;
  const entry = {
    date: new Date().toISOString(),
    category: game.category,
    difficulty: game.difficulty,
    amount: game.questions.length,
    score: App.countCorrect(game)
  };

  if (!game.isRetry) {
    App.saveResult(entry);
  }

  App.state.lastGame = {
    entry,
    wrongQuestions: game.questions.filter((question, index) => !game.results[index]),
    isRetry: game.isRetry
  };

  App.state.game = null;
  location.hash = '#results';
};

App.isValidEntry = function (entry) {
  return entry !== null
    && typeof entry === 'object'
    && Number.isInteger(entry.score)
    && Number.isInteger(entry.amount)
    && entry.amount > 0;
};

App.loadHistory = function () {
  try {
    const history = JSON.parse(localStorage.getItem(App.STORAGE_KEY));
    return Array.isArray(history) ? history.filter(App.isValidEntry) : [];
  } catch (error) {
    return [];
  }
};

App.saveResult = function (entry) {
  const history = App.loadHistory();
  history.push(entry);

  try {
    localStorage.setItem(App.STORAGE_KEY, JSON.stringify(history.slice(-App.HISTORY_LIMIT)));
  } catch (error) {
  }
};

App.findBest = function (history) {
  let best = null;

  history.forEach((entry) => {
    if (!best || App.toPercent(entry.score, entry.amount) > App.toPercent(best.score, best.amount)) {
      best = entry;
    }
  });

  return best;
};

App.initResults = function () {
  const root = App.elements.view;
  const history = App.loadHistory();
  const last = App.state.lastGame;
  const entry = last ? last.entry : history[history.length - 1];
  const best = App.findBest(history);

  App.view.empty = root.querySelector('#results-empty');
  App.view.content = root.querySelector('#results-content');
  App.view.finalScore = root.querySelector('#final-score');
  App.view.finalInfo = root.querySelector('#final-info');
  App.view.bestScore = root.querySelector('#best-score');
  App.view.retryNote = root.querySelector('#retry-note');
  App.view.retryButton = root.querySelector('#retry-button');

  if (!entry) {
    App.view.empty.hidden = false;
    return;
  }

  App.view.finalScore.textContent = `${entry.score} / ${entry.amount}`;
  App.view.finalInfo.textContent = `Category: ${entry.category} | Difficulty: ${App.difficultyLabel(entry.difficulty)}`;

  if (best) {
    App.view.bestScore.textContent = `Best score: ${best.score} / ${best.amount}`;
  }

  if (last && last.wrongQuestions.length > 0) {
    App.view.retryButton.textContent = `Retry wrong ones (${last.wrongQuestions.length})`;
    App.view.retryButton.hidden = false;
    App.view.retryButton.addEventListener('click', App.startRetry);
  }

  App.view.retryNote.hidden = !(last && last.isRetry);
  App.view.content.hidden = false;
};

App.startRetry = function () {
  const last = App.state.lastGame;

  App.state.game = {
    category: last.entry.category,
    difficulty: last.entry.difficulty,
    questions: App.shuffle(last.wrongQuestions),
    index: 0,
    results: [],
    isRetry: true
  };

  location.hash = '#quiz';
};

App.initHistory = function () {
  const root = App.elements.view;
  const history = App.loadHistory();

  App.view.error = root.querySelector('#history-error');
  App.view.empty = root.querySelector('#history-empty');
  App.view.content = root.querySelector('#history-content');
  App.view.body = root.querySelector('#history-body');
  App.view.clearButton = root.querySelector('#history-clear-button');
  App.view.clearConfirmed = false;

  if (history.length === 0) {
    App.view.empty.hidden = false;
    return;
  }

  App.renderHistoryTable(history);
  App.view.clearButton.addEventListener('click', App.handleClear);
  App.view.content.hidden = false;
};

App.renderHistoryTable = function (history) {
  const fragment = document.createDocumentFragment();

  [...history].reverse().forEach((entry) => {
    const row = document.createElement('tr');
    const cells = [
      new Date(entry.date).toLocaleDateString('en-GB'),
      entry.category,
      App.difficultyLabel(entry.difficulty),
      `${entry.score} / ${entry.amount}`
    ];

    cells.forEach((text) => {
      const cell = document.createElement('td');
      cell.textContent = text;
      row.append(cell);
    });

    fragment.append(row);
  });

  App.view.body.append(fragment);
};

App.initStats = function () {
  const root = App.elements.view;
  const history = App.loadHistory();

  App.view.error = root.querySelector('#stats-error');
  App.view.empty = root.querySelector('#stats-empty');
  App.view.content = root.querySelector('#stats-content');
  App.view.canvas = root.querySelector('#stats-chart');
  App.view.count = root.querySelector('#stat-count');
  App.view.average = root.querySelector('#stat-average');
  App.view.best = root.querySelector('#stat-best');
  App.view.clearButton = root.querySelector('#stats-clear-button');
  App.view.clearConfirmed = false;

  if (history.length === 0) {
    App.view.empty.hidden = false;
    return;
  }

  let totalScore = 0;
  let totalAmount = 0;

  history.forEach((entry) => {
    totalScore += entry.score;
    totalAmount += entry.amount;
  });

  const best = App.findBest(history);

  App.view.count.textContent = String(history.length);
  App.view.average.textContent = `${App.toPercent(totalScore, totalAmount)} %`;
  App.view.best.textContent = `${best.score} / ${best.amount}`;
  App.view.clearButton.addEventListener('click', App.handleClear);
  App.view.content.hidden = false;

  App.renderChart(App.groupByCategory(history));
};

App.groupByCategory = function (history) {
  const groups = new Map();

  history.forEach((entry) => {
    const group = groups.get(entry.category) || { score: 0, amount: 0 };
    group.score += entry.score;
    group.amount += entry.amount;
    groups.set(entry.category, group);
  });

  return groups;
};

App.renderChart = function (groups) {
  if (typeof Chart === 'undefined') {
    App.showError(App.view.error, 'The chart library did not load, the chart cannot be shown.');
    return;
  }

  const labels = [...groups.keys()];
  const values = [...groups.values()].map((group) => App.toPercent(group.score, group.amount));

  App.chart = new Chart(App.view.canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Success rate (%)',
        data: values,
        backgroundColor: 'steelblue'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          min: 0,
          max: 100,
          ticks: {
            callback: (value) => `${value} %`
          }
        }
      }
    }
  });
};

App.handleClear = function () {
  if (!App.view.clearConfirmed) {
    App.view.clearConfirmed = true;
    App.view.clearButton.textContent = 'Are you sure? Click again';
    return;
  }

  try {
    localStorage.removeItem(App.STORAGE_KEY);
  } catch (error) {
    App.showError(App.view.error, 'The history could not be cleared.');
    return;
  }

  App.state.lastGame = null;
  App.renderView(App.currentRoute);
};

App.destroyChart = function () {
  if (App.chart) {
    App.chart.destroy();
    App.chart = null;
  }
};

App.routes = {
  setup: App.initSetup,
  quiz: App.initQuiz,
  results: App.initResults,
  history: App.initHistory,
  stats: App.initStats
};

App.init();
