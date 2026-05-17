'use client';

import { useState, useEffect, useRef } from 'react';
import { Mail, Inbox, RefreshCw, Copy, Trash2, ChevronLeft, ChevronDown, Check, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { generateEmail, getMessageList, deleteMessage, generateUUID, EmailData, MessageData } from '@/lib/tempmail';
import { saveMessagesToDB, getMessagesFromDB, deleteMessageFromDB } from '@/lib/db';
import { ShareMessage } from '@/components/ShareMessage';

export default function TempMailApp() {
  const [activeTab, setActiveTab] = useState<'home' | 'inbox' | 'docs'>('home');
  const [visitorId, setVisitorId] = useState<string>('');
  const [emailData, setEmailData] = useState<EmailData | null>(null);
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [loadingEmail, setLoadingEmail] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [copied, setCopied] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState<number>(10000);
  
  const [selectedMessage, setSelectedMessage] = useState<MessageData | null>(null);

  const fetchEmail = async (vId: string, refresh: boolean) => {
    setLoadingEmail(true);
    try {
      const data = await generateEmail(vId, refresh);
      setEmailData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingEmail(false);
    }
  };

  const fetchMessages = async (vId: string, showLoading: boolean) => {
    if (showLoading) setLoadingMessages(true);
    try {
      const msgs = await getMessageList(vId);
      // Merge with DB carefully, or just overwrite since DB acts as cache
      setMessages(msgs);
      await saveMessagesToDB(vId, msgs);
    } catch (e) {
      console.error(e);
      // Fallback to offline DB if API fails
      const dbMsgs = await getMessagesFromDB(vId);
      if (dbMsgs.length > 0) {
         setMessages(dbMsgs);
      }
    } finally {
      if (showLoading) setLoadingMessages(false);
    }
  };

  useEffect(() => {
    // Initialize visitor ID
    const storedId = localStorage.getItem('tempmail_visitor_id');
    const vId = storedId || generateUUID();
    if (!storedId) {
      localStorage.setItem('tempmail_visitor_id', vId);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisitorId(vId);
    
    // Fetch from DB first for fast UI
    getMessagesFromDB(vId).then(dbMsgs => {
      if (dbMsgs && dbMsgs.length > 0) {
        setMessages(dbMsgs);
      }
    });

    // Fetch initial email
    fetchEmail(vId, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!visitorId) return;

    let interval: NodeJS.Timeout;
    if (activeTab === 'inbox' && !selectedMessage) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchMessages(visitorId, true);
      if (refreshInterval > 0) {
        interval = setInterval(() => {
          fetchMessages(visitorId, false);
        }, refreshInterval);
      }
    }

    return () => {
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, visitorId, selectedMessage, refreshInterval]);

  const handleCopy = () => {
    if (emailData?.address) {
      navigator.clipboard.writeText(emailData.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDelete = async (msgId: string) => {
    setMessages(msgs => msgs.filter(m => m.id !== msgId));
    if (selectedMessage?.id === msgId) {
      setSelectedMessage(null);
    }
    await deleteMessage(visitorId, msgId);
    await deleteMessageFromDB(msgId);
  };

  return (
    <div className="flex flex-col h-full w-full relative">
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between z-10">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-gray-100 to-gray-400 bg-clip-text text-transparent">TempMail Pro</h1>
          <p className="text-[10px] font-medium tracking-widest text-[#f5f5f7]/50 uppercase mt-0.5">By SANN404 FORUM</p>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto px-4 pb-28 custom-scrollbar relative z-0">
        <AnimatePresence mode="wait">
          {activeTab === 'home' ? (
            <motion.div
              key="home"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center h-full pt-10"
            >
              <div className="w-full relative">
                {/* Glassmorphic Card */}
                <div className="relative overflow-hidden rounded-3xl bg-white/5 backdrop-blur-2xl border border-white/10 shadow-2xl shadow-black/20 p-8 flex flex-col items-center text-center">
                  
                  {/* Decorative icon background */}
                  <div className="absolute top-0 right-0 -mr-8 -mt-8 text-white/5 pointer-events-none">
                    <Mail size={160} />
                  </div>

                  <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center mb-6 border border-blue-500/30">
                    <Mail className="text-blue-400" size={32} />
                  </div>

                  <h2 className="text-[#f5f5f7]/60 text-sm font-medium mb-2">Alamat Email Kamu</h2>
                  
                  {loadingEmail ? (
                    <div className="h-10 w-48 bg-white/10 animate-pulse rounded-lg mb-6"></div>
                  ) : (
                    <div className="text-2xl font-semibold tracking-tight text-white mb-6 break-all flex-wrap">
                      {emailData?.address || 'Error generating'}
                    </div>
                  )}

                  <div className="flex w-full gap-3 mt-2 z-10">
                    <button
                      onClick={handleCopy}
                      className="flex-1 flex items-center justify-center gap-2 bg-white text-black py-3.5 rounded-xl font-medium active:scale-95 transition-all shadow-lg"
                    >
                      {copied ? <Check size={18} /> : <Copy size={18} />}
                      {copied ? 'Tersalin!' : 'Salin Email'}
                    </button>
                    
                    <button
                      onClick={() => fetchEmail(visitorId, true)}
                      disabled={loadingEmail}
                      className="w-[60px] flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/10 text-white py-3.5 rounded-xl transition-all active:scale-95 disabled:opacity-50"
                    >
                      <RefreshCw size={18} className={loadingEmail ? "animate-spin" : ""} />
                    </button>
                  </div>
                </div>

                <div className="mt-8 text-center text-sm text-[#f5f5f7]/50 max-w-xs mx-auto">
                  Email kamu bersifat sementara dan akan kadaluarsa jika tidak diperbarui. Jangan gunakan untuk akun penting!
                </div>
              </div>
            </motion.div>
          ) : activeTab === 'inbox' ? (
            <motion.div
              key="inbox"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="h-full flex flex-col"
            >
              {selectedMessage ? (
                <div className="flex flex-col h-full animate-in fade-in slide-in-from-right-4 duration-300">
                  <div className="flex items-center justify-between mb-6 sticky top-0 bg-[#1c1c1e]/80 backdrop-blur-md z-10 py-2 -mx-2 px-2">
                    <button 
                      onClick={() => setSelectedMessage(null)}
                      className="flex items-center text-[#f5f5f7] hover:text-white font-medium"
                    >
                      <ChevronLeft size={24} className="-ml-2" />
                      Kembali
                    </button>
                    <div className="flex items-center gap-2">
                      <ShareMessage message={selectedMessage} />
                      <button 
                        onClick={() => handleDelete(selectedMessage.id)}
                        className="text-[#f5f5f7] hover:text-white p-2 bg-white/10 rounded-full transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5 shadow-xl mb-4">
                    <h2 className="text-xl font-semibold text-white mb-4 break-words">{selectedMessage.subject}</h2>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-[#f5f5f7] font-bold text-lg flex-shrink-0">
                        {(selectedMessage.fromName || selectedMessage.fromAddress || '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="flex flex-col overflow-hidden min-w-0">
                        <span className="font-medium text-white truncate pr-2">{selectedMessage.fromName || selectedMessage.fromAddress}</span>
                        <span className="text-xs text-[#f5f5f7]/50 truncate pr-2">{selectedMessage.fromAddress}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 bg-white/95 border border-white/10 rounded-2xl p-5 overflow-y-auto mb-6 relative shadow-inner text-black">
                    <div className="prose prose-sm max-w-none break-words overflow-hidden" dangerouslySetInnerHTML={{ __html: selectedMessage.content }} />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col h-full pt-4">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-bold text-white">Kotak Masuk</h2>
                      <div className="relative cursor-pointer">
                        <select 
                          value={refreshInterval} 
                          onChange={(e) => setRefreshInterval(Number(e.target.value))}
                          className="bg-[#2c2c2e] hover:bg-[#3c3c3e] text-[#f5f5f7] flex items-center text-xs font-semibold rounded-lg pl-3 pr-8 py-1.5 outline-none border border-white/10 shadow-sm appearance-none cursor-pointer transition-colors"
                          style={{ WebkitAppearance: 'none', MozAppearance: 'none' }}
                        >
                          <option value={0}>Auto: Off</option>
                          <option value={5000}>Auto: 5s</option>
                          <option value={10000}>Auto: 10s</option>
                          <option value={30000}>Auto: 30s</option>
                          <option value={60000}>Auto: 60s</option>
                        </select>
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-white/50">
                          <ChevronDown size={14} />
                        </div>
                      </div>
                    </div>
                    <button onClick={() => fetchMessages(visitorId, true)} className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition text-[#f5f5f7]">
                      <RefreshCw size={18} className={loadingMessages ? "animate-spin" : ""} />
                    </button>
                  </div>

                  {loadingMessages && messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-[#f5f5f7]/50">
                      <RefreshCw size={32} className="animate-spin mb-4 opacity-50" />
                      <p>Memuat pesan...</p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-[#f5f5f7]/40 text-center">
                      <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-4">
                        <Inbox size={40} className="opacity-50" />
                      </div>
                      <p className="font-medium text-lg text-white/70">Inbox Kosong</p>
                      <p className="text-sm mt-1">Pesan yang masuk akan muncul di sini.</p>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3 pb-4">
                      {messages.map(msg => (
                         <div 
                           key={msg.id}
                           onClick={() => setSelectedMessage(msg)}
                           className="bg-white/5 hover:bg-white/10 backdrop-blur-lg border border-white/10 rounded-2xl p-4 cursor-pointer transition-colors group flex gap-4"
                         >
                            <div className="w-12 h-12 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-[#f5f5f7] font-medium flex-shrink-0">
                                {(msg.fromName || msg.fromAddress || "?").charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                               <div className="flex justify-between items-baseline mb-1">
                                 <span className="font-semibold text-[#f5f5f7] truncate pr-2">{msg.fromName || msg.fromAddress}</span>
                                 <span className="text-[11px] text-[#f5f5f7]/40 flex-shrink-0">
                                   {new Date(msg.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                 </span>
                               </div>
                               <span className="text-sm font-medium text-white/80 truncate mb-0.5">{msg.subject}</span>
                               <span className="text-xs text-[#f5f5f7]/50 truncate">{msg.preview}</span>
                            </div>
                         </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="docs"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              className="h-full flex flex-col pt-4 overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-[#f3f4f6] to-[#9ca3af] bg-clip-text text-transparent">Panduan & Info</h2>
              </div>

              <div className="space-y-5 pb-20">
                <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden group">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-[40px] -mr-10 -mt-10 transition-transform group-hover:scale-150 duration-700"></div>
                   <div className="relative z-10">
                     <div className="flex items-center gap-3 mb-4">
                       <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white">
                         <BookOpen size={20} />
                       </div>
                       <h3 className="text-lg font-bold text-white">Tentang TempMail Pro</h3>
                     </div>
                     <p className="text-sm text-[#f5f5f7]/80 leading-relaxed font-medium">
                       Layanan penyedia email sementara (disposable email) untuk menerima pesan tanpa mendaftarkan email asli Anda. Sangat cocok untuk menghindari spam, iklan promosi, dan menjaga privasi kotak masuk utama Anda.
                     </p>
                   </div>
                </div>

                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-xl">
                   <h3 className="text-lg font-bold text-white mb-3">Cara Penggunaan</h3>
                   <ul className="list-decimal list-inside text-sm text-[#f5f5f7]/80 leading-relaxed space-y-2 font-medium">
                     <li>Buka menu <strong className="text-white">Buat Email</strong> dan salin alamat email yang tersedia.</li>
                     <li>Gunakan email tersebut untuk mendaftar di situs web/aplikasi.</li>
                     <li>Buka menu <strong className="text-white">Pesan</strong> untuk melihat email verifikasi atau OTP.</li>
                     <li>Jika ingin mengganti email, klik ikon refresh di menu utama.</li>
                   </ul>
                </div>

                <div className="bg-[#2c2c2e]/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-xl relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-[40px] -mr-10 -mt-10 pointer-events-none"></div>
                   <h3 className="text-lg font-bold text-[#f5f5f7] mb-3 relative z-10 flex items-center gap-2">
                     <span>⚠️</span> Disclaimer & Kekurangan
                   </h3>
                   <div className="relative z-10">
                     <p className="text-sm text-[#f5f5f7]/90 leading-relaxed mb-3 font-medium">
                       Website ini memiliki beberapa batasan yang harus diperhatikan:
                     </p>
                     <ul className="list-disc list-inside text-sm text-[#f5f5f7]/80 leading-relaxed space-y-2 font-medium">
                       <li>Email ini bersifat <strong className="text-white">sementara</strong> dan akan kedaluwarsa beserta seluruh pesannya.</li>
                       <li><strong className="text-white">JANGAN</strong> gunakan untuk mendaftar akun perbankan, aset kripto, atau medsos penting.</li>
                       <li>Akses email tidak dapat dipulihkan kembali jika sudah diganti.</li>
                     </ul>
                   </div>
                </div>

                <div className="bg-[#1c1c1e] border border-white/10 rounded-[32px] p-8 text-center shadow-2xl relative overflow-hidden mt-6">
                   <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 bg-white/5 blur-3xl pointer-events-none"></div>
                   
                   <div className="relative z-10">
                     <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-[#f5f5f7] text-[11px] font-bold tracking-widest uppercase mb-5">
                       Status: 100% GRATIS
                     </div>
                     <p className="text-[14px] text-[#f5f5f7]/80 leading-relaxed mb-6 font-medium max-w-[280px] mx-auto">
                       Website ini disediakan secara bebas biaya dan <strong className="text-white">tidak untuk diperjualbelikan</strong>.
                     </p>
                     
                     <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent mb-6"/>
                     
                     <div className="flex flex-col items-center justify-center mb-8">
                       <p className="text-[10px] text-[#f5f5f7]/50 font-bold uppercase tracking-[0.2em] mb-1.5">Developer</p>
                       <p className="text-xl font-black text-[#f5f5f7] drop-shadow-sm">SANN404 FORUM</p>
                     </div>
                     
                     <a 
                       href="https://whatsapp.com/channel/0029Vb6ukqnHQbS4mKP0j80L" 
                       target="_blank" 
                       rel="noopener noreferrer" 
                       className="relative w-full flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 text-white p-4 rounded-2xl transition-all border border-white/10 active:scale-[0.98] font-bold text-[14px] overflow-hidden group"
                     >
                       <span className="relative z-10 flex items-center gap-2">
                         <span className="text-lg">🔔</span>
                         Join Saluran WhatsApp
                       </span>
                     </a>
                   </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating Bottom Navigation */}
      <div className="absolute bottom-6 left-0 w-full px-6 z-50">
        <div className="w-full bg-[#1c1c1e]/60 backdrop-blur-2xl border border-white/10 p-2 rounded-3xl flex items-center justify-around shadow-2xl shadow-black/50">
          <button 
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center w-full py-3 rounded-2xl transition-all ${activeTab === 'home' ? 'bg-white/10 text-white' : 'text-[#f5f5f7]/50 hover:text-[#f5f5f7]'}`}
          >
            <Mail size={22} className={activeTab === 'home' ? 'scale-110 mb-1' : 'mb-1'} />
            <span className="text-[10px] font-medium">Buat Email</span>
          </button>
          
          <div className="w-[1px] h-8 bg-white/10 mx-1"></div>

          <button 
            onClick={() => { setActiveTab('inbox'); setSelectedMessage(null); }}
            className={`flex flex-col items-center justify-center w-full py-3 rounded-2xl transition-all relative ${activeTab === 'inbox' ? 'bg-white/10 text-white' : 'text-[#f5f5f7]/50 hover:text-[#f5f5f7]'}`}
          >
            <div className="relative">
              <Inbox size={22} className={activeTab === 'inbox' ? 'scale-110 mb-1' : 'mb-1'} />
              {messages.length > 0 && (
                <span className="absolute -top-1 -right-2 bg-white text-[#1c1c1e] text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-white/20">
                  {messages.length}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium">Pesan</span>
          </button>

          <div className="w-[1px] h-8 bg-white/10 mx-1"></div>

          <button 
            onClick={() => setActiveTab('docs')}
            className={`flex flex-col items-center justify-center w-full py-3 rounded-2xl transition-all ${activeTab === 'docs' ? 'bg-white/10 text-white' : 'text-[#f5f5f7]/50 hover:text-[#f5f5f7]'}`}
          >
            <BookOpen size={22} className={activeTab === 'docs' ? 'scale-110 mb-1' : 'mb-1'} />
            <span className="text-[10px] font-medium">Docs</span>
          </button>
        </div>
      </div>
    </div>
  );
}
