import React, { useState, useEffect, useCallback } from 'react';
import {
  Moon, MapPin, Calendar, Bell, Heart, BookOpen, Volume2, TrendingUp, Sun, Loader2
} from 'lucide-react';

/**
 * CONFIGURATION
 * Zone JHR01: Johor Bahru, Kota Tinggi, Mersing, Iskandar Puteri.
 */
const ZONE = "JHR01";
// If you have your own Cloudflare Worker proxy, put the URL here.
const CLOUDFLARE_WORKER_URL = "";
const JAKIM_API_BASE = `https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=today&zon=${ZONE}`;

// Fallback data in case all API attempts fail
const FALLBACK_PRAYER_TIMES = {
  Imsak: "05:45",
  Subuh: "05:55",
  Syuruk: "07:05",
  Zohor: "13:12",
  Asar: "16:25",
  Maghrib: "19:15",
  Isyak: "20:25"
};

const MOSQUE_INFO = {
  name: "Masjid Sri Stulang",
  location: "Stulang Laut, Johor Bahru",
  weeklyDonation: 8740.00,
  donationTarget: 12000,
  announcements: [
    { title: "Kuliah Maghrib", desc: "Kitab Al-Adab Al-Mufrad bersama Ustaz Ahmad", time: "Selasa, 7:45 PM" },
    { title: "Gotong-Royong", desc: "Pembersihan kawasan perkuburan Islam", time: "Sabtu, 8:30 AM" },
    { title: "Iftar Jamai", desc: "Majlis berbuka puasa sunat Isnin & Khamis", time: "Setiap Isnin" }
  ]
};

const SPIRITUAL_CONTENT = [
  {
    type: "Quran",
    ref: "Al-Baqarah: 152",
    arabic: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ",
    translation: "Maka ingatlah kepada-Ku, Aku pun akan ingat kepadamu. Bersyukurlah kepada-Ku, dan janganlah kamu ingkar."
  },
  {
    type: "Hadith",
    ref: "Riwayat Bukhari",
    arabic: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ",
    translation: "Sebaik-baik kalian adalah orang yang belajar Al-Qur'an dan mengajarkannya."
  }
];

const App = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [prayerTimes, setPrayerTimes] = useState(null);
  const [hijriDate, setHijriDate] = useState("");
  const [contentIndex, setContentIndex] = useState(0);
  const [error, setError] = useState(null);
  const [isUsingFallback, setIsUsingFallback] = useState(false);

  // Function to fetch data with multiple proxy fallbacks
  const fetchPrayerTimes = useCallback(async () => {
    const proxies = [
      // 1. Custom Worker (Highest priority if set)
      CLOUDFLARE_WORKER_URL ? `${CLOUDFLARE_WORKER_URL}/?url=${encodeURIComponent(JAKIM_API_BASE)}` : null,
      // 2. AllOrigins (Most reliable public proxy)
      `https://api.allorigins.win/get?url=${encodeURIComponent(JAKIM_API_BASE)}`,
      // 3. Alternative AllOrigins (Raw)
      `https://api.allorigins.win/raw?url=${encodeURIComponent(JAKIM_API_BASE)}`
    ].filter(Boolean);

    let success = false;

    for (const proxyUrl of proxies) {
      try {
        const response = await fetch(proxyUrl);
        if (!response.ok) continue;

        let data;
        if (proxyUrl.includes('api.allorigins.win/get')) {
          const wrapper = await response.json();
          data = JSON.parse(wrapper.contents);
        } else {
          data = await response.json();
        }

        if (data && data.prayerTime && data.prayerTime.length > 0) {
          const pt = data.prayerTime[0];
          setPrayerTimes({
            Imsak: pt.imsak,
            Subuh: pt.fajr,
            Syuruk: pt.syuruk,
            Zohor: pt.dhuhr,
            Asar: pt.asr,
            Maghrib: pt.maghrib,
            Isyak: pt.isha
          });
          setHijriDate(data.hijri);
          setError(null);
          setIsUsingFallback(false);
          success = true;
          break; // Stop at the first working proxy
        }
      } catch (err) {
        console.warn(`Proxy ${proxyUrl} failed, trying next...`);
      }
    }

    if (!success) {
      console.error("All API proxies failed. Using offline fallback.");
      setPrayerTimes(FALLBACK_PRAYER_TIMES);
      setHijriDate("18 Syawal 1447H");
      setIsUsingFallback(true);
      setError("Sambungan ke JAKIM terputus. Menggunakan data luar talian.");
    }
  }, []);

  useEffect(() => {
    fetchPrayerTimes();
    const apiTimer = setInterval(fetchPrayerTimes, 3600000); // Refresh every hour
    return () => clearInterval(apiTimer);
  }, [fetchPrayerTimes]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const cycle = setInterval(() => {
      setContentIndex(prev => (prev + 1) % SPIRITUAL_CONTENT.length);
    }, 15000);
    return () => clearInterval(cycle);
  }, []);

  const getNextPrayer = () => {
    if (!prayerTimes) return { name: '', time: '' };
    const now = currentTime.getHours() * 60 + currentTime.getMinutes();
    const times = Object.entries(prayerTimes).map(([name, time]) => {
      const [h, m] = time.split(':').map(Number);
      return { name, totalMins: h * 60 + m, timeStr: time };
    });
    return times.find(t => t.totalMins > now) || times[0];
  };

  const nextPrayer = getNextPrayer();
  const timeString = currentTime.toLocaleTimeString('en-GB', { hour12: false });
  const dateString = currentTime.toLocaleDateString('ms-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  if (!prayerTimes && !error) {
    return (
      <div className="h-screen w-full bg-[#020617] flex flex-col items-center justify-center text-emerald-400">
        <Loader2 className="w-16 h-16 animate-spin mb-6" />
        <h2 className="text-2xl font-black tracking-widest uppercase">Menghubungi JAKIM...</h2>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-[#020617] text-slate-100 font-sans p-10 overflow-hidden flex flex-col gap-6 select-none">
      {/* STATUS NOTIFICATION (Connection issues) */}
      {isUsingFallback && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500/90 text-slate-900 px-6 py-2 rounded-full font-bold text-sm shadow-xl flex items-center gap-2">
          <Bell className="w-4 h-4" /> {error}
        </div>
      )}

      {/* HEADER */}
      <header className="relative flex justify-between items-center bg-emerald-950/20 border border-emerald-500/20 p-8 rounded-[2.5rem] backdrop-blur-xl shadow-2xl overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-emerald-500/5 to-transparent pointer-events-none"></div>

        <div className="flex items-center gap-6 relative z-10">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-3xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Moon className="w-10 h-10 text-white fill-current" />
          </div>
          <div>
            <h1 className="text-5xl font-black tracking-tight text-white uppercase mb-2">{MOSQUE_INFO.name}</h1>
            <p className="text-emerald-400/80 flex items-center gap-2 text-xl font-medium">
              <MapPin className="w-5 h-5" /> {MOSQUE_INFO.location}
            </p>
          </div>
        </div>

        <div className="text-right relative z-10">
          <div className="text-7xl font-mono font-bold tracking-tighter text-white drop-shadow-md">{timeString}</div>
          <div className="text-2xl text-emerald-400 font-semibold mt-1 tracking-wide uppercase opacity-90">
            {dateString} • {hijriDate || "Memuatkan Hijri..."}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 grid grid-cols-12 gap-8 min-h-0">
        {/* LEFT: Prayer List */}
        <div className="col-span-4 flex flex-col gap-6 h-full min-h-0">
          <div className="flex-1 bg-slate-900/40 border border-white/5 rounded-[2.5rem] p-8 shadow-2xl flex flex-col min-h-0">
            <h2 className="text-2xl font-bold text-emerald-400 mb-6 flex items-center gap-3 border-b border-white/10 pb-4 uppercase tracking-widest">
              <Calendar className="w-7 h-7" /> Waktu Solat
            </h2>
            <div className="flex-1 flex flex-col justify-around">
              {prayerTimes && Object.entries(prayerTimes).map(([name, time]) => {
                const isActive = nextPrayer.name === name;
                return (
                  <div key={name} className={`flex justify-between items-center px-6 py-4 rounded-2xl transition-all duration-700 ${isActive ? 'bg-emerald-500/20 border border-emerald-500/40 scale-[1.03] shadow-lg shadow-emerald-900/40' : 'hover:bg-white/5 border border-transparent'}`}>
                    <span className={`text-2xl font-bold ${isActive ? 'text-emerald-300' : 'text-slate-400'}`}>{name}</span>
                    <div className="flex items-center gap-4">
                      {isActive && <Bell className="w-6 h-6 text-emerald-400 animate-pulse" />}
                      <span className={`text-4xl font-mono font-bold ${isActive ? 'text-white' : 'text-slate-200'}`}>{time}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* DONATION */}
          <div className="bg-gradient-to-br from-emerald-600/20 to-teal-900/20 border border-emerald-500/20 rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden">
            <h3 className="text-emerald-400 font-bold uppercase tracking-widest text-sm mb-2 flex items-center gap-2 relative z-10">
              <Heart className="w-4 h-4 fill-current" /> Sumbangan Mingguan
            </h3>
            <div className="text-5xl font-black text-white mb-4 relative z-10">RM {MOSQUE_INFO.weeklyDonation.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            <div className="w-full bg-black/40 h-4 rounded-full overflow-hidden mb-3 relative z-10">
              <div className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-1000" style={{ width: `${(MOSQUE_INFO.weeklyDonation / MOSQUE_INFO.donationTarget) * 100}%` }} />
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-400 uppercase tracking-tighter relative z-10">
              <span>Sasaran: RM {MOSQUE_INFO.donationTarget.toLocaleString()}</span>
              <span className="text-emerald-400">{Math.round((MOSQUE_INFO.weeklyDonation / MOSQUE_INFO.donationTarget) * 100)}% Dicapai</span>
            </div>
          </div>
        </div>

        {/* RIGHT: Spiritual Content */}
        <div className="col-span-8 flex flex-col gap-6 h-full min-h-0">
          <div className="flex-[3] bg-slate-900/40 border border-white/5 rounded-[3rem] p-12 flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden">
            <div key={contentIndex} className="animate-in fade-in zoom-in duration-1000 max-w-5xl relative z-10">
              <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 mb-8 font-bold uppercase tracking-[0.3em] text-sm">
                {SPIRITUAL_CONTENT[contentIndex].type} Pilihan
              </div>
              <p className="text-7xl mb-10 leading-[1.6] font-serif text-white drop-shadow-2xl" dir="rtl">{SPIRITUAL_CONTENT[contentIndex].arabic}</p>
              <p className="text-3xl text-slate-300 italic mb-6 leading-relaxed px-10">"{SPIRITUAL_CONTENT[contentIndex].translation}"</p>
              <p className="text-xl font-bold text-emerald-500 tracking-widest uppercase">— {SPIRITUAL_CONTENT[contentIndex].ref}</p>
            </div>

            <div className="absolute bottom-10 flex gap-2">
              {SPIRITUAL_CONTENT.map((_, i) => (
                <div key={i} className={`h-1.5 rounded-full transition-all duration-500 ${contentIndex === i ? 'w-8 bg-emerald-500' : 'w-2 bg-white/10'}`} />
              ))}
            </div>
          </div>

          {/* ANNOUNCEMENTS */}
          <div className="flex-[1.2] bg-emerald-950/10 border-t border-white/5 rounded-[2.5rem] p-8 overflow-hidden">
            <h2 className="text-xl font-black text-emerald-400 flex items-center gap-3 tracking-[0.2em] uppercase mb-6"><TrendingUp className="w-6 h-6" /> Makluman Terkini</h2>
            <div className="grid grid-cols-3 gap-6">
              {MOSQUE_INFO.announcements.map((item, idx) => (
                <div key={idx} className="bg-white/5 border border-white/5 p-6 rounded-3xl hover:bg-white/10 transition-colors">
                  <h4 className="text-emerald-400 font-bold text-lg mb-1">{item.title}</h4>
                  <p className="text-slate-200 text-sm leading-tight mb-3 line-clamp-2">{item.desc}</p>
                  <div className="text-[10px] text-slate-500 font-black uppercase tracking-wider bg-black/20 py-1 px-3 rounded-full inline-block">{item.time}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="flex justify-between items-center px-6">
        <div className="flex gap-8 items-center text-slate-500">
          <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-full border border-white/5">
            <Sun className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-black tracking-widest">29°C</span>
          </div>
          <div className="text-xs font-bold tracking-[0.3em] uppercase opacity-40 italic">
            Smart Mosque System v4.2.2 • {isUsingFallback ? 'Mode Luar Talian' : 'Terhubung ke JAKIM'}
          </div>
        </div>
        <div className="bg-emerald-500/10 border border-emerald-500/20 px-6 py-2 rounded-full shadow-lg shadow-emerald-950/20">
          <p className="text-xs font-bold text-emerald-400 tracking-[0.1em]">SILA PASTIKAN TELEFON BIMBIT DALAM MOD SENYAP</p>
        </div>
      </footer>
    </div>
  );
};

export default App;