import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Shuffle, 
  Copy, 
  Check, 
  Download, 
  Crown, 
  Sparkles, 
  ArrowRightLeft,
  AlertCircle,
  Sliders,
  Settings2
} from 'lucide-react';
import { Student, StudentGroup, GroupingConfig, GroupingMode, RemainderStrategy } from '../types';
import { soundManager } from '../utils/audio';

interface AutoGrouperProps {
  students: Student[];
  onOpenRoster: () => void;
}

const GROUP_PALETTES = [
  { name: 'Indigo', bg: 'bg-indigo-50/70', border: 'border-indigo-200', text: 'text-indigo-800', badge: 'bg-indigo-100 text-indigo-700', chip: 'bg-white border-indigo-100 text-indigo-950' },
  { name: 'Teal', bg: 'bg-teal-50/70', border: 'border-teal-200', text: 'text-teal-800', badge: 'bg-teal-100 text-teal-700', chip: 'bg-white border-teal-100 text-teal-950' },
  { name: 'Amber', bg: 'bg-amber-50/70', border: 'border-amber-200', text: 'text-amber-800', badge: 'bg-amber-100 text-amber-700', chip: 'bg-white border-amber-100 text-amber-950' },
  { name: 'Rose', bg: 'bg-rose-50/70', border: 'border-rose-200', text: 'text-rose-800', badge: 'bg-rose-100 text-rose-700', chip: 'bg-white border-rose-100 text-rose-950' },
  { name: 'Emerald', bg: 'bg-emerald-50/70', border: 'border-emerald-200', text: 'text-emerald-800', badge: 'bg-emerald-100 text-emerald-700', chip: 'bg-white border-emerald-100 text-emerald-950' },
  { name: 'Violet', bg: 'bg-purple-50/70', border: 'border-purple-200', text: 'text-purple-800', badge: 'bg-purple-100 text-purple-700', chip: 'bg-white border-purple-100 text-purple-950' },
  { name: 'Sky', bg: 'bg-sky-50/70', border: 'border-sky-200', text: 'text-sky-800', badge: 'bg-sky-100 text-sky-700', chip: 'bg-white border-sky-100 text-sky-950' },
  { name: 'Orange', bg: 'bg-orange-50/70', border: 'border-orange-200', text: 'text-orange-800', badge: 'bg-orange-100 text-orange-700', chip: 'bg-white border-orange-100 text-orange-950' },
  { name: 'Fuchsia', bg: 'bg-fuchsia-50/70', border: 'border-fuchsia-200', text: 'text-fuchsia-800', badge: 'bg-fuchsia-100 text-fuchsia-700', chip: 'bg-white border-fuchsia-100 text-fuchsia-950' },
  { name: 'Lime', bg: 'bg-lime-50/70', border: 'border-lime-200', text: 'text-lime-800', badge: 'bg-lime-100 text-lime-700', chip: 'bg-white border-lime-100 text-lime-950' },
];

export const AutoGrouper: React.FC<AutoGrouperProps> = ({
  students,
  onOpenRoster,
}) => {
  const [config, setConfig] = useState<GroupingConfig>({
    mode: 'byStudentCount',
    targetCount: 4, // 4 students per group by default
    remainderStrategy: 'distribute',
    assignLeader: false,
  });

  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [isShuffling, setIsShuffling] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [selectedStudentForSwap, setSelectedStudentForSwap] = useState<{ groupId: string; studentId: string } | null>(null);

  // Helper to shuffle students (Fisher-Yates)
  const shuffleStudents = (arr: Student[]): Student[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Perform grouping calculation
  const executeGrouping = (customConfig?: GroupingConfig) => {
    const activeConfig = customConfig || config;
    if (students.length === 0) {
      setGroups([]);
      return;
    }

    setIsShuffling(true);
    soundManager.playShuffle();

    const shuffled = shuffleStudents(students);
    const resultGroups: StudentGroup[] = [];

    let numGroups = 1;
    if (activeConfig.mode === 'byStudentCount') {
      const perGroup = Math.max(1, activeConfig.targetCount);
      if (activeConfig.remainderStrategy === 'distribute') {
        numGroups = Math.max(1, Math.floor(students.length / perGroup));
      } else {
        numGroups = Math.max(1, Math.ceil(students.length / perGroup));
      }
    } else {
      numGroups = Math.max(1, Math.min(students.length, activeConfig.targetCount));
    }

    // Initialize groups
    for (let i = 0; i < numGroups; i++) {
      resultGroups.push({
        id: `group-${i + 1}`,
        name: `第 ${i + 1} 組`,
        colorTheme: GROUP_PALETTES[i % GROUP_PALETTES.length].name,
        members: [],
      });
    }

    // Distribute students
    if (activeConfig.mode === 'byStudentCount' && activeConfig.remainderStrategy === 'newGroup') {
      const perGroup = Math.max(1, activeConfig.targetCount);
      let gIdx = 0;
      shuffled.forEach((stu, idx) => {
        gIdx = Math.floor(idx / perGroup);
        if (gIdx >= resultGroups.length) {
          resultGroups.push({
            id: `group-${resultGroups.length + 1}`,
            name: `第 ${resultGroups.length + 1} 組`,
            colorTheme: GROUP_PALETTES[resultGroups.length % GROUP_PALETTES.length].name,
            members: [],
          });
        }
        resultGroups[gIdx].members.push(stu);
      });
    } else {
      // Round-robin distribution ensures even group sizes
      shuffled.forEach((stu, idx) => {
        const groupIndex = idx % numGroups;
        resultGroups[groupIndex].members.push(stu);
      });
    }

    // Assign leaders if enabled
    if (activeConfig.assignLeader) {
      resultGroups.forEach((g) => {
        if (g.members.length > 0) {
          const leaderIdx = Math.floor(Math.random() * g.members.length);
          g.leaderId = g.members[leaderIdx].id;
        }
      });
    }

    setTimeout(() => {
      setGroups(resultGroups);
      setIsShuffling(false);
      setSelectedStudentForSwap(null);
    }, 280);
  };

  // Run initial grouping when student list changes if groups are empty
  useEffect(() => {
    if (students.length > 0 && groups.length === 0) {
      executeGrouping();
    }
  }, [students.length]);

  // Handle student swap between groups
  const handleSelectStudent = (groupId: string, studentId: string) => {
    if (!selectedStudentForSwap) {
      setSelectedStudentForSwap({ groupId, studentId });
      soundManager.playClick();
      return;
    }

    // If clicking same student, cancel selection
    if (selectedStudentForSwap.groupId === groupId && selectedStudentForSwap.studentId === studentId) {
      setSelectedStudentForSwap(null);
      soundManager.playClick();
      return;
    }

    // Swap two students
    const newGroups = groups.map((group) => {
      const members = [...group.members];
      return { ...group, members };
    });

    const g1 = newGroups.find((g) => g.id === selectedStudentForSwap.groupId);
    const g2 = newGroups.find((g) => g.id === groupId);

    if (g1 && g2) {
      const idx1 = g1.members.findIndex((s) => s.id === selectedStudentForSwap.studentId);
      const idx2 = g2.members.findIndex((s) => s.id === studentId);

      if (idx1 !== -1 && idx2 !== -1) {
        const temp = g1.members[idx1];
        g1.members[idx1] = g2.members[idx2];
        g2.members[idx2] = temp;
        setGroups(newGroups);
        soundManager.playClick();
      }
    }
    setSelectedStudentForSwap(null);
  };

  // Toggle or reassign leader for a group
  const handleRandomizeGroupLeader = (groupId: string) => {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id === groupId && g.members.length > 0) {
          const nextIdx = Math.floor(Math.random() * g.members.length);
          soundManager.playClick();
          return { ...g, leaderId: g.members[nextIdx].id };
        }
        return g;
      })
    );
  };

  // Copy full grouping to clipboard formatted nicely
  const handleCopyGroups = () => {
    if (groups.length === 0) return;
    let text = `【分組結果】總人數：${students.length}人\n\n`;
    groups.forEach((g) => {
      text += `■ ${g.name} (${g.members.length}人):\n`;
      const membersText = g.members
        .map((m) => {
          const leaderBadge = g.leaderId === m.id ? ' [組長⭐]' : '';
          const seat = m.seatNumber ? `#${m.seatNumber} ` : '';
          return `${seat}${m.name}${leaderBadge}`;
        })
        .join('、');
      text += `   ${membersText}\n\n`;
    });

    navigator.clipboard.writeText(text).then(() => {
      setCopyFeedback(true);
      soundManager.playClick();
      setTimeout(() => setCopyFeedback(false), 2500);
    });
  };

  // Download grouping as text file
  const handleDownloadGroupsText = () => {
    if (groups.length === 0) return;
    let text = `班級分組結果\n產生時間：${new Date().toLocaleString()}\n總學生數：${students.length}人\n\n`;
    groups.forEach((g) => {
      text += `==============================\n${g.name} (共 ${g.members.length} 人)\n==============================\n`;
      g.members.forEach((m, idx) => {
        const leader = g.leaderId === m.id ? ' (組長)' : '';
        const seat = m.seatNumber ? `[座號 ${m.seatNumber}] ` : '';
        text += `${idx + 1}. ${seat}${m.name}${leader}\n`;
      });
      text += '\n';
    });

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `分組結果_${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getPalette = (themeName: string) => {
    return GROUP_PALETTES.find((p) => p.name === themeName) || GROUP_PALETTES[0];
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Configuration & Controls Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-600" />
              自動分組設定
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/60">
                目前名單：{students.length} 人
              </span>
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              自訂每組人數或固定組數，一鍵洗牌並以視覺化卡片呈現分組結果
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="shuffle-groups-btn"
              onClick={() => executeGrouping()}
              disabled={students.length === 0 || isShuffling}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm shadow-xs cursor-pointer transition-all ${
                isShuffling
                  ? 'bg-indigo-400 text-white cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-98'
              }`}
            >
              <Shuffle className={`w-4 h-4 ${isShuffling ? 'animate-spin' : ''}`} />
              {isShuffling ? '重新分組洗牌中...' : '🎲 立即隨機分組'}
            </button>
          </div>
        </div>

        {/* Grouping Settings Form */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-slate-100">
          {/* Mode Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-600" />
              分組方式
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
              <button
                id="mode-by-student-btn"
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, mode: 'byStudentCount' }))}
                className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  config.mode === 'byStudentCount'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                每組人數
              </button>
              <button
                id="mode-by-group-btn"
                type="button"
                onClick={() => setConfig((prev) => ({ ...prev, mode: 'byGroupCount' }))}
                className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                  config.mode === 'byGroupCount'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                固定組數
              </button>
            </div>
          </div>

          {/* Number Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>
                {config.mode === 'byStudentCount' ? '每組人數設定' : '分成幾組設定'}
              </span>
              <span className="text-indigo-600 font-mono font-bold text-sm">
                {config.targetCount} {config.mode === 'byStudentCount' ? '人' : '組'}
              </span>
            </label>
            <div className="flex items-center gap-3">
              <input
                id="grouping-count-slider"
                type="range"
                min={config.mode === 'byStudentCount' ? 2 : 2}
                max={config.mode === 'byStudentCount' ? Math.max(6, Math.floor(students.length / 2) || 8) : Math.max(8, students.length || 10)}
                value={config.targetCount}
                onChange={(e) => setConfig((prev) => ({ ...prev, targetCount: Number(e.target.value) }))}
                className="flex-1 accent-indigo-600 cursor-pointer"
              />
              <input
                id="grouping-count-input"
                type="number"
                min={2}
                max={students.length || 50}
                value={config.targetCount}
                onChange={(e) => setConfig((prev) => ({ ...prev, targetCount: Math.max(2, Number(e.target.value)) }))}
                className="w-16 px-2.5 py-1 text-center text-sm font-bold bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Remainder & Leader Toggles */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Settings2 className="w-3.5 h-3.5 text-indigo-600" />
              進階輔助選項
            </label>
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  id="assign-leader-checkbox"
                  type="checkbox"
                  checked={config.assignLeader}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setConfig((prev) => ({ ...prev, assignLeader: checked }));
                    // apply leader directly to current groups
                    if (checked) {
                      setGroups((prev) =>
                        prev.map((g) => {
                          if (!g.leaderId && g.members.length > 0) {
                            const lIdx = Math.floor(Math.random() * g.members.length);
                            return { ...g, leaderId: g.members[lIdx].id };
                          }
                          return g;
                        })
                      );
                    } else {
                      setGroups((prev) => prev.map((g) => ({ ...g, leaderId: undefined })));
                    }
                  }}
                  className="rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-amber-500" />
                  為每組隨機指派一名組長
                </span>
              </label>

              {config.mode === 'byStudentCount' && (
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    id="remainder-strategy-checkbox"
                    type="checkbox"
                    checked={config.remainderStrategy === 'distribute'}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        remainderStrategy: e.target.checked ? 'distribute' : 'newGroup',
                      }))
                    }
                    className="rounded-sm border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span>餘數平均分配到各組 (避免少數人獨立一組)</span>
                </label>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* When no students */}
      {students.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-800">尚未建立學生名單</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            自動分組需要班級學生名單。請前往「學生名單」頁面上傳 CSV、貼上文字名單或載入示範名單。
          </p>
          <button
            id="grouper-go-to-roster-btn"
            onClick={onOpenRoster}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs cursor-pointer"
          >
            前往設定名單
          </button>
        </div>
      ) : (
        /* Visualized Group Grid Display */
        <div className="space-y-4">
          {/* Header Bar with Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-800">
                視覺化分組結果：共 {groups.length} 組
              </span>
              {selectedStudentForSwap && (
                <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-semibold animate-pulse">
                  <ArrowRightLeft className="w-3.5 h-3.5" />
                  請點選另一個學生以進行兩者交換
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                id="copy-groups-btn"
                onClick={handleCopyGroups}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs transition-colors cursor-pointer"
              >
                {copyFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">已複製到剪貼簿！</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    複製分組名單
                  </>
                )}
              </button>
              <button
                id="download-groups-btn"
                onClick={handleDownloadGroupsText}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                匯出分組文件
              </button>
            </div>
          </div>

          {/* Bento Grid of Visual Groups */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {groups.map((group) => {
              const palette = getPalette(group.colorTheme);
              return (
                <div
                  key={group.id}
                  id={`group-card-${group.id}`}
                  className={`rounded-2xl border ${palette.border} ${palette.bg} p-5 shadow-xs transition-all flex flex-col justify-between`}
                >
                  {/* Group Card Header */}
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/50">
                      <div className="flex items-center gap-2">
                        <span className={`text-base font-black ${palette.text}`}>
                          {group.name}
                        </span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${palette.badge}`}>
                          {group.members.length} 人
                        </span>
                      </div>

                      {/* Randomize leader for this group */}
                      {group.members.length > 0 && (
                        <button
                          id={`random-leader-${group.id}`}
                          onClick={() => handleRandomizeGroupLeader(group.id)}
                          title="隨機抽取/更換此組組長"
                          className="p-1 rounded-lg hover:bg-white/80 text-slate-500 hover:text-amber-600 transition-colors cursor-pointer"
                        >
                          <Crown className="w-4 h-4 text-amber-500" />
                        </button>
                      )}
                    </div>

                    {/* Member chips */}
                    <div className="pt-3.5 space-y-2">
                      {group.members.map((member) => {
                        const isLeader = group.leaderId === member.id;
                        const isSelected =
                          selectedStudentForSwap?.groupId === group.id &&
                          selectedStudentForSwap?.studentId === member.id;

                        return (
                          <div
                            key={member.id}
                            id={`group-member-${member.id}`}
                            onClick={() => handleSelectStudent(group.id, member.id)}
                            title="點擊此學生可與其他組成員手動交換"
                            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-amber-100 border-amber-400 ring-2 ring-amber-400/40'
                                : `${palette.chip} hover:border-slate-300 hover:shadow-xs`
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-md bg-slate-100 text-slate-600 text-[11px] font-mono font-bold flex items-center justify-center flex-shrink-0">
                                {member.seatNumber || '•'}
                              </span>
                              <span className="font-semibold text-sm text-slate-800 truncate">
                                {member.name}
                              </span>
                            </div>

                            {isLeader && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                                <Crown className="w-3 h-3 text-amber-600" />
                                組長
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card bottom tip */}
                  <div className="mt-4 pt-2 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>點選任兩位學生可手動對調</span>
                    <Sparkles className="w-3 h-3 text-slate-300" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
