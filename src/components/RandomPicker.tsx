import React, { useState, useEffect, useRef, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { 
  Sparkles, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2, 
  History, 
  CheckCircle2, 
  UserCheck, 
  AlertCircle,
  HelpCircle,
  Clock,
  Trash2
} from 'lucide-react';
import { Student, DrawRecord, PickerConfig } from '../types';
import { soundManager } from '../utils/audio';

interface RandomPickerProps {
  students: Student[];
  onOpenRoster: () => void;
}

export const RandomPicker: React.FC<RandomPickerProps> = ({
  students,
  onOpenRoster,
}) => {
  const [config, setConfig] = useState<PickerConfig>({
    allowRepeat: false,
    rollDuration: 3, // seconds
    soundEnabled: true,
  });

  const [isRolling, setIsRolling] = useState(false);
  const [currentDisplayName, setCurrentDisplayName] = useState<string>('？');
  const [currentDisplaySeat, setCurrentDisplaySeat] = useState<string | undefined>(undefined);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [drawHistory, setDrawHistory] = useState<DrawRecord[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const rollTimerRef = useRef<number | null>(null);

  // Sync sound manager mute state with config
  useEffect(() => {
    soundManager.setMuted(!config.soundEnabled);
  }, [config.soundEnabled]);

  // Compute remaining students if not allowing repeat
  const remainingStudents = React.useMemo(() => {
    if (config.allowRepeat) return students;
    const drawnIds = new Set(drawHistory.map((d) => d.student.id));
    return students.filter((s) => !drawnIds.has(s.id));
  }, [students, drawHistory, config.allowRepeat]);

  // Clean up roll timer on unmount
  useEffect(() => {
    return () => {
      if (rollTimerRef.current) {
        window.clearTimeout(rollTimerRef.current);
      }
    };
  }, []);

  // Trigger confetti burst
  const triggerConfetti = useCallback(() => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6'],
    });
  }, []);

  // Core pick logic with realistic physics deceleration
  const handleStartDraw = () => {
    if (isRolling) return;
    if (students.length === 0) return;

    const candidatePool = config.allowRepeat ? students : remainingStudents;

    if (candidatePool.length === 0) {
      soundManager.playClick();
      return;
    }

    // Pick winner in advance
    const winnerIndex = Math.floor(Math.random() * candidatePool.length);
    const winner = candidatePool[winnerIndex];

    setIsRolling(true);
    setSelectedStudent(null);

    const totalDurationMs = config.rollDuration * 1000;
    const startTime = performance.now();
    let tickCount = 0;

    const animateRoll = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / totalDurationMs, 1);

      // Randomly display names during roll
      const randomIdx = Math.floor(Math.random() * students.length);
      const tempStudent = students[randomIdx];
      setCurrentDisplayName(tempStudent.name);
      setCurrentDisplaySeat(tempStudent.seatNumber);

      // Play tick sound with pitch curve
      tickCount++;
      const pitch = 0.8 + progress * 0.5;
      soundManager.playTick(pitch);

      if (progress < 1) {
        // Easing: quadratic ease-out deceleration
        // Interval increases as progress increases (from ~40ms up to ~280ms)
        const delay = 40 + Math.pow(progress, 2.5) * 240;
        rollTimerRef.current = window.setTimeout(animateRoll, delay);
      } else {
        // Finished! Reveal winner
        setCurrentDisplayName(winner.name);
        setCurrentDisplaySeat(winner.seatNumber);
        setSelectedStudent(winner);
        setIsRolling(false);

        // Play victory fanfare & fire confetti
        soundManager.playFanfare();
        triggerConfetti();

        // Record history
        const record: DrawRecord = {
          id: `draw-${Date.now()}-${Math.random()}`,
          student: winner,
          timestamp: Date.now(),
        };
        setDrawHistory((prev) => [record, ...prev]);
      }
    };

    animateRoll();
  };

  // Keyboard shortcut: Spacebar to roll
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isRolling && students.length > 0) {
        // Avoid scrolling if target isn't an input/textarea
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          e.preventDefault();
          handleStartDraw();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRolling, students, remainingStudents, config]);

  // Reset draw history
  const handleResetHistory = () => {
    if (drawHistory.length === 0) return;
    if (window.confirm('確定要重設抽籤記錄，讓所有學生重新回到抽籤名單嗎？')) {
      setDrawHistory([]);
      setSelectedStudent(null);
      setCurrentDisplayName('？');
      setCurrentDisplaySeat(undefined);
      soundManager.playClick();
    }
  };

  // Remove single record from history (restoring student back to pool)
  const handleRemoveHistoryItem = (id: string) => {
    setDrawHistory((prev) => prev.filter((item) => item.id !== id));
    soundManager.playClick();
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const isPoolExhausted = !config.allowRepeat && remainingStudents.length === 0 && students.length > 0;

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-5xl mx-auto space-y-6 ${
        isFullscreen ? 'bg-slate-900 p-8 min-h-screen text-white flex flex-col justify-center' : ''
      }`}
    >
      {/* Top Settings Bar */}
      <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
        isFullscreen 
          ? 'bg-slate-800/80 border-slate-700 text-slate-100' 
          : 'bg-white border-slate-200/80 shadow-xs text-slate-800'
      }`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              抽籤模式設定：
            </span>

            {/* Repeat Toggle */}
            <div className={`inline-flex p-1 rounded-xl border ${
              isFullscreen ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-200'
            }`}>
              <button
                id="picker-no-repeat-btn"
                onClick={() => setConfig((prev) => ({ ...prev, allowRepeat: false }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  !config.allowRepeat
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : isFullscreen ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                不重複抽取 (抽完為止)
              </button>
              <button
                id="picker-allow-repeat-btn"
                onClick={() => setConfig((prev) => ({ ...prev, allowRepeat: true }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  config.allowRepeat
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : isFullscreen ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                允許重複抽取
              </button>
            </div>
          </div>

          {/* Additional Options */}
          <div className="flex items-center gap-2.5">
            {/* Speed selection */}
            <div className="flex items-center gap-1 text-xs">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <select
                id="picker-duration-select"
                value={config.rollDuration}
                onChange={(e) => setConfig((prev) => ({ ...prev, rollDuration: Number(e.target.value) }))}
                className={`px-2 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                  isFullscreen 
                    ? 'bg-slate-800 border-slate-700 text-white' 
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <option value={1.5}>快速 (1.5秒)</option>
                <option value={3}>標準 (3秒)</option>
                <option value={5}>懸疑緊張 (5秒)</option>
              </select>
            </div>

            {/* Sound Toggle */}
            <button
              id="picker-sound-toggle-btn"
              onClick={() => setConfig((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
              title={config.soundEnabled ? '點擊關閉音效' : '點擊開啟音效'}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                config.soundEnabled
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
                  : 'bg-slate-100 border-slate-200 text-slate-400'
              }`}
            >
              {config.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Fullscreen Button */}
            <button
              id="picker-fullscreen-btn"
              onClick={toggleFullscreen}
              title={isFullscreen ? '結束投影全螢幕' : '切換為課堂投影全螢幕'}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isFullscreen 
                  ? 'bg-slate-700 border-slate-600 text-white' 
                  : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Status Indicator */}
        {!config.allowRepeat && students.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                可抽候選：{remainingStudents.length} / {students.length} 人
              </span>
              <span className="text-slate-400">|</span>
              <span className="text-slate-500 dark:text-slate-400">
                已抽出：{drawHistory.length} 人
              </span>
            </div>

            {drawHistory.length > 0 && (
              <button
                id="reset-draw-pool-btn"
                onClick={handleResetHistory}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                重新洗牌重設名單
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Large Stage Card */}
      <div className={`relative overflow-hidden rounded-3xl border text-center transition-all ${
        isFullscreen
          ? 'bg-gradient-to-b from-slate-800 to-slate-900 border-slate-700 py-16 px-6'
          : 'bg-white border-slate-200/90 shadow-sm py-14 px-6'
      }`}>
        {/* Decorative corner ambient glow */}
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* If no students in roster */}
        {students.length === 0 ? (
          <div className="py-12 space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white">尚未建立學生名單</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              請先前往「學生名單」上傳 CSV、貼上姓名或載入範例名單，即可進行隨機抽籤。
            </p>
            <button
              id="picker-go-to-roster-btn"
              onClick={onOpenRoster}
              className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs cursor-pointer"
            >
              前往設定學生名單
            </button>
          </div>
        ) : isPoolExhausted ? (
          /* Pool Exhausted Message */
          <div className="py-12 space-y-5 max-w-md mx-auto">
            <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-slate-800 dark:text-white">
              🎉 所有學生都已抽過一輪！
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              班上共 {students.length} 位同學皆已完成抽取。您可以點擊下方按鈕重設名單，重新開始新一輪點名。
            </p>
            <button
              id="reset-exhausted-pool-btn"
              onClick={handleResetHistory}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-base shadow-sm cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              重新開始新一輪抽籤
            </button>
          </div>
        ) : (
          /* Active Draw Stage */
          <div className="space-y-8 relative z-10 max-w-xl mx-auto">
            {/* Tag / Status label */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              {isRolling
                ? '🎲 正在隨機翻轉候選名單...'
                : selectedStudent
                ? '✨ 抽中幸運同學'
                : '準備就緒，點擊下方按鈕或按空白鍵開始'}
            </div>

            {/* Huge Name Display Card with 3D feel */}
            <div className={`relative mx-auto w-full max-w-md p-8 rounded-3xl border transition-all duration-200 ${
              isRolling
                ? 'bg-indigo-50/80 dark:bg-indigo-900/30 border-indigo-300 dark:border-indigo-600 shadow-md scale-102'
                : selectedStudent
                ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-300 dark:border-amber-600 shadow-lg scale-105'
                : 'bg-slate-50/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
            }`}>
              {/* Seat number pill */}
              <div className="h-8 mb-2 flex items-center justify-center">
                {currentDisplaySeat ? (
                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    座號 {currentDisplaySeat}
                  </span>
                ) : (
                  <span className="text-xs text-transparent">座號</span>
                )}
              </div>

              {/* Student Name */}
              <div
                id="drawn-student-display"
                className={`font-black tracking-wide text-5xl sm:text-6xl md:text-7xl transition-all select-none ${
                  isRolling
                    ? 'text-indigo-600 dark:text-indigo-400 blur-[0.5px]'
                    : selectedStudent
                    ? 'text-amber-600 dark:text-amber-400 drop-shadow-xs'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
              >
                {currentDisplayName}
              </div>

              {/* Congratulation subtitle */}
              <div className="h-6 mt-3 flex items-center justify-center">
                {selectedStudent && !isRolling && (
                  <span className="text-sm font-bold text-amber-600 dark:text-amber-300 animate-bounce">
                    🎉 請回答或領取任務！
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                id="start-draw-btn"
                onClick={handleStartDraw}
                disabled={isRolling}
                className={`w-full sm:w-auto min-w-[220px] px-8 py-4 rounded-2xl text-lg font-bold shadow-md cursor-pointer transition-all active:scale-98 ${
                  isRolling
                    ? 'bg-slate-400 text-white cursor-not-allowed opacity-80'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-500/25 hover:shadow-lg'
                }`}
              >
                {isRolling ? '🎲 抽籤中...' : selectedStudent ? '🎲 再次抽籤' : '🎲 開始抽籤'}
              </button>
            </div>

            <p className="text-xs text-slate-400 dark:text-slate-500">
              💡 小提示：也可以在鍵盤上直接按下「空白鍵 Space」進行快速抽籤
            </p>
          </div>
        )}
      </div>

      {/* History and Remaining Pool section */}
      {students.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Remaining Pool / Unpicked */}
          {!config.allowRepeat && (
            <div className={`md:col-span-2 p-5 rounded-2xl border ${
              isFullscreen 
                ? 'bg-slate-800/60 border-slate-700' 
                : 'bg-white border-slate-200/80 shadow-xs'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-500" />
                  待抽取池名單 ({remainingStudents.length} 人)
                </h4>
                <span className="text-xs text-slate-400">
                  抽取後自動移至已抽出記錄
                </span>
              </div>

              {remainingStudents.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  全數已抽出完畢
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {remainingStudents.map((stu) => (
                    <span
                      key={stu.id}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                        isFullscreen
                          ? 'bg-slate-700/60 text-slate-200 border-slate-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200/70'
                      }`}
                    >
                      {stu.seatNumber && (
                        <span className="font-mono text-[10px] text-slate-400">
                          #{stu.seatNumber}
                        </span>
                      )}
                      {stu.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* History of Drawn Students */}
          <div className={`${!config.allowRepeat ? 'md:col-span-1' : 'md:col-span-3'} p-5 rounded-2xl border ${
            isFullscreen 
              ? 'bg-slate-800/60 border-slate-700' 
              : 'bg-white border-slate-200/80 shadow-xs'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                <History className="w-4 h-4 text-indigo-500" />
                已抽出歷史記錄 ({drawHistory.length})
              </h4>
              {drawHistory.length > 0 && (
                <button
                  id="clear-history-records-btn"
                  onClick={handleResetHistory}
                  className="text-xs text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  清空
                </button>
              )}
            </div>

            {drawHistory.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 space-y-1">
                <HelpCircle className="w-5 h-5 mx-auto text-slate-300 dark:text-slate-600" />
                <p>尚未有抽籤記錄</p>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {drawHistory.map((item, idx) => (
                  <div
                    key={item.id}
                    id={`history-item-${item.id}`}
                    className={`flex items-center justify-between p-2 rounded-xl text-xs border ${
                      idx === 0
                        ? 'bg-amber-50/70 border-amber-200 text-amber-900 font-semibold'
                        : isFullscreen
                        ? 'bg-slate-700/40 border-slate-700 text-slate-300'
                        : 'bg-slate-50 border-slate-100 text-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center font-mono text-[10px] text-slate-500 flex-shrink-0">
                        {drawHistory.length - idx}
                      </span>
                      {item.student.seatNumber && (
                        <span className="font-mono text-slate-400">
                          #{item.student.seatNumber}
                        </span>
                      )}
                      <span className="truncate">{item.student.name}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                      {!config.allowRepeat && (
                        <button
                          id={`restore-student-${item.id}`}
                          onClick={() => handleRemoveHistoryItem(item.id)}
                          title="放回可抽候選池"
                          className="p-1 hover:text-rose-500 text-slate-300 cursor-pointer rounded-sm"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
