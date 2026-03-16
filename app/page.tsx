"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import { Clock, CheckCircle, User, Phone, Info, Mail, Camera as CameraIcon, MapPin, MessageSquare, Lock, FileText, Users, Baby, Scissors, Shirt, Globe } from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import emailjs from '@emailjs/browser';

export default function ReservationPage() {
  const router = useRouter();
  const [date, setDate] = useState<Date>(new Date());
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // フォームデータの初期値（追加項目を反映）
  const [formData, setFormData] = useState({
    name: "", tel: "", email: "", category: "", location: "", contactMethod: "", 
    instaId: "", lineId: "", peopleCount: "", mainSubject: "", childAge: "",
    hairSet: "", dressing: "", snsOk: "", memo: ""
  });

  const fetchSlots = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "available_slots"));
      setAvailableSlots(querySnapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) { console.error(e); }
  };

  useEffect(() => { fetchSlots(); }, []);

  const tileContent = ({ date, view }: { date: Date, view: string }) => {
    if (view === 'month') {
      const dateStr = date.toLocaleDateString('ja-JP');
      const hasSlot = availableSlots.some(slot => slot.date === dateStr);
      return hasSlot ? <div className="text-[10px] text-stone-400 mt-1">◯</div> : null;
    }
    return null;
  };

  const timesForSelectedDate = availableSlots
    .filter(slot => slot.date === date.toLocaleDateString('ja-JP'))
    .map(slot => slot.time)
    .sort();

  const handleReserve = async () => {
    // 必須項目のチェック（追加分も含む）
    if (!formData.name || !formData.tel || !formData.email || !formData.category || !formData.location || !formData.contactMethod || !formData.peopleCount || !formData.mainSubject) {
      return alert("必須項目（お名前、電話番号、メール、撮影メニュー、場所、連絡方法、撮影人数、主役）をすべて入力してください");
    }
    
    setLoading(true);
    try {
      const dateStr = date.toLocaleDateString('ja-JP');
      
      await addDoc(collection(db, "reservations"), {
        ...formData,
        date: dateStr,
        time: selectedTime,
        contacted: false,
        createdAt: serverTimestamp(),
      });

      const targetSlot = availableSlots.find(s => s.date === dateStr && s.time === selectedTime);
      if (targetSlot && targetSlot.id) {
        await deleteDoc(doc(db, "available_slots", targetSlot.id));
      }

      const adminSnap = await getDocs(collection(db, "admin_settings"));
      const adminEmails = adminSnap.docs.map(d => d.data().email);

      for (const targetEmail of adminEmails) {
        await emailjs.send(
          'service_dpr3k14', 
          'template_vw7s663', 
          {
            to_email: targetEmail,
            from_name: formData.name,
            date: dateStr,
            time: selectedTime,
            category: formData.category,
            location: formData.location,
            memo: formData.memo || "なし"
          },
          'H3GqqYPSkRAilMREb' 
        );
      }

      setStep(3);
      fetchSlots();

    } catch (e) { 
      console.error(e);
      setStep(3); 
    }
    setLoading(false);
  };

  const handleAdminLogin = () => {
    const pass = prompt("管理者パスワードを入力してください");
    if (pass === "1004") { router.push('/admin'); }
    else if (pass !== null) { alert("パスワードが違います"); }
  };

  const getTileClassName = ({ date, view }: { date: Date, view: string }) => {
    if (view === 'month') {
      const day = date.getDay();
      if (day === 0) return 'sun-cell';
      if (day === 6) return 'sat-cell';
    }
    return '';
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-800 font-sans flex flex-col">
      <header className="relative bg-white border-b border-neutral-100 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-20">
          <Image src="/sheltr.jpg" alt="SHELTR" fill style={{ objectFit: 'cover' }} priority />
        </div>
        <div className="relative z-10 max-w-5xl mx-auto py-16 px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-extralight tracking-[0.3em] mb-4 text-stone-950">SHÉLTR</h1>
          <div className="text-stone-600 text-base md:text-lg tracking-widest font-light">
            ご予約ページ<br />
            <span className="text-xs">(24時間受付中)</span>
          </div>
          <div className="w-12 h-[1px] bg-stone-300 mx-auto mt-8"></div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto py-12 px-6 flex-grow">
        <div className="grid lg:grid-cols-5 gap-10">
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-neutral-100 text-center lg:text-left">
              <h2 className="text-lg font-medium mb-2 flex items-center gap-2 justify-center lg:justify-start text-stone-700">
                <Info size={20} className="text-stone-400" />撮影希望日時を選択
              </h2>
              <p className="text-xs text-stone-400 mb-6">※◯がついている日付のみ空きがあります。</p>
              
              <div className="flex flex-col md:flex-row gap-10 items-center justify-center">
                <div className="calendar-container border border-neutral-100 rounded-xl p-2 bg-neutral-50 shadow-inner text-stone-900">
                  <Calendar 
                    onChange={(val) => { setDate(val as Date); setSelectedTime(""); }} 
                    value={date} 
                    locale="ja-JP"
                    formatDay={(locale, date) => date.getDate().toString()}
                    tileClassName={getTileClassName}
                    tileContent={tileContent}
                  />
                </div>
                <div className="w-full max-w-[240px] space-y-4">
                  <div className="text-stone-700 bg-stone-100 p-3 rounded-lg text-center font-medium text-sm">
                    {date.toLocaleDateString('ja-JP')}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {timesForSelectedDate.length > 0 ? (
                      timesForSelectedDate.map((t) => (
                        <button 
                          key={t}
                          onClick={() => { setSelectedTime(t); setStep(2); }}
                          className={`py-3 rounded-xl border-2 transition-all text-sm ${selectedTime === t && step >= 2 ? 'bg-stone-800 border-stone-800 text-white' : 'border-neutral-100 hover:border-stone-400'}`}
                        >
                          {t}
                        </button>
                      ))
                    ) : (
                      <p className="text-[10px] text-stone-400 text-center py-8">この日の予約枠はありません</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="lg:col-span-2">
            <div className="sticky top-8 bg-white p-8 rounded-2xl shadow-xl border-t-8 border-stone-800 min-h-[500px]">
              {step === 1 && (
                <div className="h-full flex flex-col items-center justify-center text-neutral-400 py-20">
                  <Clock size={48} className="mb-4 opacity-20" />
                  <p className="text-sm">希望の時間を選択してください</p>
                </div>
              )}
              {step === 2 && (
                <div className="space-y-5 animate-in fade-in slide-in-from-right-4">
                  <h2 className="text-xl font-bold text-center mb-4 text-sm text-stone-800">予約者情報の入力</h2>
                  <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar text-sm text-left">
                    {/* 基本情報 */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><User size={12}/> お名前 <span className="text-red-400">*</span></label>
                      <input type="text" className="form-input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><Phone size={12}/> 電話番号 <span className="text-red-400">*</span></label>
                        <input type="tel" className="form-input" value={formData.tel} onChange={e => setFormData({...formData, tel: e.target.value})} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><Mail size={12}/> メール <span className="text-red-400">*</span></label>
                        <input type="email" className="form-input" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                      </div>
                    </div>

                    {/* 撮影詳細 */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><CameraIcon size={12}/> 撮影メニュー <span className="text-red-400">*</span></label>
                      <select className="form-input" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
                        <option value="" disabled>選択してください</option>
                        {['アニバーサリー','マタニティ','ニューボーン','お宮参り','七五三','成人式','カジュアルウエディング'].map(cat => <option key={cat} value={cat}>{cat}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><MapPin size={12}/> 場所 <span className="text-red-400">*</span></label>
                      <select className="form-input" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})}>
                        <option value="" disabled>選択してください</option>
                        {['スタジオ（西明石）', 'ロケーション（市内）', 'ロケーション（市外）', '自宅'].map(loc => <option key={loc} value={loc}>{loc}</option>)}
                      </select>
                    </div>

                    {/* 追加項目 */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><Users size={12}/> 撮影人数 <span className="text-red-400">*</span></label>
                        <input type="text" className="form-input" placeholder="例：3名" value={formData.peopleCount} onChange={e => setFormData({...formData, peopleCount: e.target.value})} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><Baby size={12}/> 主役 <span className="text-red-400">*</span></label>
                        <input type="text" className="form-input" placeholder="例：3歳の女の子" value={formData.mainSubject} onChange={e => setFormData({...formData, mainSubject: e.target.value})} />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter">お子様の年齢</label>
                      <input type="text" className="form-input" placeholder="お子様の撮影の場合のみ全員の年齢を記載" value={formData.childAge} onChange={e => setFormData({...formData, childAge: e.target.value})} />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><Scissors size={12}/> ヘアセットの有無</label>
                        <select className="form-input" value={formData.hairSet} onChange={e => setFormData({...formData, hairSet: e.target.value})}>
                          <option value="">選択してください</option>
                          <option value="有">有</option>
                          <option value="無">無</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><Shirt size={12}/> 着付けの有無</label>
                        <select className="form-input" value={formData.dressing} onChange={e => setFormData({...formData, dressing: e.target.value})}>
                          <option value="">選択してください</option>
                          <option value="有">有</option>
                          <option value="無">無</option>
                        </select>
                        <p className="text-[9px] text-stone-400">※着物はご準備お願いします</p>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><Globe size={12}/> SNS掲載</label>
                      <select className="form-input" value={formData.snsOk} onChange={e => setFormData({...formData, snsOk: e.target.value})}>
                        <option value="">選択してください</option>
                        <option value="OK">OK</option>
                        <option value="NG">NG</option>
                      </select>
                    </div>

                    <div className="space-y-1 pt-2 border-t border-stone-100">
                      <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><MessageSquare size={12}/> 連絡方法 <span className="text-red-400">*</span></label>
                      <select className="form-input bg-stone-50" value={formData.contactMethod} onChange={e => setFormData({...formData, contactMethod: e.target.value})}>
                        <option value="" disabled>選択してください</option>
                        {['InstagramのDM', 'LINE', 'メール', '電話'].map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </div>

                    {(formData.contactMethod === "InstagramのDM" || formData.contactMethod === "LINE") && (
                      <div className="space-y-1 animate-in zoom-in-95">
                        <label className="text-[10px] font-bold text-stone-500 tracking-tighter uppercase">ID</label>
                        <input type="text" placeholder="IDを入力" className="form-input" value={formData.contactMethod === "LINE" ? formData.lineId : formData.instaId} onChange={e => {
                          if(formData.contactMethod === "LINE") setFormData({...formData, lineId: e.target.value});
                          else setFormData({...formData, instaId: e.target.value});
                        }} />
                      </div>
                    )}

                    <div className="space-y-1 pt-2">
                      <label className="text-[10px] font-bold text-stone-500 flex items-center gap-1 uppercase tracking-tighter"><FileText size={12}/> その他</label>
                      <textarea className="form-input h-24 resize-none" placeholder="ご要望やご不明点があればこちらにご記載ください" value={formData.memo} onChange={e => setFormData({...formData, memo: e.target.value})} />
                    </div>
                  </div>
                  <button onClick={handleReserve} disabled={loading} className="w-full py-4 bg-stone-900 text-white rounded-xl font-bold hover:bg-stone-700 transition-all shadow-lg active:scale-95 mt-4">
                    {loading ? "送信中..." : "予約を確定する"}
                  </button>
                  <button onClick={() => setStep(1)} className="w-full text-stone-400 text-[10px] mt-2 text-center">日時を選び直す</button>
                </div>
              )}
              {step === 3 && (
                <div className="text-center py-20 space-y-6 animate-in fade-in duration-700">
                  <CheckCircle className="mx-auto text-green-500" size={64} />
                  <h2 className="text-2xl font-light text-stone-800">予約完了</h2>
                  <div className="space-y-2">
                    <p className="text-stone-500 text-sm">ご予約ありがとうございます。</p>
                    <p className="text-stone-800 font-medium text-sm">確認後、24時間以内にご連絡させていただきます！</p>
                  </div>
                  <button onClick={() => { setStep(1); setSelectedTime(""); setFormData({name:"", tel:"", email:"", category:"", location:"", contactMethod:"", instaId:"", lineId:"", memo:"", peopleCount: "", mainSubject: "", childAge: "", hairSet: "", dressing: "", snsOk: ""}); fetchSlots(); }} className="text-stone-800 underline text-sm mt-4">戻る</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center py-10 space-y-4">
        <p className="text-stone-400 text-[10px] tracking-[0.3em] uppercase">&copy; 2026 SHÉLTR PHOTO STUDIO</p>
        <button onClick={handleAdminLogin} className="text-stone-300 hover:text-stone-500 text-[9px] flex items-center gap-1 mx-auto transition-colors uppercase tracking-widest">
          <Lock size={10} /> 管理者ログイン
        </button>
      </footer>

      <style jsx global>{`
        .react-calendar { border: none !important; width: 100% !important; background: transparent !important; }
        .react-calendar__tile--active { background: #1c1917 !important; border-radius: 8px; color: white !important; }
        .sun-cell, .react-calendar__month-view__weekdays__weekday--weekend:nth-child(7) { color: #ef4444 !important; }
        .sat-cell { color: #3b82f6 !important; }
        .form-input { 
          width: 100%; padding: 0.65rem; border-radius: 0.5rem; border: 1px solid #eeeeee;
          outline: none; font-size: 0.85rem; transition: all 0.2s;
        }
        .form-input:focus { border-color: #a8a29e; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e5e5e5; border-radius: 10px; }
      `}</style>
    </div>
  );
}