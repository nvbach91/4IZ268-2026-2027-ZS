$(function () {
    const TIME_LIMIT = 15;
    const BASE_POINTS = 10;
    const FEEDBACK_DELAY_MS = 1100;
    const OPTION_LABELS = ['A', 'B', 'C', 'D'];

    const state = {
        nickname: '',
        categoryLabel: 'Všechny kategorie',
        difficulty: '',
        questions: [],
        currentOptions: [],
        currentIndex: 0,
        score: 0,
        correctCount: 0,
        mistakes: [],
        timerId: null,
        nextTimeoutId: null,
        timeLeft: TIME_LIMIT,
        quizStartTime: 0,
        locked: false,
        chart: null
    };

    // Přepínání mezi sekcemi bez znovunačtení stránky
    function showView(viewId) {
        $('#view-setup, #view-game, #view-results').addClass('d-none');
        $('#' + viewId).removeClass('d-none');
    }

    // Fisher-Yates zamíchání pole
    function shuffle(items) {
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const temp = copy[i];
            copy[i] = copy[j];
            copy[j] = temp;
        }
        return copy;
    }

    function formatTime(totalSeconds) {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        return minutes + ':' + seconds + ' min';
    }

    function difficultyLabel(diff) {
        const labels = {
            easy: 'Snadná',
            medium: 'Střední',
            hard: 'Těžká'
        };
        return labels[diff] || 'Všechny';
    }

    function clearTimers() {
        if (state.timerId !== null) {
            clearInterval(state.timerId);
            state.timerId = null;
        }
        if (state.nextTimeoutId !== null) {
            clearTimeout(state.nextTimeoutId);
            state.nextTimeoutId = null;
        }
    }

    function showSetupError(message) {
        $('#setup-error').text(message).removeClass('d-none');
    }

    function hideSetupError() {
        $('#setup-error').addClass('d-none').text('');
    }

    // Načtení kategorií do selectu na úvodu
    function loadCategories() {
        $('#setup-loading').removeClass('d-none');

        QuizApi.fetchCategories()
            .done((categories) => {
                const $select = $('#select-category');
                categories.forEach((cat) => {
                    $('<option>')
                        .val(cat.id)
                        .text(cat.name)
                        .appendTo($select);
                });
            })
            .fail((errMsg) => {
                showSetupError(errMsg);
            })
            .always(() => {
                $('#setup-loading').addClass('d-none');
            });
    }

    // Vykreslení žebříčku a filtru podle kategorií
    function renderLeaderboard() {
        const $filter = $('#filter-category');
        const prevFilter = $filter.val() || '';
        const categories = QuizStorage.getCategories();

        $filter.empty().append($('<option>').val('').text('Všechny kategorie'));
        categories.forEach((cat) => {
            $('<option>').val(cat).text(cat).appendTo($filter);
        });

        const activeFilter = categories.includes(prevFilter) ? prevFilter : '';
        $filter.val(activeFilter);

        const rows = QuizStorage.getFiltered(activeFilter);
        const $tbody = $('#leaderboard-body').empty();

        if (rows.length === 0) {
            $('#leaderboard-table').addClass('d-none');
            $('#leaderboard-empty').removeClass('d-none');
            return;
        }

        $('#leaderboard-empty').addClass('d-none');
        $('#leaderboard-table').removeClass('d-none');

        rows.forEach((row, index) => {
            const $tr = $('<tr>');
            $('<td>').text(index + 1 + '.').appendTo($tr);
            $('<td>').text(row.nickname).appendTo($tr);
            $('<td>').text(row.score + ' b').appendTo($tr);
            $('<td>').text(row.category).appendTo($tr);
            $('<td>').text(difficultyLabel(row.difficulty)).appendTo($tr);
            $('<td>').text(row.date).appendTo($tr);
            $tbody.append($tr);
        });
    }

    function highlightCorrectButton(correctAnswer) {
        $('#game-answers .answer-btn').each(function () {
            const idx = Number($(this).attr('data-index'));
            if (state.currentOptions[idx] === correctAnswer) {
                $(this).addClass('is-correct');
            }
        });
    }

    function startQuiz(questions) {
        state.questions = questions;
        state.currentIndex = 0;
        state.score = 0;
        state.correctCount = 0;
        state.mistakes = [];
        state.quizStartTime = Date.now();

        showView('view-game');
        renderQuestion();
    }

    function renderQuestion() {
        clearTimers();
        state.locked = false;
        state.timeLeft = TIME_LIMIT;

        const q = state.questions[state.currentIndex];
        state.currentOptions = shuffle([q.correctAnswer].concat(q.incorrectAnswers));

        $('#game-progress').text((state.currentIndex + 1) + ' / ' + state.questions.length);
        $('#game-score').text(state.score);
        $('#game-timer').text(state.timeLeft);
        $('#game-question').text(q.question);
        $('#game-feedback').removeClass('text-success text-danger text-warning-emphasis').text('');

        const $answers = $('#game-answers').empty();
        state.currentOptions.forEach((optionText, index) => {
            $('<button>')
                .attr('type', 'button')
                .attr('data-index', index)
                .addClass('btn btn-outline-secondary answer-btn w-100')
                .text(OPTION_LABELS[index] + ') ' + optionText)
                .appendTo($answers);
        });

        state.timerId = setInterval(() => {
            state.timeLeft -= 1;
            $('#game-timer').text(state.timeLeft);
            if (state.timeLeft <= 0) {
                handleTimeout();
            }
        }, 1000);
    }

    function handleAnswer($btn) {
        if (state.locked) {
            return;
        }
        state.locked = true;
        clearInterval(state.timerId);
        state.timerId = null;

        const q = state.questions[state.currentIndex];
        const selectedIndex = Number($btn.attr('data-index'));
        const selectedAnswer = state.currentOptions[selectedIndex];

        $('#game-answers .answer-btn').prop('disabled', true);

        if (selectedAnswer === q.correctAnswer) {
            const speedBonus = state.timeLeft;
            state.score += BASE_POINTS + speedBonus;
            state.correctCount += 1;
            $btn.addClass('is-correct');
            $('#game-score').text(state.score);
            $('#game-feedback')
                .addClass('text-success')
                .text('Správně! +' + BASE_POINTS + ' b (rychlostní bonus +' + speedBonus + ' b)');
        } else {
            $btn.addClass('is-wrong');
            highlightCorrectButton(q.correctAnswer);
            state.mistakes.push({
                questionNumber: state.currentIndex + 1,
                question: q.question,
                userAnswer: selectedAnswer,
                correctAnswer: q.correctAnswer
            });
            $('#game-feedback')
                .addClass('text-danger')
                .text('Špatně! Správně: ' + q.correctAnswer);
        }

        state.nextTimeoutId = setTimeout(goToNext, FEEDBACK_DELAY_MS);
    }

    function handleTimeout() {
        if (state.locked) {
            return;
        }
        state.locked = true;
        clearInterval(state.timerId);
        state.timerId = null;

        const q = state.questions[state.currentIndex];
        $('#game-answers .answer-btn').prop('disabled', true);
        highlightCorrectButton(q.correctAnswer);

        state.mistakes.push({
            questionNumber: state.currentIndex + 1,
            question: q.question,
            userAnswer: 'Vypršel čas',
            correctAnswer: q.correctAnswer
        });

        $('#game-feedback')
            .addClass('text-warning-emphasis')
            .text('Vypršel čas! Správně: ' + q.correctAnswer);

        state.nextTimeoutId = setTimeout(goToNext, FEEDBACK_DELAY_MS);
    }

    function goToNext() {
        state.currentIndex += 1;
        if (state.currentIndex < state.questions.length) {
            renderQuestion();
        } else {
            finishQuiz();
        }
    }

    function renderChart(correct, wrong) {
        const ctx = document.getElementById('results-chart');
        if (state.chart) {
            state.chart.destroy();
        }

        state.chart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Správně', 'Špatně'],
                datasets: [{
                    data: [correct, wrong],
                    backgroundColor: ['#198754', '#dc3545']
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    function finishQuiz() {
        clearTimers();

        const total = state.questions.length;
        const wrongCount = total - state.correctCount;
        const accuracy = Math.round((state.correctCount / total) * 100);
        const totalTimeSec = Math.max(1, Math.round((Date.now() - state.quizStartTime) / 1000));

        QuizStorage.save({
            nickname: state.nickname,
            category: state.categoryLabel,
            difficulty: state.difficulty,
            score: state.score,
            correct: state.correctCount,
            total: total,
            accuracy: accuracy,
            totalTimeSec: totalTimeSec,
            date: new Date().toLocaleDateString('cs-CZ')
        });

        $('#result-score').text(state.score + ' b');
        $('#result-correct').text(state.correctCount + ' / ' + total);
        $('#result-accuracy').text(accuracy + ' %');
        $('#result-time').text(formatTime(totalTimeSec));

        const $mistakesList = $('#mistakes-list').empty();
        if (state.mistakes.length === 0) {
            $('<li>')
                .addClass('list-group-item text-success')
                .text('Bez chyby, všechny odpovědi byly správně!')
                .appendTo($mistakesList);
        } else {
            state.mistakes.forEach((m) => {
                const $item = $('<li>').addClass('list-group-item px-0');
                $('<div>').addClass('fw-semibold').text('Otázka ' + m.questionNumber + ': ' + m.question).appendTo($item);
                $('<div>').addClass('text-danger').text('Tvoje odpověď: ' + m.userAnswer).appendTo($item);
                $('<div>').addClass('text-success').text('Správně: ' + m.correctAnswer).appendTo($item);
                $mistakesList.append($item);
            });
        }

        renderChart(state.correctCount, wrongCount);
        showView('view-results');
    }

    // Události
    $('#quiz-form').on('submit', function (e) {
        e.preventDefault();
        hideSetupError();

        const $nickname = $('#input-nickname');
        const nickname = $nickname.val().trim();

        if (!nickname) {
            $nickname.addClass('is-invalid');
            return;
        }
        $nickname.removeClass('is-invalid');

        const categoryId = $('#select-category').val();
        const categoryLabel = $('#select-category option:selected').text();
        const difficulty = $('#select-difficulty').val();
        const amount = Number($('#select-amount').val());

        state.nickname = nickname;
        state.categoryLabel = categoryLabel;
        state.difficulty = difficulty;

        $('#btn-start').prop('disabled', true);
        $('#setup-loading').removeClass('d-none');

        QuizApi.fetchQuestions({ amount, category: categoryId, difficulty })
            .done((questions) => {
                startQuiz(questions);
            })
            .fail((errMsg) => {
                showSetupError(errMsg);
            })
            .always(() => {
                $('#btn-start').prop('disabled', false);
                $('#setup-loading').addClass('d-none');
            });
    });

    $('#input-nickname').on('input', function () {
        if ($(this).val().trim()) {
            $(this).removeClass('is-invalid');
        }
    });

    $('#game-answers').on('click', '.answer-btn', function () {
        handleAnswer($(this));
    });

    $('#btn-play-again').on('click', function () {
        clearTimers();
        renderLeaderboard();
        showView('view-setup');
    });

    $('#filter-category').on('change', function () {
        renderLeaderboard();
    });

    $('#btn-clear-storage').on('click', function () {
        if (confirm('Opravdu chcete smazat všechny uložené výsledky?')) {
            QuizStorage.clear();
            renderLeaderboard();
        }
    });

    // Inicializace po načtení stránky
    loadCategories();
    renderLeaderboard();
});