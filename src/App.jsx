import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Moon, MapPin, Calendar, Bell, Heart, BookOpen, Volume2, TrendingUp, Sun, Loader2, Wifi, Zap
} from 'lucide-react';

/**
 * CONFIGURATION
 * Zone JHR01: Johor Bahru, Kota Tinggi, Mersing, Iskandar Puteri.
 */
const ZONE = "JHR01";
const JAKIM_API_BASE = `https://api.waktusolat.app/v2/solat/${ZONE}`;

const MOSQUE_INFO = {
  name: "MASJID STULANG LAUT",
  location: "Johor Bahru, Johor Darul Takzim",
  weeklyDonation: 8740.00,
  donationTarget: 12000,
  announcements: [
    { title: "Kuliah Maghrib", desc: "Ceramah ringkas selepas solat Maghrib oleh Imam", time: "Selasa, 7:45 PM" },
    { title: "Gotong-Royong", desc: "Pembersihan kawasan persekitaran masjid", time: "Sabtu, 8:30 AM" },
    { title: "Iftar Jamaie", desc: "Majlis berbuka puasa sunat Isnin & Khamis", time: "Setiap Isnin" }
  ]
};

const SPIRITUAL_CONTENT = [
  {
    type: "Hadith",
    ref: "Riwayat Bukhari",
    arabic: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ",
    translation: "Sebaik-baik kalian adalah orang yang belajar Al-Qur'an dan mengajarkannya.",
    image: "/images/spiritual/spirit-1.jpg"
  },
  {
    type: "Quran",
    ref: "Al-Baqarah: 152",
    arabic: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
    translation: "Maka ingatlah kepada-Ku, Aku pun akan ingat kepadamu. Bersyukurlah kepada-Ku, dan janganlah kamu ingkar.",
    image: "/images/spiritual/spirit-2.jpg"
  },
  {
    type: "Makluman",
    ref: "Masjid Stulang Laut",
    arabic: "اِقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ",
    translation: "Bacalah dengan (menyebut) nama Tuhanmu yang menciptakan.",
    image: "/images/spiritual/spirit-3.jpg"
  }
];

const App = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [hijriDate, setHijriDate] = useState("");
  const [contentIndex, setContentIndex] = useState(0);
  const [annIndex, setAnnIndex] = useState(0);
  const [error, setError] = useState(null);



  const fetchPrayerTimes = useCallback(async () => {
    try {
      const response = await fetch(JAKIM_API_BASE);
      if (!response.ok) throw new Error("API Waktu Solat failed");
      const data = await response.json();
      const pt = data.prayers.find(p => p.day === new Date().getDate());

      if (pt) {
        const formatTime = (ts) => new Date(ts * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kuala_Lumpur' });

        setPrayerTimes({
          IMSAK: formatTime(pt.fajr - 600),
          SUBUH: formatTime(pt.fajr),
          SYURUK: formatTime(pt.syuruk),
          ZOHOR: formatTime(pt.dhuhr),
          ASAR: formatTime(pt.asr),
          MAGHRIB: formatTime(pt.maghrib),
          ISYAK: formatTime(pt.isha)
        });

        const HIJRI_MONTHS = ["MUHARRAM", "SAFAR", "RABIULAWAL", "RABIULAKHIR", "JAMADILAWAL", "JAMADILAKHIR", "REJAB", "SYAABAN", "RAMADAN", "SYAWAL", "ZULKAEDAH", "ZULHIJJAH"];
        const [y, m, d] = pt.hijri.split('-');
        setHijriDate(`${parseInt(d)} ${HIJRI_MONTHS[parseInt(m) - 1]} ${y}H`);
        setError(null);
      }
    } catch (err) {
      setPrayerTimes({
        IMSAK: "05:41", SUBUH: "05:51", SYURUK: "07:00", ZOHOR: "13:06", ASAR: "16:14", MAGHRIB: "19:10", ISYAK: "20:19"
      });
      setHijriDate("19 SYAWAL 1447H");
      setError("Sambungan terputus.");
    }
  }, []);

  useEffect(() => {
    fetchPrayerTimes();
    const apiTimer = setInterval(fetchPrayerTimes, 3600000);
    return () => clearInterval(apiTimer);
  }, [fetchPrayerTimes]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const cycle = setInterval(() => setContentIndex(prev => (prev + 1) % SPIRITUAL_CONTENT.length), 15000);
    return () => clearInterval(cycle);
  }, []);

  useEffect(() => {
    const cycle = setInterval(() => {
      const totalSlides = 1 + MOSQUE_INFO.announcements.length;
      setAnnIndex(prev => (prev + 1) % totalSlides);
    }, 12000);
    return () => clearInterval(cycle);
  }, []);

  const nextPrayer = useMemo(() => {
    if (!prayerTimes) return { name: 'ZOHOR', time: '13:06' };
    const now = currentTime.getHours() * 60 + currentTime.getMinutes();
    const times = Object.entries(prayerTimes).map(([name, time]) => {
      const [h, m] = time.split(':').map(Number);
      return { name, totalMins: h * 60 + m, timeStr: time };
    });
    return times.find(t => t.totalMins > now) || times[0];
  }, [prayerTimes, currentTime]);

  if (!prayerTimes && !error) {
    return (
      <div className="h-screen w-full bg-[#020617] flex flex-col items-center justify-center text-teal-400 font-sans">
        <Loader2 className="w-16 h-16 animate-spin mb-6" />
        <h2 className="text-2xl font-black tracking-widest uppercase text-center">Memulakan Sistem...</h2>
      </div>
    );
  }

  return (
    <div id="app-root" className="h-screen w-full bg-[#01040f] text-white font-sans select-none overflow-hidden flex items-center justify-center">
      <div className="h-full w-full max-w-[1920px] p-6 md:p-8 lg:p-10 2xl:p-12 flex flex-col">
      <div className="h-full min-h-0 grid grid-rows-[auto_1fr_auto] gap-6 md:gap-8 lg:gap-10 2xl:gap-12">
        
        {/* ROW 1: HEADER */}
        <header className="flex flex-col lg:flex-row gap-[1.4vw] lg:gap-[1.2vw] 2xl:gap-[1rem] min-h-0">
          <div className="flex-1 glass-panel flex items-center gap-[2vw] lg:gap-[1.6vw] 2xl:gap-[1.2rem] px-[2.8vw] lg:px-[2vw] 2xl:px-[1.5rem] rounded-[2vw] lg:rounded-[1.4vw] 2xl:rounded-lg">
            <div className="h-[6.2vw] lg:h-[5vw] 2xl:h-[80px] w-[6.2vw] lg:w-[5vw] 2xl:w-[80px] bg-teal-500 rounded-[1.6vw] lg:rounded-[1vw] 2xl:rounded-md flex items-center justify-center shadow-xl shadow-teal-500/30 shrink-0 border border-white/20">
              <Moon className="h-[3.6vw] lg:h-[2.8vw] 2xl:h-[48px] w-[3.6vw] lg:w-[2.8vw] 2xl:w-[48px] text-white fill-current" />
            </div>
            <div className="min-w-0">
              <h1 className="text-[clamp(32px,3.8vw,60px)] lg:text-[clamp(32px,2.6vw,50px)] 2xl:text-4xl font-black tracking-tighter leading-none mb-1 text-white text-glow truncate uppercase">{MOSQUE_INFO.name}</h1>
              <p className="text-teal-300 flex items-center gap-2 text-[1.6vw] lg:text-[1.2vw] 2xl:text-sm font-bold tracking-wide truncate">
                <MapPin className="h-[1.6vw] lg:h-[1.2vw] 2xl:h-4 w-[1.6vw] lg:w-[1.2vw] 2xl:w-4 shrink-0" /> {MOSQUE_INFO.location}
              </p>
            </div>
          </div>

          <div className="glass-panel px-[3.4vw] lg:px-[2.2vw] 2xl:px-6 flex flex-col justify-center text-right rounded-[2vw] lg:rounded-[1.4vw] 2xl:rounded-lg w-full lg:min-w-[25vw] 2xl:min-w-min">
            <div className="text-[5vw] lg:text-[3.2vw] 2xl:text-3xl font-black tracking-tighter leading-none mb-1 font-mono text-white text-glow">
              {currentTime.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-[1.3vw] lg:text-[0.9vw] 2xl:text-xs text-teal-300 font-black tracking-[0.1em] uppercase">
              {currentTime.toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              <span className="mx-[0.8vw] lg:mx-2 2xl:mx-1 text-white/20">|</span>
              <span className="text-white">{hijriDate}</span>
            </div>
          </div>
        </header>

        {/* ROW 2: MAIN WORKSPACE */}
        <main className="grid grid-cols-1 lg:grid-cols-[30%_70%] gap-[1.4vw] lg:gap-[1.2vw] 2xl:gap-4 min-h-0">
          {/* SIDEBAR */}
          <section className="glass-panel rounded-[2vw] lg:rounded-[1.4vw] 2xl:rounded-lg p-[2.5vw] lg:p-[2vw] 2xl:p-6 flex flex-col min-h-0 relative overflow-hidden">
            <div className="flex items-center justify-between mb-[2vw] lg:mb-[1.6vw] 2xl:mb-4 border-b border-white/10 pb-[1.4vw] lg:pb-[1vw] 2xl:pb-3 shrink-0">
              <h2 className="text-[1.4vw] lg:text-[1vw] 2xl:text-base font-black text-teal-300 tracking-[0.18em] uppercase flex items-center gap-[0.75vw] lg:gap-2 2xl:gap-1">
                <Bell className="h-[1.8vw] lg:h-[1.3vw] 2xl:h-5 w-[1.8vw] lg:w-[1.3vw] 2xl:w-5 text-teal-400" /> Makluman
              </h2>
              <div className="flex gap-2">
                {[...Array(1 + MOSQUE_INFO.announcements.length)].map((_, i) => (
                  <div key={i} className={`h-2 transition-all duration-500 rounded-full ${annIndex === i ? 'w-10 bg-teal-400' : 'w-2 bg-white/15'}`} />
                ))}
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-center min-h-0">
              {annIndex === 0 ? (
                <div className="animate-in fade-in zoom-in duration-700">
                  <span className="text-teal-400 font-black uppercase tracking-[0.35em] text-[0.95vw] lg:text-[0.75vw] 2xl:text-xs mb-[1.2vw] lg:mb-3 2xl:mb-2 block opacity-80 text-center">Kutipan Mingguan</span>
                  <div className="text-[clamp(36px,4.6vw,100px)] lg:text-[clamp(32px,2.8vw,60px)] 2xl:text-5xl font-black mb-[1.6vw] lg:mb-3 2xl:mb-4 tracking-tighter leading-none text-white text-glow text-center">
                    RM {MOSQUE_INFO.weeklyDonation.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="w-full bg-white/5 h-[1.75vw] lg:h-[1.3vw] 2xl:h-4 rounded-full overflow-hidden mb-[1.4vw] lg:mb-3 2xl:mb-3 border border-white/10 p-1 shrink-0">
                    <div 
                      className="h-full bg-gradient-to-r from-teal-400 via-emerald-400 to-teal-500 animate-glow rounded-full" 
                      style={{ width: `${Math.min(100, (MOSQUE_INFO.weeklyDonation / MOSQUE_INFO.donationTarget) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[1.1vw] lg:text-[0.85vw] 2xl:text-sm font-bold text-white/40 uppercase tracking-[0.1em]">
                    <span>Sasaran: RM {MOSQUE_INFO.donationTarget.toLocaleString()}</span>
                    <span className="text-teal-300 font-black">{Math.round((MOSQUE_INFO.weeklyDonation / MOSQUE_INFO.donationTarget) * 100)}%</span>
                  </div>
                </div>
              ) : (
                <div key={annIndex} className="animate-in slide-in-from-right-8 fade-in duration-700 bg-white/[0.08] p-[2.2vw] lg:p-[1.6vw] 2xl:p-5 rounded-[1.6vw] lg:rounded-[1vw] 2xl:rounded-md border border-white/15 h-full flex flex-col justify-center">
                   <h4 className="text-teal-300 font-bold text-[1.8vw] lg:text-[1.2vw] 2xl:text-xl mb-[1vw] lg:mb-2 2xl:mb-2 uppercase tracking-tight text-glow line-clamp-2">{MOSQUE_INFO.announcements[annIndex-1].title}</h4>
                   <p className="text-white/95 text-[1.35vw] lg:text-[0.95vw] 2xl:text-sm leading-relaxed italic mb-[1.4vw] lg:mb-2 2xl:mb-3 font-bold overflow-hidden line-clamp-4">"{MOSQUE_INFO.announcements[annIndex-1].desc}"</p>
                   <div className="inline-block bg-teal-500/30 text-white border border-teal-400/40 px-[1.8vw] lg:px-[1.2vw] 2xl:px-4 py-[0.7vw] lg:py-1 2xl:py-1.5 rounded-[1vw] lg:rounded-md 2xl:rounded-sm text-[1vw] lg:text-[0.8vw] 2xl:text-xs font-black tracking-[0.18em] uppercase self-start">
                     {MOSQUE_INFO.announcements[annIndex-1].time}
                   </div>
                </div>
              )}
            </div>
          </section>

          {/* SPIRITUAL CONTENT */}
          <section className="glass-panel rounded-[2vw] lg:rounded-[1.4vw] 2xl:rounded-lg relative overflow-hidden flex flex-col items-center justify-center text-center p-[4.5vw] lg:p-[3vw] 2xl:p-8">
             <div className="absolute inset-0 z-0">
               <img 
                 key={contentIndex}
                 src={SPIRITUAL_CONTENT[contentIndex].image} 
                 className="w-full h-full object-cover animate-in fade-in duration-1000 opacity-60"
                 alt=""
                 onError={(e) => { e.target.style.display = 'none'; }}
               />
               <div className="absolute inset-0 bg-gradient-to-br from-[#010617]/40 via-[#010617]/75 to-[#01040f]/95 z-10 backdrop-blur-[1px]"></div>
             </div>
             
             <div key={contentIndex} className="animate-in fade-in duration-1000 max-w-[95%] relative z-30 flex flex-col justify-center items-center h-full gap-0">
                <div className="text-[clamp(32px,4.2vw,90px)] lg:text-[clamp(28px,2.8vw,60px)] 2xl:text-4xl mb-[0.8vw] lg:mb-2 2xl:mb-3 font-serif text-white leading-normal drop-shadow-[0_8px_16px_rgba(0,0,0,0.9)] arabic-font text-center" dir="rtl">
                  {SPIRITUAL_CONTENT[contentIndex].arabic}
                </div>
                <div className="relative mb-[0.8vw] lg:mb-2 2xl:mb-3">
                  <div className="absolute -inset-10 bg-teal-500/10 blur-[100px] rounded-full"></div>
                  <p className="text-[clamp(18px,2.2vw,44px)] lg:text-[clamp(16px,1.5vw,32px)] 2xl:text-lg text-white italic font-bold leading-tight relative z-10 drop-shadow-[0_4px_8px_rgba(0,0,0,1)] text-glow max-w-6xl text-center">
                    "{SPIRITUAL_CONTENT[contentIndex].translation}"
                  </p>
                </div>
                <div className="text-[1.2vw] lg:text-[0.85vw] 2xl:text-xs font-black text-teal-400 tracking-[1em] uppercase drop-shadow-xl mt-[1.5vw] lg:mt-3 2xl:mt-2 pt-[1vw] lg:pt-2 2xl:pt-1.5">
                  — {SPIRITUAL_CONTENT[contentIndex].ref} —
                </div>
             </div>
          </section>
        </main>

        {/* ROW 3: PRAYER BAR */}
        <section className="glass-panel p-[0.85vw] lg:p-[0.65vw] 2xl:p-2 rounded-[2vw] lg:rounded-[1.4vw] 2xl:rounded-lg shadow-2xl overflow-hidden">
          <div className="flex flex-wrap justify-center items-stretch gap-[0.75vw] lg:gap-[0.55vw] 2xl:gap-2 h-full overflow-hidden">
            {prayerTimes && Object.entries(prayerTimes).map(([name, time]) => {
              const isActive = nextPrayer.name === name;
              return (
                <div key={name} className={`min-w-[6rem] lg:min-w-[5rem] 2xl:min-w-20 max-w-[9.5rem] lg:max-w-[8rem] 2xl:max-w-24 flex-none flex flex-col items-center justify-center py-[0.85vw] lg:py-[0.65vw] 2xl:py-2 px-[0.95vw] lg:px-[0.7vw] 2xl:px-3 rounded-[1.1vw] lg:rounded-[0.7vw] 2xl:rounded-md transition-all duration-700 ${isActive ? 'active-prayer-box scale-[1.02] z-10' : 'bg-white/5 border border-white/10'}`}>
                  <span className={`text-[1vw] lg:text-[0.8vw] 2xl:text-xs uppercase tracking-[0.2em] font-black mb-[0.35vw] lg:mb-1 2xl:mb-0.5 ${isActive ? 'text-white' : 'text-white/40'}`}>{name}</span>
                  <div className="flex items-center gap-[0.35vw] lg:gap-1 2xl:gap-1 justify-center">
                    {isActive && <Bell className="h-[1.4vw] lg:h-[1vw] 2xl:h-4 w-[1.4vw] lg:w-[1vw] 2xl:w-4 text-white animate-pulse" />}
                    <span className={`text-[clamp(1.4rem,2.8vw,2.8rem)] lg:text-[clamp(1.2rem,2vw,2.4rem)] 2xl:text-2xl font-black tracking-tighter leading-none ${isActive ? 'text-white text-glow' : 'text-white'}`}>{time}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

      </div>
      </div>
    </div>
  );
};

export default App;