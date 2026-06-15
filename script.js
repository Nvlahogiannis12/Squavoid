    //Variable Land!
    const canvas = document.getElementById('gameCanvas');
    const heartCanvas = document.getElementById('heartCanvas');
    const ctx = canvas.getContext('2d');
    const heartCtx = heartCanvas.getContext('2d');
    let stamina = 100;
    let level = 0;
    let score = 0;
    let activeAttacks = [];
    let activeCoins = [];
    let health = 5;
    let lastSpawnTime = 0;
    let gameRunning = true;
    let coinsCollected = 0;

    /*
    Decay: Gradual loss of Stamina & Health: Typically Lasts a few Seconds (one level gives it permanently)
    
    Exhausted: If Stamina hits 0, you become Exhausted, Reducing your Speed till the next level
    
    Charged: After dodging attacks you have the chance gain a charge. When used the player can Sprint slightly faster with less effect on Stamina.

    Over Charged: Player has the chance to spontaneously combust.
    */
   
    const conditions = {
        decay: false,
        exhausted: false,
        charged: false,
        overCharged: false
    }
    // Player Properties
    const player = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        size: 30,
        speed: 5,
        color: '#00ffcc'
    };

    // Keyboard Input & Listener
    const keys = {
        ArrowUp: false,
        ArrowDown: false,
        ArrowLeft: false,
        ArrowRight: false,
        w: false,
        s: false,
        a: false,
        d: false,
        Shift: false
    };

    window.addEventListener('keydown', (e) => {
        if (e.key in keys) keys[e.key] = true;
    });

    window.addEventListener('keyup', (e) => {
        if (e.key in keys) keys[e.key] = false;
    });

    // Update Game Logic
    function update() {

        // Sprint Mechanic
        if (keys.Shift) {
            player.speed = 8
            stamina -= 0.5;
            if (stamina <= 0) {
                stamina = 0;
                conditions.exhausted = true;
                player.speed = 1.5;
            }
        } else{
            if (conditions.exhausted) player.speed = 1.5;
            else player.speed = 5;
        }
         document.getElementById('stamina').textContent = `Stamina: ${Math.floor(stamina)}`;
        
        // Move horizontal
        if (keys.ArrowLeft || keys.a) player.x -= player.speed;
        if (keys.ArrowRight || keys.d) player.x += player.speed;
        
        // Move vertical
        if (keys.ArrowUp || keys.w) player.y -= player.speed;
        if (keys.ArrowDown || keys.s) player.y += player.speed;

        // Borders
        if (player.x < 0) player.x = 0;
        if (player.x > canvas.width - player.size) player.x = canvas.width - player.size;
        if (player.y < 0) player.y = 0;
        if (player.y > canvas.height - player.size) player.y = canvas.height - player.size;

    }

    // Redraw Frames
    function draw() {
        // Clear previous frame
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw Player square
        ctx.fillStyle = player.color;
        ctx.fillRect(player.x, player.y, player.size, player.size);

        drawHealth();
    }

function attack(width, height) {

    const attackTypes = ["homing", "vertical", "horizontal"];

    function getRandomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // -------------------------
    // SPAWN NEW ATTACKS
    // -------------------------
    const now = Date.now();

if (
    activeAttacks.length < Math.min(level, 12) &&
    now - lastSpawnTime >= 350 &&
    Math.random() >= 0.25
) {

    lastSpawnTime = now;
        const type = attackTypes[getRandomInt(0, attackTypes.length - 1)];

        const baseAttack = {
            type,
            state: "warning",
            createdAt: Date.now(),
            warningTime: 1000, // 1 second warning
             fade: 2.5, //- ((level - 1) * 0.2), faster fade at higher levels
            color: "#ff0000"
        };

        if (baseAttack.fade < 0.65) baseAttack.fade = 0.65; // minimum fade time

        if (type === "homing") {
            activeAttacks.push({
                ...baseAttack,
                x: Math.random() * width,
                y: Math.random() * height,
                size: 20,
                speed: 2,
                minLvl: 0,
                maxLvl: Infinity,
            });
        }

        else if (type === "vertical") {
            activeAttacks.push({
                ...baseAttack,
                x: Math.random() * width,
                y: 0,
                width: 30,
                minLvl: 0,
                maxLvl: Infinity,
            });
        }

        else if (type === "horizontal") {
            activeAttacks.push({
                ...baseAttack,
                x: 0,
                y: Math.random() * height,
                height: 30,
                minLvl: 0,
                maxLvl: Infinity,
            });
        }
    }

    // -------------------------
    // UPDATE + DRAW ATTACKS
    // -------------------------
    for (let i = activeAttacks.length - 1; i >= 0; i--) {

        const attack = activeAttacks[i];
        const now = Date.now();
        const age = (now - attack.createdAt) / 1000;

        // =====================================================
        // 1. WARNING PHASE (NO DAMAGE)
        // =====================================================
        if (attack.state === "warning") {

            const pulse = 0.3 + Math.sin(now / 100) * 0.3;

            ctx.globalAlpha = pulse;
            ctx.strokeStyle = "yellow";
            ctx.lineWidth = 3;

            if (attack.type === "homing") {
                ctx.beginPath();
                ctx.arc(attack.x, attack.y, attack.size + 10, 0, Math.PI * 2);
                ctx.stroke();
            }

            else if (attack.type === "vertical") {
                ctx.strokeRect(attack.x, 0, attack.width, height);
            }

            else if (attack.type === "horizontal") {
                ctx.strokeRect(0, attack.y, width, attack.height);
            }

            ctx.globalAlpha = 1;

            // switch to active
            if (age * 1000 >= attack.warningTime) {
                attack.state = "active";
                attack.createdAt = Date.now(); // reset timer for fade phase
            }

            continue;
        }

        // =====================================================
        // 2. ACTIVE PHASE (MOVEMENT + FADE + DAMAGE)
        // =====================================================

        const life = age / attack.fade;

        if (life >= 1) {
            activeAttacks.splice(i, 1);
            continue;
        }

        let alpha = 1;

// only start fading near the end (last 25% of lifetime)
const fadeStart = 0.75;

if (life > fadeStart) {
    const t = (life - fadeStart) / (1 - fadeStart);
    alpha = 1 - t; // quick fade at end
}

ctx.globalAlpha = alpha;
        ctx.fillStyle = attack.color;

        // HOMING
        if (attack.type === "homing") {

            const dx = player.x - attack.x;
            const dy = player.y - attack.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist > 0) {
                attack.x += (dx / dist) * attack.speed;
                attack.y += (dy / dist) * attack.speed;
            }

            ctx.beginPath();
            ctx.arc(attack.x, attack.y, attack.size, 0, Math.PI * 2);
            ctx.fill();

            // collision
            if (dist < attack.size + player.size / 2) {
                updateHealth("damage")
                activeAttacks.splice(i, 1);
                continue;
            }
        }

        // VERTICAL BEAM
        else if (attack.type === "vertical") {

            ctx.fillRect(attack.x, 0, attack.width, height);

            if (
                player.x < attack.x + attack.width &&
                player.x + player.size > attack.x
            ) {
                updateHealth("damage")
                activeAttacks.splice(i, 1);
                continue;
            }
        }

        // HORIZONTAL BEAM
        else if (attack.type === "horizontal") {

            ctx.fillRect(0, attack.y, width, attack.height);

            if (
                player.y < attack.y + attack.height &&
                player.y + player.size > attack.y
            ) {
                
                updateHealth("damage")
                activeAttacks.splice(i, 1);
                continue;
            }
        }

        ctx.globalAlpha = 1;
    }
}

function coinGeneration() {

    // Spawn coin only if under max limit
    if (activeCoins.length < 4 && Math.random() < 0.01) {
        activeCoins.push({
    x: Math.random() * (canvas.width - 10),
    y: Math.random() * (canvas.height - 10),
    size: 10,
    createdAt: Date.now(),
    lifetime: 5 // seconds
});
    }

    for (let i = activeCoins.length - 1; i >= 0; i--) {

    const coin = activeCoins[i];

    const age = (Date.now() - coin.createdAt) / 1000;
    const life = age / coin.lifetime;

    // Remove coin
    if (life >= 1) {
        activeCoins.splice(i, 1);
        continue;
    }

    // Fade during last 50% of life
    let alpha = 1;

    if (life > 0.75) {
        alpha = 1 - ((life - 0.5) / 0.5);
    }

    ctx.globalAlpha = alpha;

    ctx.fillStyle = "gold";
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, coin.size, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;

    // Collision
    const dist = Math.hypot(
        (player.x + player.size / 2) - coin.x,
        (player.y + player.size / 2) - coin.y
    );

    if (dist < player.size / 2 + coin.size) {
        score += 5;
        coinsCollected++
        activeCoins.splice(i, 1);

        document.getElementById("score").textContent =
            `Score: ${score}`;

            document.getElementById("coin").textContent = `Coins: ${coinsCollected}`
    }
}
}


function updateHealth(effect) {

    // Apply effects (logic only)
    if (effect === 'damage') {
        health--;
    }

    if (health <= 0 && gameRunning) {
        health = 0;
        gameRunning = false;

        alert(`Game Over: ${score}`);
        location.reload();
        return;
    }
}


// --------------------
// HEALTH RENDER (UI)
// --------------------
function drawHealth() {

    function drawHeart(x, y, size, color = "red") {
        heartCtx.save();
        heartCtx.beginPath();

        heartCtx.moveTo(x, y + size / 4);

        heartCtx.bezierCurveTo(
            x, y,
            x - size / 2, y,
            x - size / 2, y + size / 4
        );

        heartCtx.bezierCurveTo(
            x - size / 2, y + size / 2,
            x, y + size * 0.8,
            x, y + size
        );

        heartCtx.bezierCurveTo(
            x, y + size * 0.8,
            x + size / 2, y + size / 2,
            x + size / 2, y + size / 4
        );

        heartCtx.bezierCurveTo(
            x + size / 2, y,
            x, y,
            x, y + size / 4
        );

        heartCtx.fillStyle = color;
        heartCtx.fill();
        heartCtx.restore();
    }

    // clear UI layer every frame
    heartCtx.clearRect(0, 0, heartCanvas.width, heartCanvas.height);

    for (let i = 0; i < health; i++) {
        drawHeart(20 + i * 35, 10, 20);
    }
}
   function gameLoop() {

    if (!gameRunning) return;

    update();
    draw();
    drawHealth();
    attack(canvas.width, canvas.height);
    coinGeneration();

    requestAnimationFrame(gameLoop);
}

function levelBegins() {

    if (!gameRunning) return;

    setTimeout(() => {

        if (!gameRunning) return;

        level++;

        document.getElementById('level').textContent =
            `Level: ${level}`;

        stamina = 100;
        conditions.exhausted = false;

        levelBegins();

    }, 10000);
}

function scorePoints() {

    if (!gameRunning) return;

    setTimeout(() => {

        if (!gameRunning) return;

        score += level;

        document.getElementById('score').textContent =
            `Score: ${score}`;

        scorePoints();

    }, 500);
}

    // Start the Game
    gameLoop();
    levelBegins();
    scorePoints();
    updateHealth();

