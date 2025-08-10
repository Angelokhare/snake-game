import { useEffect, useState } from "react";
import SnakeGame from "./components/SnakeGame";
import "./App.css"; // make sure this includes your rotating animation

export default function App() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 2000); // show loading for 2s
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="loading-container">
        <img
          src="loading.png" // same image as your memory game
          alt="Loading..."
          className="rotating loading-image"
        />
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Espresso Snake Game ☕️</h1>
      </header>
      <main className="main">
        <SnakeGame />
      </main>
      <footer className="footer">
        <small>
          Arrow keys / WASD / Swipe to play — Press Space to Pause
        </small>
      </footer>
    </div>
  );
}