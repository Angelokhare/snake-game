import React, { useEffect, useRef, useState } from "react";

type Pos = { x: number; y: number };
type Dir = "UP" | "DOWN" | "LEFT" | "RIGHT";

const GRID = 20;
const INITIAL_SNAKE: Pos[] = [
  { x: 9, y: 10 },
  { x: 8, y: 10 },
  { x: 7, y: 10 },
];
const INITIAL_SPEED = 250;

function randomFoodPosition(snake: Pos[]) {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  let tries = 0;
  while (tries < 1000) {
    const pos = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID),
    };
    if (!occupied.has(`${pos.x},${pos.y}`)) return pos;
    tries++;
  }
  return { x: 0, y: 0 };
}

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [speed, setSpeed] = useState(INITIAL_SPEED);

  const snakeRef = useRef<Pos[]>([...INITIAL_SNAKE]);
  const dirRef = useRef<Dir>("RIGHT");
  const nextDirRef = useRef<Dir | null>(null);
  const foodRef = useRef<Pos>(randomFoodPosition(INITIAL_SNAKE));

  const foodImg = useRef<HTMLImageElement>(new Image());
  useEffect(() => {
    foodImg.current.src = "/logo.png";
  }, []);

  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const audio = new Audio("/BackSound.mp3");
    audio.loop = true;
    audio.volume = 0.2;
    bgMusicRef.current = audio;
    audio.load();
    return () => {
      audio.pause();
      audio.src = "";
    };
  }, []);

  useEffect(() => {
    function resize() {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;
      const rect = container.getBoundingClientRect();
      const size = Math.min(rect.width, rect.height);
      const dpr = window.devicePixelRatio || 1;
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    window.addEventListener("resize", resize);
    resize();
    return () => window.removeEventListener("resize", resize);
  }, []);

  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sizePx = Math.min(canvas.clientWidth, canvas.clientHeight);
    ctx.clearRect(0, 0, sizePx, sizePx);
    const cellSize = sizePx / GRID;

    ctx.fillStyle = "#fcebde";
    ctx.fillRect(0, 0, sizePx, sizePx);

    const food = foodRef.current;
    ctx.save();
    ctx.beginPath();
    ctx.arc(
      food.x * cellSize + cellSize / 2,
      food.y * cellSize + cellSize / 2,
      cellSize / 2,
      0,
      Math.PI * 2
    );
    ctx.clip();
    ctx.drawImage(foodImg.current, food.x * cellSize, food.y * cellSize, cellSize, cellSize);
    ctx.restore();

    const snake = snakeRef.current;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    snake.forEach((seg, i) => {
      ctx.beginPath();
      ctx.roundRect(
        seg.x * cellSize,
        seg.y * cellSize,
        cellSize,
        cellSize,
        i === 0 ? 6 : 2
      );
      ctx.fillStyle = i === 0 ? "#ff792e" : "#d0e8f4";
      ctx.fill();
    });
  }

  useEffect(() => {
    let timer: number | undefined;
    function tick() {
      const currentDir = nextDirRef.current ?? dirRef.current;
      nextDirRef.current = null;

      const snake = snakeRef.current;
      const head = { ...snake[0] };

      if (currentDir === "UP") head.y -= 1;
      if (currentDir === "DOWN") head.y += 1;
      if (currentDir === "LEFT") head.x -= 1;
      if (currentDir === "RIGHT") head.x += 1;

      if (head.x < 0) head.x = GRID - 1;
      if (head.x >= GRID) head.x = 0;
      if (head.y < 0) head.y = GRID - 1;
      if (head.y >= GRID) head.y = 0;

      const ateFood = head.x === foodRef.current.x && head.y === foodRef.current.y;
      const bodyToCheck = ateFood ? snake : snake.slice(0, -1);
      const collision = bodyToCheck.some(s => s.x === head.x && s.y === head.y);

      if (collision) {
        setRunning(false);
        setGameOver(true);
        if (bgMusicRef.current) {
          bgMusicRef.current.pause();
          bgMusicRef.current.currentTime = 0;
        }
        return;
      }

      const newSnake = [head, ...snake];
      if (!ateFood) {
        newSnake.pop();
      } else {
        setScore(s => s + 1);
        foodRef.current = randomFoodPosition(newSnake);
      }

      snakeRef.current = newSnake;
      dirRef.current = currentDir;
      draw();
    }

    if (running) {
      if (bgMusicRef.current) {
        bgMusicRef.current.play().catch(() => {});
      }
      timer = window.setInterval(tick, speed);
    } else {
      if (!gameOver && bgMusicRef.current) {
        bgMusicRef.current.pause();
      }
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [running, speed, gameOver]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      let wanted: Dir | null = null;

      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        if (gameOver) return;
        setRunning(r => !r);
        return;
      }

      if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") wanted = "UP";
      if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") wanted = "DOWN";
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") wanted = "LEFT";
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") wanted = "RIGHT";

      if (!wanted) return;
      const opposite = (d: Dir) =>
        d === "UP" ? "DOWN" : d === "DOWN" ? "UP" : d === "LEFT" ? "RIGHT" : "LEFT";
      if (wanted === opposite(dirRef.current)) return;
      nextDirRef.current = wanted;
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gameOver]);

  // Swipe gesture detection
  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
    };

    const handleTouchEnd = () => {
      const dx = touchEndX - touchStartX;
      const dy = touchEndY - touchStartY;

      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 20) handleArrowClick("RIGHT");
        else if (dx < -20) handleArrowClick("LEFT");
      } else {
        if (dy > 20) handleArrowClick("DOWN");
        else if (dy < -20) handleArrowClick("UP");
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchEndX = touch.clientX;
      touchEndY = touch.clientY;
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener("touchstart", handleTouchStart, { passive: true });
      container.addEventListener("touchmove", handleTouchMove, { passive: true });
      container.addEventListener("touchend", handleTouchEnd);
    }

    return () => {
      if (container) {
        container.removeEventListener("touchstart", handleTouchStart);
        container.removeEventListener("touchmove", handleTouchMove);
        container.removeEventListener("touchend", handleTouchEnd);
      }
    };
  }, []);

  function startGame() {
    snakeRef.current = [...INITIAL_SNAKE];
    dirRef.current = "RIGHT";
    nextDirRef.current = null;
    foodRef.current = randomFoodPosition(INITIAL_SNAKE);
    setScore(0);
    setGameOver(false);
    setSpeed(INITIAL_SPEED);
    setRunning(true);
    draw();
    if (bgMusicRef.current) {
      bgMusicRef.current.play().catch(() => {});
    }
  }

  function restart() {
    startGame();
  }
  function pauseToggle() {
    if (gameOver) return;
    setRunning(r => {
      const newRunning = !r;
      if (newRunning) {
        if (bgMusicRef.current) bgMusicRef.current.play().catch(() => {});
      } else {
        if (bgMusicRef.current) bgMusicRef.current.pause();
      }
      return newRunning;
    });
  }
  function increaseSpeed() {
    setSpeed(s => Math.max(40, s - 15));
  }
  function decreaseSpeed() {
    setSpeed(s => Math.min(400, s + 15));
  }
  function handleArrowClick(wanted: Dir) {
    const opposite = (d: Dir) =>
      d === "UP" ? "DOWN" : d === "DOWN" ? "UP" : d === "LEFT" ? "RIGHT" : "LEFT";
    if (wanted !== opposite(dirRef.current)) {
      nextDirRef.current = wanted;
    }
  }

  return (
    <div className="game-outer">
      <div className="hud">
        <div>Score: <strong>{score}</strong></div>
        <div>Speed: <strong>{Math.round(1000 / speed)}</strong> steps/sec</div>
      </div>

      <div className="canvas-wrap" ref={containerRef}>
        <canvas ref={canvasRef} />
        {gameOver && (
          <div className="overlay">
            <h2>Game Over</h2>
            <p>Score: {score}</p>
            <button onClick={restart}>Play Again</button>
          </div>
        )}
        {!running && !gameOver && (
          <div className="overlay small">
            <button onClick={startGame}>Start Game</button>
          </div>
        )}
      </div>

      <div className="controls">
        <button onClick={pauseToggle}>{running ? "Pause" : "Resume"}</button>
        <button onClick={restart}>Restart</button>
        <div className="speed-controls">
          <button onClick={decreaseSpeed}>Slower</button>
          <button onClick={increaseSpeed}>Faster</button>
        </div>
      </div>

      <div style={{ marginTop: "15px", display: "inline-block", userSelect: "none" }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button onClick={() => handleArrowClick("UP")} style={arrowBtnStyle}>
            <img src="/up.png" alt="Up" style={arrowImgStyle} />
          </button>
        </div>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button onClick={() => handleArrowClick("LEFT")} style={arrowBtnStyle}>
            <img src="/left.png" alt="Left" style={arrowImgStyle} />
          </button>
          <button onClick={() => handleArrowClick("DOWN")} style={arrowBtnStyle}>
            <img src="/down.png" alt="Down" style={arrowImgStyle} />
          </button>
          <button onClick={() => handleArrowClick("RIGHT")} style={arrowBtnStyle}>
            <img src="/right.png" alt="Right" style={arrowImgStyle} />
          </button>
        </div>
      </div>

      <footer className="footer-style">
        Caffeinated with 🤎 by{" "}
        <a
          style={{ cursor: "pointer" }}
          href="https://x.com/snicholasxiv"
          target="_blank"
          rel="noopener noreferrer"
        >
          @Bandz (✧ᴗ✧)
        </a>
      </footer>
    </div>
  );
}

const arrowBtnStyle: React.CSSProperties = {
  width: "50px",
  height: "50px",
  margin: "5px",
  borderRadius: "8px",
  background: "#1f2937",
  border: "1px solid #4b5563",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

const arrowImgStyle: React.CSSProperties = {
  width: "30px",
  height: "30px",
};