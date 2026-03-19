"use client";
import { useState, useEffect } from "react";

type Log = {
  id: string;
  cycleId: string; // 2026-03 などの周期
  day: number;
  temp: string;
  testValue: string; // 排卵検査薬の数値
  tags: string[];
  memo: string;
  date: string;
};

export default function DayHikaku() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [day, setDay] = useState(1);
  const [temp, setTemp] = useState("");
  const [testValue, setTestValue] = useState("");
  const [memo, setMemo] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const tagsList = ["g", "朝寝小", "朝寝中", "朝寝大", "のび", "右小", "左小", "腹痛"];

  useEffect(() => {
    const saved = localStorage.getItem("day-hikaku-data");
    if (saved) setLogs(JSON.parse(saved));
  }, []);

  const toggleTag = (tag: string) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const saveLog = () => {
    const newLog: Log = {
      id: Date.now().toString(),
      cycleId: new Date().toISOString().slice(0, 7),
      day,
      temp,
      testValue,
      tags: selectedTags,
      memo,
      date: new Date().toLocaleDateString(),
    };
    const updated = [...logs, newLog];
    setLogs(updated);
    localStorage.setItem("day-hikaku-data", JSON.stringify(updated));
    setTemp("");
    setTestValue("");
    setMemo("");
    setSelectedTags([]);
    alert(`D${day} の記録を保存しました！`);
  };

  return (
    <main className="max-w-md mx-auto p-4 bg-slate-50 min-h-screen pb-20">
      <h1 className="text-2xl font-black mb-6 text-indigo-600">day-hikaku</h1>

      {/* 入力フォーム */}
      <div className="bg-white p-6 rounded-3xl shadow-xl mb-8 border border-indigo-50">
        <div className="flex gap-4 mb-4">
          <div className="flex-1">
            <label className="text-xs font-bold text-gray-400">周期日</label>
            <select value={day} onChange={(e) => setDay(Number(e.target.value))} className="w-full p-3 bg-gray-100 rounded-xl font-bold">
              {[...Array(40)].map((_, i) => <option key={i+1} value={i+1}>D{i+1}</option>)}
            </select>
          </div>
          <div className="flex-1">
            <label className="text-xs font-bold text-gray-400">基礎体温</label>
            <input type="number" step="0.01" value={temp} onChange={(e) => setTemp(e.target.value)} className="w-full p-3 bg-gray-100 rounded-xl font-bold" placeholder="36.65" />
          </div>
        </div>

        <label className="text-xs font-bold text-gray-400">排卵検査薬(数値)</label>
        <input type="number" step="0.01" value={testValue} onChange={(e) => setTestValue(e.target.value)} className="w-full p-3 bg-gray-100 rounded-xl mb-4 font-bold" placeholder="0.72" />

        <label className="text-xs font-bold text-gray-400">タグ</label>
        <div className="flex flex-wrap gap-2 mb-4">
          {tagsList.map(tag => (
            <button key={tag} onClick={() => toggleTag(tag)} className={`px-3 py-1 rounded-full text-sm font-bold transition ${selectedTags.includes(tag) ? 'bg-indigo-500 text-white' : 'bg-gray-100 text-gray-400'}`}>
              {tag}
            </button>
          ))}
        </div>

        <label className="text-xs font-bold text-gray-400">メモ</label>
        <textarea value={memo} onChange={(e) => setMemo(e.target.value)} className="w-full p-3 bg-gray-100 rounded-xl mb-6 h-20" placeholder="体調の変化など..." />

        <button onClick={saveLog} className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-indigo-200 active:scale-95 transition">
          記録を保存
        </button>
      </div>

      {/* 比較リスト */}
      <h2 className="font-black text-gray-800 mb-4">歴代の D{day} 比較</h2>
      <div className="space-y-3">
        {logs.filter(l => l.day === day).reverse().map(log => (
          <div key={log.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-2">
              <span className="text-[10px] font-bold text-gray-300">{log.cycleId} 周期</span>
              <span className="bg-indigo-50 text-indigo-600 px-2 py-1 rounded text-xs font-bold">{log.temp}℃</span>
            </div>
            {log.testValue && <p className="text-xs text-indigo-400 mb-2">検査薬: {log.testValue}</p>}
            <div className="flex flex-wrap gap-1 mb-2">
              {log.tags.map(t => <span key={t} className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded">#{t}</span>)}
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">{log.memo}</p>
          </div>
        ))}
      </div>
    </main>
  );
}