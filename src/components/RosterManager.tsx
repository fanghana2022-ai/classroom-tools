import React, { useState, useRef } from 'react';
import { 
  Users, 
  Upload, 
  FileText, 
  Download, 
  Trash2, 
  UserPlus, 
  Check, 
  AlertCircle, 
  Sparkles,
  Search,
  BookOpen
} from 'lucide-react';
import { Student } from '../types';
import { parseStudentsInput, exportStudentsToCSV } from '../utils/csvParser';
import { SAMPLE_PRESETS } from '../utils/sampleData';
import { soundManager } from '../utils/audio';

interface RosterManagerProps {
  students: Student[];
  onUpdateStudents: (students: Student[]) => void;
  onOpenPicker?: () => void;
}

export const RosterManager: React.FC<RosterManagerProps> = ({
  students,
  onUpdateStudents,
  onOpenPicker,
}) => {
  const [activeTab, setActiveTab] = useState<'view' | 'upload' | 'paste'>('view');
  const [pasteText, setPasteText] = useState('');
  const [newName, setNewName] = useState('');
  const [newSeat, setNewSeat] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleFileUpload = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const result = parseStudentsInput(content);
      if (result.error || result.students.length === 0) {
        showFeedback('error', result.error || '無法解析該檔案中的學生名單');
      } else {
        onUpdateStudents(result.students);
        soundManager.playFanfare();
        showFeedback('success', `成功匯入 ${result.students.length} 位學生！`);
        setActiveTab('view');
      }
    };
    reader.onerror = () => {
      showFeedback('error', '讀取檔案失敗，請檢查檔案格式');
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handlePasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteText.trim()) {
      showFeedback('error', '請先在文字框中輸入或貼上學生姓名');
      return;
    }
    const result = parseStudentsInput(pasteText);
    if (result.error || result.students.length === 0) {
      showFeedback('error', result.error || '無法解析輸入的姓名，請檢查格式');
    } else {
      onUpdateStudents(result.students);
      soundManager.playClick();
      showFeedback('success', `成功建立 ${result.students.length} 位學生名單！`);
      setPasteText('');
      setActiveTab('view');
    }
  };

  const handleAddSingleStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const newStudent: Student = {
      id: `stu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: newName.trim(),
      seatNumber: newSeat.trim() || undefined,
    };
    onUpdateStudents([...students, newStudent]);
    soundManager.playClick();
    setNewName('');
    setNewSeat('');
    showFeedback('success', `已新增學生「${newStudent.name}」`);
  };

  const handleRemoveStudent = (id: string) => {
    const updated = students.filter((s) => s.id !== id);
    onUpdateStudents(updated);
    soundManager.playClick();
  };

  const handleClearAll = () => {
    if (students.length === 0) return;
    if (window.confirm('確定要清空所有學生名單嗎？此操作無法復原。')) {
      onUpdateStudents([]);
      showFeedback('success', '已清空名單');
    }
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = SAMPLE_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      onUpdateStudents(preset.students);
      soundManager.playFanfare();
      showFeedback('success', `已載入「${preset.name}」共 ${preset.students.length} 位學生`);
      setActiveTab('view');
    }
  };

  const filteredStudents = students.filter((s) => {
    const matchName = s.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchSeat = s.seatNumber ? s.seatNumber.includes(searchQuery) : false;
    return matchName || matchSeat;
  });

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Feedback banner */}
      {feedback && (
        <div
          id="roster-feedback"
          className={`flex items-center gap-3 p-4 rounded-xl border text-sm font-medium transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                班級學生名單管理
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                  共 {students.length} 人
                </span>
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                支援 CSV 檔案上傳或直接貼上姓名，自動解析座號與姓名
              </p>
            </div>
          </div>

          {/* Quick preset loaders */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">快速試用：</span>
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                id={`preset-btn-${preset.id}`}
                onClick={() => handleLoadPreset(preset.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 border border-slate-200 transition-colors cursor-pointer"
                title={preset.description}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Selection */}
        <div className="mt-6 flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80 w-full sm:w-fit">
          <button
            id="tab-view-roster"
            onClick={() => setActiveTab('view')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'view'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            現有名單 ({students.length})
          </button>
          <button
            id="tab-upload-csv"
            onClick={() => setActiveTab('upload')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-4 h-4" />
            上傳 CSV 檔案
          </button>
          <button
            id="tab-paste-text"
            onClick={() => setActiveTab('paste')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
              activeTab === 'paste'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-4 h-4" />
            貼上文字名單
          </button>
        </div>
      </div>

      {/* Tab: View Roster */}
      {activeTab === 'view' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
          {/* Controls bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="search-student-input"
                type="text"
                placeholder="搜尋學生姓名或座號..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2">
              {students.length > 0 && (
                <>
                  <button
                    id="export-csv-btn"
                    onClick={() => exportStudentsToCSV(students)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    匯出 CSV
                  </button>
                  <button
                    id="clear-all-students-btn"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    清空名單
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Quick add single student */}
          <form
            onSubmit={handleAddSingleStudent}
            className="flex flex-wrap items-center gap-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200/70"
          >
            <span className="text-xs font-semibold text-slate-500">快速單筆新增：</span>
            <input
              id="new-student-seat"
              type="text"
              placeholder="座號 (選填)"
              value={newSeat}
              onChange={(e) => setNewSeat(e.target.value)}
              className="w-24 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500"
            />
            <input
              id="new-student-name"
              type="text"
              placeholder="學生姓名 (必填)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1 min-w-[140px] px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500"
            />
            <button
              id="add-student-submit-btn"
              type="submit"
              disabled={!newName.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              新增
            </button>
          </form>

          {/* Student Grid / List */}
          {students.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <Users className="w-8 h-8" />
              </div>
              <div>
                <p className="text-base font-bold text-slate-700">目前名單中尚無任何學生</p>
                <p className="text-sm text-slate-500 mt-1">
                  您可以上傳班級 CSV 檔案、直接貼上名單，或點選右上方的「快速試用」示範名單
                </p>
              </div>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  id="empty-state-upload-btn"
                  onClick={() => setActiveTab('upload')}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer shadow-xs"
                >
                  上傳 CSV 名單
                </button>
                <button
                  id="empty-state-preset-btn"
                  onClick={() => handleLoadPreset('class-standard')}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  載入範例 (28人)
                </button>
              </div>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              找不到符合「{searchQuery}」的學生
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
              {filteredStudents.map((student, idx) => (
                <div
                  key={student.id}
                  id={`student-card-${student.id}`}
                  className="group relative flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white hover:border-indigo-200 hover:bg-indigo-50/30 transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-indigo-100 text-slate-600 group-hover:text-indigo-700 text-xs font-mono font-bold flex items-center justify-center flex-shrink-0">
                      {student.seatNumber || (idx + 1).toString().padStart(2, '0')}
                    </span>
                    <span className="font-semibold text-slate-800 text-sm truncate">
                      {student.name}
                    </span>
                  </div>
                  <button
                    id={`remove-student-${student.id}`}
                    onClick={() => handleRemoveStudent(student.id)}
                    title="移除此學生"
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 transition-opacity rounded-md hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Action to proceed to random picker or grouper */}
          {students.length > 0 && onOpenPicker && (
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                名單已就緒，可以立即前往功能進行隨機抽籤或自動分組！
              </span>
              <button
                id="ready-start-picker-btn"
                onClick={onOpenPicker}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 shadow-xs cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                立即開始隨機抽籤
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab: Upload CSV */}
      {activeTab === 'upload' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
          <div
            id="csv-drop-zone"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50'
                : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
            />
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
              <Upload className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-slate-800">
              點擊此處選擇檔案，或將 CSV 檔案拖曳至此
            </h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              支援 UTF-8 編碼之 .csv 或 .txt 檔案，第一欄為座號、第二欄為姓名（或直接單欄學生姓名皆可）。
            </p>
            <div className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100">
              支援常見 Excel 匯出格式
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/60 text-xs text-slate-600 space-y-2">
            <p className="font-semibold text-slate-800">CSV 格式建議範例：</p>
            <pre className="bg-white p-2.5 rounded-lg border border-slate-200 font-mono text-slate-700 overflow-x-auto">
{`座號,姓名
1,王小明
2,陳美玲
3,林志豪`}
            </pre>
            <p className="text-slate-500">
              ※ 如果您的 CSV 沒有標題列，系統會自動辨識第一欄是否為數字座號。
            </p>
          </div>
        </div>
      )}

      {/* Tab: Paste Text */}
      {activeTab === 'paste' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">直接貼上學生名單</h3>
            <p className="text-xs text-slate-500 mt-1">
              每行輸入一位學生姓名，或使用逗號（,）/ 空格隔開。亦支援「01.王小明」等格式。
            </p>
          </div>

          <form onSubmit={handlePasteSubmit} className="space-y-4">
            <textarea
              id="paste-students-textarea"
              rows={8}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`王小明\n陳美玲\n林志豪\n張宇軒\n黃詩涵\n...`}
              className="w-full p-4 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">
                預估偵測：{pasteText.trim() ? pasteText.trim().split(/[\n,，\s]+/).filter(Boolean).length : 0} 人
              </span>
              <button
                id="submit-paste-btn"
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs cursor-pointer"
              >
                匯入名單
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
