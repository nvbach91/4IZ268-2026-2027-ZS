// The five decades consist of 60 prayer steps, but only 55 physical beads.
// Glory Be is recited after the final Hail Mary of each decade.
const prayerSteps = [];
for (let decade = 0; decade < 5; decade++) {
    prayerSteps.push('father');
    for (let bead = 0; bead < 10; bead++) {
        prayerSteps.push('hail');
    }
    prayerSteps.push('glory');
}
const mysteryTypes = ['joyful', 'luminous', 'sorrowful', 'glorious'];
const photoRatio = 4 / 3;
let prayerStep = 0;
let mystery = 'joyful';

function defaultMystery() {
    const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Europe/Prague' }).format(new Date());
    if (weekday === 'Mon' || weekday === 'Sat') return 'joyful';
    if (weekday === 'Tue' || weekday === 'Fri') return 'sorrowful';
    if (weekday === 'Thu') return 'luminous';
    return 'glorious';
}

// Souřadnice korálků v procentech šířky a výšky obrázku.
// Tvar srdce je pevný, takže polohy stačí uložit jako data.
// Body byly předem vypočteny z křivky; za běhu je už nepřepočítáváme.
const beadPositions = [
    { x: 51.94548, y: 37.40655 }, { x: 54.94620, y: 35.57575 }, { x: 57.53073, y: 33.81930 },
    { x: 60.18546, y: 32.12335 }, { x: 63.04263, y: 30.62688 }, { x: 66.25722, y: 29.64343 },
    { x: 69.64701, y: 29.96813 }, { x: 72.10761, y: 31.78193 }, { x: 73.61547, y: 34.13477 },
    { x: 74.60528, y: 36.64157 }, { x: 75.19546, y: 39.21631 }, { x: 75.22684, y: 42.11739 },
    { x: 74.79726, y: 45.00179 }, { x: 74.12071, y: 47.56739 }, { x: 73.23253, y: 50.09663 },
    { x: 72.17349, y: 52.58870 }, { x: 70.97194, y: 55.04422 }, { x: 69.64798, y: 57.46410 },
    { x: 68.21572, y: 59.84907 }, { x: 66.68487, y: 62.19934 }, { x: 65.06158, y: 64.51448 },
    { x: 63.34861, y: 66.79297 }, { x: 61.34107, y: 69.27549 }, { x: 59.21393, y: 71.70128 },
    { x: 57.17892, y: 73.82542 }, { x: 54.99816, y: 75.86630 }, { x: 52.58922, y: 77.75569 },
    { x: 49.63423, y: 78.91414 }, { x: 46.85266, y: 77.36082 }, { x: 44.50672, y: 75.42666 },
    { x: 42.36243, y: 73.36407 }, { x: 40.35424, y: 71.22559 }, { x: 38.45485, y: 69.03183 },
    { x: 36.45858, y: 66.54421 }, { x: 34.57356, y: 64.00822 }, { x: 32.97023, y: 61.68528 },
    { x: 31.46046, y: 59.32734 }, { x: 30.05105, y: 56.93474 }, { x: 28.75259, y: 54.50710 },
    { x: 27.58048, y: 52.04361 }, { x: 26.55622, y: 49.54339 }, { x: 25.71056, y: 47.00600 },
    { x: 25.08777, y: 44.43281 }, { x: 24.75316, y: 41.83004 }, { x: 24.83942, y: 38.92977 },
    { x: 25.58140, y: 36.08339 }, { x: 26.66076, y: 33.59791 }, { x: 28.33275, y: 31.31084 },
    { x: 31.05668, y: 29.74030 }, { x: 34.48641, y: 29.78430 }, { x: 37.61105, y: 30.92817 },
    { x: 40.41105, y: 32.48531 }, { x: 43.03938, y: 34.20447 }, { x: 45.62718, y: 35.95818 },
    { x: 48.37860, y: 37.56052 }
];

function initRosary() {
    const savedStep = Number(readSetting('ora-rosary-step-v2', readSetting('ora-prayer-step', '0')));
    prayerStep = Number.isInteger(savedStep) && savedStep >= 0 && savedStep <= prayerSteps.length ? savedStep : 0;
    const savedMystery = readSetting('ora-mystery', defaultMystery());
    mystery = mysteryTypes.includes(savedMystery) ? savedMystery : defaultMystery();

    const mysterySelect = document.querySelector('#mystery-select');
    mysterySelect.value = mystery;
    mysterySelect.addEventListener('change', () => {
        mystery = mysterySelect.value;
        writeSetting('ora-mystery', mystery);
        setPrayerStep(0);
    });

    const beads = document.querySelector('#beads');
    const positions = beadPositions;
    positions.forEach((point, index) => {
        const next = positions[(index + 1) % positions.length];
        const dx = next.x - point.x;
        const dy = (next.y - point.y) * photoRatio;
        const cord = document.createElement('span');
        cord.className = 'chain-segment';
        cord.style.left = point.x + '%';
        cord.style.top = point.y + '%';
        cord.style.width = Math.hypot(dx, dy) + '%';
        cord.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
        cord.setAttribute('aria-hidden', 'true');
        beads.append(cord);
    });

    positions.forEach((point, index) => {
        const decade = Math.floor(index / 11);
        const beadIndex = index % 11;
        const step = decade * 12 + beadIndex;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'bead' + (beadIndex === 0 ? ' large' : '');
        button.style.left = point.x + '%';
        button.style.top = point.y + '%';
        button.dataset.step = String(step);
        button.addEventListener('click', () => setPrayerStep(step));
        beads.append(button);
    });

    document.querySelector('#prayer-prev').addEventListener('click', () => setPrayerStep(prayerStep - 1));
    document.querySelector('#prayer-next').addEventListener('click', () => setPrayerStep(prayerStep + 1));
    document.querySelector('#prayer-reset').addEventListener('click', () => setPrayerStep(0));
    renderRosary();
}

function setPrayerStep(step) {
    prayerStep = Math.max(0, Math.min(prayerSteps.length, step));
    writeSetting('ora-rosary-step-v2', String(prayerStep));
    renderRosary();
}

function renderRosary() {
    const finished = prayerStep === prayerSteps.length;
    const decade = Math.min(5, Math.floor(prayerStep / 12) + 1);
    const within = prayerStep % 12;
    const key = prayerSteps[prayerStep];
    const decadeLabel = language === 'cs' ? decade + '. desátek' : 'Decade ' + decade;
    const beadLabel = key === 'hail' ? ' · ' + within + '/10' : ' · ' + t(key || 'glory');

    document.querySelector('#prayer-progress').textContent =
        finished ? t('completed') : decadeLabel + beadLabel;
    document.querySelector('#mystery-name').textContent = finished ? '' : t(mystery + decade);
    document.querySelector('#prayer-name').textContent = finished ? t('completed') : t(key);
    document.querySelector('#prayer-text').textContent = finished ? t('completedText') : t(key + 'Text');
    document.querySelector('#prayer-prev').disabled = prayerStep === 0;
    const next = document.querySelector('#prayer-next');
    next.disabled = finished;
    next.textContent = t(prayerStep === prayerSteps.length - 1 ? 'finish' : 'next');

    // Glory Be shares the previous Hail Mary bead (no extra physical bead).
    const activeStep = key === 'glory' ? prayerStep - 1 : prayerStep;
    document.querySelectorAll('.decade-indicator span').forEach((marker, index) => {
        marker.classList.toggle('complete', finished || index < decade - 1);
        marker.classList.toggle('current', !finished && index === decade - 1);
    });
    document.querySelectorAll('.bead').forEach(bead => {
        const step = Number(bead.dataset.step);
        const active = !finished && step === activeStep;
        bead.classList.toggle('active', active);
        bead.classList.toggle('done', prayerStep > step);
        bead.setAttribute('aria-pressed', String(active));
        bead.setAttribute('aria-label', t('step') + ' ' + (step + 1) + ': ' + t(prayerSteps[step]));
    });
}
