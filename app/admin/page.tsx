"use client";

import { useEffect, useState } from 'react';
import { db } from '../../firebase'; 
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { Trash2, Copy, CheckCircle2, LogOut, ChevronRight, ChevronDown, FileText, Mail, X, Plus, MessageSquare } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AdminPage() {
  const router = useRouter();
  const [reservations, setReservations] = useState<any[]>([]);
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [emails, setEmails] = useState<any[]>([]);
  const [newEmail, setNewEmail] = useState("");
  const [date, setDate] = useState<Date>(new Date());
  const [time, setTime] = useState("10:00");
  const [showHistory, setShowHistory] = useState(false);

  const timeOptions = Array.from({ length: 14 }, (_, i) => `${i + 7}:00`);

  const fetchData = async () => {
    try {
      const resSnap = await getDocs(query(collection(db, "reservations"), orderBy("date", "asc")));
      setReservations(resSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      
      const slotSnap = await getDocs(collection(db, "available_slots"));
      setAvailableSlots(slotSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const emailSnap = await getDocs(collection(db, "admin_settings"));
      setEmails(emailSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchData(); }, []);

  const addSlot = async () => {
    const dateStr = date.toLocaleDateString('ja-JP');
    await addDoc(collection(db, "available_slots"), { date: dateStr, time: time });
    fetchData();
  };

  const deleteSlot = async (id: string) => {
    if(!confirm("この開放枠を取り消しますか？")) return;
    await deleteDoc(doc(db, "available_slots", id));
    fetchData();
  };

  const deleteReservation = async (id: string, name: string) => {
    if(!confirm(`${name} 様の予約データを完全に削除しますか？`)) return;
    await deleteDoc(doc(db, "reservations", id));
    fetchData();
  };

  const toggleContacted = async (id: string, currentStatus: boolean) => {
    await updateDoc(doc(db, "reservations", id), { contacted: !currentStatus });
    fetchData();
  };

  const addEmail = async () => {
    if(!newEmail.includes("@")) return alert("有効なアドレスを入力してください");
    await addDoc(collection(db, "admin_settings"), { email: newEmail });
    setNewEmail("");
    fetchData();
  };

  const deleteEmail = async (id: string) => {
    await deleteDoc(doc(db, "admin_settings", id));
    fetchData();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("コピーしました");
  };

  const today = new Date();
  today.setHours(0,0,0,0);
  const currentReservations = reservations.filter(r => new Date(r.date) >= today);
  const pastReservations = reservations.filter(r => new Date(r.date) < today);

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-12 bg-white min-h-screen text-stone-800">
      <header className="flex justify-between items-center border-b pb-6">
        <div>
          <h1 className="text-2xl font-light tracking-[0.2em]">SHÉLTR ADMIN</h1>
          <p className="text-stone-400 text-[10px] uppercase tracking-widest mt-1">Management System</p>
        </div>
      </header>

      <div className="grid lg:grid-cols-2 gap-12">
        {/* 左：予約枠登録 */}
        <section className="space-y-6">
          <h2 className="text-lg font-bold text-stone-700">予約可能枠を登録</h2>
          <div className="bg-stone-50 p-6 rounded-3xl border border-stone-100">
            <Calendar 
              onChange={(val) => setDate(val as Date)} 
              value={date} 
              locale="ja-JP" 
              className="admin-cal"
              tileClassName={({ date }) => {
                if (date.getDay() === 0) return 'sun-text';
                if (date.getDay() === 6) return 'sat-text';
                return 'normal-text';
              }}
            />
            <div className="flex gap-2 mt-6">
              <select className="flex-1 p-3 border border-stone-200 rounded-xl bg-white outline-none" value={time} onChange={e => setTime(e.target.value)}>
                {timeOptions.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <button onClick={addSlot} className="bg-stone-800 text-white px-6 py-3 rounded-xl font-bold hover:bg-stone-700 transition-all">枠を解放</button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {availableSlots.map(slot => (
              <div key={slot.id} className="bg-white border border-stone-200 pl-4 pr-2 py-1.5 rounded-full flex items-center gap-2 text-[11px] shadow-sm">
                <span>{slot.date} <span className="font-bold ml-1">{slot.time}</span></span>
                <button onClick={() => deleteSlot(slot.id)} className="p-1 hover:text-red-500"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </section>

        {/* 右：予約リスト */}
        <section className="space-y-6">
          <h2 className="text-lg font-bold text-stone-700">現在入っている予約</h2>
          <div className="space-y-4">
            {currentReservations.map(res => (
              <div key={res.id} className={`bg-white border p-5 rounded-2xl shadow-sm relative transition-all ${res.contacted ? 'opacity-60 border-stone-100' : 'border-stone-200 border-l-4 border-l-stone-800'}`}>
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="text-lg font-bold">{res.name} 様</h3>
                    <p className="text-[10px] text-stone-400 font-bold uppercase">{res.category}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => toggleContacted(res.id, res.contacted)} className={`px-3 py-1.5 rounded-full text-[10px] font-bold ${res.contacted ? 'bg-green-50 text-green-600' : 'bg-stone-100 text-stone-400'}`}>
                      <CheckCircle2 size={12} /> {res.contacted ? '連絡済' : '未連絡'}
                    </button>
                    <button onClick={() => deleteReservation(res.id, res.name)} className="p-1.5 text-stone-300 hover:text-red-500"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs mb-4">
                  <p>📅 {res.date} <span className="font-bold ml-1">{res.time}</span></p>
                  <p>📍 {res.location}</p>
                </div>
                {res.memo && (
                  <div className="mb-4 p-3 bg-stone-50 rounded-xl border-l-2 border-stone-200 text-xs">
                    <p className="text-[10px] font-bold text-stone-400 mb-1 flex items-center gap-1"><FileText size={10} /> Memo</p>
                    <p className="text-stone-600 whitespace-pre-wrap">{res.memo}</p>
                  </div>
                )}
                <div className="bg-stone-50 p-3 rounded-xl space-y-2 text-[11px]">
                  {[{label:'TEL', val:res.tel}, {label:'MAIL', val:res.email}, {label:'LINE', val:res.lineId}, {label:'INSTA', val:res.instaId}].filter(i=>i.val).map(i=>(
                    <div key={i.label} className="flex justify-between items-center">
                      <span className="text-stone-400 font-bold w-10">{i.label}</span>
                      <span className="flex-1 truncate mx-2 text-stone-600">{i.val}</span>
                      <button onClick={() => copyToClipboard(i.val)} className="p-1 hover:bg-white rounded border border-stone-200"><Copy size={12} className="text-stone-400"/></button>
                    </div>
                  ))}
                  <p className="pt-2 border-t mt-1 font-bold text-stone-800 flex items-center gap-1 text-[10px]"><MessageSquare size={12}/> 希望連絡：{res.contactMethod}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 通知設定 */}
      <section className="pt-10 border-t border-stone-100">
        <h2 className="text-lg font-bold text-stone-700 mb-4 flex items-center gap-2"><Mail size={20} /> 通知先メールアドレス設定</h2>
        <div className="bg-stone-50 p-6 rounded-3xl space-y-4">
          <div className="flex gap-2">
            <input type="email" placeholder="example@gmail.com" className="flex-1 p-3 border border-stone-200 rounded-xl outline-none text-sm" value={newEmail} onChange={e => setNewEmail(e.target.value)} />
            <button onClick={addEmail} className="bg-stone-800 text-white px-6 py-3 rounded-xl font-bold text-sm"><Plus size={16} /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            {emails.map(item => (
              <div key={item.id} className="bg-white border border-stone-200 px-4 py-2 rounded-full flex items-center gap-3 text-xs shadow-sm">
                <span>{item.email}</span>
                <button onClick={() => deleteEmail(item.id)} className="text-stone-300 hover:text-red-500"><X size={14} /></button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="pt-20 pb-10 text-center">
        <button onClick={() => router.push('/')} className="inline-flex items-center gap-2 px-8 py-3 rounded-full border border-stone-200 text-stone-400 text-xs hover:bg-stone-50 uppercase tracking-[0.2em]"><LogOut size={14} /> 管理終了</button>
      </footer>

      <style jsx global>{`
        .admin-cal { border: none !important; width: 100% !important; background: transparent !important; }
        .sat-text { color: #3b82f6 !important; font-weight: bold; }
        .sun-text { color: #ef4444 !important; font-weight: bold; }
        .normal-text { color: #1c1917 !important; font-weight: bold !important; }
        .react-calendar__tile--active { background: #1c1917 !important; border-radius: 8px; color: white !important; }
      `}</style>
    </div>
  );
}
