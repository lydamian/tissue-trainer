// Tissue Trainer — Single-file React app for Vite
// Place your images in: src/tissues/*  (e.g., src/tissues/cardiac-muscle.jpg)
// The tissue name is derived from the filename (minus extension, hyphens/underscores → spaces).
// Run with Vite (see chat for setup). This component uses import.meta.glob to load all images.

import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";

// Load all images at build time. Ensure your images live in src/tissues/*
// Vite will turn these into URLs we can render in <img>.
const files = import.meta.glob("/src/tissues/*", { eager: true, as: "url" });

// Normalize filename → label ("cardiac-muscle.jpg" → "cardiac muscle")
function toLabel(path) {
  const base = path.split("/").pop() || "";
  const name = base.replace(/\.[^.]+$/, "");

  let cleanName = name;

  // Remove view suffixes with optional numbers (top-1, side-2, cross, etc.)
  const viewSuffixes = ['top', 'side', 'cross', 'longitudinal', 'transverse', 'view', 'section'];
  viewSuffixes.forEach(suffix => {
    // Remove suffix with optional number: -top-1, -top-2, -top, etc.
    cleanName = cleanName.replace(new RegExp(`-${suffix}(-\\d+)?$`, 'i'), '');
  });

  // Remove any remaining numbered suffixes (-1, -2, -3, etc.)
  cleanName = cleanName.replace(/-\d+$/, '');

  return cleanName.replace(/[-_]+/g, " ").trim();
}

// Prepare a dataset [{ url, name }]
function buildDataset() {
  return Object.entries(files).map(([path, url]) => ({
    url: url,
    name: toLabel(path),
    key: path,
  }));
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function normalizeAnswer(s) {
  // Common tissue-related words to ignore for matching
  const commonWords = ['tissue', 'muscle', 'epithelium', 'cartilage', 'connective'];

  let normalized = s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  // Remove common words from the end and beginning
  commonWords.forEach(word => {
    normalized = normalized.replace(new RegExp(`\\b${word}\\b`, 'g'), '').trim();
  });

  return normalized.replace(/\s+/g, " ").trim();
}

export default function App() {
  const dataset = useMemo(() => buildDataset(), []);
  const [cards, setCards] = useState(() => shuffle(dataset));
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(() => ({ correct: 0, total: 0 }));
  const [requireExact, setRequireExact] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    // Restart deck if images change (e.g., during dev HMR)
    setCards(shuffle(dataset));
    setIdx(0);
    // Focus input on app start
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, [dataset.length]);

  const current = cards[idx];

  const check = useCallback(() => {
    if (!current) return;
    const expected = normalizeAnswer(current.name);
    const got = normalizeAnswer(guess);
    const ok = requireExact ? got === expected : expected.includes(got) && got.length > 0;

    setResult(ok ? "correct" : "incorrect");
    setRevealed(ok); // auto reveal on correct
    setStats((s) => ({ correct: s.correct + (ok ? 1 : 0), total: s.total + 1 }));
  }, [current, guess, requireExact]);

  const next = useCallback(() => {
    setIdx((i) => (i + 1) % Math.max(cards.length, 1));
    setGuess("");
    setRevealed(false);
    setResult(null);
    // Focus input after next
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, [cards.length]);

  const reshuffle = () => {
    setCards(shuffle(dataset));
    setIdx(0);
    setGuess("");
    setRevealed(false);
    setResult(null);
    setStats({ correct: 0, total: 0 });
  };

  if (dataset.length === 0) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
        <div className="card w-96 bg-base-100 shadow-xl">
          <div className="card-body items-center text-center">
            <div className="text-6xl mb-4">🧬</div>
            <h1 className="card-title text-2xl">Tissue Trainer</h1>
            <p>Add images to get started</p>
            <div className="alert alert-info">
              <div className="text-sm">
                Place files in <kbd className="kbd kbd-sm">src/tissues/</kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto p-4">
        {/* Header */}
        <div className="navbar bg-base-100 rounded-box shadow-lg mb-6">
          <div className="navbar-start">
            <h1 className="btn btn-ghost text-xl font-bold">🧬 Tissue Trainer</h1>
          </div>
          <div className="navbar-end">
            <div className="stats bg-base-200">
              <div className="stat py-2 px-4">
                <div className="stat-title text-xs">Score</div>
                <div className="stat-value text-lg">{stats.correct}/{stats.total}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="card lg:card-side bg-base-100 shadow-xl">
          <figure className="lg:w-1/2">
            <div className="w-[500px] h-[400px] bg-base-200 relative overflow-hidden border border-gray-200 mx-auto flex-shrink-0">
              {current && (
                <img
                  src={current.url}
                  alt={current.name}
                  className="absolute inset-0 w-full h-full object-cover object-center"
                  draggable={false}
                />
              )}
              <div className="badge badge-primary absolute top-3 right-3 z-10">
                {idx + 1} / {cards.length}
              </div>
            </div>
          </figure>

          <div className="card-body lg:w-1/2">
            <h2 className="card-title">What tissue is this?</h2>

            <div className="form-control">
              <input
                ref={inputRef}
                value={guess}
                onChange={(e) => setGuess(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') check();
                  if (e.key === 'Tab' && e.shiftKey) {
                    e.preventDefault();
                    setRevealed(r => !r);
                  }
                  if (e.key === 'Tab' && !e.shiftKey) {
                    e.preventDefault();
                    next();
                  }
                }}
                placeholder="Enter your answer..."
                className="input input-bordered w-full"
              />
            </div>

            <div className="card-actions justify-between">
              <button onClick={check} className="btn btn-primary flex-1">
                Check Answer
              </button>
              <button
                onClick={() => setRevealed((r) => !r)}
                className="btn btn-secondary"
              >
                {revealed ? "Hide" : "Reveal"}
              </button>
              <button onClick={next} className="btn btn-accent">
                Next →
              </button>
            </div>

            {/* Feedback */}
            <div className="min-h-[2rem]">
              {result === "correct" && (
                <div className="flex items-center gap-2 text-green-700 bg-green-50 px-3 py-1 rounded-md text-sm">
                  ✓ Correct!
                </div>
              )}
              {result === "incorrect" && (
                <div className="flex items-center gap-2 text-red-700 bg-red-50 px-3 py-1 rounded-md text-sm">
                  ✗ Try again!
                </div>
              )}
              {revealed && (
                <div className="bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
                  <div className="text-xs text-blue-600 font-medium">Answer:</div>
                  <div className="text-sm font-semibold text-blue-900">{current?.name}</div>
                </div>
              )}
            </div>

            {/* Settings */}
            <div className="divider"></div>
            <div className="space-y-2">
              <div className="form-control">
                <label className="label cursor-pointer">
                  <span className="label-text">Require exact match</span>
                  <input
                    type="checkbox"
                    checked={requireExact}
                    onChange={(e) => setRequireExact(e.target.checked)}
                    className="checkbox checkbox-primary"
                  />
                </label>
              </div>

              <button onClick={reshuffle} className="btn btn-outline btn-xs gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Reshuffle
              </button>
            </div>
          </div>
        </div>

        {/* Tips */}
        <div className="card bg-base-100 shadow-lg mt-6">
          <div className="card-body">
            <h3 className="card-title text-base">How it works:</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold text-sm mb-2">How it works:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>Filename becomes the answer (e.g., <kbd className="kbd kbd-xs">cardiac-muscle.jpg</kbd> → "cardiac muscle")</li>
                  <li>Multiple views supported: <kbd className="kbd kbd-xs">tissue-name-top.jpg</kbd>, <kbd className="kbd kbd-xs">tissue-name-side.jpg</kbd></li>
                  <li>Multiple images per view: <kbd className="kbd kbd-xs">tissue-name-top-1.jpg</kbd>, <kbd className="kbd kbd-xs">tissue-name-top-2.jpg</kbd></li>
                  <li>Suffixes removed: view types (-top, -side, -cross) and numbers (-1, -2, -3)</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-2">Keyboard shortcuts:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li><kbd className="kbd kbd-xs">Enter</kbd> - Check your answer</li>
                  <li><kbd className="kbd kbd-xs">Tab</kbd> - Go to next image</li>
                  <li><kbd className="kbd kbd-xs">Shift</kbd> + <kbd className="kbd kbd-xs">Tab</kbd> - Reveal/hide answer</li>
                  <li>Input automatically focuses after each action</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
