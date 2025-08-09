document.addEventListener('DOMContentLoaded', () => {

    // --- EMAILJS CONFIGURATION ---
    // IMPORTANT: You MUST get your own IDs from emailjs.com for this to work.
    // Follow the setup guide in the next section.
    const EMAILJS_SERVICE_ID = 'service_8s9t55i';
    const EMAILJS_TEMPLATE_ID = 'template_6jy9e3m';
    const EMAILJS_PUBLIC_KEY = 'F395G3IC4wy5Odfdl';
    const YOUR_EMAIL = 'adityaaa1809@gmail.com'; // This is used in the email template

    // --- DOM ELEMENTS ---
    const pinInput = document.getElementById('pin-input');
    const errorMessage = document.getElementById('error-message');
    const lockInterface = document.getElementById('lock-interface');
    const gateContainer = document.getElementById('gate-container');
    const leftGate = document.getElementById('left-gate');
    const rightGate = document.getElementById('right-gate');
    
    const mainContent = document.getElementById('main-content');
    const questionText = document.getElementById('question-text');
    const optionsContainer = document.getElementById('options-container');

    const badEndingPage = document.getElementById('bad-ending-page');
    const tryAgainButton = document.getElementById('try-again-button');
    const leftGateBad = document.getElementById('left-gate-bad');
    const rightGateBad = document.getElementById('right-gate-bad');

    const finalMessagePage = document.getElementById('final-message-page');
    const gamePage = document.getElementById('game-page');

    // --- SOUNDS ---
    const openGateSound = new Tone.Synth().toDestination();
    const answerSelectSound = new Tone.MembraneSynth({
        pitchDecay: 0.01,
        octaves: 2,
        envelope: { attack: 0.001, decay: 0.2, sustain: 0 },
    }).toDestination();


    // --- QUESTIONNAIRE DATA ---
    const questions = [
        { text: "Sooooo……. How you feeling it been quite a while heh?", options: [{ text: "Been doing good", score: 10 }, { text: "Why does it matter to you?", score: -5 }, { text: "I’m good", score: 5 }] },
        { text: "Hmm okok so you know it has been a while since we talked so what are your thoughts right now?", options: [{ text: "Why am I doing this", score: -5 }, { text: "Just thinking what you want from this", score: 5 }, { text: "I know why you are doing this", score: 10 }] },
        { text: "Hmm so like I have been thinking a lot I wanted to know you know fuck it to the point are you in Bhopal?", options: [{ text: "Yes", score: 10 }, { text: "No", score: 5 }, { text: "Not telling you", score: -5 }] },
        { text: "Are you happy?", options: [{ text: "Yes", score: 5 }, { text: "No", score: 10 }] },
        { text: "So like do you want to continue this or do you think this is a waste of your time?", options: [{ text: "We can continue this but I don’t think it’s gonna change anything", score: 5 }, { text: "We can continue I wanna see what happens", score: 5 }, { text: "Wasting my time", score: -10, isImmediateEnding: true }] },
        { text: "Ok then I am calling you", options: [{ text: "NOOOOOOOOO", action: 'startGame' }, { text: "Hmm", action: 'finalMessage' }] }
    ];

    // --- STATE MANAGEMENT ---
    let currentScore = 50;
    let currentQuestionIndex = 0;
    let userAnswers = [];
    let isScoringActive = true;

    // --- INITIALIZATION ---
    (function init() {
        emailjs.init(EMAILJS_PUBLIC_KEY);
        createPetals(document.body, 40);
        setupEventListeners();
    })();
    
    function setupEventListeners() {
        pinInput.addEventListener('input', handlePinInput);
        tryAgainButton.addEventListener('click', handleTryAgain);
    }

    // --- CORE LOGIC ---
    function handlePinInput() {
        if (pinInput.value.length === 4) {
            pinInput.value === '1831' ? openGates() : handleIncorrectPin();
        }
    }

    function openGates() {
        Tone.start();
        openGateSound.triggerAttackRelease("C5", "8n");
        lockInterface.style.opacity = '0';
        leftGate.classList.add('open');
        rightGate.classList.add('open');
        setTimeout(() => {
            gateContainer.classList.add('hidden');
            mainContent.classList.remove('hidden');
            displayQuestion(currentQuestionIndex);
        }, 1500);
    }

    function handleIncorrectPin() {
        errorMessage.style.visibility = 'visible';
        pinInput.style.borderColor = 'red';
        if (navigator.vibrate) navigator.vibrate(100);
        setTimeout(() => {
            errorMessage.style.visibility = 'hidden';
            pinInput.style.borderColor = '#5a5a5a';
            pinInput.value = '';
        }, 1000);
    }

    function displayQuestion(index) {
        const question = questions[index];
        questionText.textContent = question.text;
        optionsContainer.innerHTML = '';
        isScoringActive = index < 5;
        question.options.forEach(option => {
            const button = document.createElement('button');
            button.className = 'option-button';
            button.textContent = option.text;
            button.onclick = () => selectAnswer(option);
            optionsContainer.appendChild(button);
        });
    }

    function selectAnswer(option) {
        answerSelectSound.triggerAttackRelease("C4", "8n", Tone.now());
        userAnswers.push(`Q${currentQuestionIndex + 1}: ${option.text}`);
        if (isScoringActive) currentScore += option.score;

        if (option.isImmediateEnding) {
            triggerBadEnding("Wasting my time");
            return;
        }
        if (isScoringActive && currentScore < 25) {
            triggerBadEnding("Score fell below 25");
            return;
        }
        if (option.action === 'startGame') {
            triggerGameEnding();
            return;
        }
        if (option.action === 'finalMessage') {
            triggerFinalMessageEnding();
            return;
        }
        
        currentQuestionIndex++;
        if (currentQuestionIndex < questions.length) {
            displayQuestion(currentQuestionIndex);
        }
    }

    // --- ENDING & RESET LOGIC ---
    function triggerBadEnding(reason) {
        mainContent.classList.add('hidden');
        badEndingPage.classList.remove('hidden');
        // Close the gates
        leftGateBad.classList.remove('open');
        rightGateBad.classList.remove('open');
        leftGateBad.classList.add('closed');
        rightGateBad.classList.add('closed');
    }

    function handleTryAgain() {
        sendEmail("Bad Ending - User clicked 'Try Again'");
        
        // Reset state
        currentScore = 50;
        currentQuestionIndex = 0;
        userAnswers = [];
        isScoringActive = true;

        // Hide bad ending page and show initial lock screen
        badEndingPage.classList.add('hidden');
        gateContainer.classList.remove('hidden');
        lockInterface.style.opacity = '1';
        pinInput.value = '';

        // Reset gate positions for next time
        leftGate.classList.remove('open', 'closed');
        rightGate.classList.remove('open', 'closed');
        leftGateBad.classList.remove('open', 'closed');
        rightGateBad.classList.remove('open', 'closed');
    }

    function triggerGameEnding() {
        sendEmail("Game Ending Triggered.");
        mainContent.classList.add('hidden');
        gamePage.classList.remove('hidden');
        startGame();
    }

    function triggerFinalMessageEnding() {
        sendEmail("Final Message Ending Triggered.");
        mainContent.classList.add('hidden');
        finalMessagePage.classList.remove('hidden');
        createPetals(finalMessagePage, 20);
    }

    // --- EMAIL FUNCTIONALITY ---
    function sendEmail(ending) {
        if (EMAILJS_SERVICE_ID === 'YOUR_SERVICE_ID') {
            console.log("EmailJS not configured. Skipping email.");
            return;
        }
        const templateParams = {
            to_email: YOUR_EMAIL,
            ending_triggered: ending,
            answers: userAnswers.join('\n')
        };
        emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams)
            .then(res => console.log('Email sent!', res.status))
            .catch(err => console.error('Email failed:', err));
    }

    // --- UTILITY ---
    function createPetals(container, count) {
        const sakuraContainer = container.querySelector('.sakura-container') || document.createElement('div');
        if (!sakuraContainer.classList.contains('sakura-container')) {
            sakuraContainer.className = 'sakura-container';
            container.prepend(sakuraContainer);
        }
        sakuraContainer.innerHTML = '';
        for (let i = 0; i < count; i++) {
            const leaf = document.createElement('div');
            leaf.className = 'leaf';
            leaf.style.left = Math.random() * 100 + 'vw';
            leaf.style.animationDuration = (Math.random() * 5 + 7) + 's';
            leaf.style.animationDelay = Math.random() * 7 + 's';
            leaf.style.opacity = Math.random() * 0.5 + 0.5;
            sakuraContainer.appendChild(leaf);
        }
    }
    
    // --- REFINED SHOOTER GAME LOGIC ---
    function startGame() {
        const canvas = document.getElementById('shooter-game');
        const ctx = canvas.getContext('2d');
        const scoreDisplay = document.getElementById('score-display');
        const livesDisplay = document.getElementById('lives-display');
        const gameMessage = document.getElementById('game-message');

        canvas.width = Math.min(800, window.innerWidth * 0.9);
        canvas.height = Math.min(600, window.innerHeight * 0.8);

        let score = 0, lives = 2, gameOver = false;
        let stars = [], bullets = [], phones = [], particles = [];
        let shootCooldown = 0, phoneSpawnTimer = 120, playerHitTimer = 0;

        // Create starfield
        for (let i = 0; i < 100; i++) {
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 1.5,
                alpha: Math.random()
            });
        }

        const player = {
            x: canvas.width / 2 - 25, y: canvas.height - 70,
            width: 50, height: 60, speed: 8, dx: 0,
            draw() {
                if (playerHitTimer > 0 && Math.floor(playerHitTimer / 6) % 2 === 0) return; // Flash effect
                // Skin
                ctx.fillStyle = '#fce4ec'; ctx.fillRect(this.x + 15, this.y, 20, 20); // Head
                // Hair
                ctx.fillStyle = '#ff69b4'; ctx.fillRect(this.x + 10, this.y - 5, 30, 15); // Main hair
                ctx.fillRect(this.x + 5, this.y + 10, 5, 20); // Side hair
                ctx.fillRect(this.x + 40, this.y + 10, 5, 20); // Side hair
                // Body
                ctx.fillStyle = '#f8bbd0'; ctx.fillRect(this.x + 10, this.y + 20, 30, 30); // Torso
                // Gun
                ctx.fillStyle = '#616161'; ctx.fillRect(this.x + 18, this.y + 25, 14, 15);
            }
        };

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // Draw Starfield
            ctx.fillStyle = '#FFF';
            stars.forEach(star => {
                ctx.globalAlpha = star.alpha;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
                ctx.fill();
                star.y += 0.2;
                if (star.y > canvas.height) { star.y = 0; star.x = Math.random() * canvas.width; }
            });
            ctx.globalAlpha = 1.0;

            player.draw();
            
            bullets.forEach((b, i) => {
                b.y -= b.speed;
                ctx.fillStyle = '#ffeb3b';
                ctx.fillRect(b.x, b.y, b.width, b.height);
                if (b.y < 0) bullets.splice(i, 1);
            });

            phones.forEach((p, i) => {
                p.y += p.speed;
                ctx.fillStyle = '#555'; ctx.fillRect(p.x, p.y, p.width, p.height);
                ctx.fillStyle = '#add8e6'; ctx.fillRect(p.x + 2, p.y + 2, p.width - 4, p.height - 10);
                if (p.y > canvas.height) {
                    phones.splice(i, 1);
                    if (playerHitTimer <= 0) { // Only lose life if not invincible
                        lives--;
                        playerHitTimer = 120; // 2 seconds of invincibility
                        livesDisplay.textContent = lives;
                        if (lives <= 0) endGame(false);
                    }
                }
            });

            particles.forEach((p, i) => {
                p.x += p.vx; p.y += p.vy; p.alpha -= 0.02;
                ctx.globalAlpha = p.alpha;
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.size, p.size);
                if (p.alpha <= 0) particles.splice(i, 1);
            });
            ctx.globalAlpha = 1.0;
        }

        function update() {
            if (gameOver) return;
            
            player.x += player.dx;
            if (player.x < 0) player.x = 0;
            if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;

            if (playerHitTimer > 0) playerHitTimer--;

            shootCooldown--;
            if (shootCooldown <= 0) {
                bullets.push({ x: player.x + player.width / 2 - 2.5, y: player.y, width: 5, height: 15, speed: 8 });
                shootCooldown = 15;
            }

            phoneSpawnTimer--;
            if (phoneSpawnTimer <= 0) {
                const speed = 1 + (score / 20);
                phones.push({ x: Math.random() * (canvas.width - 30), y: -50, width: 30, height: 50, speed: Math.min(speed, 6) });
                phoneSpawnTimer = Math.max(100 - (score * 1.5), 25);
            }

            handleCollisions();
            draw();
            requestAnimationFrame(update);
        }

        function handleCollisions() {
            bullets.forEach((b, bIndex) => {
                phones.forEach((p, pIndex) => {
                    if (b.x < p.x + p.width && b.x + b.width > p.x && b.y < p.y + p.height && b.y + b.height > p.y) {
                        for (let i = 0; i < 15; i++) { // Create explosion
                            particles.push({
                                x: p.x + p.width / 2, y: p.y + p.height / 2,
                                vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5,
                                size: Math.random() * 4 + 2, color: ['#ffeb3b', '#fff', '#ffc107'][Math.floor(Math.random()*3)],
                                alpha: 1
                            });
                        }
                        bullets.splice(bIndex, 1);
                        phones.splice(pIndex, 1);
                        score += 2;
                        scoreDisplay.textContent = score;
                        if (score >= 100) endGame(true);
                    }
                });
            });
        }

        function endGame(isWin) {
            gameOver = true;
            gameMessage.textContent = isWin ? "YOU WON! YOU ARE SAFE." : "YOU LOST. YOU WILL BE CALLED.";
            gameMessage.style.textShadow = isWin ? '2px 2px #00ff00' : '2px 2px #ff0000';
        }

        document.addEventListener('keydown', e => {
            if (e.key === 'ArrowRight' || e.key === 'd') player.dx = player.speed;
            if (e.key === 'ArrowLeft' || e.key === 'a') player.dx = -player.speed;
        });
        document.addEventListener('keyup', e => {
            if ((e.key === 'ArrowRight' || e.key === 'd') || (e.key === 'ArrowLeft' || e.key === 'a')) player.dx = 0;
        });
        
        update();
    }
});