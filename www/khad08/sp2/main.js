const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startScreen = document.getElementById('startScreen');
const gameOverScreen = document.getElementById('gameOverScreen');
const liveScoreEl = document.getElementById('liveScore');
const eraBadgeEl = document.getElementById('eraBadge');
const startLastScoreEl = document.getElementById('startLastScore');
const startBestScoreEl = document.getElementById('startBestScore');
const finalScoreEl = document.getElementById('finalScore');
const bestScoreEl = document.getElementById('bestScore');
const newRecordBadge = document.getElementById('newRecordBadge');
const playerNameInput = document.getElementById('playerName');
const leaderboardList = document.getElementById('leaderboardList');

const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const saveScoreBtn = document.getElementById('saveScoreBtn');
const muteBtn = document.getElementById('muteBtn');

let gameState = 'START';
let score = 0;
let lastScore = Number(localStorage.getItem('dw_lastScore')) || 0;
let bestScore = Number(localStorage.getItem('dw_bestScore')) || 0;
let leaderboard = JSON.parse(localStorage.getItem('dw_leaderboard')) || [];
let isMuted = false;
let gameTime = 0;
let spawnTimer = 0;
let keyTimer = 0;
let lastTimestamp = 0;
let animationId;
let eraFlashAlpha = 0;

const GRAVITY = 0.24;
const JUMP_FORCE = -5.1;
const BASE_SPEED = 2.6;
const MAX_SPEED = 5.2;
const GROUND_HEIGHT = 45;

function getCurrentSpeed() {
    return Math.min(MAX_SPEED, BASE_SPEED + score * 0.055);
}

function getSpawnInterval() {
    return Math.max(54, 90 - score * 0.8);
}

const ERAS = [
    {
        name: 'Časový vír (Time Vortex)',
        skyTop: '#040b18',
        skyBottom: '#172554',
        groundTop: '#3b82f6',
        groundBottom: '#0f172a',
        theme: 'vortex'
    },
    {
        name: 'Mléčná dráha',
        skyTop: '#090514',
        skyBottom: '#2e1065',
        groundTop: '#a855f7',
        groundBottom: '#1e1b4b',
        theme: 'milkyway'
    },
    {
        name: 'Soustava Gallifrey',
        skyTop: '#451a03',
        skyBottom: '#9a3412',
        groundTop: '#f97316',
        groundBottom: '#431407',
        theme: 'gallifrey'
    },
    {
        name: 'Okraj vesmíru (Skaro)',
        skyTop: '#052e16',
        skyBottom: '#1e293b',
        groundTop: '#84cc16',
        groundBottom: '#0f172a',
        theme: 'skaro'
    }
];

function getCurrentEra() {
    const eraIndex = Math.floor(score / 10) % ERAS.length;
    return ERAS[eraIndex];
}

const tardis = {
    x: 85,
    y: 230,
    width: 30,
    height: 46,
    velocity: 0,
    lightPulse: 0,
    reset() {
        this.y = 230;
        this.velocity = 0;
        this.lightPulse = 0;
    },
    flap() {
        this.velocity = JUMP_FORCE;
        this.lightPulse = 1;
        playTardisSound();
    },
    update(dt) {
        this.velocity += GRAVITY * dt;
        this.y += this.velocity * dt;
        if (this.lightPulse > 0) {
            this.lightPulse = Math.max(0, this.lightPulse - 0.06 * dt);
        }

        if (this.y + this.height / 2 >= canvas.height - GROUND_HEIGHT) {
            this.y = canvas.height - GROUND_HEIGHT - this.height / 2;
            endGame();
        }
        if (this.y - this.height / 2 <= 0) {
            this.y = this.height / 2;
            this.velocity = 0;
        }
    },
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        const targetAngle = Math.min(Math.PI / 5, Math.max(-Math.PI / 5, this.velocity * 0.065));
        ctx.rotate(targetAngle);

        const w = this.width;
        const h = this.height;

        ctx.shadowColor = this.lightPulse > 0 ? '#ffffff' : '#60a5fa';
        ctx.shadowBlur = this.lightPulse > 0 ? 20 : 14;

        ctx.fillStyle = '#002b5c';
        ctx.fillRect(-w / 2 - 2, h / 2 - 4, w + 4, 4);

        ctx.fillStyle = '#0056b3';
        ctx.fillRect(-w / 2, -h / 2 + 5, w, h - 9);

        ctx.fillStyle = '#003d80';
        ctx.fillRect(-w / 2 + 2, -h / 2 + 1, w - 4, 4);

        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-w / 2, -h / 2 + 5, w, h - 9);

        ctx.shadowBlur = 0;

        ctx.fillStyle = this.lightPulse > 0 ? '#ffffff' : '#fef08a';
        ctx.fillRect(-2.5, -h / 2 - 4, 5, 5);
        if (this.lightPulse > 0) {
            ctx.fillStyle = `rgba(254, 240, 138, ${0.55 * this.lightPulse})`;
            ctx.beginPath();
            ctx.arc(0, -h / 2 - 2, 12, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.fillStyle = '#020617';
        ctx.fillRect(-w / 2 - 1, -h / 2 + 6, w + 2, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-w / 2 + 2, -h / 2 + 8, w - 4, 1.5);

        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-w / 2 + 4, -h / 2 + 14, 9, 9);
        ctx.fillRect(w / 2 - 13, -h / 2 + 14, 9, 9);

        ctx.strokeStyle = '#003b6f';
        ctx.lineWidth = 1;
        ctx.strokeRect(-w / 2 + 4, -h / 2 + 14, 9, 9);
        ctx.strokeRect(w / 2 - 13, -h / 2 + 14, 9, 9);

        ctx.strokeStyle = '#60a5fa';
        ctx.strokeRect(-w / 2 + 4, -h / 2 + 26, 9, 12);
        ctx.strokeRect(w / 2 - 13, -h / 2 + 26, 9, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-w / 2 + 5.5, -h / 2 + 28, 6, 7);

        ctx.restore();
    }
};

let obstacles = [];
let keys = [];
let floatingTexts = [];

function spawnObstacle() {
    const types = ['asteroid', 'planet', 'galaxy'];
    const type = types[Math.floor(Math.random() * types.length)];
    const radius = type === 'planet' ? 30 : (type === 'galaxy' ? 28 : 24);

    const minY = radius + 28;
    const maxY = canvas.height - GROUND_HEIGHT - radius - 28;
    let y = Math.floor(Math.random() * (maxY - minY + 1)) + minY;

    if (obstacles.length > 0) {
        const lastObs = obstacles[obstacles.length - 1];
        if (lastObs.x > canvas.width - 140 && Math.abs(y - lastObs.y) < 95) {
            y = lastObs.y > canvas.height / 2
                ? Math.max(minY, lastObs.y - 135)
                : Math.min(maxY, lastObs.y + 135);
        }
    }

    const planetColors = [
        { main: '#e11d48', stripe: '#fda4af', ring: '#fde047' },
        { main: '#0284c7', stripe: '#7dd3fc', ring: '#e0f2fe' },
        { main: '#d97706', stripe: '#fcd34d', ring: '#fed7aa' }
    ];

    obstacles.push({
        x: canvas.width + radius + 40,
        y: y,
        radius: radius,
        type: type,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.03,
        palette: planetColors[Math.floor(Math.random() * planetColors.length)],
        passed: false
    });
}

function spawnKey() {
    const minY = 55;
    const maxY = canvas.height - GROUND_HEIGHT - 55;
    let y = Math.floor(Math.random() * (maxY - minY + 1)) + minY;
    const x = canvas.width + 40;

    for (const obs of obstacles) {
        const dist = Math.hypot(x - obs.x, y - obs.y);
        if (dist < obs.radius + 55) {
            y = obs.y > canvas.height / 2 ? obs.y - obs.radius - 60 : obs.y + obs.radius + 60;
            y = Math.max(minY, Math.min(maxY, y));
        }
    }

    keys.push({
        x: x,
        baseY: y,
        y: y,
        radius: 14,
        bobOffset: Math.random() * Math.PI * 2
    });
}

function updateSpaceObjects(dt) {
    const currentSpeed = getCurrentSpeed();
    const spawnInterval = getSpawnInterval();

    spawnTimer += dt;
    keyTimer += dt;

    if (spawnTimer >= spawnInterval) {
        spawnObstacle();
        spawnTimer = 0;
    }

    if (keyTimer >= 210) {
        spawnKey();
        keyTimer = 0;
    }

    const tardisRadius = 17;

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obs = obstacles[i];
        obs.x -= currentSpeed * dt;
        obs.rotation += obs.rotSpeed * dt;

        const dist = Math.hypot(tardis.x - obs.x, tardis.y - obs.y);
        if (dist < tardisRadius + obs.radius - 4) {
            endGame();
        }

        if (!obs.passed && obs.x + obs.radius < tardis.x) {
            obs.passed = true;
            addScore(1);
            playSound(660, 0.08, 'triangle');
        }

        if (obs.x < -100) {
            obstacles.splice(i, 1);
        }
    }

    for (let i = keys.length - 1; i >= 0; i--) {
        const k = keys[i];
        k.x -= currentSpeed * dt;
        k.y = k.baseY + Math.sin(gameTime * 4 + k.bobOffset) * 8;

        const dist = Math.hypot(tardis.x - k.x, tardis.y - k.y);
        if (dist < tardisRadius + k.radius + 4) {
            addScore(3);
            playKeySound();
            floatingTexts.push({
                x: k.x,
                y: k.y,
                text: '+3 🔑',
                alpha: 1
            });
            keys.splice(i, 1);
            continue;
        }

        if (k.x < -60) {
            keys.splice(i, 1);
        }
    }

    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y -= 1.2 * dt;
        ft.alpha -= 0.02 * dt;
        if (ft.alpha <= 0) {
            floatingTexts.splice(i, 1);
        }
    }
}

function addScore(points) {
    const prevEra = Math.floor(score / 10);
    score += points;
    liveScoreEl.textContent = score;
    eraBadgeEl.textContent = getCurrentEra().name;

    if (Math.floor(score / 10) > prevEra) {
        eraFlashAlpha = 0.65;
        playSound(520, 0.25, 'sine');
    }
}

function drawObstacles() {
    obstacles.forEach(obs => {
        ctx.save();
        ctx.translate(obs.x, obs.y);

        if (obs.type === 'asteroid') {
            ctx.rotate(obs.rotation);
            ctx.fillStyle = '#64748b';
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 2;

            ctx.beginPath();
            const spikes = 9;
            for (let i = 0; i < spikes; i++) {
                const angle = (i / spikes) * Math.PI * 2;
                const r = obs.radius * (i % 2 === 0 ? 1 : 0.84);
                const px = Math.cos(angle) * r;
                const py = Math.sin(angle) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#475569';
            ctx.beginPath();
            ctx.arc(-7, -5, 5, 0, Math.PI * 2);
            ctx.arc(8, 6, 4, 0, Math.PI * 2);
            ctx.arc(2, -10, 3, 0, Math.PI * 2);
            ctx.fill();

        } else if (obs.type === 'planet') {
            ctx.fillStyle = obs.palette.main;
            ctx.beginPath();
            ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = obs.palette.stripe;
            ctx.fillRect(-obs.radius + 3, -5, (obs.radius - 3) * 2, 7);

            ctx.rotate(-0.35);
            ctx.strokeStyle = obs.palette.ring;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(0, 0, obs.radius + 14, 7, 0, 0, Math.PI * 2);
            ctx.stroke();

        } else if (obs.type === 'galaxy') {
            ctx.rotate(obs.rotation * 1.5);
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 15;

            ctx.strokeStyle = '#e879f9';
            ctx.lineWidth = 3.5;
            for (let arm = 0; arm < 2; arm++) {
                ctx.beginPath();
                for (let t = 0; t < 18; t++) {
                    const angle = t * 0.35 + arm * Math.PI;
                    const dist = t * 1.5;
                    const gx = Math.cos(angle) * dist;
                    const gy = Math.sin(angle) * dist;
                    if (t === 0) ctx.moveTo(gx, gy);
                    else ctx.lineTo(gx, gy);
                }
                ctx.stroke();
            }

            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    });
}

function drawKeys() {
    keys.forEach(k => {
        ctx.save();
        ctx.translate(k.x, k.y);

        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 12;

        ctx.strokeStyle = '#facc15';
        ctx.fillStyle = '#fef08a';
        ctx.lineWidth = 2.5;

        ctx.beginPath();
        ctx.arc(0, -6, 6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 12);
        ctx.moveTo(0, 7);
        ctx.lineTo(5, 7);
        ctx.moveTo(0, 11);
        ctx.lineTo(5, 11);
        ctx.stroke();

        ctx.restore();
    });
}

function drawFloatingTexts() {
    floatingTexts.forEach(ft => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.font = 'bold 18px Segoe UI, sans-serif';
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
        ctx.strokeText(ft.text, ft.x - 15, ft.y);
        ctx.fillText(ft.text, ft.x - 15, ft.y);
        ctx.restore();
    });
}

function drawBackground(dt) {
    const era = getCurrentEra();
    const groundY = canvas.height - GROUND_HEIGHT;

    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, era.skyTop);
    grad.addColorStop(1, era.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (era.theme === 'vortex') {
        ctx.save();
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.16)';
        ctx.lineWidth = 3;
        const loopWidth = canvas.width + 160;
        for (let i = 0; i < 6; i++) {
            const rawX = (gameTime * 80 + i * (loopWidth / 6)) % loopWidth;
            const rx = canvas.width + 80 - rawX;
            ctx.beginPath();
            ctx.ellipse(rx, groundY / 2, 28, 190, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.22)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 12; i++) {
            const rawX = (gameTime * 160 + i * 55) % (canvas.width + 100);
            const lx = canvas.width + 50 - rawX;
            const ly = (i * 41) % (groundY - 20) + 10;
            ctx.beginPath();
            ctx.moveTo(lx, ly);
            ctx.lineTo(lx + 35, ly);
            ctx.stroke();
        }
        ctx.restore();

    } else if (era.theme === 'milkyway') {
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(-0.45);
        const milkyGrad = ctx.createLinearGradient(0, -75, 0, 75);
        milkyGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
        milkyGrad.addColorStop(0.5, 'rgba(216, 180, 254, 0.22)');
        milkyGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = milkyGrad;
        ctx.fillRect(-350, -75, 700, 150);
        ctx.restore();

        ctx.fillStyle = 'rgba(236, 72, 153, 0.12)';
        ctx.beginPath();
        ctx.arc(120, 130, 65, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
        ctx.beginPath();
        ctx.arc(310, 290, 75, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        for (let i = 0; i < 40; i++) {
            const speed = (i % 3 + 1) * 14;
            const sx = canvas.width - ((i * 67 + gameTime * speed) % canvas.width);
            const sy = (i * 43) % groundY;
            ctx.fillRect(sx, sy, (i % 3 === 0) ? 2.2 : 1.2, (i % 3 === 0) ? 2.2 : 1.2);
        }

        const cometCycle = (gameTime * 260) % 1200;
        const cometX = canvas.width + 60 - cometCycle;
        if (cometX > -80) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cometX, 80);
            ctx.lineTo(cometX + 45, 62);
            ctx.stroke();
        }

    } else if (era.theme === 'gallifrey') {
        ctx.fillStyle = 'rgba(254, 215, 170, 0.85)';
        ctx.beginPath();
        ctx.arc(295, 95, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(253, 186, 116, 0.6)';
        ctx.beginPath();
        ctx.arc(348, 135, 15, 0, Math.PI * 2);
        ctx.fill();

        const cityLoop = canvas.width + 260;
        const cityX = canvas.width + 60 - ((gameTime * 18) % cityLoop);
        ctx.fillStyle = 'rgba(67, 20, 7, 0.55)';
        ctx.beginPath();
        ctx.arc(cityX + 60, groundY, 55, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(cityX + 25, groundY - 85, 10, 85);
        ctx.fillRect(cityX + 55, groundY - 105, 12, 105);
        ctx.fillRect(cityX + 85, groundY - 75, 10, 75);

    } else if (era.theme === 'skaro') {
        ctx.fillStyle = 'rgba(2, 6, 23, 0.6)';
        const totalSpan = 570;
        for (let i = 0; i < 6; i++) {
            const rawX = (i * 95 - (gameTime * 28)) % totalSpan;
            const drawX = (rawX < -60 ? rawX + totalSpan : rawX) - 30;
            const bh = 60 + (i % 3) * 35;
            ctx.fillRect(drawX, groundY - bh, 26, bh);
            ctx.beginPath();
            ctx.moveTo(drawX, groundY - bh);
            ctx.lineTo(drawX + 13, groundY - bh - 25);
            ctx.lineTo(drawX + 26, groundY - bh);
            ctx.fill();
        }

        const ufoX = canvas.width + 60 - ((gameTime * 65) % (canvas.width + 140));
        ctx.fillStyle = 'rgba(163, 230, 53, 0.45)';
        ctx.beginPath();
        ctx.ellipse(ufoX, 110, 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = era.groundBottom;
    ctx.fillRect(0, groundY, canvas.width, GROUND_HEIGHT);

    ctx.fillStyle = era.groundTop;
    ctx.fillRect(0, groundY, canvas.width, 6);

    if (eraFlashAlpha > 0) {
        ctx.fillStyle = `rgba(147, 197, 253, ${eraFlashAlpha})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        eraFlashAlpha = Math.max(0, eraFlashAlpha - 0.025 * dt);
    }
}

let sharedAudioCtx = null;

function getAudioContext() {
    if (!sharedAudioCtx) {
        sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
}

const bgMusic = new Audio('intro.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.4;

function startBackgroundMusic() {
    if (isMuted) return;
    bgMusic.currentTime = 0;
    bgMusic.play().catch(err => {
        console.log('Prohlížeč čeká na interakci uživatele:', err);
    });
}

function stopBackgroundMusic() {
    bgMusic.pause();
    bgMusic.currentTime = 0;
}

function playSound(freq, duration, type = 'sine') {
    if (isMuted) return;
    try {
        const audioCtx = getAudioContext();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
}

function playTardisSound() {
    if (isMuted) return;
    try {
        const audioCtx = getAudioContext();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(190, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(340, audioCtx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.13);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.13);
    } catch (e) {}
}

function playKeySound() {
    if (isMuted) return;
    playSound(880, 0.08, 'sine');
    setTimeout(() => playSound(1320, 0.14, 'sine'), 70);
}

function gameLoop(timestamp) {
    if (gameState !== 'PLAYING') return;

    if (!lastTimestamp) lastTimestamp = timestamp;
    const elapsedMs = timestamp - lastTimestamp;
    lastTimestamp = timestamp;

    const dt = Math.min(elapsedMs / (1000 / 60), 2.5);
    gameTime += elapsedMs / 1000;

    drawBackground(dt);
    updateSpaceObjects(dt);
    drawObstacles();
    drawKeys();
    tardis.update(dt);
    tardis.draw();
    drawFloatingTexts();

    animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
    gameState = 'PLAYING';
    score = 0;
    gameTime = 0;
    spawnTimer = 60;
    keyTimer = 0;
    lastTimestamp = 0;
    eraFlashAlpha = 0;
    obstacles = [];
    keys = [];
    floatingTexts = [];
    tardis.reset();

    eraBadgeEl.textContent = getCurrentEra().name;
    liveScoreEl.textContent = '0';
    liveScoreEl.classList.remove('hidden');
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    saveScoreBtn.disabled = false;
    saveScoreBtn.textContent = 'ULOŽIT';

    startBackgroundMusic();
    tardis.flap();
    animationId = requestAnimationFrame(gameLoop);
}

function endGame() {
    if (gameState === 'GAMEOVER') return;
    gameState = 'GAMEOVER';
    cancelAnimationFrame(animationId);
    stopBackgroundMusic();
    playSound(120, 0.3, 'sawtooth');

    lastScore = score;
    localStorage.setItem('dw_lastScore', lastScore);

    let isNewRecord = false;
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('dw_bestScore', bestScore);
        isNewRecord = true;
    }

    liveScoreEl.classList.add('hidden');
    finalScoreEl.textContent = score;
    bestScoreEl.textContent = bestScore;
    newRecordBadge.classList.toggle('hidden', !isNewRecord);
    gameOverScreen.classList.remove('hidden');

    updateStartStats();
}

function updateStartStats() {
    startLastScoreEl.textContent = lastScore;
    startBestScoreEl.textContent = bestScore;
}

function renderLeaderboard() {
    if (leaderboard.length === 0) {
        leaderboardList.innerHTML = '<li><span>Zatím žádné uložené výsledky</span></li>';
        return;
    }
    leaderboardList.innerHTML = leaderboard
        .map((entry, index) => `<li><span>${index + 1}. ${entry.name}</span><strong>${entry.score} b.</strong></li>`)
        .join('');
}

saveScoreBtn.addEventListener('click', () => {
    const name = playerNameInput.value.trim() || 'Doktor';
    leaderboard.push({ name, score });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 5);

    localStorage.setItem('dw_leaderboard', JSON.stringify(leaderboard));
    renderLeaderboard();

    saveScoreBtn.disabled = true;
    saveScoreBtn.textContent = 'ULOŽENO ✓';
});

function handleInput(e) {
    if (e.type === 'keydown' && e.code !== 'Space' && e.code !== 'ArrowUp') return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON') return;

    if (e.type === 'keydown') e.preventDefault();

    if (gameState === 'PLAYING') {
        tardis.flap();
    }
}

window.addEventListener('keydown', handleInput);
canvas.addEventListener('mousedown', handleInput);
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameState === 'PLAYING') tardis.flap();
}, { passive: false });

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

muteBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? '🔇' : '🔊';

    if (isMuted) {
        bgMusic.pause();
    } else if (gameState === 'PLAYING') {
        bgMusic.play().catch(() => {});
    }
});

updateStartStats();
renderLeaderboard();
drawBackground(1);
tardis.draw();