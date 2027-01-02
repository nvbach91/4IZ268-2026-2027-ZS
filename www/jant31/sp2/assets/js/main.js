$(function () {
  const BEST_SCORE_KEY = 'extraligaBestScore';
  const TOTAL_QUESTIONS = 5;

  let questions = [];
  let currentIndex = 0;
  let score = 0;
  let answered = false;
  let scoreSaved = false;

  function getBestScore() {
    return Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;
  }

  function updateStartBestScore() {
    $('#best-score').text(`Tvůj rekord: ${getBestScore()} / ${TOTAL_QUESTIONS}`);
  }

  function showScreen(screenId) {
    $('.screen').addClass('hidden');
    $(screenId).removeClass('hidden');
  }

  function renderQuestion() {
    const q = questions[currentIndex];
    const options = [
      { key: 'A', text: q.odpovedA },
      { key: 'B', text: q.odpovedB },
      { key: 'C', text: q.odpovedC },
      { key: 'D', text: q.odpovedD }
    ];

    answered = false;
    $('#progress').text(`${currentIndex + 1} / ${questions.length}`);
    $('#question-text').text(q.otazka);
    $('#answers').empty();

    options.forEach(function (opt) {
      const btn = $('<button>')
        .attr('type', 'button')
        .addClass('answer-btn')
        .attr('data-key', opt.key)
        .text(`${opt.key}) ${opt.text}`);
      $('#answers').append(btn);
    });

    const isLast = currentIndex === questions.length - 1;
    $('#next-btn')
      .text(isLast ? 'Zobrazit výsledky' : 'Další otázka')
      .addClass('hidden');
  }

  function loadLeaderboard() {
    $('#leaderboard').empty().append($('<li>').text('Načítám žebříček...'));

    $.ajax({
      url: `${CONFIG.API_URL}/zebricek`,
      method: 'GET',
      headers: { 'x-apikey': CONFIG.API_KEY },
      success: function (data) {
        const sorted = _.orderBy(data, ['skore'], ['desc']).slice(0, 10);
        $('#leaderboard').empty();

        if (sorted.length === 0) {
          $('#leaderboard').append($('<li>').text('Zatím nejsou uložené žádné výsledky.'));
          return;
        }

        sorted.forEach(function (item) {
          $('#leaderboard').append(
            $('<li>').text(`${item.prezdivka} – ${item.skore} b.`)
          );
        });
      },
      error: function () {
        $('#leaderboard').empty().append($('<li>').text('Nepodařilo se načíst žebříček.'));
      }
    });
  }

  function showResults() {
    const previousBest = getBestScore();
    let bestText = `Tvůj rekord: ${previousBest} / ${questions.length}`;

    if (score > previousBest) {
      localStorage.setItem(BEST_SCORE_KEY, String(score));
      bestText = `Nový rekord: ${score} / ${questions.length}`;
    }

    scoreSaved = false;
    $('#final-score').text(`Skóre: ${score} / ${questions.length}`);
    $('#result-best').text(bestText);
    $('#nickname').val('');
    $('#form-message').text('');
    $('#save-btn').prop('disabled', false);

    showScreen('#screen-result');
    loadLeaderboard();
  }

  // Události
  $('#start-btn').on('click', function () {
    $('#start-message').text('Načítám otázky...');
    $('#start-btn').prop('disabled', true);

    $.ajax({
      url: `${CONFIG.API_URL}/otazky`,
      method: 'GET',
      headers: { 'x-apikey': CONFIG.API_KEY },
      success: function (data) {
        if (!Array.isArray(data) || data.length === 0) {
          $('#start-message').text('V databázi nejsou žádné otázky.');
          return;
        }

        questions = data.slice(0, TOTAL_QUESTIONS);
        currentIndex = 0;
        score = 0;
        $('#start-message').text('');
        showScreen('#screen-quiz');
        renderQuestion();
      },
      error: function () {
        $('#start-message').text('Nepodařilo se načíst otázky ze serveru.');
      },
      complete: function () {
        $('#start-btn').prop('disabled', false);
      }
    });
  });

  $('#answers').on('click', '.answer-btn', function () {
    if (answered) {
      return;
    }
    answered = true;

    const selectedKey = String($(this).attr('data-key')).toUpperCase();
    const correctKey = String(questions[currentIndex].spravna).trim().toUpperCase();

    $('.answer-btn').prop('disabled', true);

    if (selectedKey === correctKey) {
      $(this).addClass('correct');
      score++;
    } else {
      $(this).addClass('wrong');
      $(`.answer-btn[data-key="${correctKey}"]`).addClass('correct');
    }

    $('#next-btn').removeClass('hidden');
  });

  $('#next-btn').on('click', function () {
    currentIndex++;
    if (currentIndex < questions.length) {
      renderQuestion();
    } else {
      showResults();
    }
  });

  $('#score-form').on('submit', function (event) {
    event.preventDefault();
    if (scoreSaved) {
      return;
    }

    const nickname = $('#nickname').val().trim();
    if (!nickname) {
      $('#form-message').text('Zadej prosím přezdívku.');
      return;
    }

    $('#save-btn').prop('disabled', true);
    $('#form-message').text('Ukládám...');

    $.ajax({
      url: `${CONFIG.API_URL}/zebricek`,
      method: 'POST',
      contentType: 'application/json',
      headers: { 'x-apikey': CONFIG.API_KEY },
      data: JSON.stringify({
        prezdivka: nickname,
        skore: score
      }),
      success: function () {
        scoreSaved = true;
        $('#form-message').text('Výsledek byl uložen.');
        loadLeaderboard();
      },
      error: function () {
        $('#save-btn').prop('disabled', false);
        $('#form-message').text('Nepodařilo se uložit výsledek.');
      }
    });
  });

  $('#restart-btn').on('click', function () {
    updateStartBestScore();
    showScreen('#screen-start');
  });

  updateStartBestScore();
});