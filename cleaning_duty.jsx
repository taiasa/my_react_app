import React, { useState, useCallback, useRef, useMemo } from 'react';
import { Trash2, UserPlus, ClipboardList, RefreshCw, CheckCircle2, AlertCircle, Download, Settings2, Users, BarChart3, Edit3 } from 'lucide-react';

/**
 * 掃除当番自動生成アプリ (プロフェッショナル版)
 * - 長い名前の自動フォント調整
 * - 生成後の手動編集機能
 * - 公平性統計ダッシュボード
 */

const App = () => {
  // --- State Management ---
  const [place, setPlace] = useState('教室');
  const [memberInput, setMemberInput] = useState('佐藤\n鈴木\n高橋\n田中\n伊藤\n渡辺');
  const [roles, setRoles] = useState([
    { id: 1, name: '床掃き', count: 2, type: 'exclusive' },
    { id: 2, name: '机運び', count: 2, type: 'shared' },
    { id: 3, name: '黒板消し', count: 1, type: 'exclusive' },
    { id: 4, name: 'ゴミ捨て', count: 1, type: 'exclusive' },
  ]);
  const [schedule, setSchedule] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  
  const scheduleRef = useRef(null);

  // --- Statistics Calculation ---
  const stats = useMemo(() => {
    if (!schedule) return null;
    const members = memberInput.split('\n').map(s => s.trim()).filter(s => s !== '');
    const report = {};

    members.forEach(m => {
      report[m] = {};
      roles.forEach(r => report[m][r.name] = 0);
      report[m]['予備/机拭き'] = 0;

      Object.values(schedule).forEach(dayAssignments => {
        const assignment = dayAssignments.find(a => a.member === m);
        if (assignment) {
          report[m][assignment.role] = (report[m][assignment.role] || 0) + 1;
        }
      });
    });
    return report;
  }, [schedule, roles, memberInput]);

  // --- Helpers ---
  const addRole = () => {
    const newId = roles.length > 0 ? Math.max(...roles.map(r => r.id)) + 1 : 1;
    setRoles([...roles, { id: newId, name: '新しい役割', count: 1, type: 'exclusive' }]);
  };

  const removeRole = (id) => {
    setRoles(roles.filter(r => r.id !== id));
  };

  const updateRole = (id, field, value) => {
    setRoles(roles.map(r => r.id === id ? { ...r, [field]: value } : r));
  };

  // 文字数に応じてフォントサイズを決定する関数
  const getFontSizeClass = (text, type = 'member') => {
    const length = text?.length || 0;
    if (type === 'member') {
      if (length > 8) return 'text-[10px] leading-tight';
      if (length > 5) return 'text-[12px]';
      return 'text-sm';
    } else {
      if (length > 10) return 'text-[9px] leading-tight';
      if (length > 6) return 'text-[10px]';
      return 'text-[11px]';
    }
  };

  // セルの値を手動で書き換える関数
  const handleManualEdit = (day, member, newValue) => {
    setSchedule(prev => {
      const newDaySchedule = prev[day].map(item => 
        item.member === member ? { ...item, role: newValue } : item
      );
      return { ...prev, [day]: newDaySchedule };
    });
  };

  // --- Image Export Logic ---
  const exportAsImage = async () => {
    if (!scheduleRef.current) return;
    setIsExporting(true);
    
    try {
      if (!window.html2canvas) {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        document.head.appendChild(script);
        await new Promise((resolve) => (script.onload = resolve));
      }

      const canvas = await window.html2canvas(scheduleRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false,
        useCORS: true
      });

      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      link.download = `掃除分担表_${place}_${new Date().toLocaleDateString()}.png`;
      link.click();
    } catch (err) {
      console.error('画像出力に失敗しました', err);
    } finally {
      setIsExporting(false);
    }
  };

  // --- Core Algorithm ---
  const generateSchedule = useCallback(() => {
    const members = memberInput.split('\n').map(s => s.trim()).filter(s => s !== '');
    if (members.length === 0) return;

    const assignmentCounts = {};
    members.forEach(m => {
      assignmentCounts[m] = {};
      roles.forEach(r => { assignmentCounts[m][r.name] = 0; });
      assignmentCounts[m]['予備/机拭き'] = 0;
    });

    const days = ['月', '火', '水', '木', '金'];
    const newSchedule = {};

    days.forEach(day => {
      let dailyAssignments = [];
      let availableMembers = [...members];
      
      let roleSlots = [];
      roles.forEach(role => {
        for (let i = 0; i < role.count; i++) {
          roleSlots.push({ ...role });
        }
      });

      if (roleSlots.length < members.length) {
        const extra = members.length - roleSlots.length;
        for (let i = 0; i < extra; i++) {
          roleSlots.push({ name: '予備/机拭き', type: 'shared' });
        }
      }

      roleSlots.forEach(slot => {
        if (availableMembers.length === 0) return;

        availableMembers.sort((a, b) => {
          const countA = assignmentCounts[a][slot.name] || 0;
          const countB = assignmentCounts[b][slot.name] || 0;
          return countA - countB + (Math.random() - 0.5);
        });

        const selectedMember = availableMembers.shift();
        dailyAssignments.push({ member: selectedMember, role: slot.name });
        
        if (assignmentCounts[selectedMember][slot.name] !== undefined) {
          assignmentCounts[selectedMember][slot.name]++;
        }
      });

      newSchedule[day] = dailyAssignments;
    });

    setSchedule(newSchedule);
  }, [memberInput, roles]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="bg-indigo-600 p-2.5 rounded-xl shadow-lg shadow-indigo-100">
            <ClipboardList className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900">掃除当番メーカー</h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Automated Fairness System</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden sm:flex items-center gap-4 text-xs font-bold text-slate-500 bg-slate-50 px-4 py-2 rounded-full border border-slate-100">
            <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-indigo-500" /> {memberInput.split('\n').filter(s => s.trim()).length} 名</span>
            <div className="w-px h-3 bg-slate-200"></div>
            <span className="flex items-center gap-1.5"><Settings2 className="w-3.5 h-3.5 text-indigo-500" /> {roles.length} 役割</span>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Settings */}
        <aside className="w-full md:w-80 lg:w-[360px] bg-white border-r border-slate-200 overflow-y-auto p-8 space-y-10 scrollbar-thin shrink-0">
          <section>
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span> 基本設定
            </h2>
            <div className="space-y-6">
              <div className="group">
                <label className="block text-[11px] font-bold text-slate-500 mb-2 transition-colors group-focus-within:text-indigo-600">掃除場所</label>
                <input
                  type="text"
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 focus:bg-white outline-none transition-all text-sm font-semibold"
                  placeholder="例: 教室"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-2">メンバー名 (1行1人)</label>
                <textarea
                  value={memberInput}
                  onChange={(e) => setMemberInput(e.target.value)}
                  rows={6}
                  className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 focus:bg-white outline-none text-sm transition-all resize-none font-medium leading-relaxed"
                  placeholder="名前を入力..."
                />
              </div>
            </div>
          </section>

          <section>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span> 役割の詳細
              </h2>
              <button
                onClick={addRole}
                className="text-white bg-indigo-600 hover:bg-indigo-700 p-1.5 rounded-lg transition-all shadow-md active:scale-90"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-4">
              {roles.map((role) => (
                <div key={role.id} className="p-4 bg-white rounded-2xl border border-slate-200 relative group transition-all hover:shadow-lg hover:shadow-slate-100 hover:border-indigo-100">
                  <button
                    onClick={() => removeRole(role.id)}
                    className="absolute -top-2 -right-2 bg-white text-slate-300 hover:text-rose-500 transition-all opacity-0 group-hover:opacity-100 shadow-md border border-slate-100 p-1.5 rounded-full"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  
                  <input
                    type="text"
                    value={role.name}
                    onChange={(e) => updateRole(role.id, 'name', e.target.value)}
                    className="w-full bg-transparent border-b border-slate-100 focus:border-indigo-400 outline-none text-sm font-bold pb-1.5 mb-3 transition-colors"
                  />
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-slate-400 uppercase mb-1">人数</span>
                        <input
                          type="number"
                          min="1"
                          value={role.count}
                          onChange={(e) => updateRole(role.id, 'count', parseInt(e.target.value) || 1)}
                          className="w-12 bg-slate-50 border border-slate-200 rounded-lg p-1.5 text-xs text-center font-bold text-indigo-600 focus:bg-white"
                        />
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <span className="text-[9px] font-bold text-slate-400 uppercase mb-1 block">タイプ</span>
                      <button
                        onClick={() => updateRole(role.id, 'type', role.type === 'exclusive' ? 'shared' : 'exclusive')}
                        className={`text-[10px] font-black px-3 py-1.5 rounded-lg transition-all border ${
                          role.type === 'exclusive' 
                            ? 'bg-amber-50 text-amber-600 border-amber-100' 
                            : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                        }`}
                      >
                        {role.type === 'exclusive' ? '専業' : '兼業'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <button
            onClick={generateSchedule}
            className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black text-sm flex items-center justify-center gap-3 hover:bg-black transition-all shadow-xl active:scale-95 sticky bottom-0"
          >
            <RefreshCw className="w-4 h-4" />
            表を自動生成する
          </button>
        </aside>

        {/* Main Content (Result) */}
        <main className="flex-1 overflow-y-auto p-10 bg-[#F1F5F9]/50">
          {!schedule ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-[2.5rem] bg-white">
              <div className="bg-slate-50 p-8 rounded-full mb-6">
                <AlertCircle className="w-16 h-16 text-slate-200" />
              </div>
              <p className="font-bold text-lg text-slate-400 tracking-tight">左側のパネルから設定を行い、生成してください</p>
              <p className="text-sm mt-2 text-slate-300">公平性を計算した最適なスケジュールを作成します</p>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto space-y-10 animate-in fade-in duration-700">
              <div className="flex justify-between items-end">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tighter">生成された分担表</h3>
                  <p className="text-sm text-slate-400 font-bold mt-1">※セルをクリックすると内容を直接修正できます</p>
                </div>
                <button
                  onClick={exportAsImage}
                  disabled={isExporting}
                  className="flex items-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 active:scale-95 disabled:opacity-50"
                >
                  {isExporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  画像として保存
                </button>
              </div>

              {/* Printable Area Start */}
              <div 
                ref={scheduleRef}
                className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden"
              >
                {/* Visual Header */}
                <div className="bg-indigo-600 px-10 py-8 text-white">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-4xl font-black italic tracking-tighter leading-none">CLEANING DUTY</h4>
                      <div className="flex items-center gap-3 mt-4">
                        <div className="px-3 py-1 bg-white/20 rounded-lg text-[10px] font-black uppercase tracking-widest backdrop-blur-sm">TARGET</div>
                        <p className="text-2xl font-bold border-b-2 border-white/30 pb-1">{place || '未設定'}</p>
                      </div>
                    </div>
                    <div className="text-right border-l-2 border-white/20 pl-8 py-2">
                      <p className="text-[10px] font-black opacity-60 uppercase tracking-[0.3em]">Week Schedule</p>
                      <p className="text-lg font-bold mt-1">週間掃除分担表</p>
                    </div>
                  </div>
                </div>
                
                {/* Main Schedule Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse table-fixed">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        <th className="p-6 font-black text-slate-400 text-[10px] uppercase border-r border-slate-100 w-32 shrink-0">名前</th>
                        {Object.keys(schedule).map(day => (
                          <th key={day} className="p-6 font-black text-slate-900 text-center border-r border-slate-100 last:border-r-0">
                            <span className="block text-[10px] text-indigo-400 font-black tracking-[0.2em] uppercase mb-1">
                              {day === '月' ? 'MON' : day === '火' ? 'TUE' : day === '水' ? 'WED' : day === '木' ? 'THU' : 'FRI'}
                            </span>
                            <span className="text-base">{day}曜日</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {Object.keys(stats).map((member, idx) => (
                        <tr key={idx} className="hover:bg-indigo-50/10 transition-colors group">
                          <td className={`p-5 font-bold border-r border-slate-50 text-slate-700 bg-slate-50/20 truncate ${getFontSizeClass(member, 'member')}`}>
                            {member}
                          </td>
                          {Object.keys(schedule).map(day => {
                            const assignment = schedule[day].find(a => a.member === member);
                            const roleName = assignment?.role || '-';
                            const isExtra = roleName.includes('予備');
                            
                            return (
                              <td key={day} className="p-2 border-r border-slate-50 last:border-r-0 relative overflow-hidden">
                                <div className="group/cell relative h-full min-h-[50px] flex items-center justify-center">
                                  <input
                                    type="text"
                                    value={roleName}
                                    onChange={(e) => handleManualEdit(day, member, e.target.value)}
                                    className={`w-full h-full text-center font-bold px-1 rounded-lg transition-all cursor-pointer focus:bg-white focus:ring-2 focus:ring-indigo-400 outline-none z-10 ${
                                      isExtra ? 'bg-slate-50 text-slate-400' : 'bg-white text-indigo-700'
                                    } ${getFontSizeClass(roleName, 'role')}`}
                                  />
                                  <Edit3 className="absolute right-1 bottom-1 w-2.5 h-2.5 text-slate-200 opacity-0 group-hover/cell:opacity-100 transition-opacity pointer-events-none" />
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Statistics Summary Section */}
                <div className="bg-[#F8FAFC] border-t border-slate-100 p-10">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <div className="bg-white p-2 rounded-lg shadow-sm border border-slate-200">
                        <BarChart3 className="w-5 h-5 text-indigo-600" />
                      </div>
                      <h5 className="text-sm font-black text-slate-800 uppercase tracking-widest">公平性モニタリング / 週間統計</h5>
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 bg-white px-3 py-1.5 rounded-full border border-slate-100">
                      総稼働: 5日間
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Object.entries(stats).map(([member, rolesCount]) => (
                      <div key={member} className="bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm transition-all hover:shadow-md">
                        <div className="flex justify-between items-center mb-4">
                          <span className={`font-black text-slate-800 truncate pr-2 ${getFontSizeClass(member, 'member')}`}>{member}</span>
                          <span className="shrink-0 text-[10px] bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full font-black uppercase">Active</span>
                        </div>
                        <div className="space-y-2.5">
                          {Object.entries(rolesCount).map(([roleName, count]) => (
                            count > 0 && (
                              <div key={roleName} className="flex justify-between items-center group/stat">
                                <span className="text-[11px] font-bold text-slate-400 group-hover/stat:text-slate-600 transition-colors truncate pr-4">{roleName}</span>
                                <div className="flex items-center gap-2 shrink-0">
                                  <div className="flex gap-0.5">
                                    {[...Array(count)].map((_, i) => (
                                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-indigo-400"></div>
                                    ))}
                                  </div>
                                  <span className="text-xs font-black text-slate-900 w-6 text-right">{count}回</span>
                                </div>
                              </div>
                            )
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer of Card */}
                <div className="p-6 bg-white border-t border-slate-100 flex justify-between items-center px-10">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse"></div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">System Fairness: Optimized</span>
                    </div>
                  </div>
                  <span className="text-[9px] font-bold text-slate-300 uppercase italic">© 2025 Cleaning Duty Planner Pro</span>
                </div>
              </div>
              {/* Printable Area End */}
            </div>
          )}
        </main>
      </div>

      <style>{`
        .scrollbar-thin::-webkit-scrollbar {
          width: 6px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #E2E8F0;
          border-radius: 10px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #CBD5E1;
        }
        
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-in {
          animation: fade-in 0.6s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default App;