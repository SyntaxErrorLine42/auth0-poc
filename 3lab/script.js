// CONSTANTS

// Canvas conf
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;

const BRICK_ROWS = 5;
const BRICK_COLS = 10;

const BRICK_WIDTH = 40;
const BRICK_HEIGHT = 15;

const BRICK_GAP_X = 30;
const BRICK_GAP_Y = 15;

const BRICK_OFFSET_TOP = 80;
const BRICK_OFFSET_SIDE = (CANVAS_WIDTH - (BRICK_COLS * BRICK_WIDTH + (BRICK_COLS - 1) * BRICK_GAP_X)) / 2;

const ROW_COLORS = [
    "rgb(153, 51, 0)",     // Row 1: Brown
    "rgb(255, 0, 0)",      // Row 2: Red
    "rgb(255, 153, 204)",  // Row 3: Pink
    "rgb(0, 255, 0)",      // Row 4: Green
    "rgb(255, 255, 153)"   // Row 5: Yellow
];

// Paddle conf
const PADDLE_WIDTH = 100;
const PADDLE_HEIGHT = 15;
const PADDLE_SPEED = 6;

// Ball conf
const BALL_SIZE = 10;
const INITIAL_BALL_SPEED = 4;

// States
const STATE_START = "START";
const STATE_PLAYING = "PLAYING";
const STATE_GAMEOVER = "GAMEOVER";
const STATE_WIN = "WIN";

// Variables

let canvas, ctx;
let gameState = STATE_START;

let score = 0;
let highScore = 0;

let paddleX;
let ballX, ballY, ballSpeedX, ballSpeedY;
let bricks = [];

let keys = { left: false, right: false };

// Game init

function initGame() {
    canvas = document.getElementById("gameCanvas");
    ctx = canvas.getContext("2d");

    // Load high score from localStorage
    const storedHighScore = localStorage.getItem("highscore");
    if (storedHighScore !== null) {
        highScore = parseInt(storedHighScore, 10);
    }

    // Set up keyboard event listeners
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // Reset state
    resetGameObjects();

    // Init render
    render();
}

// Reset

function resetGameObjects() {
    // Reset paddle to mid of the screen
    paddleX = (CANVAS_WIDTH - PADDLE_WIDTH) / 2;

    // Reset ball in the middle of paddle
    ballX = paddleX + PADDLE_WIDTH / 2 - BALL_SIZE / 2;
    ballY = CANVAS_HEIGHT - 30 - BALL_SIZE;

    // Init speed is either left or right
    const goRight = Math.random() > 0.5;
    ballSpeedX = goRight ? INITIAL_BALL_SPEED : -INITIAL_BALL_SPEED;
    ballSpeedY = -INITIAL_BALL_SPEED;

    // Generate 50 bricks
    bricks = [];
    for (let r = 0; r < BRICK_ROWS; r++) {
        bricks[r] = [];
        for (let c = 0; c < BRICK_COLS; c++) {
            const x = BRICK_OFFSET_SIDE + c * (BRICK_WIDTH + BRICK_GAP_X);
            const y = BRICK_OFFSET_TOP + r * (BRICK_HEIGHT + BRICK_GAP_Y);
            bricks[r][c] = { x: x, y: y, alive: true, color: ROW_COLORS[r] };
        }
    }
}

// Mappings

function handleKeyDown(e) {
    if (e.key === "a") {
        keys.left = true;
    }

    if (e.key === "d") {
        keys.right = true;
    }

    if (e.code === "Space") {
        if (gameState === STATE_START || gameState === STATE_GAMEOVER || gameState === STATE_WIN) {
            score = 0;
            resetGameObjects();
            gameState = STATE_PLAYING;
            setTimeout(gameLoop, 16);
        }
    }
}

function handleKeyUp(e) {
    if (e.key === "a") {
        keys.left = false;
    }
    if (e.key === "d") {
        keys.right = false;
    }
}

// One in-game tick
function gameLoop() {
    if (gameState !== STATE_PLAYING) return;

    update();
    render();

    setTimeout(gameLoop, 16);
}

function update() {
    // 1. Move Paddle
    if (keys.left && paddleX > 0) {
        paddleX -= PADDLE_SPEED;
    }
    if (keys.right && paddleX + PADDLE_WIDTH < CANVAS_WIDTH) {
        paddleX += PADDLE_SPEED;
    }

    // 2. Move Ball
    ballX += ballSpeedX;
    ballY += ballSpeedY;

    // 3. Wall collisions

    // Left and right
    if (ballX <= 0) {
        ballX = 0;
        ballSpeedX = -ballSpeedX;
    } else if (ballX + BALL_SIZE >= CANVAS_WIDTH) {
        ballX = CANVAS_WIDTH - BALL_SIZE;
        ballSpeedX = -ballSpeedX;
    }

    // Up
    if (ballY <= 0) {
        ballY = 0;
        ballSpeedY = -ballSpeedY;
    }

    // Down
    if (ballY + BALL_SIZE >= CANVAS_HEIGHT) {
        gameState = STATE_GAMEOVER;
        checkHighScore();
        return;
    }

    // 5. Paddle Collision
    const paddleY = CANVAS_HEIGHT - 30;
    if (
        ballY + BALL_SIZE >= paddleY &&
        ballY <= paddleY + PADDLE_HEIGHT &&
        ballX + BALL_SIZE >= paddleX &&
        ballX <= paddleX + PADDLE_WIDTH
    ) {
        ballY = paddleY - BALL_SIZE;
        ballSpeedY = -Math.abs(ballSpeedY); // Bounce upward

        // Adjust the speed based on the difference between their middlepoints (of ball and paddle)
        const hitPoint = (ballX + BALL_SIZE / 2) - (paddleX + PADDLE_WIDTH / 2);
        ballSpeedX = hitPoint * 0.1;
    }

    // 6. Brick Collision
    let remainingBricks = 0;
    for (let r = 0; r < BRICK_ROWS; r++) {
        for (let c = 0; c < BRICK_COLS; c++) {
            const b = bricks[r][c];
            if (b.alive) {
                remainingBricks++;
                if (
                    ballX + BALL_SIZE >= b.x &&
                    ballX <= b.x + BRICK_WIDTH &&
                    ballY + BALL_SIZE >= b.y &&
                    ballY <= b.y + BRICK_HEIGHT
                ) {
                    b.alive = false;
                    score++;

                    // Determine bounce direction
                    const prevBallX = ballX - ballSpeedX;
                    if (prevBallX + BALL_SIZE <= b.x || prevBallX >= b.x + BRICK_WIDTH) {
                        ballSpeedX = -ballSpeedX; // Left or right of brick
                    } else {
                        ballSpeedY = -ballSpeedY; // Top or bottom of brick
                    }

                    // Set highscore if score is the best so far
                    if (score > highScore) {
                        highScore = score;
                        localStorage.setItem("highscore", highScore);
                    }
                    break;
                }
            }
        }
    }

    // 7. Win condition
    if (remainingBricks === 0) {
        gameState = STATE_WIN;
        checkHighScore();
    }
}

function checkHighScore() {
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("highscore", highScore);
    }
}

// Render screen, runs every tick

function render() {
    // Clear canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw score HUD
    drawHUD();

    // Draw bricks
    for (let r = 0; r < BRICK_ROWS; r++) {
        for (let c = 0; c < BRICK_COLS; c++) {
            const b = bricks[r][c];
            if (b.alive) {
                draw3DRectangle(b.x, b.y, BRICK_WIDTH, BRICK_HEIGHT, b.color);
            }
        }
    }

    // Draw paddle
    const paddleY = CANVAS_HEIGHT - 30;
    draw3DRectangle(paddleX, paddleY, PADDLE_WIDTH, PADDLE_HEIGHT, "#e0e0e0");

    // Draw ball
    draw3DRectangle(ballX, ballY, BALL_SIZE, BALL_SIZE, "#ffffff");

    // Draw states
    if (gameState === STATE_START) {
        drawStartScreen();
    } else if (gameState === STATE_GAMEOVER) {
        drawGameOverScreen();
    } else if (gameState === STATE_WIN) {
        drawWinScreen();
    }
}

function drawHUD() {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Helvetica, Verdana";

    ctx.textAlign = "left";
    ctx.fillText("Score: " + score, 20, 20);

    ctx.textAlign = "right";
    ctx.fillText("Max: " + highScore, CANVAS_WIDTH - 100, 20);
}

function draw3DRectangle(x, y, w, h, baseColor) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.fillRect(x, y, w, 2);
    ctx.fillRect(x, y, 2, h);

    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fillRect(x, y + h - 2, w, 2);
    ctx.fillRect(x + w - 2, y, 2, h);
    // Shadow effect was made by drawing a rect, then drawing corner rects, 2 light and 2 dark
}

function drawStartScreen() {
    ctx.textAlign = "center";

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px Helvetica, Verdana";
    ctx.fillText("BREAKOUT", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10);

    ctx.font = "bold italic 18px Helvetica, Verdana";
    ctx.fillText("Press SPACE to begin", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 26);
}

function drawGameOverScreen() {
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffff00";
    ctx.font = "bold 40px Helvetica, Verdana";
    ctx.fillText("GAME OVER", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Helvetica, Verdana";
    ctx.fillText("Press SPACE to restart", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
}

function drawWinScreen() {
    ctx.textAlign = "center";
    ctx.fillStyle = "#00ff00";
    ctx.font = "bold 40px Helvetica, Verdana";
    ctx.fillText("YOU WIN!", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 16px Helvetica, Verdana";
    ctx.fillText("Press SPACE to play again", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 40);
}
