"use client";

import { useEffect, useState } from 'react';
import { db } from '../../firebase'; 
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { Trash2, Copy, CheckCircle2, LogOut, FileText, Mail, X, Plus, MessageSquare, Users, Baby, Scissors, Shirt, Globe, Calendar as CalendarIcon, MapPin, History, Info, Edit3, Save } from 'lucide-react';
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

  const updateReservationData = async (id: string, updatedData: any) => {
    await updateDoc(doc(db, "reservations", id), updatedData);
    fetchData();
    alert("予約情報を更新しました");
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
    navigator.clipboard.writeText(text || "");
    alert("コピーしました");
  };

  const todayStr = new Date().toLocaleDateString('ja-JP');
  const currentReservations = reservations.filter(r => r.date >= todayStr);
  const pastReservations = reservations.filter(r => r.date < todayStr).reverse();

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-12 bg-white min-h-screen text-stone-800">
      <header className="flex justify-between items-center border-b pb-6">
        <div>
          <h1 className="text-2xl font-light tracking-[0.2em]">SHÉLTR ADMIN</h1>
          <p className="text-stone-400 text-[10px] uppercase tracking-widest mt-1">Management System</p>
        </div>
      </header>

      <div className="grid lg:grid-cols-2 gap-12">
        <section className="space-y-6">
          <h2 className="text-lg font-bold text-stone-700">予約可能枠を登録</h2>
          <div className="bg-stone-50 p-6 rounded-3xl border border-stone-100">
            <Calendar 
              onChange={(val) => setDate(val as Date)} 
              value={date} 
              locale="ja-JP" 
              className="admin-cal" 
              formatDay={(locale, date) => date.getDate().toString()}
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

        <section className="space-y-6">
          <h2 className="text-lg font-bold text-stone-700">現在入っている予約</h2>
          <div className="space-y-4">
            {currentReservations.length > 0 ? currentReservations.map(res => (
              <ReservationCard key={res.id} res={res} toggleContacted={toggleContacted} deleteReservation={deleteReservation} copyToClipboard={copyToClipboard} updateReservationData={updateReservationData} />
            )) : <p className="text-sm text-stone-400">直近の予約はありません</p>}
          </div>

          {pastReservations.length > 0 && (
            <div className="pt-6">
              <button onClick={() => setShowHistory(!showHistory)} className="flex items-center gap-2 text-sm text-stone-500 hover:text-stone-800 transition-colors border-b border-stone-200 pb-1">
                <History size={16} /> {showHistory ? '履歴を閉じる' : '過去の予約履歴を確認する'}
              </button>
              {showHistory && (
                <div className="mt-4 space-y-4 animate-in fade-in slide-in-from-top-2">
                  {pastReservations.map(res => (
                    <ReservationCard key={res.id} res={res} toggleContacted={toggleContacted} deleteReservation={deleteReservation} copyToClipboard={copyToClipboard} updateReservationData={updateReservationData} isPast />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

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
        .react-calendar__tile--active { background: #1c1917 !important; border-radius: 8px; color: white !important; }
      `}</style>
    </div>
  );
}

function ReservationCard({ res, toggleContacted, deleteReservation, copyToClipboard, updateReservationData, isPast = false }: any) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedRes, setEditedRes] = useState({
    name: "", category: "", date: "", time: "", location: "",
    peopleCount: "", mainSubject: "", hairSet: "", dressing: "",
    adminMemo: "", tel: "", email: "", lineId: "", instaId: "",
    ...res 
  });

  const handleSave = () => {
    updateReservationData(res.id, editedRes);
    setIsEditing(false);
  };

  return (
    <div className={`bg-white border p-5 rounded-2xl shadow-sm relative transition-all ${res.contacted || isPast ? 'opacity-60 border-stone-100' : 'border-stone-200 border-l-4 border-l-stone-800'}`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1 mr-4">
          {isEditing ? (
            <input 
              className="text-lg font-bold border-b border-stone-300 outline-none w-full bg-transparent" 
              value={editedRes.name || ""} 
              onChange={e => setEditedRes({...editedRes, name: e.target.value})}
            />
          ) : (
            <h3 className="text-lg font-bold">{res.name} 様</h3>
          )}
          <p className="text-[10px] text-stone-400 font-bold uppercase">{res.category}</p>
        </div>
        <div className="flex gap-2 shrink-0">
          {!isPast && (
            <button onClick={() => toggleContacted(res.id, res.contacted)} className={`px-3 py-1.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${res.contacted ? 'bg-green-50 text-green-600' : 'bg-stone-100 text-stone-400'}`}>
              <CheckCircle2 size={12} /> {res.contacted ? '連絡済' : '未連絡'}
            </button>
          )}

          {isEditing ? (
            <button onClick={handleSave} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"><Save size={18} /></button>
          ) : (
            <button onClick={() => setIsEditing(true)} className="p-1.5 text-stone-400 hover:text-stone-800 transition-colors"><Edit3 size={18} /></button>
          )}

          <button onClick={() => deleteReservation(res.id, res.name)} className="p-1.5 text-stone-300 hover:text-red-500"><Trash2 size={16} /></button>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-3 text-xs mb-4">
        <div className="flex items-center gap-1 text-stone-600">
          <CalendarIcon size={12}/> 
          {isEditing ? (
            <div className="flex gap-1">
              <input className="border-b w-20 bg-transparent" value={editedRes.date || ""} onChange={e => setEditedRes({...editedRes, date: e.target.value})} />
              <input className="border-b w-12 font-bold bg-transparent" value={editedRes.time || ""} onChange={e => setEditedRes({...editedRes, time: e.target.value})} />
            </div>
          ) : (
            <span>{res.date} <span className="font-bold">{res.time}</span></span>
          )}
        </div>
        <div className="flex items-center gap-1 text-stone-600">
          <MapPin size={12}/> 
          {isEditing ? (
            <input className="border-b w-full bg-transparent" value={editedRes.location || ""} onChange={e => setEditedRes({...editedRes, location: e.target.value})} />
          ) : (
            <span>{res.location}</span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[11px] bg-stone-50 p-3 rounded-xl mb-4 border border-stone-100">
        <div className="flex items-center gap-2 text-stone-600">
          <Users size={12} className="text-stone-400"/> 
          人数: {isEditing ? <input className="w-8 border-b bg-transparent" value={editedRes.peopleCount || ""} onChange={e => setEditedRes({...editedRes, peopleCount: e.target.value})} /> : res.peopleCount}
        </div>
        <div className="flex items-center gap-2 text-stone-600">
          <Baby size={12} className="text-stone-400"/> 
          主役: {isEditing ? <input className="w-16 border-b bg-transparent" value={editedRes.mainSubject || ""} onChange={e => setEditedRes({...editedRes, mainSubject: e.target.value})} /> : res.mainSubject}
        </div>
        <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-stone-500">
          <div className="flex items-center gap-1">
            <Scissors size={12} className="text-stone-400"/> ヘア: {isEditing ? <input className="border-b bg-transparent w-16" value={editedRes.hairSet || ""} onChange={e => setEditedRes({...editedRes, hairSet: e.target.value})} /> : (res.hairSet || '無')}
          </div>
          <div className="flex items-center gap-1">
            <Shirt size={12} className="text-stone-400"/> 着付: {isEditing ? <input className="border-b bg-transparent w-16" value={editedRes.dressing || ""} onChange={e => setEditedRes({...editedRes, dressing: e.target.value})} /> : (res.dressing || '無')}
          </div>
        </div>
      </div>

      <div className="mb-4 p-3 bg-stone-50 border border-dashed border-stone-200 rounded-xl text-xs">
        <p className="text-[10px] font-bold text-stone-700 mb-1 flex items-center gap-1 text-blue-600"><MessageSquare size={10} /> 管理メモ</p>
        {isEditing ? (
          <textarea 
            className="w-full bg-white border border-stone-200 p-2 rounded outline-none" 
            placeholder="ここにメモを書き込めます"
            value={editedRes.adminMemo || ""} 
            onChange={e => setEditedRes({...editedRes, adminMemo: e.target.value})}
          />
        ) : (
          <p className="text-stone-600 whitespace-pre-wrap italic">{res.adminMemo || "メモなし"}</p>
        )}
      </div>

      <div className="space-y-1.5 text-[11px]">
        {[{label:'TEL', key:'tel'}, {label:'MAIL', key:'email'}, {label:'LINE', key:'lineId'}, {label:'INSTA', key:'instaId'}].map(i=>(
          <div key={i.label} className="flex justify-between items-center">
            <span className="text-stone-400 font-bold w-10">{i.label}</span>
            {isEditing ? (
              <input className="flex-1 mx-2 border-b bg-transparent" value={editedRes[i.key] || ""} onChange={e => setEditedRes({...editedRes, [i.key]: e.target.value})} />
            ) : (
              <span className="flex-1 truncate mx-2 text-stone-600">{res[i.key] || '-'}</span>
            )}
            {!isEditing && res[i.key] && (
              <button onClick={() => copyToClipboard(res[i.key])} className="p-1 hover:bg-stone-100 rounded border border-stone-100"><Copy size={12} className="text-stone-400"/></button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}