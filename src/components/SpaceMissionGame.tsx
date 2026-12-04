import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Compass, RotateCcw, Trophy, XCircle, ArrowRight } from 'lucide-react';
import { CELESTIAL_BODIES, SPACE_QUIZ_QUESTIONS } from '../data/solarSystemData';
import { cosmicAudio } from '../utils/soundEffects';

interface SpaceMissionGameProps {
  onInspectIn3D: (id: string) => void;
}

type GameMode = 'quiz' | 'order';
type LevelFilter = 'ALL' | 'THCS' | 'THPT';

const ORDERED_PLANETS = CELESTIAL_BODIES.filter((b) => b.order > 0);

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const SpaceMissionGame: React.FC<SpaceMissionGameProps> = ({ onInspectIn3D }) => {
  const [gameMode, setGameMode] = useState<GameMode>('quiz');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('ALL');
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  // Order Challenge State
  const [shuffledPool, setShuffledPool] = useState(() => shuffleArray(ORDERED_PLANETS));
  const [placedOrder, setPlacedOrder] = useState<string[]>([]);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);

  const filteredQuestions = useMemo(() => {
    if (levelFilter === 'ALL') return SPACE_QUIZ_QUESTIONS;
    return SPACE_QUIZ_QUESTIONS.filter((q) => q.level === levelFilter);
  }, [levelFilter]);

  const currentQuestion = filteredQuestions[qIndex % filteredQuestions.length];
  const isFinished = answeredCount > 0 && answeredCount % filteredQuestions.length === 0 && selectedOption === null;

  const rankLabel =
    score >= 800
      ? 'Nhà Thiên văn học'
      : score >= 450
      ? 'Kỹ sư Quỹ đạo'
      : score >= 200
      ? 'Phi hành gia Tập sự'
      : 'Khám phá viên Mới';

  const handleSelectOption = (optId: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(optId);
    setAnsweredCount((c) => c + 1);
    if (optId === currentQuestion.correctId) {
      const bonus = streak * 25;
      setScore((s) => s + 100 + bonus);
      setStreak((st) => st + 1);
      setCorrectCount((c) => c + 1);
      cosmicAudio.playSuccess();
    } else {
      setStreak(0);
      cosmicAudio.playError();
    }
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setQIndex((i) => i + 1);
  };

  const handleResetQuiz = (nextFilter?: LevelFilter) => {
    if (nextFilter) setLevelFilter(nextFilter);
    setQIndex(0);
    setSelectedOption(null);
    setAnsweredCount(0);
    setCorrectCount(0);
    setStreak(0);
  };

  // Order mini-game handlers
  const handlePickPlanetForOrder = (id: string) => {
    if (placedOrder.includes(id)) return;
    const expectedBody = ORDERED_PLANETS[placedOrder.length];
    if (expectedBody.id === id) {
      const next = [...placedOrder, id];
      setPlacedOrder(next);
      setOrderFeedback(null);
      setScore((s) => s + 40);
      cosmicAudio.playSelectPlanet(expectedBody.order);
      if (next.length === ORDERED_PLANETS.length) {
        setOrderFeedback('Hoàn hảo! Bạn đã sắp xếp chính xác toàn bộ 8 hành tinh từ gần tới xa Mặt Trời.');
        setScore((s) => s + 150);
        cosmicAudio.playSuccess();
      }
    } else {
      const picked = ORDERED_PLANETS.find((p) => p.id === id);
      setOrderFeedback(
        `Chưa đúng rồi! Vị trí thứ ${placedOrder.length + 1} không phải ${picked?.nameVi}. Gợi ý: Hãy nhớ thứ tự từ Mặt Trời ra ngoài.`,
      );
      cosmicAudio.playError();
    }
  };

  const handleResetOrderGame = () => {
    setPlacedOrder([]);
    setShuffledPool(shuffleArray(ORDERED_PLANETS));
    setOrderFeedback(null);
  };

  return (
    <div className="relative z-10 min-h-screen pt-20 pb-16 px-4 sm:px-6 bg-transparent text-slate-100">
      <div className="max-w-[1100px] mx-auto space-y-6">
        {/* Top Mission Status Strip */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-5">
          <div className="space-y-1.5">
            <div className="text-xs text-cyan-400 font-medium">
              Nhiệm vụ Phi hành gia · Dành cho học sinh THCS & THPT
            </div>
            <h1 className="font-display text-3xl font-bold text-white tracking-tight">
              Trò chơi Giải mã Hệ Mặt Trời
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-5 bg-[#0b1122] border border-slate-800 rounded-xl px-4 py-3">
            <div>
              <div className="text-[11px] text-slate-400">Điểm XP</div>
              <div className="font-mono-tabular text-lg font-bold text-amber-300">{score}</div>
            </div>
            <div className="w-px h-7 bg-slate-800" />
            <div>
              <div className="text-[11px] text-slate-400">Chuỗi đúng</div>
              <div className="font-mono-tabular text-lg font-bold text-cyan-300">{streak}×</div>
            </div>
            <div className="w-px h-7 bg-slate-800" />
            <div>
              <div className="text-[11px] text-slate-400">Danh hiệu</div>
              <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                <span>{rankLabel}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-xl bg-[#0b1122] border border-slate-800">
            <button
              type="button"
              onClick={() => setGameMode('quiz')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                gameMode === 'quiz' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Thử thách 1: Giải mã Tín hiệu NASA
            </button>
            <button
              type="button"
              onClick={() => setGameMode('order')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                gameMode === 'order' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Thử thách 2: Xếp thứ tự 8 Hành tinh
            </button>
          </div>

          {gameMode === 'quiz' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0b1122] border border-slate-800">
              {(['ALL', 'THCS', 'THPT'] as LevelFilter[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => handleResetQuiz(lvl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    levelFilter === lvl
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl === 'ALL' ? 'Tất cả cấp độ' : `Cấp ${lvl}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Mode 1: NASA Mission Quiz */}
        {gameMode === 'quiz' && (
          <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-7 space-y-6">
            {isFinished ? (
              <div className="text-center py-8 space-y-4">
                <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
                <h2 className="font-display text-2xl font-bold text-white">
                  Hoàn thành Chặng Nhiệm vụ!
                </h2>
                <p className="text-sm text-slate-300 max-w-md mx-auto">
                  Bạn trả lời đúng{' '}
                  <span className="font-mono-tabular font-semibold text-cyan-300">
                    {correctCount}/{filteredQuestions.length}
                  </span>{' '}
                  câu hỏi khoa học chuẩn NASA và đạt danh hiệu{' '}
                  <span className="font-semibold text-amber-300">{rankLabel}</span>.
                </p>
                <button
                  type="button"
                  onClick={() => handleResetQuiz()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-sm hover:bg-cyan-400 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Chơi lại lượt mới</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
                  <span>
                    Câu {(qIndex % filteredQuestions.length) + 1} / {filteredQuestions.length} · Cấp{' '}
                    {currentQuestion.level} · {currentQuestion.category}
                  </span>
                  <span className="font-mono-tabular text-slate-300">
                    Đúng: {correctCount}/{answeredCount}
                  </span>
                </div>

                {/* Telemetry Clues */}
                <div className="rounded-xl bg-[#070b17] border border-slate-800/90 p-4 space-y-2">
                  <div className="text-xs font-medium text-amber-300">
                    Dữ liệu Gợi ý từ Trạm Quan trắc NASA:
                  </div>
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {currentQuestion.clues.map((clue, idx) => (
                      <li key={idx}>• {clue}</li>
                    ))}
                  </ul>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-semibold text-white leading-snug">
                  {currentQuestion.question}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt) => {
                    const isPicked = selectedOption === opt.id;
                    const isCorrect = opt.id === currentQuestion.correctId;
                    const showState = selectedOption !== null;

                    let cardStyle =
                      'bg-[#070b17] border-slate-800 text-slate-200 hover:border-cyan-400/70 hover:bg-[#0d152a]';
                    if (showState) {
                      if (isCorrect) {
                        cardStyle = 'bg-emerald-950/60 border-emerald-500 text-emerald-100';
                      } else if (isPicked) {
                        cardStyle = 'bg-rose-950/60 border-rose-500 text-rose-100';
                      } else {
                        cardStyle = 'bg-[#070b17] border-slate-800/50 text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={selectedOption !== null}
                        onClick={() => handleSelectOption(opt.id)}
                        className={`text-left px-4 py-3.5 min-h-[52px] rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default ${cardStyle}`}
                      >
                        <span>{opt.label}</span>
                        {showState && isCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {showState && isPicked && !isCorrect && (
                          <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOption !== null && (
                  <div className="rounded-xl bg-[#0e162b] border border-slate-700 p-4 space-y-3">
                    <div className="text-sm font-semibold text-white">
                      {selectedOption === currentQuestion.correctId
                        ? 'Chính xác! +100 XP'
                        : 'Chưa chính xác — Cùng xem giải thích khoa học:'}
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {currentQuestion.explanation}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {currentQuestion.targetBodyId && (
                        <button
                          type="button"
                          onClick={() => onInspectIn3D(currentQuestion.targetBodyId!)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
                        >
                          <Compass className="w-4 h-4" />
                          <span>Quan sát thiên thể này trong không gian 3D</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 transition-colors ml-auto cursor-pointer"
                      >
                        <span>Câu tiếp theo</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* Mode 2: Ordered Planet Sequence Challenge */}
        {gameMode === 'order' && (
          <section className="rounded-2xl bg-[#0b1122] border border-slate-800 p-5 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Sắp xếp 8 Hành tinh theo Thứ tự từ Gần đến Xa Mặt Trời
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Nhấp lần lượt từng hành tinh từ vị trí số 1 (gần Mặt Trời nhất) tới vị trí số 8.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetOrderGame}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:bg-slate-800 self-start cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Xếp lại</span>
              </button>
            </div>

            {/* 8 Slots Lineup */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {ORDERED_PLANETS.map((expected, idx) => {
                const placedId = placedOrder[idx];
                const body = placedId ? ORDERED_PLANETS.find((p) => p.id === placedId) : null;
                return (
                  <div
                    key={expected.id}
                    className={`rounded-xl border p-3 min-h-[104px] flex flex-col items-center justify-center text-center transition-colors ${
                      body
                        ? 'bg-[#070b17] border-cyan-500/60'
                        : idx === placedOrder.length
                        ? 'bg-[#0c1428] border-amber-400/60 border-dashed'
                        : 'bg-[#070b17]/60 border-slate-800'
                    }`}
                  >
                    <div className="font-mono-tabular text-[11px] text-slate-400 mb-1.5">
                      Vị trí 0{idx + 1}
                    </div>
                    {body ? (
                      <>
                        <div
                          className="w-7 h-7 rounded-full mb-1.5"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, ${body.accentColor}, #0f172a 90%)`,
                          }}
                        />
                        <div className="text-xs font-semibold text-white">{body.nameVi}</div>
                        <div className="text-[11px] text-slate-400">{body.nameEn}</div>
                      </>
                    ) : (
                      <div className="text-xs text-slate-500">
                        {idx === placedOrder.length ? 'Chọn hành tinh...' : 'Trống'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {orderFeedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${
                  placedOrder.length === ORDERED_PLANETS.length
                    ? 'bg-emerald-950/50 border-emerald-500/60 text-emerald-200'
                    : 'bg-rose-950/50 border-rose-500/60 text-rose-200'
                }`}
              >
                {orderFeedback}
              </div>
            )}

            {/* Shuffled Selection Pool */}
            {placedOrder.length < ORDERED_PLANETS.length && (
              <div className="space-y-2.5">
                <div className="text-xs text-slate-400">
                  Kho Hành tinh (chọn hành tinh ở vị trí thứ {placedOrder.length + 1}):
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {shuffledPool.map((p) => {
                    const alreadyPlaced = placedOrder.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={alreadyPlaced}
                        onClick={() => handlePickPlanetForOrder(p.id)}
                        className={`px-4 py-3 min-h-[48px] rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default ${
                          alreadyPlaced
                            ? 'bg-[#070b17] border-slate-800'
                            : 'bg-[#070b17] border-slate-700 hover:border-cyan-400 hover:bg-[#0d152a]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 rounded-full shrink-0"
                          style={{
                            background: `radial-gradient(circle at 30% 30%, ${p.accentColor}, #0f172a 90%)`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{p.nameVi}</div>
                          <div className="text-[11px] text-slate-400 truncate">{p.nameEn}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
