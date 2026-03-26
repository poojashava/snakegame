/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw } from 'lucide-react';

type Point = { x: number; y: number };

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 };
const GAME_SPEED = 100;

const TRACKS = [
  {
    id: 1,
    title: "ERR_0x01: NEURAL_DECAY",
    artist: "SYS.ADMIN",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  },
  {
    id: 2,
    title: "ERR_0x02: MEMORY_LEAK",
    artist: "GHOST_IN_MACHINE",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  },
  {
    id: 3,
    title: "ERR_0x03: KERNEL_PANIC",
    artist: "NULL_POINTER",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
  }
];

const generateFood = (currentSnake: Point[]): Point => {
  let newFood: Point = { x: 0, y: 0 };
  let isOccupied = true;
  while (isOccupied) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    isOccupied = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
  }
  return newFood;
};

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const directionQueue = useRef<Point[]>([]);

  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  // Initialize food
  useEffect(() => {
    setFood(generateFood(INITIAL_SNAKE));
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (gameOver) return;

      if (e.key === ' ') {
        setIsGamePaused(p => !p);
        return;
      }

      const lastDir = directionQueue.current.length > 0 
        ? directionQueue.current[directionQueue.current.length - 1] 
        : direction;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (lastDir.y !== 1) directionQueue.current.push({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (lastDir.y !== -1) directionQueue.current.push({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (lastDir.x !== 1) directionQueue.current.push({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (lastDir.x !== -1) directionQueue.current.push({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameOver]);

  // Game Loop
  useEffect(() => {
    if (gameOver || isGamePaused) return;

    const moveSnake = () => {
      let currentDir = direction;
      if (directionQueue.current.length > 0) {
        currentDir = directionQueue.current.shift()!;
        setDirection(currentDir);
      }

      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = { x: head.x + currentDir.x, y: head.y + currentDir.y };

        // Check collision with walls
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Check collision with self
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check food
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 1);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(intervalId);
  }, [direction, food, gameOver, isGamePaused]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionQueue.current = [];
    setScore(0);
    setGameOver(false);
    setIsGamePaused(false);
    setFood(generateFood(INITIAL_SNAKE));
  };

  // Music Player Effects
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => console.error("Audio play failed:", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  return (
    <div className="min-h-screen bg-black text-[#00FFFF] font-sans flex flex-col items-center justify-center overflow-hidden relative crt-flicker selection:bg-[#FF00FF] selection:text-black">
      {/* Glitch & CRT Overlays */}
      <div className="bg-static" />
      <div className="scanline-overlay" />
      <div className="scanline-bar" />
      
      <div className="z-10 flex flex-col items-center gap-6 w-full max-w-4xl p-4">
        {/* Header */}
        <div className="text-center space-y-4 w-full border-b-4 border-[#FF00FF] pb-4 relative">
          <div className="absolute top-0 left-0 w-full h-full bg-[#FF00FF] opacity-10 mix-blend-screen pointer-events-none" />
          <h1 
            className="text-4xl md:text-5xl font-mono uppercase text-[#00FFFF] glitch-text" 
            data-text="PROTOCOL: OROBOROS"
          >
            PROTOCOL: OROBOROS
          </h1>
          <div className="flex justify-between items-center px-4">
            <p className="text-[#FF00FF] font-mono text-lg uppercase">
              FRAGMENTS: {score.toString().padStart(4, '0')}
            </p>
            <p className="text-[#00FFFF] font-mono text-sm uppercase animate-pulse">
              SYS.STATUS: {gameOver ? 'HALTED' : isGamePaused ? 'SUSPENDED' : 'ACTIVE'}
            </p>
          </div>
        </div>

        {/* Game Board */}
        <div className="relative group">
          <div 
            className="relative bg-black border-4 border-[#00FFFF] p-1 shadow-[8px_8px_0px_#FF00FF]"
            style={{
              width: 'min(85vw, 400px)',
              height: 'min(85vw, 400px)'
            }}
          >
            <div 
              className="w-full h-full grid"
              style={{
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              }}
            >
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
                const x = i % GRID_SIZE;
                const y = Math.floor(i / GRID_SIZE);
                const isSnake = snake.some(s => s.x === x && s.y === y);
                const isHead = snake[0].x === x && snake[0].y === y;
                const isFood = food.x === x && food.y === y;

                return (
                  <div 
                    key={i}
                    className={`
                      w-full h-full border-[1px] border-[#00FFFF]/20
                      ${isHead ? 'bg-[#FF00FF] z-10' : ''}
                      ${isSnake && !isHead ? 'bg-[#00FFFF]' : ''}
                      ${isFood ? 'bg-white animate-ping' : ''}
                    `}
                  />
                );
              })}
            </div>

            {/* Overlays */}
            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 border-4 border-[#FF00FF]">
                <h2 className="text-3xl font-mono text-[#FF00FF] mb-4 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
                <p className="text-[#00FFFF] mb-8 font-sans text-2xl uppercase">DATA_CORRUPTED: {score}</p>
                <button 
                  onClick={resetGame}
                  className="flex items-center gap-2 px-4 py-2 bg-black text-[#00FFFF] border-2 border-[#00FFFF] hover:bg-[#00FFFF] hover:text-black transition-none font-mono uppercase text-sm cursor-pointer shadow-[4px_4px_0px_#FF00FF] hover:shadow-none hover:translate-x-[4px] hover:translate-y-[4px]"
                >
                  <RefreshCw size={16} /> REBOOT_SEQ
                </button>
              </div>
            )}
            
            {isGamePaused && !gameOver && (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20 border-4 border-[#00FFFF] border-dashed">
                <h2 className="text-2xl font-mono text-[#00FFFF] uppercase animate-pulse">THREAD_SUSPENDED</h2>
              </div>
            )}
          </div>
        </div>

        {/* Music Player */}
        <div className="w-full max-w-md bg-black border-2 border-[#FF00FF] p-4 shadow-[6px_6px_0px_#00FFFF] relative">
          
          <div className="flex items-center justify-between mb-4 border-b-2 border-[#00FFFF] pb-2">
            <div className="flex flex-col">
              <span className="text-sm font-mono text-[#FF00FF] uppercase mb-1">{isPlaying ? '> AUDIO_STREAM_ACTIVE' : '> AUDIO_STREAM_IDLE'}</span>
              <h3 className="text-xl font-sans text-white truncate max-w-[200px]">{currentTrack.title}</h3>
              <p className="text-lg text-[#00FFFF] truncate max-w-[200px]">SRC: {currentTrack.artist}</p>
            </div>
            
            {/* Visualizer bars */}
            <div className="flex items-end gap-1 h-8">
              <div className={`w-2 bg-[#00FFFF] ${isPlaying ? 'animate-eq-1' : 'h-2'}`} />
              <div className={`w-2 bg-[#FF00FF] ${isPlaying ? 'animate-eq-2' : 'h-2'}`} />
              <div className={`w-2 bg-[#00FFFF] ${isPlaying ? 'animate-eq-3' : 'h-2'}`} />
              <div className={`w-2 bg-[#FF00FF] ${isPlaying ? 'animate-eq-4' : 'h-2'}`} />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={prevTrack} className="text-[#00FFFF] hover:text-[#FF00FF] hover:bg-[#00FFFF] p-1 transition-none cursor-pointer border border-transparent hover:border-[#FF00FF]">
                <SkipBack size={24} fill="currentColor" />
              </button>
              <button 
                onClick={togglePlay} 
                className={`w-12 h-12 flex items-center justify-center bg-black border-2 border-[#00FFFF] text-[#00FFFF] hover:bg-[#00FFFF] hover:text-black transition-none cursor-pointer shadow-[2px_2px_0px_#FF00FF] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px]`}
              >
                {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
              </button>
              <button onClick={nextTrack} className="text-[#00FFFF] hover:text-[#FF00FF] hover:bg-[#00FFFF] p-1 transition-none cursor-pointer border border-transparent hover:border-[#FF00FF]">
                <SkipForward size={24} fill="currentColor" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => setIsMuted(!isMuted)} className="text-[#FF00FF] hover:text-black hover:bg-[#FF00FF] p-1 transition-none cursor-pointer">
                {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.01" 
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  if (isMuted) setIsMuted(false);
                }}
                className="w-24 h-2 bg-black border border-[#00FFFF] appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-[#FF00FF] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black"
              />
            </div>
          </div>
          
          <audio 
            ref={audioRef} 
            src={currentTrack.url} 
            onEnded={nextTrack}
            loop={false}
          />
        </div>
        
        <div className="text-[#FF00FF] text-lg font-sans flex gap-6 border border-[#FF00FF] p-2 bg-black shadow-[4px_4px_0px_#00FFFF]">
          <span>INPUT: [W,A,S,D] / [ARROWS]</span>
          <span>INTERRUPT: [SPACE]</span>
        </div>
      </div>
    </div>
  );
}
