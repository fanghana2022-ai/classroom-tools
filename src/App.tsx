import { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Users, 
  BookOpen, 
  Volume2, 
  VolumeX, 
  GraduationCap
} from 'lucide-react';
import { Student } from './types';
import { SAMPLE_PRESETS } from './utils/sampleData';
import { soundManager } from './utils/audio';
import { RandomPicker } from './components/RandomPicker';
import { AutoGrouper } from './components/AutoGrouper';
import { RosterManager } from './components/RosterManager';

export default function App() {
  const [activeTab, setActiveTab] = useState<'picker' | 'grouper' | 'roster'>('picker');
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Initialize students from localStorage or load sample preset
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem('classroom_roster');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    // Default to the standard 28-student classroom sample
    return SAMPLE_PRESETS[0].students;
  });

  // Persist to localStorage whenever roster changes
  useEffect(() => {
    try {
      localStorage.setItem('classroom_roster', JSON.stringify(students));
    } catch {
      // Ignore
    }
  }, [students]);

  // Toggle master sound
  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    soundManager.setMuted(!next);
    if (next) soundManager.playClick();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo & Title */}
          <div 
            onClick={() => setActiveTab('picker')}
            className="flex items-center gap-2.5 cursor-pointer select-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight flex items-center gap-2">
                課堂抽籤與分組
                <span className="hidden sm:inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                  教師小幫手
                </span>
              </h1>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                隨機點名動畫音效 · 自動分組視覺化
              </p>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              id="nav-tab-picker"
              onClick={() => {
                setActiveTab('picker');
                soundManager.playClick();
              }}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'picker'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>隨機抽籤</span>
            </button>

            <button
              id="nav-tab-grouper"
              onClick={() => {
                setActiveTab('grouper');
                soundManager.playClick();
              }}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'grouper'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4 text-indigo-500" />
              <span>自動分組</span>
            </button>

            <button
              id="nav-tab-roster"
              onClick={() => {
                setActiveTab('roster');
                soundManager.playClick();
              }}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'roster'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4 text-teal-500" />
              <span>名單管理</span>
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 text-[10px] font-mono font-bold">
                {students.length}
              </span>
            </button>
          </nav>

          {/* Sound Mute Toggle */}
          <div className="flex items-center gap-2">
            <button
              id="master-sound-toggle-btn"
              onClick={handleToggleSound}
              title={soundEnabled ? '點擊靜音' : '點擊開啟音效'}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600 hover:bg-indigo-100'
                  : 'bg-slate-100 border-slate-200 text-slate-400 hover:bg-slate-200'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main App Content View */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'picker' && (
          <RandomPicker
            students={students}
            onOpenRoster={() => setActiveTab('roster')}
          />
        )}

        {activeTab === 'grouper' && (
          <AutoGrouper
            students={students}
            onOpenRoster={() => setActiveTab('roster')}
          />
        )}

        {activeTab === 'roster' && (
          <RosterManager
            students={students}
            onUpdateStudents={setStudents}
            onOpenPicker={() => setActiveTab('picker')}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white/60 py-4 text-center text-xs text-slate-400">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>專為教學現場設計 · 支援 CSV 上傳、動畫抽籤音效與智慧分組</span>
          <span className="font-mono text-[11px]">全端離線支援 · 教室投影最佳化</span>
        </div>
      </footer>
    </div>
  );
}
