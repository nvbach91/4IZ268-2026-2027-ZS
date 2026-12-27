const QuizApi = {
    BASE_URL: 'https://opentdb.com',

    // Bezpečný převod HTML entit z OpenTDB (např. &quot;, &#039;) na běžný text
    decodeHtml: function (text) {
        const textarea = document.createElement('textarea');
        textarea.innerHTML = text;
        return textarea.value;
    },

    // Překlad chybových kódů OpenTDB do češtiny
    getErrorMessage: function (code) {
        switch (code) {
            case 1:
                return 'Pro zvolenou kombinaci není dostatek otázek. Zkuste snížit počet nebo změnit filtr.';
            case 2:
                return 'Byl odeslán neplatný parametr požadavku.';
            case 5:
                return 'Příliš mnoho požadavků na OpenTDB. Počkejte 5 sekund a zkuste to znovu.';
            default:
                return 'API vrátilo neočekávanou odpověď.';
        }
    },

    // Stažení seznamu kategorií
    fetchCategories: function () {
        const deferred = $.Deferred();

        $.ajax({
            url: this.BASE_URL + '/api_category.php',
            method: 'GET',
            dataType: 'json',
            timeout: 10000
        })
            .done((data) => {
                if (!data || !Array.isArray(data.trivia_categories)) {
                    deferred.reject('Nepodařilo se načíst seznam kategorií.');
                    return;
                }
                deferred.resolve(data.trivia_categories);
            })
            .fail(() => {
                deferred.reject('Nepodařilo se připojit k OpenTDB pro načtení kategorií.');
            });

        return deferred.promise();
    },

    // Stažení sady kvízových otázek (vždy 4 možnosti: type=multiple)
    fetchQuestions: function (options) {
        const deferred = $.Deferred();
        const params = {
            amount: options.amount,
            type: 'multiple'
        };

        if (options.category) {
            params.category = options.category;
        }
        if (options.difficulty) {
            params.difficulty = options.difficulty;
        }

        $.ajax({
            url: this.BASE_URL + '/api.php',
            method: 'GET',
            data: params,
            dataType: 'json',
            timeout: 10000
        })
            .done((data) => {
                if (!data || data.response_code !== 0 || !Array.isArray(data.results)) {
                    deferred.reject(this.getErrorMessage(data ? data.response_code : -1));
                    return;
                }

                const questions = data.results.map((q) => ({
                    category: this.decodeHtml(q.category),
                    difficulty: q.difficulty,
                    question: this.decodeHtml(q.question),
                    correctAnswer: this.decodeHtml(q.correct_answer),
                    incorrectAnswers: q.incorrect_answers.map((a) => this.decodeHtml(a))
                }));

                deferred.resolve(questions);
            })
            .fail((xhr) => {
                if (xhr && xhr.status === 429) {
                    deferred.reject(this.getErrorMessage(5));
                    return;
                }
                deferred.reject('Nepodařilo se stáhnout otázky. Zkontrolujte připojení k internetu.');
            });

        return deferred.promise();
    }
};