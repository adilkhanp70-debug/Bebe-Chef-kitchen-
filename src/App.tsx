/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Trophy, RotateCcw, Heart, Utensils, Star } from 'lucide-react';

// --- Constants ---
const FALL_SPEED_BASE = 2;
const SPAWN_RATE_BASE = 1500; // ms
const GAME_HEIGHT = 600;
const GAME_WIDTH = 500;

interface Ingredient {
  id: number;
  icon: string;
  x: number;
  y: number;
  type: 'good' | 'bad';
  points: number;
}

const INGREDIENT_TYPES = [
  { icon: "🍎", type: 'good', points: 10 },
  { icon: "🍓", type: 'good', points: 15 },
  { icon: "🥦", type: 'good', points: 20 },
  { icon: "🍌", type: 'good', points: 10 },
  { icon: "🧀", type: 'good', points: 25 },
  { icon: "🥕", type: 'good', points: 15 },
  { icon: "🥚", type: 'good', points: 20 },
  { icon: "🌶️", type: 'bad', points: -10 },
];

export default function App() {
  const [score, setScore] = useState(0);
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'gameover'>('menu');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [highscore, setHighscore] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [lives, setLives] = useState(3);

  const requestRef = useRef<number>(null);
  const nextIdRef = useRef(0);
  const spawnTimerRef = useRef(0);

  // --- Sound Effect ---
  const playPopSound = useCallback((frequency = 600) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
      console.warn("Audio Context failed", e);
    }
  }, []);

  const spawnIngredient = useCallback(() => {
    const type = INGREDIENT_TYPES[Math.floor(Math.random() * INGREDIENT_TYPES.length)];
    const newIngredient: Ingredient = {
      id: nextIdRef.current++,
      icon: type.icon,
      x: Math.random() * (GAME_WIDTH - 60),
      y: -100,
      type: type.type as 'good' | 'bad',
      points: type.points,
    };
    setIngredients(prev => [...prev, newIngredient]);
  }, []);

  const update = useCallback((time: number) => {
    if (gameState !== 'playing') return;

    // Movement
    setIngredients(prev => {
      const updated = prev.map(item => ({
        ...item,
        y: item.y + (FALL_SPEED_BASE + score / 200), // Speed increases with score
      }));

      // Filter out those that fall past the bottom
      const filtered = updated.filter(item => {
        if (item.y > GAME_HEIGHT) {
          if (item.type === 'good') {
            setLives(l => l - 1);
          }
          return false;
        }
        return true;
      });

      return filtered;
    });

    // Spawning logic
    if (time - spawnTimerRef.current > Math.max(500, SPAWN_RATE_BASE - score / 10)) {
      spawnIngredient();
      spawnTimerRef.current = time;
    }

    requestRef.current = requestAnimationFrame(update);
  }, [gameState, score, spawnIngredient]);

  useEffect(() => {
    if (gameState === 'playing') {
      spawnTimerRef.current = performance.now();
      requestRef.current = requestAnimationFrame(update);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, update]);

  useEffect(() => {
    if (lives <= 0 && gameState === 'playing') {
      setGameState('gameover');
      if (score > highscore) setHighscore(score);
    }
  }, [lives, gameState, score, highscore]);

  const handleCatch = (id: number, type: 'good' | 'bad', points: number) => {
    if (gameState !== 'playing') return;

    if (type === 'good') {
      setScore(s => s + points * multiplier);
      playPopSound(400 + Math.random() * 400);
      setMultiplier(m => Math.min(5, m + 0.1));
    } else {
      setScore(s => Math.max(0, s + points));
      playPopSound(200);
      setLives(l => l - 1);
      setMultiplier(1);
    }
    
    setIngredients(prev => prev.filter(i => i.id !== id));
  };

  const startGame = () => {
    setScore(0);
    setLives(3);
    setIngredients([]);
    setMultiplier(1);
    setGameState('playing');
    nextIdRef.current = 0;
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 select-none">
      <div 
        className="relative w-full max-w-[500px] h-[650px] bg-white border-8 border-[#FFCA28] rounded-[40px] shadow-2xl overflow-hidden flex flex-col"
        id="game-container"
      >
        {/* Header */}
        <div className="bg-[#FFB300] p-4 flex justify-between items-center text-white shadow-md z-20">
          <div className="flex items-center gap-2">
            <div className="bg-white p-1.5 rounded-full">
              <Utensils className="w-5 h-5 text-[#FFB300]" />
            </div>
            <span className="font-playful text-xl font-bold tracking-tight">Baby Chef</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex gap-1">
              {[...Array(3)].map((_, i) => (
                <Heart 
                  key={i} 
                  className={`w-5 h-5 ${i < lives ? 'text-red-500 fill-red-500' : 'text-orange-200'} transition-colors`} 
                />
              ))}
            </div>
            <div className="bg-white text-[#FFB300] px-4 py-1 rounded-full font-bold text-lg min-w-[80px] text-center shadow-inner">
              {score}
            </div>
          </div>
        </div>

        {/* Play Area */}
        <div className="relative flex-1 bg-[#FFF8E1] overflow-hidden">
          {/* Background Illustration Decor */}
          <div className="absolute inset-0 opacity-10 pointer-events-none grid grid-cols-6 gap-8 p-4">
             {[...Array(24)].map((_, i) => (
               <Utensils key={i} className="w-12 h-12" />
             ))}
          </div>

          <AnimatePresence>
            {ingredients.map((item) => (
              <motion.div
                key={item.id}
                id={`ingredient-${item.id}`}
                className="absolute cursor-pointer flex items-center justify-center group"
                style={{ left: item.x, top: item.y }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                onPointerDown={() => handleCatch(item.id, item.type, item.points)}
              >
                <div className={`
                  w-16 h-16 rounded-full flex items-center justify-center text-4xl bg-white shadow-lg
                  ${item.type === 'bad' ? 'border-4 border-red-400' : 'border-4 border-white'}
                  group-active:scale-95 transition-transform duration-75
                `}>
                  {item.icon}
                </div>
                {item.type === 'bad' && (
                  <div className="absolute -top-1 -right-1 bg-red-500 text-white p-1 rounded-full text-[10px] font-bold">
                    HOT!
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Characters */}
          <div className="absolute bottom-4 left-4 w-32 h-32 z-10 transition-transform hover:scale-105 duration-300">
            <img 
              src="https://cdn-icons-png.flaticon.com/512/3408/3408511.png" 
              alt="Baby Chef" 
              className="w-full h-full object-contain drop-shadow-xl"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute bottom-2 right-4 w-28 h-28 z-10 transition-transform hover:scale-105 duration-300">
            <img 
              src="https://cdn-icons-png.flaticon.com/512/616/616490.png" 
              alt="Cat Assistant" 
              className="w-full h-full object-contain scale-x-[-1] drop-shadow-lg"
              referrerPolicy="no-referrer"
            />
          </div>

          {/* Overlays */}
          {gameState === 'menu' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-30 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="mb-6 relative">
                 <motion.div 
                   animate={{ rotate: 360 }}
                   transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                   className="absolute -inset-8 text-yellow-300 opacity-30"
                 >
                    <Star className="w-full h-full" />
                 </motion.div>
                 <Utensils className="w-20 h-20 text-[#FFB300] relative z-10" />
              </div>
              <h1 className="font-playful text-4xl font-bold text-[#5D4037] mb-2">Baby Chef</h1>
              <p className="text-[#8D6E63] mb-8 max-w-[280px]">Catch all the fresh ingredients to help Baby Chef cook the feast!</p>
              
              <button 
                onClick={startGame}
                className="group relative bg-[#4CAF50] hover:bg-[#43A047] text-white px-8 py-4 rounded-3xl font-bold text-xl shadow-xl hover:shadow-2xl transition-all active:scale-95 flex items-center gap-3"
              >
                <div className="bg-white/20 p-2 rounded-xl group-hover:scale-110 transition-transform">
                  <Play className="w-6 h-6 fill-white" />
                </div>
                Start Cooking!
              </button>
              
              {highscore > 0 && (
                <div className="mt-8 flex items-center gap-2 text-[#795548]">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  <span className="font-semibold text-lg">Highscore: {highscore}</span>
                </div>
              )}
            </motion.div>
          )}

          {gameState === 'gameover' && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="absolute inset-0 z-30 bg-white/95 flex flex-col items-center justify-center p-8 text-center"
            >
              <h2 className="font-playful text-5xl font-bold text-[#5D4037] mb-2 italic">Ouch!</h2>
              <p className="text-[#8D6E63] text-xl mb-8">The kitchen is closed for now!</p>
              
              <div className="grid grid-cols-2 gap-4 w-full max-w-[320px] mb-8">
                <div className="bg-[#FFF8E1] p-4 rounded-3xl border-2 border-[#FFCA28]">
                  <div className="text-[12px] uppercase font-bold text-[#FFB300] mb-1">Score</div>
                  <div className="text-3xl font-black text-[#5D4037]">{score}</div>
                </div>
                <div className="bg-[#FFF8E1] p-4 rounded-3xl border-2 border-[#FFCA28]">
                  <div className="text-[12px] uppercase font-bold text-[#A1887F] mb-1">Best</div>
                  <div className="text-3xl font-black text-[#5D4037]">{highscore}</div>
                </div>
              </div>
              
              <button 
                onClick={startGame}
                className="bg-[#FFB300] hover:bg-[#FFA000] text-white px-10 py-5 rounded-3xl font-bold text-xl shadow-xl transition-all active:scale-95 flex items-center gap-3"
              >
                <RotateCcw className="w-6 h-6" />
                Play Again
              </button>
            </motion.div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-4 text-center text-[#A1887F] font-semibold text-sm">
          {gameState === 'menu' ? "Tap fruits & veggies!" : 
           gameState === 'playing' ? `Multiplier: x${multiplier.toFixed(1)}` : 
           "Recipe finished!"}
        </div>
      </div>
    </div>
  );
}

