// Tissue Trainer — Single-file React app for Vite
// Place your images in: src/tissues/*  (e.g., src/tissues/cardiac-muscle.jpg)
// The tissue name is derived from the filename (minus extension, hyphens/underscores → spaces).
// Run with Vite (see chat for setup). This component uses import.meta.glob to load all images.

import React, { useMemo, useState, useEffect, useCallback } from "react";

// Load all images at build time. Ensure your images live in src/tissues/*
// Vite will turn these into URLs we can render in <img>.
const files = import.meta.glob("/src/tissues/*", { eager: true, as: "url" });

// Normalize filename → label ("cardiac-muscle.jpg" → "cardiac muscle")
function toLabel(path) {
  const base = path.split("/").pop() || "";
  const name = base.replace(/\.[^.]+$/, "");
  return name.replace(/[-_]+/g, " ").trim();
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
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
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

  useEffect(() => {
    // Restart deck if images change (e.g., during dev HMR)
    setCards(shuffle(dataset));
    setIdx(0);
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
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-6">
        <div className="max-w-2xl w-full text-center">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 p-12">
            <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl mx-auto mb-8 flex items-center justify-center">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-6">Tissue Trainer</h1>
            <p className="text-gray-600 text-lg leading-relaxed">Add some images to <code className="bg-gray-100 px-2 py-1 rounded font-mono text-sm">src/tissues/</code> (e.g., <code className="bg-gray-100 px-2 py-1 rounded font-mono text-sm">skeletal-muscle.jpg</code>). The tissue name is derived from the filename.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="max-w-6xl mx-auto p-6">
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Tissue Trainer</h1>
          </div>
          <div className="bg-white/80 backdrop-blur-sm px-6 py-3 rounded-2xl border border-white/20 shadow-lg">
            <div className="text-sm text-gray-500">Score</div>
            <div className="text-2xl font-bold text-gray-900">{stats.correct}<span className="text-gray-400">/{stats.total}</span></div>
          </div>
        </header>

        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-white/20 overflow-hidden">
          <div className="flex flex-col lg:flex-row">
            <div className="lg:w-1/2 w-full p-8">
              <div className="aspect-square overflow-hidden rounded-2xl border-2 border-gray-100 bg-gradient-to-br from-gray-50 to-gray-100 shadow-inner relative group">
                {current && (
                  <img
                    src={current.url}
                    alt={current.name}
                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                    draggable={false}
                  />
                )}
                <div className="absolute top-4 left-4">
                  <div className="bg-black/20 backdrop-blur-sm text-white px-3 py-1 rounded-full text-sm font-medium">
                    {idx + 1} / {cards.length}
                  </div>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-center">
                <button
                  onClick={reshuffle}
                  className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 px-4 py-2 rounded-xl transition-colors font-medium text-gray-700"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Reshuffle Deck
                </button>
              </div>
            </div>

            <div className="lg:w-1/2 w-full p-8 bg-gradient-to-br from-white/50 to-gray-50/50">
              <div className="space-y-6">
                <div>
                  <label className="block text-lg font-semibold text-gray-800 mb-3">What tissue is this?</label>
                  <input
                    autoFocus
                    value={guess}
                    onChange={(e) => setGuess(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') check(); }}
                    placeholder="Enter tissue name..."
                    className="w-full px-6 py-4 text-lg rounded-2xl border-2 border-gray-200 focus:border-indigo-500 focus:outline-none transition-colors bg-white/80 backdrop-blur-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={check}
                    className="col-span-1 px-6 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-semibold hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    Check
                  </button>
                  <button
                    onClick={() => setRevealed((r) => !r)}
                    className="col-span-1 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-semibold hover:from-amber-600 hover:to-orange-600 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    {revealed ? "Hide" : "Reveal"}
                  </button>
                  <button
                    onClick={next}
                    className="col-span-1 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
                  >
                    Next
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requireExact}
                      onChange={(e) => setRequireExact(e.target.checked)}
                      className="w-5 h-5 rounded border-2 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span className="font-medium text-gray-700">Require exact match</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {result === "correct" && (
                      <div className="flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-xl font-semibold">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Correct!
                      </div>
                    )}
                    {result === "incorrect" && (
                      <div className="flex items-center gap-2 bg-red-100 text-red-800 px-4 py-2 rounded-xl font-semibold">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                        Try again
                      </div>
                    )}
                  </div>
                </div>

                {revealed && (
                  <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-6 shadow-inner">
                    <div className="text-sm font-semibold uppercase tracking-wide text-amber-700 mb-2">Answer</div>
                    <div className="text-2xl font-bold text-amber-900">{current?.name}</div>
                  </div>
                )}

                <details className="bg-gray-50/80 rounded-2xl p-6 border border-gray-200">
                  <summary className="cursor-pointer select-none font-semibold text-gray-700 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Tips & Instructions
                  </summary>
                  <div className="mt-4 space-y-3 text-gray-600">
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-indigo-500 rounded-full mt-2 flex-shrink-0"></div>
                      <div>File names determine answers. Example: <code className="bg-white px-2 py-1 rounded font-mono text-sm">simple-columnar-epithelium.png</code> → <strong>"simple columnar epithelium"</strong></div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-purple-500 rounded-full mt-2 flex-shrink-0"></div>
                      <div>Toggle <strong>Require exact match</strong> to practice strict spelling and precision.</div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                      <div>Use <strong>Reshuffle Deck</strong> to reset your progress and randomize the order.</div>
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </div>
        </div>

        <footer className="mt-8 text-center">
          <div className="inline-flex items-center gap-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-xl text-sm text-gray-600 border border-white/30">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            Built with Vite + React + Tailwind CSS
          </div>
        </footer>
      </div>
    </div>
  );
}
