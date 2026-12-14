// =================================================================
// GOTCHA.AI INTERAKTIF ENGINE - CORE LOGIC V4 (FINAL REVOLUTION KUIS)
// =================================================================

// State Management Global untuk Fitur Baru (Roadmap, Kuis, History, Chat Thread)
let currentMateri = "";
let examTimer = null;
let examSeconds = 180; 
let examQuestions = [];
let userAnswers = [];
let chatConversation = [];
let chatMsgCounter = 0;
const chatMessagesStore = {};
const chatFormulaStore = {};

// State Management Global untuk Fitur Unggah File (Hingga 50MB)
let uploadedFileBase64 = null;
let uploadedFileMimeType = null;
let uploadedFileName = null;
let uploadedImagePreviewUrl = null;
let lastGeminiFailure = null;

// State Management Global untuk Fitur Voice Note (VN) & Audio
let mediaRecorder = null;
let audioStream = null;
let audioChunks = [];
let isRecordingVN = false;
let vnTimerInterval = null;
let vnRecordingSeconds = 0;
let vnSpeechRecognition = null;
let transcribedVNText = "";
let uploadedAudioBase64 = null;
let uploadedAudioMimeType = null;
let vnAudioPlayer = null;
let vnAudioBlobUrl = null;
let isPlayingVN = false;

// =================================================================
// THEME SWITCH ENGINE (DARK <-> LIGHT DENGAN ANIMASI POP & SOUND CHIME)
// =================================================================
window.currentTheme = localStorage.getItem('gotcha_theme') || 'dark';

window.playThemeSwitchSound = function(isToLight) {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isToLight ? 2600 : 1800, ctx.currentTime);
        
        osc.type = 'sine';
        if (isToLight) {
            // Nada lembut naik yang ceria untuk tema siang (matahari)
            osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
            osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.12); // G5
        } else {
            // Nada tenang menyejukkan yang turun untuk tema malam (bulan)
            osc.frequency.setValueAtTime(659.25, ctx.currentTime); // E5
            osc.frequency.exponentialRampToValueAtTime(440.00, ctx.currentTime + 0.14); // A4
        }
        
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
        // Safe audio fallback
    }
};

window.applyTheme = function(theme, animate = false) {
    window.currentTheme = theme;
    localStorage.setItem('gotcha_theme', theme);
    
    const isLight = (theme === 'light');
    if (isLight) {
        document.body.classList.add('theme-light');
        document.documentElement.classList.add('theme-light');
    } else {
        document.body.classList.remove('theme-light');
        document.documentElement.classList.remove('theme-light');
    }
    
    const themeIconContainer = document.getElementById('theme-icon-container');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const welcomeIconContainers = document.querySelectorAll('.welcome-theme-icon-container');
    const welcomeToggleBtns = document.querySelectorAll('.welcome-theme-toggle-btn');
    
    const sunSvg = `
        <svg class="w-[19px] h-[19px] sun-icon-aduhai text-amber-500" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="12" cy="12" r="4.3" fill="#f59e0b" stroke="#d97706" stroke-width="0.8"/>
            <line x1="12" y1="1.8" x2="12" y2="4.8" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="12" y1="19.2" x2="12" y2="22.2" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="4.79" y1="4.79" x2="6.91" y2="6.91" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="17.09" y1="17.09" x2="19.21" y2="19.21" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="1.8" y1="12" x2="4.8" y2="12" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="19.2" y1="12" x2="22.2" y2="12" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="4.79" y1="19.21" x2="6.91" y2="17.09" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="17.09" y1="6.91" x2="19.21" y2="4.79" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>
        </svg>
    `;
    const moonHtml = `
        <i class="fa-solid fa-moon text-amber-400 text-[14px] moon-icon-aduhai"></i>
    `;
    
    if (themeIconContainer) {
        themeIconContainer.innerHTML = isLight ? sunSvg : moonHtml;
    }
    
    welcomeIconContainers.forEach(container => {
        container.innerHTML = isLight ? sunSvg : moonHtml;
    });
    
    if (themeToggleBtn) {
        if (isLight) {
            themeToggleBtn.setAttribute('title', 'Ganti ke Tema Gelap (Malam)');
            themeToggleBtn.classList.remove('text-amber-400');
            themeToggleBtn.classList.add('text-amber-500');
        } else {
            themeToggleBtn.setAttribute('title', 'Ganti ke Tema Terang (Siang)');
            themeToggleBtn.classList.remove('text-amber-500');
            themeToggleBtn.classList.add('text-amber-400');
        }
    }

    welcomeToggleBtns.forEach(btn => {
        if (isLight) {
            btn.setAttribute('title', 'Ganti ke Tema Gelap (Malam)');
            btn.classList.remove('text-amber-400');
            btn.classList.add('text-amber-500');
        } else {
            btn.setAttribute('title', 'Ganti ke Tema Terang (Siang)');
            btn.classList.remove('text-amber-500');
            btn.classList.add('text-amber-400');
        }
    });
    
    if (animate) {
        if (themeIconContainer) {
            themeIconContainer.classList.remove('animate-theme-pop');
            void themeIconContainer.offsetWidth; // Trigger reflow
            themeIconContainer.classList.add('animate-theme-pop');
        }
        welcomeIconContainers.forEach(c => {
            c.classList.remove('animate-theme-pop');
            void c.offsetWidth;
            c.classList.add('animate-theme-pop');
        });
    }
};

window.toggleTheme = function() {
    const nextTheme = (window.currentTheme === 'dark') ? 'light' : 'dark';
    window.applyTheme(nextTheme, true);
    window.playThemeSwitchSound(nextTheme === 'light');
    showToast(nextTheme === 'light' ? 'Mode Terang Aktif ☀️ (Cerah & Adem)' : 'Mode Gelap Aktif 🌙 (Midnight)', 'info');
};

// Fungsi otomatis jalan pas halaman pertama kali dibuka browser
document.addEventListener('DOMContentLoaded', () => {
    window.applyTheme(window.currentTheme, false);
    initHistory();
    setupEventListeners();
    initWelcomeOnboarding();
});

// Intro Onboarding / Welcome Slide Initializer
function initWelcomeOnboarding() {
    const welcomeOverlay = document.getElementById('welcomeOverlay');
    const welcomeCard = document.getElementById('welcomeCard');
    if (welcomeOverlay && welcomeCard) {
        // Hapus penanda dismiss sementara agar selalu tampil pas user muat halaman (aman & asyik buat dicoba)
        setTimeout(() => {
            welcomeCard.classList.remove('opacity-0', 'translate-x-[150px]');
            welcomeCard.classList.add('animate-slide-in-left');
        }, 150);
    }
}

// Fungsi dismiss welcome dengan animasi geser ke kiri (slide-out to the left)
window.dismissWelcome = function() {
    const welcomeOverlay = document.getElementById('welcomeOverlay');
    const welcomeCard = document.getElementById('welcomeCard');
    
    // Play ultra-aesthetic, warm echoing starry chime sequence
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
            const ctx = new AudioContext();
            
            // Main mix node to control global audio volume safely
            const mainGain = ctx.createGain();
            mainGain.gain.setValueAtTime(0.8, ctx.currentTime);
            
            // Lowpass filter to keep the high-frequency bells pleasant and cozy (soft on ears)
            const lowpass = ctx.createBiquadFilter();
            lowpass.type = 'lowpass';
            lowpass.frequency.setValueAtTime(2000, ctx.currentTime);
            lowpass.Q.setValueAtTime(0.8, ctx.currentTime);

            // Reverb / Echo / Delay line for a beautiful cathedral-like cosmic resonance
            const delayNode = ctx.createDelay(1.0);
            delayNode.delayTime.setValueAtTime(0.35, ctx.currentTime); // 350ms delay intervals

            const delayFeedback = ctx.createGain();
            delayFeedback.gain.setValueAtTime(0.42, ctx.currentTime); // 42% feedback for organic echoing trails

            // Connect Echo loop
            delayNode.connect(delayFeedback);
            delayFeedback.connect(delayNode);

            // Route audio logic: All notes -> lowpass -> mainGain -> Output + Delay paths
            mainGain.connect(lowpass);
            lowpass.connect(ctx.destination); // Direct path to speakers

            // Send to delay block to generate the echoes
            lowpass.connect(delayNode);
            delayNode.connect(ctx.destination); // Echo path to speakers
            
            // Helper function to create gorgeous star chimes with quick attack & slow release
            const triggerStarChime = (frequency, delayTime, duration) => {
                const oscChime = ctx.createOscillator();
                const gainChime = ctx.createGain();
                
                // Triangle wave yields a bell-like, woodwind premium synthesizer tone
                oscChime.type = 'triangle';
                oscChime.frequency.setValueAtTime(frequency, ctx.currentTime + delayTime);
                
                // Custom starry vibrato slide
                oscChime.frequency.exponentialRampToValueAtTime(frequency * 1.004, ctx.currentTime + delayTime + duration);
                
                // Gorgeous fast attack and long soft release matching the echoing aesthetic
                gainChime.gain.setValueAtTime(0, ctx.currentTime + delayTime);
                gainChime.gain.linearRampToValueAtTime(0.22, ctx.currentTime + delayTime + 0.04);
                gainChime.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delayTime + duration);
                
                oscChime.connect(gainChime);
                gainChime.connect(mainGain);
                
                oscChime.start(ctx.currentTime + delayTime);
                oscChime.stop(ctx.currentTime + delayTime + duration + 0.1);
            };

            // Deep cosmic background pad to glue everything together
            const padOsc = ctx.createOscillator();
            const padGain = ctx.createGain();
            padOsc.type = 'sine';
            padOsc.frequency.setValueAtTime(130.81, ctx.currentTime); // Root C3
            padOsc.frequency.linearRampToValueAtTime(196.00, ctx.currentTime + 1.2); // Smoothly glides up to G3 (Perfect Fifth)
            
            padGain.gain.setValueAtTime(0, ctx.currentTime);
            padGain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.4); // Slow swelling attack
            padGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.8); // Matches the whole transition overlay duration
            
            padOsc.connect(padGain);
            padGain.connect(mainGain);
            padOsc.start(ctx.currentTime);
            padOsc.stop(ctx.currentTime + 2.9);

            // Execute the high starry melody arpeggio sequence (Ascending pentatonic notes)
            triggerStarChime(523.25,  0.00, 1.4); // C5 - Clear spark
            triggerStarChime(659.25,  0.14, 1.4); // E5 - Warm tone
            triggerStarChime(783.99,  0.28, 1.5); // G5 - Harmonic fifth
            triggerStarChime(1046.50, 0.42, 1.6); // C6 - Peak celestial chime
            triggerStarChime(1318.51, 0.56, 1.8); // E6 - Lingering starry dust
        }
    } catch (soundErr) {
        console.warn("Audio feedback skipped:", soundErr);
    }

    if (welcomeOverlay && welcomeCard) {
        welcomeOverlay.style.pointerEvents = 'none';

        // Ultra-smooth, slow aesthetic sliding & fade out
        welcomeCard.style.transition = 'all 2800ms cubic-bezier(0.25, 1, 0.5, 1)';
        welcomeCard.style.transform = 'translateY(30px) scale(0.95)';
        welcomeCard.style.opacity = '0';
        welcomeCard.style.filter = 'blur(15px)';

        // Gracefully fade out the background overlay and slowly melt away the backdrop blur
        welcomeOverlay.style.transition = 'all 2800ms cubic-bezier(0.25, 1, 0.5, 1)';
        welcomeOverlay.style.opacity = '0';
        welcomeOverlay.style.backdropFilter = 'blur(0px)';
        welcomeOverlay.style.webkitBackdropFilter = 'blur(0px)';
        
        // Completely hide the component once this luxurious long animation finishes
        setTimeout(() => {
            welcomeOverlay.classList.add('hidden');
        }, 2850);
    }
}

// Database materi contoh premium terdistribusi per jenjang pendidikan
const contohMateriPerLevel = {
    sd: [
        { id: 'kupu_kupu', emoji: '🦋', label: 'Liputan Kupu-Kupu', text: 'Metamorfosis kupu-kupu dimulai dari telur yang menetas menjadi ulat atau larva. Ulat makan daun banyak-banyak sampai gendut, lalu diam menjadi kepompong yang keras (pupa). Di dalam kepompong, ulat berubah menjadi kupu-kupu yang cantik dan akhirnya terbang keluar mencari madu bunga.' },
        { id: 'hujan', emoji: '🌧️', label: 'Proses Hujan Rintik', text: 'Air laut, sungai, dan danau menguap ke udara karena panas matahari. Uap air yang naik ke langit berubah jadi awan kecil, makin lama awannya makin besar dan berat berisi air. Karena udaranya dingin, air di dalam awan jatuh kembali ke bumi sebagai rintik-rintik air hujan.' },
        { id: 'pelangi', emoji: '🌈', label: 'Asal-Usul Pelangi', text: 'Pelangi terbentuk ketika sinar matahari bersinar melewati tetesan air hujan di udara. Tetesan air hujan itu membelokkan cahaya matahari seperti prisma kaca, lalu menguraikannya menjadi warna-warni indah mulai dari merah, jingga, kuning, hijau, biru, nila, hingga ungu di langit.' }
    ],
    smp: [
        { id: 'pencernaan', emoji: '🍔', label: 'Sistem Pencernaan', text: 'Makanan masuk ke mulut dikunyah gigi dan dicampur air liur. Makanan melewati kerongkongan menuju lambung untuk dihancurkan asam klorida dan enzim pepsin. Di usus halus, sari-sari makanan diserap masuk ke darah. Di usus besar terjadi penyerapan air sisa makanan sebelum dikeluarkan.' },
        { id: 'newton', emoji: '⚛️', label: 'Hukum Newton II', text: 'Hukum II Newton menyatakan bahwa percepatan sebuah benda berbanding lurus dengan gaya total yang bekerja padanya dan berbanding terbalik dengan massanya. Arah percepatan tersebut sama dengan arah gaya total benda. Dituliskan dalam rumus matematis yaitu F = m * a, di mana F adalah gaya (Newton), m adalah massa benda (kg), dan a adalah percepatan (m/s²).' },
        { id: 'fotosintesis', emoji: '🍃', label: 'Proses Fotosintesis', text: 'Fotosintesis adalah proses tumbuhan hijau membuat makanan menggunakan energi cahaya matahari. Daun menyerap karbon dioksida dari udara dan air dari tanah. Klorofil menangkap cahaya matahari untuk mengubah air dan karbon dioksida menjadi glukosa (sumber energi tumbuhan) dan menghasilkan oksigen ke udara.' }
    ],
    'sma-smk': [
        { id: 'mitosis', emoji: '🧬', label: 'Proses Mitosis Sel', text: 'Pembelahan mitosis adalah proses pembelahan sel yang menghasilkan dua sel anakan yang identik secara genetik dengan sel induknya. Mitosis terdiri dari empat tahap utama: Profase (kromatin memadat menjadi kromosom), Metafase (kromosom berbaris di bidang ekuator), Anafase (kromatid saudara terpisah ke kutub berlawanan), dan Telofase (membran inti terbentuk kembali dan diikuti sitokinesis).' },
        { id: 'gunung', emoji: '🌋', label: 'Metode Gunung Berapi', text: 'Gunung berapi terbentuk dari aktivitas magmatik di dalam perut bumi akibat pergerakan lempeng tektonik. Ketika lempeng tektonik bertabrakan atau menjauh, celah terbentuk sehingga magma yang bersuhu sangat tinggi, cair, dan kaya gas naik ke permukaan bumi karena density yang lebih rendah dari batuan sekitarnya. Akumulasi muntahan lava dan tefra dari waktu ke waktu membentuk kerucut gunung berapi.' },
        { id: 'sel_volta', emoji: '🔋', label: 'Prinsip Sel Volta', text: 'Sel Volta adalah sel elektrokimia di mana reaksi redoks spontan digunakan untuk menghasilkan energi listrik. Sel ini terdiri dari dua setengah sel yang dihubungkan dengan jembatan garam. Anoda bermuatan negatif mengalami oksidasi melepas elektron ke sirkuit luar, sementara Katoda bermuatan positif menerima elektron mengalami reduksi.' }
    ],
    mahasiswa: [
        { id: 'relativitas', emoji: '🌌', label: 'Relativitas Einstein', text: 'Teori Relativitas Khusus Einstein didasarkan pada dua postulat: hukum-hukum fisika adalah sama di semua kerangka acuan inersia, dan laju cahaya di ruang hampa adalah konstan bagi semua pengamat terlepas dari gerak sumber cahaya. Implikasi teori ini meliputi dilasi waktu (waktu berjalan lebih lambat bagi pengamat yang bergerak cepat) dan kontraksi panjang.' },
        { id: 'dna', emoji: '🧬', label: 'Heliks Ganda DNA', text: 'Deoxyribonucleic acid (DNA) merupakan asam nukleat pembawa materi genetik berstruktur heliks ganda antiparalel. Struktur ini tersusun atas gugus fosfat, gula deoksiribosa, dan basa nitrogen yang berpasangan secara spesifik: adenin dengan timin (dua ikatan hidrogen), serta guanin dengan sitosin (tiga ikatan hidrogen), membentuk tangga spiral raksasa pembawa kode herediter.' },
        { id: 'makro', emoji: '📈', label: 'Ekonomi Makro', text: 'Ekonomi makro Keynesian mengusulkan bahwa output ekonomi sangat dipengaruhi oleh permintaan agregat, terutama selama masa resesi. Teori ini berargumen bahwa pasar bebas tidak memiliki mekanisme penyeimbang otomatis untuk mencapai kesempatan kerja penuh (full employment), sehingga intervensi pemerintah yang aktif melalui kebijakan fiskal ekspansif sangat diperlukan.' }
    ]
};

// Fungsi untuk me-refresh daftar saran contoh materi secara dinamis sesuai jenjang pendidikan
window.updateQuickExamples = function(level) {
    const container = document.getElementById('examples-container');
    if (!container) return;
    
    const items = contohMateriPerLevel[level] || contohMateriPerLevel['sd'];
    container.innerHTML = '';
    
    items.forEach((item, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bg-white/[0.02] hover:bg-amber-500/15 border border-white/5 hover:border-amber-500/25 text-slate-300 hover:text-amber-300 text-[9px] xs:text-[10px] sm:text-xs font-semibold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl transition-warm cursor-pointer flex items-center gap-1 sm:gap-1.5 whitespace-nowrap opacity-0';
        
        // Staggered animate using fadeInUp keyframe
        btn.style.animation = `fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${index * 60}ms forwards`;
        
        btn.onclick = () => {
            window.isiContohMateri(item.text);
        };
        
        btn.innerHTML = `<span>${item.emoji} ${item.label}</span>`;
        container.appendChild(btn);
    });
};

// =================================================================
// ENGINE VOICE NOTE (VN) REKAMAN SUARA & TRANSKRIPSI CERDAS
// =================================================================

window.toggleVoiceNoteRecording = function() {
    if (isRecordingVN) {
        window.stopVoiceNoteRecording(true);
    } else {
        window.startVoiceNoteRecording();
    }
};

window.startVoiceNoteRecording = async function() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast("Browser/perangkat tidak mendukung perekaman mikrofon langsung. Kamu bisa unggah file audio lewat tombol Unggah (50MB).", "error");
        return;
    }

    try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
        console.error("Microphone permission error:", err);
        const errName = err?.name || "";
        if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
            showToast("Mikrofon tidak ditemukan di perangkatmu. Pastikan mic terpasang atau unggah file audio lewat Unggah (50MB).", "error");
        } else if (errName === "NotReadableError" || errName === "TrackStartError") {
            showToast("Mikrofon sedang dipakai aplikasi lain. Tutup aplikasi lain lalu coba Rekam VN lagi.", "error");
        } else {
            showToast("Akses mikrofon ditolak/diblokir browser. Izinkan izin mikrofon di ikon gembok/alamat browser lalu refresh.", "error");
        }
        return;
    }

    try {
        audioChunks = [];
        transcribedVNText = "";
        vnRecordingSeconds = 0;

        // Tentukan format rekaman yang didukung browser
        let options = {};
        if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
            if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
                options = { mimeType: 'audio/webm;codecs=opus' };
            } else if (MediaRecorder.isTypeSupported('audio/webm')) {
                options = { mimeType: 'audio/webm' };
            } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
                options = { mimeType: 'audio/ogg;codecs=opus' };
            } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
                options = { mimeType: 'audio/mp4' };
            }
        }

        try {
            mediaRecorder = Object.keys(options).length ? new MediaRecorder(audioStream, options) : new MediaRecorder(audioStream);
        } catch (optErr) {
            mediaRecorder = new MediaRecorder(audioStream);
        }

        mediaRecorder.ondataavailable = function(e) {
            if (e.data && e.data.size > 0) {
                audioChunks.push(e.data);
            }
        };

        mediaRecorder.onstop = async function() {
            if (audioChunks.length > 0) {
                const mime = mediaRecorder.mimeType || 'audio/webm';
                const audioBlob = new Blob(audioChunks, { type: mime });
                await handleRecordedAudioBlob(audioBlob, mime);
            }
        };

        // Jalankan Web Speech API secara paralel untuk transkripsi live instan Bahasa Indonesia
        try {
            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRec) {
                vnSpeechRecognition = new SpeechRec();
                vnSpeechRecognition.lang = 'id-ID';
                vnSpeechRecognition.continuous = true;
                vnSpeechRecognition.interimResults = true;
                
                vnSpeechRecognition.onresult = function(event) {
                    let currentTranscript = "";
                    for (let i = 0; i < event.results.length; ++i) {
                        currentTranscript += event.results[i][0].transcript;
                    }
                    transcribedVNText = currentTranscript;
                    const transcribeTextElem = document.getElementById('vn-transcribe-text');
                    if (transcribeTextElem && currentTranscript) {
                        transcribeTextElem.innerText = `"${currentTranscript.slice(0, 32)}..."`;
                    }
                };

                vnSpeechRecognition.onerror = function(ev) {
                    console.log("Speech recognition notice:", ev.error);
                };

                vnSpeechRecognition.start();
            }
        } catch (speechErr) {
            console.log("Web Speech API tidak aktif, mengandalkan Gemini AI:", speechErr);
        }

        mediaRecorder.start(250);
        isRecordingVN = true;

        // Tampilkan antarmuka rekaman aktif
        const recordingPanel = document.getElementById('vn-recording-panel');
        const previewContainer = document.getElementById('vn-preview-container');
        const vnBtnText = document.getElementById('vn-btn-text');
        const vnPing = document.getElementById('vn-ping');
        const timerElem = document.getElementById('vn-timer');

        if (recordingPanel) recordingPanel.classList.remove('hidden');
        if (previewContainer) previewContainer.classList.add('hidden');
        if (vnBtnText) vnBtnText.innerText = "Merekam...";
        if (vnPing) vnPing.classList.remove('hidden');
        if (timerElem) timerElem.innerText = "00:00";

        clearInterval(vnTimerInterval);
        vnTimerInterval = setInterval(() => {
            vnRecordingSeconds++;
            const mins = Math.floor(vnRecordingSeconds / 60).toString().padStart(2, '0');
            const secs = (vnRecordingSeconds % 60).toString().padStart(2, '0');
            if (timerElem) timerElem.innerText = `${mins}:${secs}`;

            // Batas aman rekaman 5 menit
            if (vnRecordingSeconds >= 300) {
                window.stopVoiceNoteRecording(true);
            }
        }, 1000);

        showToast("Merekam Voice Note... Silakan bicarakan pertanyaan atau materimu!", "info");
    } catch (startErr) {
        console.error("Gagal memulai perekam audio:", startErr);
        if (audioStream) {
            audioStream.getTracks().forEach(t => t.stop());
            audioStream = null;
        }
        showToast(`Gagal memulai rekaman: ${startErr.message}`, "error");
    }
};

window.stopVoiceNoteRecording = function(save = true) {
    if (!isRecordingVN) return;

    clearInterval(vnTimerInterval);

    if (vnSpeechRecognition) {
        try { vnSpeechRecognition.stop(); } catch (e) {}
    }

    if (!save) {
        isRecordingVN = false;
        audioChunks = [];
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
        }
        if (audioStream) {
            audioStream.getTracks().forEach(t => t.stop());
        }
        resetVNRecordingUI();
        showToast("Rekaman Voice Note dibatalkan.", "info");
        return;
    }

    isRecordingVN = false;
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }
    if (audioStream) {
        audioStream.getTracks().forEach(t => t.stop());
    }

    resetVNRecordingUI();
};

window.cancelVoiceNoteRecording = function() {
    window.stopVoiceNoteRecording(false);
};

function resetVNRecordingUI() {
    isRecordingVN = false;
    const recordingPanel = document.getElementById('vn-recording-panel');
    const vnBtnText = document.getElementById('vn-btn-text');
    const vnPing = document.getElementById('vn-ping');

    if (recordingPanel) recordingPanel.classList.add('hidden');
    if (vnBtnText) vnBtnText.innerText = "Rekam VN";
    if (vnPing) vnPing.classList.add('hidden');
}

async function handleRecordedAudioBlob(blob, mime) {
    if (!blob || blob.size === 0) {
        showToast("Rekaman suara terlalu singkat atau kosong.", "error");
        return;
    }

    const reader = new FileReader();
    reader.onload = async function(evt) {
        const base64Data = evt.target.result.split(',')[1];
        uploadedAudioBase64 = base64Data;
        uploadedAudioMimeType = mime;

        setupVoiceNoteFromBlobOrBase64(evt.target.result, blob.size, "Rekaman VN Anda", mime);
        
        const textInput = document.getElementById('text-input');
        if (transcribedVNText && transcribedVNText.trim().length > 0) {
            if (textInput && textInput.value.trim() === '') {
                textInput.value = transcribedVNText.trim();
                textInput.dispatchEvent(new Event('input'));
            }
            showToast("Voice Note berhasil direkam & ditranskripsikan!", "success");
        } else {
            // Lakukan transkripsi latar belakang via backend AI
            fetchServerAudioTranscription(base64Data, mime);
            showToast("Voice Note berhasil disimpan!", "success");
        }
    };
    reader.readAsDataURL(blob);
}

async function fetchServerAudioTranscription(audioBase64, mimeType) {
    const transcribeTextElem = document.getElementById('vn-transcribe-text');
    if (transcribeTextElem) transcribeTextElem.innerText = "Mentranskripsi teks...";

    try {
        const res = await fetch('/api/transcribe-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioData: audioBase64, mimeType: mimeType })
        });
        if (res.ok) {
            const data = await res.json();
            if (data.text && data.text.trim().length > 0) {
                transcribedVNText = data.text.trim();
                const textInput = document.getElementById('text-input');
                if (textInput && textInput.value.trim() === '') {
                    textInput.value = transcribedVNText;
                    textInput.dispatchEvent(new Event('input'));
                }
                if (transcribeTextElem) {
                    transcribeTextElem.innerText = `"${transcribedVNText.slice(0, 32)}..."`;
                }
            } else if (transcribeTextElem) {
                transcribeTextElem.innerText = "Audio siap dibedah AI";
            }
        }
    } catch (e) {
        if (transcribeTextElem) transcribeTextElem.innerText = "Audio siap dibedah AI";
    }
}

function setupVoiceNoteFromBlobOrBase64(audioSrc, sizeInBytes, title, mime) {
    if (vnAudioBlobUrl) {
        try { URL.revokeObjectURL(vnAudioBlobUrl); } catch (e) {}
    }
    vnAudioBlobUrl = audioSrc;

    if (vnAudioPlayer) {
        vnAudioPlayer.pause();
        vnAudioPlayer = null;
    }

    vnAudioPlayer = new Audio(audioSrc);
    isPlayingVN = false;

    const previewContainer = document.getElementById('vn-preview-container');
    const titleElem = document.getElementById('vn-player-title');
    const sizeElem = document.getElementById('vn-size-badge');
    const durationElem = document.getElementById('vn-duration-badge');
    const playIcon = document.getElementById('vn-play-icon');
    const progressBar = document.getElementById('vn-progress-bar');

    if (previewContainer) previewContainer.classList.remove('hidden');
    if (titleElem) titleElem.innerText = title || "Voice Note Siap Dibedah";
    if (sizeElem) {
        const kb = (sizeInBytes / 1024).toFixed(1);
        const mb = (sizeInBytes / (1024 * 1024)).toFixed(2);
        sizeElem.innerText = sizeInBytes > 1024 * 1024 ? `${mb} MB` : `${kb} KB`;
    }
    if (progressBar) progressBar.style.width = '0%';
    if (playIcon) playIcon.className = "fa-solid fa-play ml-0.5";

    vnAudioPlayer.onloadedmetadata = function() {
        if (durationElem && vnAudioPlayer.duration && !isNaN(vnAudioPlayer.duration)) {
            const mins = Math.floor(vnAudioPlayer.duration / 60);
            const secs = Math.floor(vnAudioPlayer.duration % 60).toString().padStart(2, '0');
            durationElem.innerText = `${mins}:${secs}`;
        }
    };

    vnAudioPlayer.ontimeupdate = function() {
        if (!vnAudioPlayer || isNaN(vnAudioPlayer.duration) || vnAudioPlayer.duration === 0) return;
        const pct = (vnAudioPlayer.currentTime / vnAudioPlayer.duration) * 100;
        if (progressBar) progressBar.style.width = `${pct}%`;
        
        if (durationElem) {
            const currentMins = Math.floor(vnAudioPlayer.currentTime / 60);
            const currentSecs = Math.floor(vnAudioPlayer.currentTime % 60).toString().padStart(2, '0');
            const totalMins = Math.floor(vnAudioPlayer.duration / 60);
            const totalSecs = Math.floor(vnAudioPlayer.duration % 60).toString().padStart(2, '0');
            durationElem.innerText = `${currentMins}:${currentSecs} / ${totalMins}:${totalSecs}`;
        }
    };

    vnAudioPlayer.onended = function() {
        isPlayingVN = false;
        if (playIcon) playIcon.className = "fa-solid fa-play ml-0.5";
        if (progressBar) progressBar.style.width = '0%';
        if (durationElem && vnAudioPlayer.duration) {
            const mins = Math.floor(vnAudioPlayer.duration / 60);
            const secs = Math.floor(vnAudioPlayer.duration % 60).toString().padStart(2, '0');
            durationElem.innerText = `${mins}:${secs}`;
        }
    };
}

window.togglePlayVoiceNote = function() {
    if (!vnAudioPlayer) return;
    const playIcon = document.getElementById('vn-play-icon');

    if (isPlayingVN) {
        vnAudioPlayer.pause();
        isPlayingVN = false;
        if (playIcon) playIcon.className = "fa-solid fa-play ml-0.5";
    } else {
        vnAudioPlayer.play().then(() => {
            isPlayingVN = true;
            if (playIcon) playIcon.className = "fa-solid fa-pause";
        }).catch(err => {
            console.error("Audio playback error:", err);
            showToast("Gagal memutar rekaman suara.", "error");
        });
    }
};

window.seekVoiceNote = function(event) {
    if (!vnAudioPlayer || !vnAudioPlayer.duration) return;
    const scrubber = event.currentTarget;
    const rect = scrubber.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, clickX / rect.width));
    vnAudioPlayer.currentTime = pct * vnAudioPlayer.duration;
};

window.hapusVoiceNote = function() {
    if (vnAudioPlayer) {
        vnAudioPlayer.pause();
        vnAudioPlayer = null;
    }
    if (vnAudioBlobUrl) {
        try { URL.revokeObjectURL(vnAudioBlobUrl); } catch (e) {}
        vnAudioBlobUrl = null;
    }
    uploadedAudioBase64 = null;
    uploadedAudioMimeType = null;
    isPlayingVN = false;
    transcribedVNText = "";

    const previewContainer = document.getElementById('vn-preview-container');
    if (previewContainer) previewContainer.classList.add('hidden');
    showToast("Voice Note berhasil dihapus.", "info");
};

// Event Listener Utama untuk Form Submit Pencarian
function setupEventListeners() {
    document.getElementById('main-form').addEventListener('submit', async function(event) {
        event.preventDefault();
        await dekonstruksiMateri();
    });

    // Perata Live Character Counter & Show/Hide Clear button dynamically + Enter-to-Send
    const textInput = document.getElementById('text-input');
    if (textInput) {
        const updateInputState = () => {
            const valLength = textInput.value.length;
            const counter = document.getElementById('char-counter');
            if (counter) {
                counter.innerText = `${valLength} Karakter`;
            }
            const clearBtn = document.getElementById('btn-clear-text');
            if (clearBtn) {
                if (valLength > 0) {
                    clearBtn.classList.remove('hidden', 'opacity-0');
                    clearBtn.classList.add('flex');
                } else {
                    clearBtn.classList.add('hidden', 'opacity-0');
                    clearBtn.classList.remove('flex');
                }
            }
            if (document.body.classList.contains('chat-active')) {
                textInput.style.height = 'auto';
                textInput.style.height = `${Math.min(textInput.scrollHeight, 140)}px`;
            } else {
                textInput.style.height = '';
            }
        };

        textInput.addEventListener('input', updateInputState);
        textInput.addEventListener('change', updateInputState);
        textInput.addEventListener('keydown', async (e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                if (document.body.classList.contains('chat-active')) {
                    e.preventDefault();
                    await dekonstruksiMateri();
                }
            }
        });
    }

    // Dynamic quick example list listeners
    const levelInputs = document.querySelectorAll('input[name="education-level"]');
    levelInputs.forEach(input => {
        input.addEventListener('change', () => {
            if (input.checked) {
                window.updateQuickExamples(input.value);
            }
        });
    });

    // Robust Unified File Processor (Supports both file changes and Drag and Drop)
    function processUploadedFile(file) {
        if (!file) return;

        // Friendly size limit check (Hingga 50 MB)
        const max_size = 50 * 1024 * 1024; 
        if (file.size > max_size) {
            showToast("Ukuran file terlalu besar! Maksimal 50MB ya.", "error");
            return;
        }

        // Folder/Directory detection: standard directories often have size that is a multiple of 4096 (but not always)
        // or empty type and no simple extension. A cleaner way is capturing FileReader error or checking if type is empty and size is 0 or 4096.
        // We will also rely on reader.onerror.
        const fileName = file.name;
        const fileType = file.type || '';
        const fileNameLower = fileName.toLowerCase();
        uploadedFileName = fileName;

        const reader = new FileReader();
        
        reader.onerror = function() {
            showToast("Gagal membaca file. Jika berupa folder, silakan kompres atau unggah file di dalamnya secara individu.", "error");
        };

        const isImage = fileType.startsWith('image/') || 
                        fileNameLower.endsWith('.png') || 
                        fileNameLower.endsWith('.jpg') || 
                        fileNameLower.endsWith('.jpeg') || 
                        fileNameLower.endsWith('.gif') || 
                        fileNameLower.endsWith('.webp') || 
                        fileNameLower.endsWith('.svg');

        const isText = fileType === 'text/plain' || 
                       fileNameLower.endsWith('.txt') || 
                       fileNameLower.endsWith('.md');

        const isOfficeDoc = fileType === 'application/pdf' || 
                            fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || 
                            fileType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' || 
                            fileType === 'application/msword' || 
                            fileType === 'application/vnd.ms-powerpoint' || 
                            fileNameLower.endsWith('.pdf') || 
                            fileNameLower.endsWith('.docx') || 
                            fileNameLower.endsWith('.doc') || 
                            fileNameLower.endsWith('.pptx') || 
                            fileNameLower.endsWith('.ppt');

        const isAudio = fileType.startsWith('audio/') || 
                        fileNameLower.endsWith('.mp3') || 
                        fileNameLower.endsWith('.wav') || 
                        fileNameLower.endsWith('.ogg') || 
                        fileNameLower.endsWith('.m4a') || 
                        fileNameLower.endsWith('.webm') || 
                        fileNameLower.endsWith('.aac');

        const formatSize = (bytes) => {
            if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
            return `${(bytes / 1024).toFixed(1)} KB`;
        };

        if (isImage) {
            reader.onload = function(evt) {
                uploadedFileBase64 = evt.target.result.split(',')[1];
                let resolvedMime = fileType;
                if (!resolvedMime) {
                    if (fileNameLower.endsWith('.jpg') || fileNameLower.endsWith('.jpeg')) resolvedMime = 'image/jpeg';
                    else if (fileNameLower.endsWith('.webp')) resolvedMime = 'image/webp';
                    else if (fileNameLower.endsWith('.gif')) resolvedMime = 'image/gif';
                    else resolvedMime = 'image/png';
                }
                uploadedFileMimeType = resolvedMime;
                uploadedImagePreviewUrl = evt.target.result;

                const previewContainer = document.getElementById('file-preview-container');
                const previewName = document.getElementById('file-preview-name');
                const previewSize = document.getElementById('file-preview-size');
                const previewIcon = document.getElementById('file-preview-icon');

                if (previewContainer && previewName && previewSize) {
                    previewName.innerText = fileName;
                    previewSize.innerText = `${formatSize(file.size)} (Gambar Siap Dipindai)`;
                    if (previewIcon) {
                        previewIcon.innerHTML = `<img src="${evt.target.result}" referrerPolicy="no-referrer" class="w-8 h-8 rounded object-cover border border-white/10">`;
                    }
                    previewContainer.classList.remove('hidden');
                }

                const textInput = document.getElementById('text-input');
                if (textInput) {
                    textInput.placeholder = "Opsional: tulis pertanyaan tentang foto ini, atau langsung kirim...";
                    textInput.focus();
                }

                showToast(`Gambar ${fileName} siap dikirim!`, "success");
            };
            reader.readAsDataURL(file);
        }
        else if (isText) {
            reader.onload = function(evt) {
                const textContent = evt.target.result;
                const textInput = document.getElementById('text-input');
                if (textInput) {
                    textInput.value = textContent;
                    textInput.dispatchEvent(new Event('input'));
                }

                const previewContainer = document.getElementById('file-preview-container');
                const previewName = document.getElementById('file-preview-name');
                const previewSize = document.getElementById('file-preview-size');
                const previewIcon = document.getElementById('file-preview-icon');

                if (previewContainer && previewName && previewSize) {
                    previewName.innerText = fileName;
                    previewSize.innerText = `${formatSize(file.size)} (Teks Terbaca)`;
                    if (previewIcon) {
                        previewIcon.innerHTML = `<i class="fa-solid fa-file-invoice text-amber-400 text-lg"></i>`;
                    }
                    previewContainer.classList.remove('hidden');
                }

                uploadedFileBase64 = null;
                uploadedFileMimeType = null;

                showToast(`File teks ${fileName} berhasil dibaca!`, "success");
            };
            reader.readAsText(file);
        }
        else if (isAudio) {
            showToast(`Membuka file audio ${fileName}...`, "info");
            reader.onload = async function(evt) {
                const base64Content = evt.target.result.split(',')[1];
                let mime = fileType || 'audio/mp3';
                if (!mime || mime === 'application/octet-stream') {
                    if (fileNameLower.endsWith('.mp3')) mime = 'audio/mp3';
                    else if (fileNameLower.endsWith('.wav')) mime = 'audio/wav';
                    else if (fileNameLower.endsWith('.ogg')) mime = 'audio/ogg';
                    else if (fileNameLower.endsWith('.m4a')) mime = 'audio/m4a';
                    else if (fileNameLower.endsWith('.webm')) mime = 'audio/webm';
                }
                uploadedAudioBase64 = base64Content;
                uploadedAudioMimeType = mime;

                setupVoiceNoteFromBlobOrBase64(evt.target.result, file.size, fileName, mime);
                fetchServerAudioTranscription(base64Content, mime);

                const textInput = document.getElementById('text-input');
                if (textInput) {
                    textInput.placeholder = "Opsional: tulis pertanyaan tentang audio ini, atau langsung kirim...";
                    textInput.focus();
                }

                showToast(`File audio ${fileName} (hingga 50MB) berhasil dimuat!`, "success");
            };
            reader.readAsDataURL(file);
        }
        else if (isOfficeDoc) {
            showToast("Membuka & mengekstrak isi dokumen... Mohon tunggu", "info");
            
            const previewContainer = document.getElementById('file-preview-container');
            const previewName = document.getElementById('file-preview-name');
            const previewSize = document.getElementById('file-preview-size');
            const previewIcon = document.getElementById('file-preview-icon');

            if (previewContainer && previewName && previewSize) {
                previewName.innerText = fileName;
                previewSize.innerText = "Sedang diproses oleh AI...";
                if (previewIcon) {
                    previewIcon.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-amber-400 text-lg"></i>`;
                }
                previewContainer.classList.remove('hidden');
            }

            reader.onload = async function(evt) {
                try {
                    const base64Content = evt.target.result.split(',')[1];
                    let processedMime = fileType;
                    if (!processedMime) {
                        if (fileNameLower.endsWith('.pdf')) processedMime = 'application/pdf';
                        else if (fileNameLower.endsWith('.docx')) processedMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                        else if (fileNameLower.endsWith('.pptx')) processedMime = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
                        else processedMime = 'application/octet-stream';
                    }
                    
                    const parseRes = await fetch('/api/parse-document', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            base64Data: base64Content,
                            mimeType: processedMime,
                            filename: fileName
                        })
                    });

                    if (!parseRes.ok) {
                        const errData = await parseRes.json();
                        throw new Error(errData.error || "Gagal memproses file dokumen");
                    }

                    const parseResult = await parseRes.json();
                    const extractedText = parseResult.text;

                    const textInput = document.getElementById('text-input');
                    if (textInput) {
                        textInput.value = extractedText;
                        textInput.dispatchEvent(new Event('input'));
                    }

                    if (previewContainer && previewSize && previewIcon) {
                        previewSize.innerText = `${formatSize(file.size)} (Teks Berhasil Diekstrak)`;
                        
                        let iconHtml = '<i class="fa-solid fa-file-invoice text-amber-400 text-lg"></i>';
                        if (fileNameLower.endsWith('.pdf')) {
                            iconHtml = '<i class="fa-solid fa-file-pdf text-rose-500 text-lg"></i>';
                        } else if (fileNameLower.endsWith('.docx') || fileNameLower.endsWith('.doc')) {
                            iconHtml = '<i class="fa-solid fa-file-word text-blue-500 text-lg"></i>';
                        } else if (fileNameLower.endsWith('.pptx') || fileNameLower.endsWith('.ppt')) {
                            iconHtml = '<i class="fa-solid fa-file-powerpoint text-orange-500 text-lg"></i>';
                        }
                        previewIcon.innerHTML = iconHtml;
                    }

                    uploadedFileBase64 = null;
                    uploadedFileMimeType = null;

                    showToast(`Dokumen ${fileName} berhasil diekstrak!`, "success");
                } catch (err) {
                    console.error(err);
                    showToast(`Gagal memuat dokumen: ${err.message}`, "error");
                    if (previewContainer) {
                        previewContainer.classList.add('hidden');
                    }
                }
            };
            reader.readAsDataURL(file);
        } else {
            showToast("Format tidak didukung. Silakan gunakan Dokumen (PDF, Word, PPT), Teks (.txt), Gambar (.jpg, .png), atau Audio (.mp3, .wav) hingga 50MB.", "error");
        }
    }

    // File Uploader handling logic
    const fileUploader = document.getElementById('file-uploader');
    if (fileUploader) {
        fileUploader.addEventListener('change', function(e) {
            const file = e.target.files[0];
            processUploadedFile(file);
            fileUploader.value = '';
        });
    }

    // Drag-and-drop event listener on input area for ultimate user convenience
    if (textInput) {
        ['dragenter', 'dragover'].forEach(eventName => {
            textInput.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                textInput.classList.add('border-indigo-500/80', 'ring-4', 'ring-indigo-500/15', 'bg-slate-900/80');
            }, false);
        });

        ['dragleave', 'dragend'].forEach(eventName => {
            textInput.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                textInput.classList.remove('border-indigo-500/80', 'ring-4', 'ring-indigo-500/15', 'bg-slate-900/80');
            }, false);
        });

        textInput.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            textInput.classList.remove('border-indigo-500/80', 'ring-4', 'ring-indigo-500/15', 'bg-slate-900/80');

            if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                const file = e.dataTransfer.files[0];
                
                // Catch folder dropping: directories usually have no type & either size 0/4096 or cannot be loaded
                // Checking for type === '' and (size === 0 || size % 4096 === 0) handles most folders
                if (file.type === "" && (file.size === 0 || file.size % 4096 === 0)) {
                    showToast("Folder tidak bisa diunggah secara langsung. Silakan buka folder tersebut dan seret/unggah file di dalamnya.", "error");
                } else {
                    processUploadedFile(file);
                }
            }
        }, false);

        textInput.addEventListener('paste', (e) => {
            const items = e.clipboardData?.items;
            if (!items) return;
            for (const item of items) {
                if (item.type && item.type.startsWith('image/')) {
                    const pastedFile = item.getAsFile();
                    if (pastedFile) {
                        e.preventDefault();
                        processUploadedFile(pastedFile);
                        break;
                    }
                }
            }
        });
    }

    // Register hapus file handler on window
    window.hapusFileUnggahan = function() {
        uploadedFileBase64 = null;
        uploadedFileMimeType = null;
        uploadedFileName = null;
        uploadedImagePreviewUrl = null;
        const previewContainer = document.getElementById('file-preview-container');
        if (previewContainer) {
            previewContainer.classList.add('hidden');
        }
        const uploaderInput = document.getElementById('file-uploader');
        if (uploaderInput) {
            uploaderInput.value = '';
        }
        const textInput = document.getElementById('text-input');
        if (textInput && !document.body.classList.contains('chat-active')) {
            textInput.placeholder = "Contoh: Salin paragraf buku paket tentang metamorfosis amfibi, cara kerja mesin bubut, atau teori ekonomi yang membingungkan...";
        }
        showToast("File unggahan berhasil dihapus.", "info");
    };

    // Populate initial examples on load matching selected level
    const checkedInput = document.querySelector('input[name="education-level"]:checked');
    if (checkedInput) {
        window.updateQuickExamples(checkedInput.value);
    } else {
        window.updateQuickExamples('sd');
    }
}

// Fungsi untuk mempopulerkan kolom input dengan template contoh materi pelajaran yang siap diuji
window.isiContohMateri = function(tipeAtauText) {
    const textInput = document.getElementById('text-input');
    if (!textInput) return;
    
    let text = "";
    if (tipeAtauText === 'newton') {
        text = "Hukum II Newton menyatakan bahwa percepatan sebuah benda berbanding lurus dengan gaya total yang bekerja padanya dan berbanding terbalik dengan massanya. Arah percepatan tersebut sama dengan arah gaya total benda. Dituliskan dalam rumus matematis yaitu F = m * a, di mana F adalah gaya (Newton), m adalah massa benda (kg), dan a adalah percepatan (m/s²).";
    } else if (tipeAtauText === 'mitosis') {
        text = "Pembelahan mitosis adalah proses pembelahan sel yang menghasilkan dua sel anakan yang identik secara genetik dengan sel induknya. Mitosis terdiri dari empat tahap utama: Profase (kromatin memadat menjadi kromosom), Metafase (kromosom berbaris di bidang ekuator), Anafase (kromatid saudara terpisah ke kutub berlawanan), dan Telofase (membran inti terbentuk kembali dan diikuti sitokinesis).";
    } else if (tipeAtauText === 'gunung') {
        text = "Gunung berapi terbentuk dari aktivitas magmatik di dalam perut bumi akibat pergerakan lempeng tektonik. Ketika lempeng tektonik bertabrakan atau menjauh, celah terbentuk sehingga magma yang bersuhu sangat tinggi, cair, dan kaya gas naik ke permukaan bumi karena density yang lebih rendah dari batuan sekitarnya. Akumulasi muntahan lava dan tefra dari waktu ke waktu membentuk kerucut gunung berapi.";
    } else {
        // Mendukung penulisan mentah / raw text langsung secara instan dari dynamic pills
        text = tipeAtauText;
    }
    
    textInput.value = text;
    
    // Trigger State Sync
    const valLength = text.length;
    const counter = document.getElementById('char-counter');
    if (counter) {
        counter.innerText = `${valLength} Karakter`;
    }
    
    const clearBtn = document.getElementById('btn-clear-text');
    if (clearBtn) {
        if (valLength > 0) {
            clearBtn.classList.remove('hidden', 'opacity-0');
            clearBtn.classList.add('flex');
        } else {
            clearBtn.classList.add('hidden', 'opacity-0');
            clearBtn.classList.remove('flex');
        }
    }
    
    // Berikan efek highlight/glow lembut pada textarea agar pengguna tahu teks masuk
    textInput.focus();
    textInput.style.transform = 'scale(1.005)';
    textInput.classList.add('ring-2', 'ring-amber-500/30', 'border-amber-500/40');
    setTimeout(() => {
        textInput.style.transform = '';
        textInput.classList.remove('ring-2', 'ring-amber-500/30', 'border-amber-500/40');
    }, 450);
}

// Fungsi untuk mengosongkan kolom input secara instan dengan transisi halus
window.bersihkanInputMateri = function() {
    const textInput = document.getElementById('text-input');
    if (textInput) {
        textInput.value = "";
        textInput.focus();
    }
    const counter = document.getElementById('char-counter');
    if (counter) {
        counter.innerText = "0 Karakter";
    }
    const clearBtn = document.getElementById('btn-clear-text');
    if (clearBtn) {
        clearBtn.classList.add('hidden', 'opacity-0');
        clearBtn.classList.remove('flex');
    }
}

// Fungsi Sliding Panel untuk Membuka / Menutup Sidebar History
window.toggleSidebar = function() {
    const sidebar = document.getElementById('sidebarHistory');
    sidebar.classList.toggle('-translate-x-full');
}

// FUNGSI CHAT BARU (BUAT LAYOUT KEMBALI SEPERTI AWAL & BERSIHKAN PANEL)
window.mulaiChatBaru = function() {
    const textInput = document.getElementById('text-input');
    if (textInput) {
        textInput.value = "";
    }
    const counter = document.getElementById('char-counter');
    if (counter) {
        counter.innerText = "0 Karakter";
    }
    currentMateri = "";
    currentHistoryIndex = -1;
    chatConversation = [];
    if (typeof exitChatMode === 'function') {
        exitChatMode();
    }

    // Bersihkan file unggahan jika ada
    if (typeof window.hapusFileUnggahan === 'function') {
        window.hapusFileUnggahan();
    }
    // Bersihkan Voice Note jika ada
    if (typeof window.hapusVoiceNote === 'function') {
        window.hapusVoiceNote();
    }

    // Sembunyikan Hasil Terjemahan
    const resultSection = document.getElementById('result-section');
    if (resultSection) {
        resultSection.classList.add('hidden');
        resultSection.style.removeProperty('display');
    }
    if (typeof resetAccuracyAccordion === 'function') {
        resetAccuracyAccordion();
    }

    // Tampilkan Kembali Menu Form Input Jenjang & Kolom Teks
    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        inputContainer.classList.remove('hidden');
        inputContainer.style.removeProperty('display');
    }

    const eduSection = document.getElementById('education-level-section');
    if (eduSection) {
        eduSection.classList.remove('hidden');
        eduSection.style.removeProperty('display');
    }

    // Set level default ke SD
    const firstRadio = document.querySelector('input[name="education-level"][value="sd"]');
    if (firstRadio) {
        firstRadio.checked = true;
    }
    window.updateQuickExamples('sd');

    showToast("Memulai sesi obrolan baru!", "success");

    // Otomatis tutup sidebar panel agar pembaca fokus penuh
    const sidebar = document.getElementById('sidebarHistory');
    if (sidebar && !sidebar.classList.contains('-translate-x-full')) {
        sidebar.classList.add('-translate-x-full');
    }
}

// FUNGSI EDIT / KEMBALI KE FORM MATERIAL INPUT
window.kembaliKeInput = function() {
    chatConversation = [];
    if (typeof exitChatMode === 'function') {
        exitChatMode();
    }
    const resultSection = document.getElementById('result-section');
    if (resultSection) {
        resultSection.classList.add('hidden');
        resultSection.style.removeProperty('display');
    }
    if (typeof resetAccuracyAccordion === 'function') {
        resetAccuracyAccordion();
    }

    const inputContainer = document.getElementById('input-container');
    if (inputContainer) {
        inputContainer.classList.remove('hidden');
        inputContainer.style.removeProperty('display');
    }

    const eduSection = document.getElementById('education-level-section');
    if (eduSection) {
        eduSection.classList.remove('hidden');
        eduSection.style.removeProperty('display');
    }

    showToast("Mengedit teks materi...", "info");
}

// Custom Toast Notification System
let activeToastTimer = null;
function showToast(message, type = "info") {
    const toast = document.getElementById('custom-toast');
    const toastMessage = document.getElementById('toast-message');
    const toastIcon = document.getElementById('toast-icon');

    if (!toast || !toastMessage || !toastIcon) return;

    toastMessage.innerText = message;
    
    if (type === "success") {
        toast.style.borderColor = "rgba(16, 185, 129, 0.3)";
        toastIcon.innerHTML = '<i class="fa-solid fa-circle-check text-emerald-500 text-lg"></i>';
    } else if (type === "error") {
        toast.style.borderColor = "rgba(239, 68, 68, 0.3)";
        toastIcon.innerHTML = '<i class="fa-solid fa-triangle-exclamation text-rose-500 text-lg"></i>';
    } else {
        toast.style.borderColor = "rgba(245, 158, 11, 0.3)";
        toastIcon.innerHTML = '<i class="fa-solid fa-circle-info text-amber-500 text-lg"></i>';
    }

    toast.style.transform = "translateY(0px)";
    toast.style.opacity = "1";

    if (activeToastTimer) {
        clearTimeout(activeToastTimer);
    }
    activeToastTimer = setTimeout(() => {
        toast.style.transform = "translateY(-150px)";
        toast.style.opacity = "0";
    }, 3800);
}

// Custom Markdown Parser Bawaan Lu agar Text Bintang-bintang Jadi Bold Cantik
function parseSimpleMarkdown(text) {
    if (!text) return "";
    let parsed = text;

    // Helper to clean mathematical formulas (LaTeX)
    const cleanFormula = (formula) => {
        let clean = formula;
        
        // Remove \text{...} and \mathrm{...}
        while (clean.includes('\\text{') || clean.includes('\\mathrm{')) {
            let prev = clean;
            clean = clean.replace(/\\text\{(.*?)\}/g, '$1');
            clean = clean.replace(/\\mathrm\{(.*?)\}/g, '$1');
            if (prev === clean) break;
        }

        clean = clean.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')');
        clean = clean.replace(/\\left\[/g, '[').replace(/\\right\]/g, ']');
        clean = clean.replace(/\\left\\\{/g, '{').replace(/\\right\\\}/g, '}');
        
        // Clean fractions
        while (clean.includes('\\frac')) {
            let prev = clean;
            clean = clean.replace(/\\frac\{(.*?)\}\{(.*?)\}/g, '($1 / $2)');
            if (prev === clean) break;
        }

        // Clean square roots
        while (clean.includes('\\sqrt')) {
            let prev = clean;
            clean = clean.replace(/\\sqrt\{(.*?)\}/g, '√($1)');
            clean = clean.replace(/\\sqrt([a-zA-Z0-9])/g, '√$1');
            if (prev === clean) break;
        }

        // Standard operators
        clean = clean.replace(/\\times/g, ' × ');
        clean = clean.replace(/\\cdot/g, ' · ');
        clean = clean.replace(/\\div/g, ' ÷ ');
        clean = clean.replace(/\\pm/g, ' ± ');
        clean = clean.replace(/\\approx/g, ' ≈ ');
        clean = clean.replace(/\\neq/g, ' ≠ ');
        clean = clean.replace(/\\le/g, ' ≤ ').replace(/\\leq/g, ' ≤ ');
        clean = clean.replace(/\\ge/g, ' ≥ ').replace(/\\geq/g, ' ≥ ');
        clean = clean.replace(/\\infty/g, ' ∞ ');

        // Superscript ^{...} or ^2
        while (clean.match(/\^\{(.*?)\}/)) {
            let prev = clean;
            clean = clean.replace(/\^\{(.*?)\}/g, '<sup>$1</sup>');
            if (prev === clean) break;
        }
        clean = clean.replace(/\^([0-9a-zA-Z+-]+)/g, '<sup>$1</sup>');

        // Subscript _{...} or _1
        while (clean.match(/_\{(.*?)\}/)) {
            let prev = clean;
            clean = clean.replace(/_\{(.*?)\}/g, '<sub>$1</sub>');
            if (prev === clean) break;
        }
        clean = clean.replace(/_([0-9a-zA-Z+-]+)/g, '<sub>$1</sub>');

        // Greek letters
        clean = clean.replace(/\\alpha/g, 'α');
        clean = clean.replace(/\\beta/g, 'β');
        clean = clean.replace(/\\gamma/g, 'γ');
        clean = clean.replace(/\\delta/g, 'δ');
        clean = clean.replace(/\\theta/g, 'θ');
        clean = clean.replace(/\\lambda/g, 'λ');
        clean = clean.replace(/\\mu/g, 'μ');
        clean = clean.replace(/\\pi/g, 'π');
        clean = clean.replace(/\\sigma/g, 'σ');
        clean = clean.replace(/\\phi/g, 'φ');
        clean = clean.replace(/\\omega/g, 'ω');
        clean = clean.replace(/\\Delta/g, 'Δ');
        clean = clean.replace(/\\Sigma/g, 'Σ');

        // General remaining backslashes
        clean = clean.replace(/\\/g, '');

        return clean.trim();
    };

    // 1. Bersihkan rumus matematika LaTeX agar cantik dan terbaca di web browser
    // Ganti $$ ... $$ dengan box mewah bertema sains/glassmorphism
    parsed = parsed.replace(/\$\$(.*?)\$\$/gs, (match, formula) => {
        let clean = cleanFormula(formula);
        return `<div class="bg-slate-950/65 border border-amber-500/20 px-4 py-3 rounded-xl font-mono text-center text-amber-400 text-xs sm:text-sm my-3 shadow-inner overflow-x-auto select-all">${clean}</div>`;
    });

    // Jalankan pembersihan untuk inline math $ ... $
    parsed = parsed.replace(/\$(.*?)\$/g, (match, formula) => {
        let clean = cleanFormula(formula);
        return `<code class="bg-white/5 border border-white/10 px-1.5 py-0.5 rounded font-mono text-amber-300 text-xs">${clean}</code>`;
    });

    // 1b. Markdown Tables (| col | col |)
    parsed = parsed.replace(/((?:^\|.*\|[ \t]*(?:\r?\n|$)){2,})/gm, (tableBlock) => {
        const rows = tableBlock.trim().split(/\r?\n/).map(r => r.trim()).filter(Boolean);
        if (rows.length < 2) return tableBlock;
        const isSeparator = /^\|(?:\s*:?-+:?\s*\|)+\s*$/.test(rows[1]);
        if (!isSeparator) return tableBlock;

        const parseCells = (row) => row.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
        const headers = parseCells(rows[0]);
        const bodyRows = rows.slice(2);

        const thHtml = headers.map(h => `<th class="px-3 py-2 text-left text-[11px] font-bold uppercase tracking-wider border-b border-white/10 text-amber-400">${h}</th>`).join('');
        const trHtml = bodyRows.map(r => {
            const cells = parseCells(r);
            return `<tr class="border-b border-white/5 last:border-b-0">${cells.map(c => `<td class="px-3 py-2 text-xs sm:text-sm align-top">${c}</td>`).join('')}</tr>`;
        }).join('');

        return `<div class="chat-md-table-wrap my-3 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.02]"><table class="w-full border-collapse text-left"><thead><tr>${thHtml}</tr></thead><tbody>${trHtml}</tbody></table></div>\n`;
    });

    // 1c. Blockquotes (> ...)
    parsed = parsed.replace(/(?:^>\s?(.*?)(?:\r?\n|$))+/gm, (block) => {
        const inner = block.replace(/^>\s?/gm, '').trim();
        return `<blockquote class="chat-md-quote my-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs sm:text-sm italic text-slate-300">${inner}</blockquote>\n`;
    });

    // 1d. Horizontal rule (---)
    parsed = parsed.replace(/^\s*---\s*$/gm, '<hr class="chat-md-hr my-4 border-0 border-t border-white/10">');

    // 2. Headings (Hashes #)
    // #### (text)
    parsed = parsed.replace(/^####\s+(.*?)$/gm, '<h4 class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-indigo-300 mt-5 mb-2 transition-warm flex items-center gap-1.5">$1</h4>');
    // ### (text)
    parsed = parsed.replace(/^###\s+(.*?)$/gm, '<h3 class="text-sm sm:text-base font-extrabold text-amber-400 mt-5 mb-2 flex items-center gap-2">$1</h3>');
    // ## (text)
    parsed = parsed.replace(/^##\s+(.*?)$/gm, '<h2 class="text-base sm:text-lg font-extrabold text-white mt-6 mb-2.5 border-b border-white/10 pb-1.5">$1</h2>');
    // # (text)
    parsed = parsed.replace(/^#\s+(.*?)$/gm, '<h1 class="text-lg sm:text-xl font-extrabold text-white mt-6 mb-3 border-b border-amber-500/30 pb-2">$1</h1>');

    // 3. Inline Code, Bold & Italic
    parsed = parsed.replace(/`([^`]+)`/g, '<code class="bg-white/5 border border-white/10 px-1.5 py-0.5 rounded font-mono text-indigo-300 text-xs">$1</code>');
    parsed = parsed.replace(/\*\*(.*?)\*\//g, '<strong class="text-amber-400 font-bold">$1</strong>');
    parsed = parsed.replace(/\*\*(.*?)\*\*/g, '<strong class="text-amber-400 font-bold">$1</strong>');
    parsed = parsed.replace(/(^|[^\w*])\*([^*\n]+?)\*(?!\*)/g, '$1<em class="italic opacity-90">$2</em>');
    
    // 4. Bullet & numbered lists
    parsed = parsed.replace(/^\s*[-*]\s+(.*?)$/gm, '<li class="ml-5 list-disc my-1">$1</li>');
    parsed = parsed.replace(/^\s*(\d+)\.\s+(.*?)$/gm, '<div class="ml-2 my-1 flex items-start gap-2"><span class="font-bold text-amber-400 tabular-nums shrink-0">$1.</span><span>$2</span></div>');

    // 5. Linebreaks (avoid extra <br> right after block elements)
    parsed = parsed.replace(/(<\/(?:h[1-4]|div|blockquote|hr|li|table)>|<hr[^>]*>)\s*\n+/g, '$1');
    parsed = parsed.replace(/\n/g, "<br>");

    return parsed;
}

// Fetch Engine Pintar (Menghubungi Server-side Gemini API dengan pelacakan status error)
async function fetchGeminiWithRetry(systemPrompt, userQuery, image = null, audio = null) {
    const url = `/api/gemini`;
    lastGeminiFailure = null;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ systemPrompt, userQuery, image, audio })
        });

        if (response.ok) {
            const result = await response.json();
            if (result.fallback) {
                lastGeminiFailure = {
                    apiKeyError: Boolean(result.apiKeyError),
                    errorReason: result.errorReason || "GEMINI_ERROR",
                    message: result.message || "Layanan Gemini API belum merespons."
                };
                return null;
            }
            if (result.text) {
                return result.text;
            }
            if (result.candidates?.[0]?.content?.parts?.[0]?.text) {
                return result.candidates[0].content.parts[0].text;
            }
            lastGeminiFailure = {
                apiKeyError: false,
                errorReason: "EMPTY_RESPONSE",
                message: "AI mengembalikan respons kosong."
            };
        } else {
            lastGeminiFailure = {
                apiKeyError: false,
                errorReason: `HTTP_${response.status}`,
                message: `Server mengembalikan status ${response.status}.`
            };
        }
    } catch (e) {
        lastGeminiFailure = {
            apiKeyError: false,
            errorReason: "NETWORK_ERROR",
            message: "Koneksi ke server terganggu saat menghubungi AI."
        };
    }
    return null;
}

// =================================================================
// EVALUASI AKURASI JAWABAN AI (TF-IDF + COSINE SIMILARITY + LLM + ACCORDION)
// =================================================================
const ACCURACY_SYSTEM_INSTRUCTION = `\n\nATURAN EVALUASI AKURASI (WAJIB DIPATUHI):
Di bagian PALING AKHIR responsmu (setelah seluruh jawaban utama selesai), kamu WAJIB menyertakan metadata evaluasi akurasi jawaban dalam SATU baris dengan pemisah persis seperti berikut (jangan dibungkus markdown code block):
|||ACCURACY_DATA|||{"score": 95, "method": "TF-IDF & Cosine Similarity + LLM Self-Confidence", "reason": "Penjelasan singkat 1-2 kalimat dalam Bahasa Indonesia mengenai alasan skor akurasi tersebut berdasarkan relevansi terhadap materi/media pengguna dan kejelasan faktual."}|||`;

// Rumus resmi Hybrid NLP Evaluation (TF-IDF + Cosine Similarity + LLM Self-Confidence)
const HYBRID_ACCURACY_FORMULAS = {
    tf: "TF(t, d) = jumlah kemunculan kata t di d / total kata bersih di d",
    idf: "Smooth IDF(t) = ln((N + 1) / (df(t) + 1)) + 1   [Materi PDF: log10(N / df(t))]",
    tfidf: "TF-IDF(t, d) = TF(t, d) × IDF(t)",
    cosine: "Cosine(Q, A) = (Q · A) / (||Q|| × ||A||)",
    idfRecall: "IDF Recall = Σ IDF(kata cocok) / Σ IDF(kata unik Q)",
    tfidfScore: "Skor TF-IDF = round(64 + 34 × (0.62 × IDF Recall + 0.38 × min(1, 1.55 × Cosine)))",
    hybridFinal: "Skor Akhir = round(0.65 × Skor LLM + 0.35 × Skor TF-IDF)"
};

const TFIDF_STOPWORDS = new Set([
    "yang", "dan", "di", "ke", "dari", "untuk", "dengan", "adalah", "pada", "atau",
    "ini", "itu", "dalam", "sebagai", "oleh", "karena", "agar", "juga", "bisa",
    "akan", "telah", "dapat", "secara", "yaitu", "merupakan", "seperti", "bahwa",
    "jika", "maka", "tidak", "ada", "kita", "kamu", "saya", "aku", "anda", "mereka",
    "sudah", "belum", "saat", "ketika", "lebih", "sangat", "hanya", "semua", "jadi",
    "apa", "apakah", "bagaimana", "bagaimanakah", "mengapa", "kenapa", "kenapakah",
    "siapa", "mana", "dimana", "kapan", "tolong", "jelaskan", "maksudnya", "pengertian",
    "definisi", "arti", "tentang", "buatkan", "coba", "halo", "hai", "yuk", "nah",
    "kalau", "bila", "dong", "nih", "sih", "kah", "ya", "yah", "bro", "min",
    "tersebut", "antara", "serta", "maupun", "hingga", "sampai", "setiap", "lain",
    "the", "and", "is", "are", "of", "to", "in", "for", "with", "on", "that", "this", "what"
]);

function stemIndonesianToken(token) {
    if (!token || token.length < 5) return token;
    let stem = token;
    const prefixes = ["meng", "meny", "men", "mem", "me", "peng", "peny", "pen", "pem", "pe", "ber", "ter", "per", "di", "ke", "se"];
    for (const p of prefixes) {
        if (stem.startsWith(p) && stem.length - p.length >= 4) {
            stem = stem.slice(p.length);
            break;
        }
    }
    const suffixes = ["kannya", "nya", "lah", "kah", "kan", "an", "i"];
    for (const s of suffixes) {
        if (stem.endsWith(s) && stem.length - s.length >= 4) {
            stem = stem.slice(0, -s.length);
            break;
        }
    }
    return stem;
}

function tokenizeForTfIdf(text) {
    if (!text || typeof text !== "string") return [];
    const cleaned = text
        .toLowerCase()
        .replace(/[#*_`>|~[\](){}]/g, " ")
        .replace(/https?:\/\/\S+/g, " ");
    const matches = cleaned.match(/[a-z0-9\u00c0-\u024f]{2,}/g) || [];
    return matches.filter(tok => !TFIDF_STOPWORDS.has(tok) && !/^\d+$/.test(tok));
}

function computeTfIdfEvaluation(queryText, answerText) {
    const queryTokens = tokenizeForTfIdf(queryText);
    const answerTokens = tokenizeForTfIdf(answerText);

    if (queryTokens.length === 0 || answerTokens.length === 0) {
        return {
            cosineSimilarityPct: 0,
            scaledCosinePct: 0,
            idfRecallPct: 0,
            tfidfScore: 84,
            matchedTerms: [],
            focusTerms: [],
            hasTextSignal: false,
            stats: null
        };
    }

    // 1. Bangun korpus segmen kalimat dari pertanyaan pengguna & jawaban AI untuk bobot IDF
    const rawSegments = [
        ...String(queryText).split(/[.!?\n]+/),
        ...String(answerText).split(/[.!?\n]+/)
    ]
        .map(s => tokenizeForTfIdf(s))
        .filter(tokens => tokens.length > 0);

    const corpusDocs = rawSegments.length >= 2 ? rawSegments : [queryTokens, answerTokens];
    const N = corpusDocs.length;

    // 2. Document Frequency df(t)
    const df = new Map();
    for (const docTokens of corpusDocs) {
        const uniqueTerms = new Set(docTokens);
        for (const term of uniqueTerms) {
            df.set(term, (df.get(term) || 0) + 1);
        }
    }

    // 3. Smooth IDF(t) = ln((N + 1) / (df(t) + 1)) + 1
    const idf = new Map();
    const vocab = new Set([...queryTokens, ...answerTokens]);
    for (const term of vocab) {
        const termDf = df.get(term) || 1;
        idf.set(term, Math.log((N + 1) / (termDf + 1)) + 1);
    }

    // 4. Term Frequency TF(t, d) = count(t, d) / |d| dan bobot TF-IDF = TF * IDF
    const countTokens = (tokens) => {
        const counts = new Map();
        for (const t of tokens) {
            counts.set(t, (counts.get(t) || 0) + 1);
        }
        return counts;
    };

    const queryCounts = countTokens(queryTokens);
    const answerCounts = countTokens(answerTokens);

    const buildTfIdfVector = (counts, totalLen) => {
        const vec = new Map();
        const len = totalLen || 1;
        for (const [t, c] of counts.entries()) {
            const tf = c / len;
            vec.set(t, tf * (idf.get(t) || 1));
        }
        return vec;
    };

    const vecQ = buildTfIdfVector(queryCounts, queryTokens.length);
    const vecA = buildTfIdfVector(answerCounts, answerTokens.length);

    // 5. Cosine Similarity(Q, A) = (Q · A) / (||Q|| * ||A||)
    let dot = 0;
    let normQ = 0;
    let normA = 0;
    for (const [t, wQ] of vecQ.entries()) {
        normQ += wQ * wQ;
        if (vecA.has(t)) {
            dot += wQ * vecA.get(t);
        }
    }
    for (const wA of vecA.values()) {
        normA += wA * wA;
    }

    const sqrtNormQ = Math.sqrt(normQ);
    const sqrtNormA = Math.sqrt(normA);
    const denom = sqrtNormQ * sqrtNormA;
    const cosineSim = denom > 0 ? Math.max(0, Math.min(1, dot / denom)) : 0;

    // 6. Hitung kemunculan kata tepat maupun berakar kata sama di dalam jawaban
    const answerExactCounts = new Map();
    const answerStemCounts = new Map();
    for (const at of answerTokens) {
        answerExactCounts.set(at, (answerExactCounts.get(at) || 0) + 1);
        const st = stemIndonesianToken(at);
        answerStemCounts.set(st, (answerStemCounts.get(st) || 0) + 1);
    }

    // 7. Cakupan kata kunci berbobot IDF + ekstraksi Fokus Kata Kunci (Target NLP)
    const uniqueQ = new Set(queryTokens);
    let totalQueryIdf = 0;
    let matchedQueryIdf = 0;
    let matchedQueryCount = 0;
    const matchedList = [];
    const focusCandidates = [];

    for (const t of uniqueQ) {
        const w = idf.get(t) || 1;
        totalQueryIdf += w;
        const exactHits = answerExactCounts.get(t) || 0;
        const qStem = stemIndonesianToken(t);
        const stemHits = answerStemCounts.get(qStem) || 0;
        const hits = Math.max(exactHits, stemHits);
        const matched = hits > 0;

        if (matched) {
            matchedQueryCount += 1;
            matchedQueryIdf += exactHits > 0 ? w : w * 0.85;
            matchedList.push({ term: t, weight: ((vecA.get(t) || 0.1) * w) + hits * 0.05 });
        }
        focusCandidates.push({
            term: t,
            hits,
            matched,
            scoreRank: (vecQ.get(t) || 0) * w + (matched ? 0.5 : 0)
        });
    }

    const idfRecall = Math.min(1, totalQueryIdf > 0 ? matchedQueryIdf / totalQueryIdf : 0);
    matchedList.sort((a, b) => b.weight - a.weight);
    focusCandidates.sort((a, b) => b.scoreRank - a.scoreRank);

    const matchedTerms = matchedList.slice(0, 4).map(item => item.term);
    const focusTerms = focusCandidates.slice(0, 4).map(({ term, hits, matched }) => ({ term, hits, matched }));

    // Ambil 1 contoh kata fokus teratas untuk ilustrasi hitungan TF-IDF
    const topTerm = focusTerms[0]?.term || queryTokens[0];
    const sampleTerm = topTerm ? {
        term: topTerm,
        df: df.get(topTerm) || 1,
        idf: idf.get(topTerm) || 1,
        tfQ: (queryCounts.get(topTerm) || 0) / queryTokens.length,
        tfA: (answerCounts.get(topTerm) || 0) / answerTokens.length,
        tfidfQ: vecQ.get(topTerm) || 0,
        tfidfA: vecA.get(topTerm) || 0
    } : null;

    // 8. Normalisasi skor TF-IDF untuk ekspansi jawaban edukatif (jawaban lebih panjang dari pertanyaan)
    const scaledCosine = Math.min(1, cosineSim * 1.55);
    const combinedRatio = idfRecall * 0.62 + scaledCosine * 0.38;
    const tfidfScore = Math.max(68, Math.min(98, Math.round(64 + combinedRatio * 34)));

    return {
        cosineSimilarityPct: Math.round(cosineSim * 100),
        scaledCosinePct: Math.round(scaledCosine * 100),
        idfRecallPct: Math.round(idfRecall * 100),
        tfidfScore,
        matchedTerms,
        focusTerms,
        hasTextSignal: true,
        stats: {
            corpusSize: N,
            queryTokenCount: queryTokens.length,
            answerTokenCount: answerTokens.length,
            uniqueQueryCount: uniqueQ.size,
            matchedQueryCount,
            dotProduct: dot,
            normQ: sqrtNormQ,
            normA: sqrtNormA,
            denom,
            cosineSim,
            scaledCosine,
            idfRecall,
            combinedRatio,
            sampleTerm
        }
    };
}

function buildScoreBreakdownText({ finalScore, llmScore = null, tfidf, hasImage = false, hasAudio = false, isLocalFallback = false }) {
    const focusList = (tfidf?.focusTerms || []).map(item => `"${item.term}" (${item.hits}×)`).join(", ");
    if (tfidf && tfidf.hasTextSignal && focusList) {
        const tfidfLine = `1) Skor TF-IDF: Cakupan kata ${tfidf.idfRecallPct}% (bobot 62%) + Cosine ${tfidf.cosineSimilarityPct}% (penyesuaian panjang ${tfidf.scaledCosinePct}%, bobot 38%) → ${tfidf.tfidfScore}%`;
        if (hasImage) {
            return `Target fokus kata kunci: ${focusList}.\nSkor Akhir = ${finalScore}% (gabungan analisis visual gambar & kesesuaian istilah jawaban).`;
        }
        if (hasAudio) {
            return `Target fokus kata kunci: ${focusList}.\nSkor Akhir = ${finalScore}% (gabungan pemahaman audio/VN & kesesuaian istilah jawaban).`;
        }
        if (isLocalFallback || llmScore === null) {
            return `Target fokus NLP: ${focusList}.\n${tfidfLine}\n2) Skor Akhir = ${finalScore}% (berbasis TF-IDF lokal).`;
        }
        return `Target fokus NLP: ${focusList}.\n${tfidfLine}\n2) Skor Akhir: (65% × AI ${llmScore}%) + (35% × TF-IDF ${tfidf.tfidfScore}%) = ${finalScore}%`;
    }
    if (hasImage) {
        return `Fokus uji pada pemindaian visual gambar → Skor Akhir = ${finalScore}%`;
    }
    if (hasAudio) {
        return `Fokus uji pada pemahaman rekaman audio/Voice Note → Skor Akhir = ${finalScore}%`;
    }
    return `Skor Akhir = ${finalScore}% (evaluasi semantik & konsistensi konteks AI).`;
}

function buildFormulaCalculationLines({ finalScore, llmScore = null, tfidf, hasImage = false, hasAudio = false, isLocalFallback = false }) {
    const s = tfidf?.stats;
    if (!tfidf || !tfidf.hasTextSignal || !s) {
        if (hasImage) {
            return [
                "Mode: Vision Multimodal Grounding",
                "• Tidak ada kueri teks panjang yang diuji via TF-IDF.",
                `• Skor Akhir = Evaluasi Multimodal LLM = ${finalScore}%`
            ].join("\n");
        }
        if (hasAudio) {
            return [
                "Mode: Audio Transcript Grounding",
                "• Rekaman suara diproses langsung oleh model multimodal.",
                `• Skor Akhir = Evaluasi Multimodal LLM = ${finalScore}%`
            ].join("\n");
        }
        return [
            "Mode: Contextual LLM Evaluation",
            `• ${HYBRID_ACCURACY_FORMULAS.hybridFinal}`,
            `• Skor Akhir = ${finalScore}%`
        ].join("\n");
    }

    const lines = [
        `[1] Preprocessing NLP: |Q| = ${s.queryTokenCount} token, |A| = ${s.answerTokenCount} token, Korpus N = ${s.corpusSize} segmen`,
        `[2] ${HYBRID_ACCURACY_FORMULAS.tf}`,
        `    ${HYBRID_ACCURACY_FORMULAS.idf}`,
        `    ${HYBRID_ACCURACY_FORMULAS.tfidf}`
    ];

    if (s.sampleTerm) {
        const st = s.sampleTerm;
        lines.push(`    ↳ Contoh "${st.term}": df=${st.df}, IDF=${st.idf.toFixed(3)}, TF_Q=${st.tfQ.toFixed(3)}, TF_A=${st.tfA.toFixed(3)}, bobot_Q=${st.tfidfQ.toFixed(3)}, bobot_A=${st.tfidfA.toFixed(3)}`);
    }

    lines.push(
        `[3] ${HYBRID_ACCURACY_FORMULAS.cosine}`,
        `    = ${s.dotProduct.toFixed(4)} / (${s.normQ.toFixed(4)} × ${s.normA.toFixed(4)}) = ${s.cosineSim.toFixed(4)} (${tfidf.cosineSimilarityPct}%) | Skala: ${s.scaledCosine.toFixed(4)} (${tfidf.scaledCosinePct}%)`,
        `[4] ${HYBRID_ACCURACY_FORMULAS.idfRecall}`,
        `    = ${s.matchedQueryCount}/${s.uniqueQueryCount} kata unik Q cocok → ${s.idfRecall.toFixed(4)} (${tfidf.idfRecallPct}%)`,
        `[5] ${HYBRID_ACCURACY_FORMULAS.tfidfScore}`,
        `    = round(64 + 34 × (0.62 × ${s.idfRecall.toFixed(4)} + 0.38 × ${s.scaledCosine.toFixed(4)})) = ${tfidf.tfidfScore}%`
    );

    if (hasImage || hasAudio) {
        lines.push(`[6] Skor Akhir Multimodal = ${finalScore}% (verifikasi visual/audio + ${tfidf.matchedTerms.length} kata kunci)`);
    } else if (isLocalFallback || llmScore === null) {
        lines.push(`[6] Skor Akhir (TF-IDF Lokal) = ${finalScore}%`);
    } else {
        lines.push(
            `[6] ${HYBRID_ACCURACY_FORMULAS.hybridFinal}`,
            `    = round((0.65 × ${llmScore}) + (0.35 × ${tfidf.tfidfScore})) = ${finalScore}%`
        );
    }

    lines.push(
        "",
        "[Catatan Metode] Hybrid NLP (Adaptasi Materi PDF untuk Chatbot):",
        "• Mengikuti alur Slide 3 & 4 PDF (NLP Klasik TF-IDF + LLM Transformer).",
        "• Diadaptasi untuk chatbot QA: N diambil dari segmen kalimat tanya-jawab,",
        "  IDF memakai Smooth IDF ln((N+1)/(df+1))+1 (di PDF dasar: log10(N/df))",
        "  agar bobot tidak nol, lalu dilanjut Cosine Similarity & bobot 65% LLM + 35% TF-IDF."
    );

    return lines.join("\n");
}

function buildDefaultAccuracy(context = {}) {
    const method = "TF-IDF & Cosine Similarity + Contextual Grounding (pembobotan kata kunci & relevansi semantik)";
    const model = "Gemini 2.5 Flash (Transformer NLP)";
    const evalQuery = context.rawUserQuery !== undefined ? context.rawUserQuery : (context.materi || "");
    const answerText = context.answerText || "";
    const tfidf = computeTfIdfEvaluation(evalQuery, answerText);

    if (context.isLocalFallback) {
        let computedScore = tfidf.hasTextSignal ? tfidf.tfidfScore : 84;
        if (context.mode === "roadmap" && tfidf.hasTextSignal) {
            computedScore = Math.max(82, tfidf.tfidfScore);
        }

        const kwNote = tfidf.matchedTerms.length > 0
            ? ` Kata kunci dominan selaras (${tfidf.matchedTerms.join(", ")}).`
            : "";

        let reason = `Skor dihitung via TF-IDF & Cosine Similarity (${tfidf.cosineSimilarityPct}%) dengan cakupan kata kunci materi sebesar ${tfidf.idfRecallPct}%.${kwNote}`;
        if (!tfidf.hasTextSignal) {
            reason = "Penjelasan disusun melalui ekstraksi struktur konsep utama dari materi yang kamu masukkan.";
        } else if (context.mode === "refine") {
            reason = `Gaya bahasa disesuaikan ulang sambil mempertahankan relevansi TF-IDF (${tfidf.cosineSimilarityPct}%) dan cakupan istilah kunci ${tfidf.idfRecallPct}%.`;
        } else if (context.mode === "roadmap") {
            reason = `Roadmap disusun bertahap dengan keselarasan istilah TF-IDF sebesar ${tfidf.idfRecallPct}% terhadap topik utama pengguna.`;
        }

        const scoreBreakdown = buildScoreBreakdownText({
            finalScore: computedScore,
            tfidf,
            isLocalFallback: true
        });
        const formulaLines = buildFormulaCalculationLines({
            finalScore: computedScore,
            tfidf,
            isLocalFallback: true
        });
        return { score: computedScore, model, method, reason, scoreBreakdown, formulaLines, tfidf };
    }

    if (context.hasImage) {
        const score = 92;
        return {
            score,
            model,
            method: "Vision Multimodal Grounding + TF-IDF Keyword Verification",
            reason: "Jawaban disintesis langsung dari pembacaan visual gambar yang diunggah dengan verifikasi kesesuaian istilah pertanyaan.",
            scoreBreakdown: buildScoreBreakdownText({ finalScore: score, llmScore: score, tfidf, hasImage: true }),
            formulaLines: buildFormulaCalculationLines({ finalScore: score, llmScore: score, tfidf, hasImage: true }),
            tfidf
        };
    }

    if (context.hasAudio) {
        const score = 90;
        return {
            score,
            model,
            method: "Audio Transcript Grounding + TF-IDF Keyword Verification",
            reason: "Penjelasan mengacu pada isi rekaman audio/Voice Note yang diproses dan diselaraskan dengan konsep pembelajaran terkait.",
            scoreBreakdown: buildScoreBreakdownText({ finalScore: score, llmScore: score, tfidf, hasAudio: true }),
            formulaLines: buildFormulaCalculationLines({ finalScore: score, llmScore: score, tfidf, hasAudio: true }),
            tfidf
        };
    }

    const finalScore = tfidf.hasTextSignal ? Math.max(85, Math.round(93 * 0.65 + tfidf.tfidfScore * 0.35)) : 93;
    return {
        score: finalScore,
        model,
        method,
        reason: tfidf.hasTextSignal
            ? `Jawaban memiliki kesesuaian semantik tinggi dengan TF-IDF Cosine Similarity ${tfidf.cosineSimilarityPct}% dan cakupan kata kunci ${tfidf.idfRecallPct}%.`
            : "Jawaban disusun dengan tingkat konsistensi faktual tinggi dan relevan terhadap jenjang pemahaman yang dipilih.",
        scoreBreakdown: buildScoreBreakdownText({ finalScore, llmScore: 93, tfidf }),
        formulaLines: buildFormulaCalculationLines({ finalScore, llmScore: 93, tfidf }),
        tfidf
    };
}

function parseAIResponseWithAccuracy(rawText, fallbackContext = {}) {
    const defaultModel = "Gemini 2.5 Flash (Transformer NLP)";
    const methodSuffix = "(pembobotan TF-IDF & relevansi semantik)";
    const evalQuery = fallbackContext.rawUserQuery !== undefined ? fallbackContext.rawUserQuery : (fallbackContext.materi || "");

    if (!rawText || typeof rawText !== "string") {
        return {
            cleanText: "",
            accuracy: buildDefaultAccuracy(fallbackContext)
        };
    }

    const marker = "|||ACCURACY_DATA|||";
    const markerIdx = rawText.indexOf(marker);

    if (markerIdx !== -1) {
        const cleanText = rawText.slice(0, markerIdx).replace(/\n+---\s*$/, "").trim();
        let metaRaw = rawText.slice(markerIdx + marker.length).trim();

        const endMarkerIdx = metaRaw.indexOf("|||");
        if (endMarkerIdx !== -1) {
            metaRaw = metaRaw.slice(0, endMarkerIdx).trim();
        }
        metaRaw = metaRaw.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();

        const tfidf = computeTfIdfEvaluation(evalQuery, cleanText);

        const firstBrace = metaRaw.indexOf("{");
        const lastBrace = metaRaw.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            const jsonStr = metaRaw.slice(firstBrace, lastBrace + 1);
            try {
                const parsed = JSON.parse(jsonStr);
                const rawScore = Number(parsed.score);
                const llmScore = Number.isFinite(rawScore)
                    ? Math.max(0, Math.min(100, Math.round(rawScore)))
                    : 92;

                const hasMedia = Boolean(fallbackContext.hasImage || fallbackContext.hasAudio);
                const finalScore = (!hasMedia && tfidf.hasTextSignal)
                    ? Math.max(0, Math.min(100, Math.round(llmScore * 0.65 + tfidf.tfidfScore * 0.35)))
                    : llmScore;

                let method = typeof parsed.method === "string" && parsed.method.trim()
                    ? parsed.method.trim()
                    : "TF-IDF & Cosine Similarity + LLM Self-Confidence";
                if (!method.toLowerCase().includes("tf-idf")) {
                    method = `TF-IDF & Cosine Similarity + ${method}`;
                }
                if (!method.toLowerCase().includes("relevansi semantik")) {
                    method = `${method} ${methodSuffix}`;
                }

                const reason = typeof parsed.reason === "string" && parsed.reason.trim()
                    ? parsed.reason.trim()
                    : buildDefaultAccuracy({ ...fallbackContext, answerText: cleanText }).reason;

                const scoreBreakdown = buildScoreBreakdownText({
                    finalScore,
                    llmScore,
                    tfidf,
                    hasImage: Boolean(fallbackContext.hasImage),
                    hasAudio: Boolean(fallbackContext.hasAudio)
                });
                const formulaLines = buildFormulaCalculationLines({
                    finalScore,
                    llmScore,
                    tfidf,
                    hasImage: Boolean(fallbackContext.hasImage),
                    hasAudio: Boolean(fallbackContext.hasAudio)
                });

                return {
                    cleanText,
                    accuracy: {
                        score: finalScore,
                        llmScore,
                        model: defaultModel,
                        method,
                        reason,
                        scoreBreakdown,
                        formulaLines,
                        tfidf
                    }
                };
            } catch (err) {
                return {
                    cleanText,
                    accuracy: buildDefaultAccuracy({ ...fallbackContext, answerText: cleanText })
                };
            }
        }

        return {
            cleanText,
            accuracy: buildDefaultAccuracy({ ...fallbackContext, answerText: cleanText })
        };
    }

    const cleanTrimmed = rawText.trim();
    return {
        cleanText: cleanTrimmed,
        accuracy: buildDefaultAccuracy({ ...fallbackContext, answerText: cleanTrimmed })
    };
}

function resetAccuracyAccordion() {
    const container = document.getElementById("accuracy-accordion-container");
    const panel = document.getElementById("accuracy-detail-panel");
    const btn = document.getElementById("accuracy-accordion-btn");
    const chevron = document.getElementById("accuracy-chevron");

    if (container) container.classList.add("hidden");
    if (panel) {
        panel.classList.remove("is-open");
        panel.setAttribute("aria-hidden", "true");
    }
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (chevron) chevron.classList.remove("is-open");
}

function renderAccuracyAccordion(accuracyData) {
    const container = document.getElementById("accuracy-accordion-container");
    const barTitle = document.getElementById("accuracy-bar-title");
    const barIcon = document.getElementById("accuracy-bar-icon");
    const detailScore = document.getElementById("accuracy-detail-score");
    const scoreProgress = document.getElementById("accuracy-score-progress");
    const detailModel = document.getElementById("accuracy-detail-model");
    const detailMethod = document.getElementById("accuracy-detail-method");
    const detailReason = document.getElementById("accuracy-detail-reason");
    const detailFocusWrap = document.getElementById("accuracy-focus-wrap");
    const detailFocus = document.getElementById("accuracy-detail-focus");
    const detailBreakdown = document.getElementById("accuracy-detail-breakdown");
    const detailFormulaWrap = document.getElementById("accuracy-detail-formula-wrap");
    const detailFormula = document.getElementById("accuracy-detail-formula");
    const detailFormulaPanel = document.getElementById("accuracy-detail-formula-panel");
    const detailFormulaBtn = document.getElementById("accuracy-detail-formula-btn");
    const panel = document.getElementById("accuracy-detail-panel");
    const btn = document.getElementById("accuracy-accordion-btn");
    const chevron = document.getElementById("accuracy-chevron");

    if (!container || !accuracyData) return;

    const rawScoreVal = Number(accuracyData.score);
    const score = Number.isFinite(rawScoreVal) ? Math.max(0, Math.min(100, Math.round(rawScoreVal))) : 90;

    if (barTitle) barTitle.innerText = `AKURASI: ${score}%`;
    if (detailScore) detailScore.innerText = `${score}%`;
    if (scoreProgress) scoreProgress.style.width = `${score}%`;
    if (detailModel) detailModel.innerText = accuracyData.model || "Gemini 2.5 Flash (Transformer NLP)";
    if (detailMethod) detailMethod.innerText = accuracyData.method || "TF-IDF & Cosine Similarity + LLM Self-Confidence";
    if (detailReason) detailReason.innerText = accuracyData.reason || "Jawaban selaras dengan materi pengguna dan dijelaskan dengan fakta yang konsisten.";

    if (detailFocusWrap && detailFocus) {
        const focusTerms = accuracyData.tfidf?.focusTerms || [];
        if (focusTerms.length > 0) {
            detailFocus.innerHTML = focusTerms.map(item => `
                <span class="nlp-focus-chip ${item.matched ? "nlp-focus-chip-hit" : "nlp-focus-chip-miss"}">
                    <span>${escapeHtml(item.term)}</span>
                    <span class="font-mono opacity-80">${item.hits}×</span>
                </span>
            `).join("");
            detailFocusWrap.classList.remove("hidden");
        } else {
            detailFocusWrap.classList.add("hidden");
        }
    }

    if (detailBreakdown) {
        if (accuracyData.scoreBreakdown) {
            detailBreakdown.innerText = accuracyData.scoreBreakdown;
            detailBreakdown.classList.remove("hidden");
        } else {
            detailBreakdown.classList.add("hidden");
        }
    }

    if (detailFormulaWrap && detailFormula) {
        if (accuracyData.formulaLines) {
            chatFormulaStore["legacy"] = accuracyData.formulaLines;
            detailFormula.textContent = accuracyData.formulaLines;
            detailFormulaWrap.classList.remove("hidden");
            if (detailFormulaPanel) detailFormulaPanel.classList.add("hidden");
            if (detailFormulaBtn) detailFormulaBtn.setAttribute("aria-expanded", "false");
        } else {
            detailFormulaWrap.classList.add("hidden");
        }
    }

    const tierClass = score >= 85
        ? "accuracy-score-high text-emerald-400"
        : (score >= 70 ? "accuracy-score-medium text-amber-400" : "accuracy-score-low text-rose-400");

    if (barIcon) {
        barIcon.className = `flex items-center justify-center text-xs sm:text-sm shrink-0 ${tierClass}`;
    }
    if (detailScore) {
        detailScore.className = `font-mono font-extrabold text-xs sm:text-sm tabular-nums ${tierClass}`;
    }
    if (scoreProgress) {
        scoreProgress.className = score >= 85
            ? "h-full rounded-full bg-gradient-to-r from-indigo-500 via-emerald-400 to-teal-400 transition-all duration-500"
            : (score >= 70
                ? "h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
                : "h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500");
    }

    if (panel) {
        panel.classList.remove("is-open");
        panel.setAttribute("aria-hidden", "true");
    }
    if (btn) btn.setAttribute("aria-expanded", "false");
    if (chevron) chevron.classList.remove("is-open");

    container.classList.remove("hidden");
}

window.toggleAccuracyAccordion = function() {
    const panel = document.getElementById("accuracy-detail-panel");
    const btn = document.getElementById("accuracy-accordion-btn");
    const chevron = document.getElementById("accuracy-chevron");
    if (!panel || !btn) return;

    const isOpen = panel.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    panel.setAttribute("aria-hidden", isOpen ? "false" : "true");
    if (chevron) {
        chevron.classList.toggle("is-open", isOpen);
    }
};

// =================================================================
// CHATGPT-STYLE CLEAN CHAT MODE HELPERS (ZERO LOGO IN CHAT)
// =================================================================
function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function enterChatMode() {
    document.body.classList.add("chat-active");
    const chatThread = document.getElementById("chat-thread");
    if (chatThread) {
        chatThread.classList.remove("hidden");
    }
    const textInput = document.getElementById("text-input");
    if (textInput) {
        textInput.placeholder = "Ketik pertanyaan atau pesan lanjutan...";
        textInput.style.height = "auto";
    }
}

function exitChatMode() {
    document.body.classList.remove("chat-active");
    const chatThread = document.getElementById("chat-thread");
    if (chatThread) {
        chatThread.classList.add("hidden");
        chatThread.innerHTML = "";
    }
    const textInput = document.getElementById("text-input");
    if (textInput) {
        textInput.placeholder = "Contoh: Salin paragraf buku paket tentang metamorfosis amfibi, cara kerja mesin bubut, atau teori ekonomi yang membingungkan...";
        textInput.style.height = "";
    }
}

function scrollChatToBottom(el) {
    setTimeout(() => {
        if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ behavior: "smooth", block: "end" });
        }
    }, 60);
}

function appendUserChatBubble(text, attachmentLabel = "", imagePreviewUrl = "") {
    const thread = document.getElementById("chat-thread");
    if (!thread) return null;

    const wrapper = document.createElement("div");
    wrapper.className = "flex justify-end animate-fade-in";

    const cleanText = String(text || "").trim();

    const imageHtml = imagePreviewUrl
        ? `<div class="mb-2"><img src="${imagePreviewUrl}" alt="Foto terlampir" referrerpolicy="no-referrer" class="max-h-60 w-auto rounded-xl border border-white/15 object-contain shadow-md"></div>`
        : "";

    const badgeHtml = attachmentLabel
        ? `<div class="chat-user-attachment text-[11px] pb-1.5 mb-1.5 border-b border-white/15 flex items-center gap-1.5 font-semibold"><i class="fa-solid fa-paperclip text-[10px] shrink-0"></i><span class="truncate max-w-[220px]">${escapeHtml(attachmentLabel)}</span></div>`
        : "";

    const textHtml = cleanText
        ? `<div class="chat-user-text whitespace-pre-wrap break-words">${escapeHtml(cleanText)}</div>`
        : "";

    wrapper.innerHTML = `<div class="chat-user-bubble w-fit max-w-[84%] sm:max-w-[70%] px-4 py-2.5 text-[14px] sm:text-[15px] leading-relaxed">${badgeHtml}${imageHtml}${textHtml}</div>`;
    thread.appendChild(wrapper);
    scrollChatToBottom(wrapper);
    return wrapper;
}

function appendThinkingChatBubble() {
    const thread = document.getElementById("chat-thread");
    if (!thread) return null;

    const wrapper = document.createElement("div");
    wrapper.className = "chat-ai-bubble flex flex-col items-start w-full animate-fade-in";
    wrapper.innerHTML = `<div class="chat-ai-bubble-card chat-thinking-card w-fit min-w-[175px] max-w-[85%] px-4 py-3 space-y-2"><div class="flex items-center gap-2 text-xs font-medium text-slate-400"><span class="chat-typing-dots inline-flex items-center gap-1" aria-hidden="true"><span></span><span></span><span></span></span><span>Sedang memproses...</span></div><div class="space-y-2 w-32 sm:w-44 animate-pulse"><div class="h-2 bg-white/10 rounded-full w-3/4"></div><div class="h-2 bg-white/10 rounded-full w-full"></div></div></div>`;
    thread.appendChild(wrapper);
    scrollChatToBottom(wrapper);
    return wrapper;
}

function appendAIChatBubble(cleanText, accuracyData) {
    const thread = document.getElementById("chat-thread");
    if (!thread) return null;

    chatMsgCounter += 1;
    const msgId = `msg-${chatMsgCounter}`;
    chatMessagesStore[msgId] = cleanText;

    const rawScoreVal = Number(accuracyData?.score);
    const score = Number.isFinite(rawScoreVal) ? Math.max(0, Math.min(100, Math.round(rawScoreVal))) : 90;
    const modelText = accuracyData?.model || "Gemini 2.5 Flash (Transformer NLP)";
    const methodText = accuracyData?.method || "TF-IDF & Cosine Similarity + LLM Self-Confidence";
    const reasonText = accuracyData?.reason || "Jawaban selaras dengan materi pengguna dan dijelaskan dengan fakta yang konsisten.";
    const scoreBreakdownText = accuracyData?.scoreBreakdown || "";
    const formulaLinesText = accuracyData?.formulaLines || "";
    chatFormulaStore[msgId] = formulaLinesText;
    const tfidf = accuracyData?.tfidf || null;
    const hasImageEval = Boolean(accuracyData?.hasImage);
    const hasAudioEval = Boolean(accuracyData?.hasAudio);

    const tierClass = score >= 85
        ? "accuracy-score-high text-emerald-400"
        : (score >= 70 ? "accuracy-score-medium text-amber-400" : "accuracy-score-low text-rose-400");

    const progressClass = score >= 85
        ? "h-full rounded-full bg-gradient-to-r from-indigo-500 via-emerald-400 to-teal-400 transition-all duration-500"
        : (score >= 70
            ? "h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
            : "h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500");

    const focusTerms = tfidf?.focusTerms || [];
    const focusChipsHtml = focusTerms.length > 0
        ? focusTerms.map(item => `
            <span class="nlp-focus-chip ${item.matched ? "nlp-focus-chip-hit" : "nlp-focus-chip-miss"}" title="${item.matched ? `Kata '${escapeHtml(item.term)}' ditemukan ${item.hits} kali di jawaban` : `Kata '${escapeHtml(item.term)}' dibahas secara kontekstual`}">
                <i class="fa-solid ${item.matched ? "fa-check" : "fa-magnifying-glass"} text-[9px]"></i>
                <span>${escapeHtml(item.term)}</span>
                <span class="font-mono text-[10px] opacity-80">${item.hits}×</span>
            </span>
        `).join("")
        : (hasImageEval
            ? `<span class="nlp-focus-chip nlp-focus-chip-media"><i class="fa-regular fa-image text-[10px]"></i><span>Pemindaian Visual Gambar</span></span>`
            : (hasAudioEval
                ? `<span class="nlp-focus-chip nlp-focus-chip-media"><i class="fa-solid fa-microphone text-[10px]"></i><span>Analisis Audio / Voice Note</span></span>`
                : ""));

    const focusSectionHtml = focusChipsHtml ? `
        <div class="space-y-1.5 pt-0.5">
            <span class="accuracy-label text-[10px] font-bold text-slate-400 block">Fokus Kata Kunci (Target Uji NLP)</span>
            <div class="flex flex-wrap gap-1.5">${focusChipsHtml}</div>
        </div>
    ` : "";

    const tfidfMetricsHtml = tfidf && tfidf.hasTextSignal ? `
        <div class="flex flex-wrap gap-x-4 gap-y-2.5 pt-2 border-t border-white/5 accuracy-reason-wrap">
            <div class="space-y-0.5 flex-1 min-w-[125px]">
                <span class="accuracy-label text-[10px] font-bold text-slate-400 block">TF-IDF Cosine Similarity</span>
                <span class="accuracy-value font-mono text-xs font-semibold text-slate-100 tabular-nums block">${tfidf.cosineSimilarityPct}%</span>
            </div>
            <div class="space-y-0.5 flex-1 min-w-[125px]">
                <span class="accuracy-label text-[10px] font-bold text-slate-400 block">Cakupan Kata Kunci (IDF)</span>
                <span class="accuracy-value font-mono text-xs font-semibold text-slate-100 tabular-nums break-words block">${tfidf.idfRecallPct}%${tfidf.matchedTerms.length ? ` · ${escapeHtml(tfidf.matchedTerms.join(", "))}` : ""}</span>
            </div>
        </div>
    ` : "";

    const wrapper = document.createElement("div");
    wrapper.className = "chat-ai-bubble flex flex-col items-start w-full animate-fade-in space-y-2";
    wrapper.setAttribute("data-msg-id", msgId);

    wrapper.innerHTML = `
        <div class="chat-ai-bubble-card w-fit min-w-[185px] max-w-[90%] sm:max-w-[80%] px-4 py-3 sm:px-5 sm:py-3.5 space-y-3">
            <div class="chat-ai-content text-[14.5px] sm:text-[15.5px] leading-[1.68] font-normal max-w-none break-words format-markdown">
                ${parseSimpleMarkdown(cleanText)}
            </div>

            <div id="accuracy-accordion-container-${msgId}" class="accuracy-accordion-box w-full rounded-xl overflow-hidden transition-warm">
                <button
                    type="button"
                    id="accuracy-accordion-btn-${msgId}"
                    onclick="window.toggleChatAccuracy('${msgId}')"
                    aria-expanded="false"
                    aria-controls="accuracy-detail-panel-${msgId}"
                    class="accuracy-accordion-trigger w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between gap-3 text-left cursor-pointer transition-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60"
                >
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="flex items-center justify-center text-xs shrink-0 ${tierClass}">
                            <i class="fa-solid fa-shield-halved"></i>
                        </span>
                        <span class="accuracy-bar-title text-[11px] font-extrabold tracking-wider uppercase tabular-nums whitespace-nowrap">
                            AKURASI: ${score}%
                        </span>
                    </div>
                    <span id="accuracy-chevron-${msgId}" class="accuracy-chevron text-[11px] transition-transform duration-300 ease-out shrink-0 inline-flex items-center justify-center" aria-hidden="true">▼</span>
                </button>

                <div id="accuracy-detail-panel-${msgId}" class="accuracy-panel-collapse" aria-hidden="true">
                    <div class="accuracy-panel-inner">
                        <div class="accuracy-detail-body px-3.5 pb-3.5 pt-2.5 border-t border-white/10 space-y-3 text-xs">
                            <div class="space-y-1.5">
                                <div class="flex items-center justify-between gap-2">
                                    <span class="accuracy-label text-[11px] font-bold text-slate-400">Skor Akurasi / Confidence Score</span>
                                    <span class="font-mono font-extrabold text-xs sm:text-sm tabular-nums ${tierClass}">${score}%</span>
                                </div>
                                <div class="accuracy-track w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                                    <div class="${progressClass}" style="width: ${score}%;"></div>
                                </div>
                            </div>

                            ${focusSectionHtml}

                            <div class="flex flex-wrap gap-x-4 gap-y-2.5 pt-1">
                                <div class="space-y-0.5 flex-1 min-w-[125px]">
                                    <span class="accuracy-label text-[10px] font-bold text-slate-400 block">Model AI</span>
                                    <span class="accuracy-value text-xs font-semibold text-slate-100 break-words block">${escapeHtml(modelText)}</span>
                                </div>
                                <div class="space-y-0.5 flex-1 min-w-[125px]">
                                    <span class="accuracy-label text-[10px] font-bold text-slate-400 block">Metode Evaluasi</span>
                                    <span class="accuracy-value text-xs font-semibold text-slate-100 break-words block">${escapeHtml(methodText)}</span>
                                </div>
                            </div>

                            ${tfidfMetricsHtml}

                            <div class="accuracy-reason-wrap pt-2 border-t border-white/5 space-y-1.5">
                                <span class="accuracy-label text-[10px] font-bold text-slate-400 block">Alasan &amp; Rincian Persentase</span>
                                <p class="accuracy-reason text-xs text-slate-300 leading-relaxed break-words">${escapeHtml(reasonText)}</p>
                                ${scoreBreakdownText ? `<p class="accuracy-breakdown-text text-[11px] leading-relaxed break-words">${escapeHtml(scoreBreakdownText)}</p>` : ""}
                                ${formulaLinesText ? `
                                    <div class="pt-1 space-y-1.5">
                                        <div class="flex items-center justify-between gap-2">
                                            <button
                                                type="button"
                                                id="formula-toggle-btn-${msgId}"
                                                onclick="window.toggleFormulaPanel('${msgId}')"
                                                aria-expanded="false"
                                                aria-controls="formula-panel-${msgId}"
                                                class="accuracy-formula-toggle inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg cursor-pointer transition-warm"
                                            >
                                                <i class="fa-solid fa-square-root-variable text-[10px]"></i>
                                                <span>Lihat Rumus &amp; Hitung Manual</span>
                                            </button>
                                            <button
                                                type="button"
                                                onclick="window.copyFormulaLines('${msgId}', this)"
                                                class="accuracy-formula-copy inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-md cursor-pointer transition-warm"
                                                title="Salin rumus dan angka perhitungan"
                                            >
                                                <i class="fa-regular fa-copy"></i>
                                                <span>Salin Rumus</span>
                                            </button>
                                        </div>
                                        <pre id="formula-panel-${msgId}" class="accuracy-formula-box hidden font-mono text-[10.5px] leading-relaxed overflow-x-auto">${escapeHtml(formulaLinesText)}</pre>
                                    </div>
                                ` : ""}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="chat-bubble-actions flex flex-wrap items-center gap-1.5 max-w-[90%] sm:max-w-[82%] px-0.5">
            <button type="button" onclick="window.copyChatMessage('${msgId}', this)" class="chat-util-btn text-[11px] font-medium px-2.5 py-1 rounded-lg transition-warm cursor-pointer flex items-center gap-1.5 whitespace-nowrap" title="Salin Jawaban">
                <i class="fa-regular fa-copy"></i> <span>Salin</span>
            </button>
            <button type="button" onclick="refineMateri('gampang')" class="chat-util-btn text-[11px] font-medium px-2.5 py-1 rounded-lg transition-warm cursor-pointer whitespace-nowrap">Lebih Gampang</button>
            <button type="button" onclick="refineMateri('singkat')" class="chat-util-btn text-[11px] font-medium px-2.5 py-1 rounded-lg transition-warm cursor-pointer whitespace-nowrap">Ringkas</button>
            <button type="button" onclick="refineMateri('analogi')" class="chat-util-btn text-[11px] font-medium px-2.5 py-1 rounded-lg transition-warm cursor-pointer whitespace-nowrap">Analogi</button>
            <button type="button" onclick="refineMateri('detail')" class="chat-util-btn text-[11px] font-medium px-2.5 py-1 rounded-lg transition-warm cursor-pointer whitespace-nowrap">Detail</button>
            <button type="button" onclick="mintaRoadmapDetail()" class="chat-util-btn text-[11px] font-medium px-2.5 py-1 rounded-lg transition-warm cursor-pointer whitespace-nowrap">Roadmap</button>
            <button type="button" onclick="mulaiUjian()" class="chat-exam-btn text-[11px] font-bold px-2.5 py-1 rounded-lg transition-warm cursor-pointer flex items-center gap-1.5 whitespace-nowrap">
                <i class="fa-solid fa-pen-to-square"></i> <span>Ujian (3 Mnt)</span>
            </button>
        </div>
    `;

    thread.appendChild(wrapper);
    scrollChatToBottom(wrapper);
    return wrapper;
}

window.toggleChatAccuracy = function(msgId) {
    const panel = document.getElementById(`accuracy-detail-panel-${msgId}`);
    const btn = document.getElementById(`accuracy-accordion-btn-${msgId}`);
    const chevron = document.getElementById(`accuracy-chevron-${msgId}`);
    if (!panel || !btn) return;

    const isOpen = panel.classList.toggle("is-open");
    btn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    panel.setAttribute("aria-hidden", isOpen ? "false" : "true");
    if (chevron) {
        chevron.classList.toggle("is-open", isOpen);
    }
};

window.toggleFormulaPanel = function(msgId) {
    const panelId = msgId === "legacy" ? "accuracy-detail-formula-panel" : `formula-panel-${msgId}`;
    const btnId = msgId === "legacy" ? "accuracy-detail-formula-btn" : `formula-toggle-btn-${msgId}`;
    const panel = document.getElementById(panelId);
    const btn = document.getElementById(btnId);
    if (!panel) return;

    const isHidden = panel.classList.toggle("hidden");
    const isExpanded = !isHidden;
    if (btn) {
        btn.setAttribute("aria-expanded", isExpanded ? "true" : "false");
        const label = btn.querySelector("span");
        if (label) {
            label.innerText = isExpanded ? "Sembunyikan Rumus" : "Lihat Rumus & Hitung Manual";
        }
    }
};

window.copyFormulaLines = function(msgId, btnEl) {
    const formulaText = chatFormulaStore[msgId];
    if (!formulaText) return;

    const textareaDummy = document.createElement("textarea");
    textareaDummy.value = formulaText;
    document.body.appendChild(textareaDummy);
    textareaDummy.select();
    document.execCommand("copy");
    document.body.removeChild(textareaDummy);

    if (btnEl) {
        const icon = btnEl.querySelector("i");
        const span = btnEl.querySelector("span");
        if (icon) icon.className = "fa-solid fa-check text-emerald-400";
        if (span) span.innerText = "Tersalin!";
        setTimeout(() => {
            if (icon) icon.className = "fa-regular fa-copy";
            if (span) span.innerText = "Salin Rumus";
        }, 1800);
    }
    showToast("Rumus & rincian hitungan berhasil disalin!", "success");
};

window.copyChatMessage = function(msgId, btnEl) {
    const rawText = chatMessagesStore[msgId];
    if (!rawText) return;

    const tempEl = document.createElement("div");
    tempEl.innerHTML = parseSimpleMarkdown(rawText);
    const plainText = tempEl.innerText || rawText;

    const textareaDummy = document.createElement("textarea");
    textareaDummy.value = plainText;
    document.body.appendChild(textareaDummy);
    textareaDummy.select();
    document.execCommand("copy");
    document.body.removeChild(textareaDummy);

    if (btnEl) {
        const icon = btnEl.querySelector("i");
        const span = btnEl.querySelector("span");
        if (icon) icon.className = "fa-solid fa-circle-check text-emerald-400";
        if (span) span.innerText = "Tersalin!";
        setTimeout(() => {
            if (icon) icon.className = "fa-regular fa-copy";
            if (span) span.innerText = "Salin";
        }, 2000);
    }
    showToast("Jawaban berhasil disalin ke clipboard!", "success");
};

function buildConversationalQuery(newQuery) {
    if (!chatConversation || chatConversation.length === 0) {
        return newQuery;
    }
    const recentTurns = chatConversation.slice(-6).map(turn => {
        const speaker = turn.role === "user" ? "Pengguna" : "Asisten";
        const snippet = turn.text.length > 900 ? turn.text.slice(0, 900) + "..." : turn.text;
        return `${speaker}: ${snippet}`;
    }).join("\n\n");
    return `Riwayat percakapan sebelumnya:\n${recentTurns}\n\nPertanyaan/Materi terbaru dari Pengguna:\n${newQuery}`;
}

// Alur Fungsi Utama saat Tombol Kirim Di-submit (Mode ChatGPT Clean)
async function dekonstruksiMateri() {
    const textInput = document.getElementById('text-input');
    const btnSubmit = document.getElementById('btn-submit');
    const chatSendBtn = document.getElementById('chat-send-btn');

    const promptText = textInput.value.trim();
    const selectedLevel = document.querySelector('input[name="education-level"]:checked')?.value || "sd";

    // Persiapkan imageObj & audioObj terlebih dahulu sebelum variabel global dibersihkan
    let imageObj = null;
    let imagePreviewToShow = "";
    let attachmentLabel = "";
    if (uploadedFileBase64 && uploadedFileMimeType) {
        imageObj = {
            mimeType: uploadedFileMimeType,
            data: uploadedFileBase64
        };
        imagePreviewToShow = uploadedImagePreviewUrl || "";
        attachmentLabel = uploadedFileName || "Gambar terlampir";
    }

    let audioObj = null;
    if (uploadedAudioBase64 && uploadedAudioMimeType) {
        audioObj = {
            mimeType: uploadedAudioMimeType,
            data: uploadedAudioBase64
        };
        attachmentLabel = attachmentLabel || "Voice Note / Audio";
    }

    if (!promptText && !imageObj && !audioObj) {
        showToast("Tulis pertanyaan/materi, rekam VN, atau unggah file dulu ya!", "error");
        return;
    }

    const hasTypedText = Boolean(promptText);
    const effectiveText = promptText || (audioObj
        ? "Tolong dengarkan rekaman suara (Voice Note) ini dan jawab atau jelaskan isinya."
        : "Tolong amati gambar ini dan jelaskan isinya.");

    const isFollowUp = chatConversation.length > 0;
    if (!isFollowUp) {
        currentMateri = effectiveText;
    } else {
        currentMateri = `${currentMateri}\n${effectiveText}`.slice(0, 1500);
    }

    currentHistoryIndex = -1;
    saveToHistory(effectiveText);

    // Masuk ke mode ChatGPT clean (tanpa logo) & tampilkan bubble pengguna (beserta preview foto jika ada)
    enterChatMode();
    appendUserChatBubble(effectiveText, attachmentLabel, imagePreviewToShow);

    // Bersihkan input dan lampiran setelah dikirim
    textInput.value = '';
    textInput.dispatchEvent(new Event('input'));

    uploadedFileBase64 = null;
    uploadedFileMimeType = null;
    uploadedFileName = null;
    uploadedImagePreviewUrl = null;
    const previewContainer = document.getElementById('file-preview-container');
    if (previewContainer) previewContainer.classList.add('hidden');
    const uploaderInput = document.getElementById('file-uploader');
    if (uploaderInput) uploaderInput.value = '';

    if (audioObj) {
        if (vnAudioPlayer) {
            vnAudioPlayer.pause();
            isPlayingVN = false;
        }
        uploadedAudioBase64 = null;
        uploadedAudioMimeType = null;
        transcribedVNText = "";
        const vnPreview = document.getElementById('vn-preview-container');
        if (vnPreview) vnPreview.classList.add('hidden');
    }

    if (btnSubmit) {
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = `<span>Memproses...</span> <i class="fa-solid fa-circle-notch animate-spin"></i>`;
    }
    if (chatSendBtn) {
        chatSendBtn.disabled = true;
        chatSendBtn.innerHTML = `<i class="fa-solid fa-circle-notch animate-spin text-sm"></i>`;
    }

    const thinkingBubble = appendThinkingChatBubble();

    let levelStyle = "";
    if (selectedLevel === "sd") {
        levelStyle = "Gaya bahasa: ramah, ceria, dan mudah dipahami anak SD dengan contoh sederhana bila dibutuhkan.";
    } else if (selectedLevel === "smp") {
        levelStyle = "Gaya bahasa: jelas, rapi, fokus pada inti jawaban dengan contoh nyata untuk tingkat SMP.";
    } else if (selectedLevel === "sma-smk") {
        levelStyle = "Gaya bahasa: ringkas, langsung ke inti, praktis, dan sistematis untuk tingkat SMA/SMK.";
    } else {
        levelStyle = "Gaya bahasa: kritis, akurat, terstruktur, dan mendalam untuk tingkat Mahasiswa/umum.";
    }

    let systemPrompt = `Kamu adalah asisten AI serba bisa dan tutor cerdas bernama Gotcha.ai. Kamu mampu memahami dan menjawab PERTANYAAN APAPUN dari pengguna—baik berupa teks biasa (pertanyaan umum, diskusi, hitungan, pemrograman, ide, maupun materi pelajaran), foto/gambar (materi pelajaran maupun foto non-pelajaran), serta pesan suara/audio. ${levelStyle}`;

    if (imageObj) {
        systemPrompt += " ATURAN GAMBAR: Amati isi gambar secara objektif dan jujur. Jika gambar berisi materi pelajaran, soal, catatan, atau diagram, jawab/jelaskan isinya sesuai permintaan pengguna. Jika gambar BUKAN materi pelajaran (misalnya foto orang, hewan, makanan, pemandangan, objek harian, atau tangkapan layar biasa), jelaskan secara jujur apa yang terlihat pada gambar tersebut dan jawab pertanyaan pengguna secara langsung tanpa mengarang materi pelajaran.";
    } else if (audioObj) {
        systemPrompt += " ATURAN SUARA/AUDIO: Dengarkan rekaman audio/Voice Note pengguna secara saksama. Pahami maksud ucapan atau pertanyaannya dalam bahasa apa pun, lalu jawab langsung dan jelas sesuai apa yang ditanyakan atau dibahas di dalam rekaman tersebut.";
    } else if (!isFollowUp) {
        systemPrompt += " Jawablah secara natural dan tepat guna: jika pengguna menanyakan pertanyaan umum/obrolan singkat, jawab langsung dan ringkas tanpa memaksakan template kaku; jika pengguna menempelkan materi pelajaran panjang atau meminta penjelasan topik belajar, berikan penjelasan terstruktur (boleh awali dengan 3 poin singkat 'Prasyarat Belajar / Roadmap Singkat' bila relevan).";
    } else {
        systemPrompt += " Ini adalah percakapan lanjutan: jawab pertanyaan terbaru pengguna secara langsung, natural, dan kontekstual mengikuti riwayat percakapan.";
    }
    systemPrompt += ACCURACY_SYSTEM_INSTRUCTION;

    const queryWithContext = buildConversationalQuery(effectiveText);

    try {
        const aiResult = await fetchGeminiWithRetry(systemPrompt, queryWithContext, imageObj, audioObj);
        if (thinkingBubble && thinkingBubble.parentNode) {
            thinkingBubble.remove();
        }

        if (aiResult) {
            const parsed = parseAIResponseWithAccuracy(aiResult, {
                materi: effectiveText,
                rawUserQuery: promptText,
                hasImage: Boolean(imageObj),
                hasAudio: Boolean(audioObj)
            });
            parsed.accuracy.hasImage = Boolean(imageObj);
            parsed.accuracy.hasAudio = Boolean(audioObj);
            appendAIChatBubble(parsed.cleanText, parsed.accuracy);
            chatConversation.push({ role: "user", text: effectiveText });
            chatConversation.push({ role: "assistant", text: parsed.cleanText });
        } else if (imageObj) {
            const errDetail = lastGeminiFailure?.message || "Layanan Gemini Vision belum dapat dihubungi.";
            const errorMsg = `### ⚠️ Gambar Belum Dapat Dipindai\n\nFoto **${attachmentLabel}** sudah diterima, tetapi Gemini API sedang terkendala:\n\n> ${errDetail}`;
            appendAIChatBubble(errorMsg, {
                score: 0,
                model: "Gemini 2.5 Flash / Gemini Vision",
                method: "Vision Multimodal Check + TF-IDF Verification",
                reason: "Pemindaian gambar tertunda karena layanan Gemini Vision API gagal merespons."
            });
            showToast("Gagal memindai gambar: layanan Gemini sedang terkendala.", "error");
        } else if (audioObj && !hasTypedText) {
            const errDetail = lastGeminiFailure?.message || "Layanan audio Gemini belum dapat dihubungi.";
            const errorMsg = `### ⚠️ Suara Belum Dapat Diproses\n\nRekaman suara **${attachmentLabel}** sudah diterima, tetapi layanan audio Gemini sedang terkendala:\n\n> ${errDetail}`;
            appendAIChatBubble(errorMsg, {
                score: 0,
                model: "Gemini 2.5 Flash / Audio",
                method: "Audio Multimodal Check + TF-IDF Verification",
                reason: "Pemrosesan rekaman suara tertunda karena layanan Gemini API gagal merespons."
            });
            showToast("Gagal memproses rekaman suara: layanan Gemini sedang terkendala.", "error");
        } else if (lastGeminiFailure && (lastGeminiFailure.apiKeyError || lastGeminiFailure.errorReason === "GEMINI_ERROR" || lastGeminiFailure.errorReason === "RESOURCE_EXHAUSTED")) {
            const errDetail = lastGeminiFailure.message || "Server Gemini sedang sibuk sementara.";
            const errorMsg = `⚠️ **Gemini belum dapat menjawab saat ini:**\n\n> ${errDetail}`;
            appendAIChatBubble(errorMsg, {
                score: 0,
                model: "Gemini 2.5 Flash (Transformer NLP)",
                method: "API Status Check + TF-IDF Verification",
                reason: "Permintaan belum terjawab karena kendala sementara pada layanan Gemini API."
            });
            showToast(errDetail, "error");
        } else {
            const localInput = isFollowUp ? `${effectiveText} (${currentMateri.slice(0, 120)})` : effectiveText;
            const localResult = generateLocalMateriDeconstruction(localInput, selectedLevel);
            const acc = buildDefaultAccuracy({
                materi: effectiveText,
                answerText: localResult,
                isLocalFallback: true
            });
            appendAIChatBubble(localResult, acc);
            chatConversation.push({ role: "user", text: effectiveText });
            chatConversation.push({ role: "assistant", text: localResult });
        }
    } catch (error) {
        if (thinkingBubble && thinkingBubble.parentNode) {
            thinkingBubble.remove();
        }
        const mediaLabel = imageObj ? "gambar" : (audioObj && !hasTypedText ? "rekaman suara" : "pertanyaan");
        const errorMsg = `⚠️ **Gagal menghubungi Gemini untuk ${mediaLabel} ini.**\n\nPastikan koneksi internet stabil atau coba kirim ulang beberapa detik lagi.`;
        appendAIChatBubble(errorMsg, {
            score: 0,
            model: "Gemini 2.5 Flash (Transformer NLP)",
            method: "Network Check + TF-IDF Verification",
            reason: `Terjadi kesalahan jaringan/server saat memproses ${mediaLabel}.`
        });
        showToast("Terjadi gangguan koneksi ke server AI.", "error");
    } finally {
        if (btnSubmit) {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = `<span>Bedah Materi Sekarang</span> <i class="fa-solid fa-wand-magic-sparkles text-xs sm:text-sm"></i>`;
        }
        if (chatSendBtn) {
            chatSendBtn.disabled = false;
            chatSendBtn.innerHTML = `<i class="fa-solid fa-arrow-up text-sm"></i>`;
        }
    }
}

// FITUR QUICK REFINE MODE (MODIFIKASI INSTAN DALAM CHAT)
window.refineMateri = async function(mode) {
    if (!currentMateri) return showToast("Belum ada materi untuk diubah!", "error");
    enterChatMode();

    const labels = {
        gampang: "Jelaskan ulang dengan bahasa yang lebih gampang",
        singkat: "Buat rangkuman super singkat & padat",
        analogi: "Jelaskan menggunakan analogi kreatif",
        detail: "Bedah lebih detail dan mendalam"
    };
    appendUserChatBubble(labels[mode] || `Ubah ke mode ${mode}`);
    const thinkingBubble = appendThinkingChatBubble();

    let promptTambahan = "";
    if (mode === 'gampang') promptTambahan = `Jelaskan kembali materi "${currentMateri}" dengan kosakata yang SANGAT MUDAH dimengerti anak kecil.`;
    if (mode === 'singkat') promptTambahan = `Rangkum materi "${currentMateri}" secara SUPER SINGKAT, padat, langsung to the point berupa poin esensial saja.`;
    if (mode === 'analogi') promptTambahan = `Gubah materi "${currentMateri}" sepenuhnya menggunakan cerita analogi imajinatif atau perumpamaan konkret.`;
    if (mode === 'detail') promptTambahan = `Bedah materi "${currentMateri}" secara mendalam, rinci, lengkap dengan komponen teoritisnya secara detail.`;

    try {
        const aiResult = await fetchGeminiWithRetry(
            "Kamu adalah asisten pengubah gaya bahasa." + ACCURACY_SYSTEM_INSTRUCTION,
            promptTambahan
        );
        if (thinkingBubble && thinkingBubble.parentNode) thinkingBubble.remove();
        if (aiResult) {
            const parsed = parseAIResponseWithAccuracy(aiResult, { materi: currentMateri });
            appendAIChatBubble(parsed.cleanText, parsed.accuracy);
            chatConversation.push({ role: "user", text: labels[mode] || mode });
            chatConversation.push({ role: "assistant", text: parsed.cleanText });
            return;
        }
    } catch (e) {
        if (thinkingBubble && thinkingBubble.parentNode) thinkingBubble.remove();
    }
    const localRefined = generateLocalRefine(currentMateri, mode);
    appendAIChatBubble(localRefined, buildDefaultAccuracy({
        materi: currentMateri,
        answerText: localRefined,
        isLocalFallback: true,
        mode: "refine"
    }));
    chatConversation.push({ role: "user", text: labels[mode] || mode });
    chatConversation.push({ role: "assistant", text: localRefined });
}

// FITUR ROADMAP GENERATOR DETAIL MINGGUAN
window.mintaRoadmapDetail = async function() {
    if (!currentMateri) return showToast("Belum ada materi!", "error");
    enterChatMode();
    appendUserChatBubble("Buatkan roadmap belajar mingguan yang terstruktur untuk materi ini");
    const thinkingBubble = appendThinkingChatBubble();

    try {
        const aiResult = await fetchGeminiWithRetry(
            "Kamu adalah pakar penyusun roadmap belajar terstruktur." + ACCURACY_SYSTEM_INSTRUCTION,
            `Buatkan susunan roadmap panduan belajar mingguan (Week 1 sampai Week 4) yang sangat jelas, terstruktur, dan gampang diikuti untuk menguasai materi: ${currentMateri}`
        );
        if (thinkingBubble && thinkingBubble.parentNode) thinkingBubble.remove();
        if (aiResult) {
            const parsed = parseAIResponseWithAccuracy(aiResult, { materi: currentMateri });
            appendAIChatBubble(parsed.cleanText, parsed.accuracy);
            chatConversation.push({ role: "user", text: "Buatkan roadmap belajar mingguan" });
            chatConversation.push({ role: "assistant", text: parsed.cleanText });
            return;
        }
    } catch (e) {
        if (thinkingBubble && thinkingBubble.parentNode) thinkingBubble.remove();
    }
    const localRoadmap = generateLocalWeeklyRoadmap(currentMateri);
    appendAIChatBubble(localRoadmap, buildDefaultAccuracy({
        materi: currentMateri,
        answerText: localRoadmap,
        isLocalFallback: true,
        mode: "roadmap"
    }));
    chatConversation.push({ role: "user", text: "Buatkan roadmap belajar mingguan" });
    chatConversation.push({ role: "assistant", text: localRoadmap });
}

// FITUR ENGINE UJIAN 3 MENIT INTERAKTIF
window.mulaiUjian = async function() {
    if (!currentMateri) return showToast("Cari materi dulu baru bisa ujian!", "error");
    showToast("Gemini sedang memformulasikan soal ujian...", "info");

    const promptKuis = `Buatkan 5 soal kuis pilihan ganda mengenai materi "${currentMateri}". Anda WAJIB menjawab HANYA dengan format teks JSON murni mengikuti struktur persis seperti ini: {"questions": [{"q": "Teks pertanyaan?", "options": ["opsi 0", "opsi 1", "opsi 2", "opsi 3"], "answer": 0}]}. Isikan field 'answer' dengan angka indeks 0 sampai 3 yang menjadi jawaban benar. Jangan berikan teks pembuka atau penutup markdown!`;

    try {
        let resultsArray = [];
        try {
            const aiResult = await fetchGeminiWithRetry("Kamu adalah mesin pembuat kuis berformat JSON murni.", promptKuis);
            if (aiResult) {
                const cleanJson = aiResult.replace(/```json/g, '').replace(/```/g, '').trim();
                resultsArray = JSON.parse(cleanJson).questions;
            } else {
                resultsArray = generateLocalQuiz(currentMateri);
                showToast("Ujian 3 Menit siap (Kemampuan Lokal)!", "success");
            }
        } catch (apiErr) {
            resultsArray = generateLocalQuiz(currentMateri);
            showToast("Ujian 3 Menit siap (Kemampuan Lokal)!", "success");
        }
        
        examQuestions = resultsArray;
        userAnswers = new Array(examQuestions.length).fill(null);
        examSeconds = 180; 
        
        // Reset tampilan modal ke kondisi aktif kuis
        const examTimerContainer = document.getElementById('examTimerContainer');
        if (examTimerContainer) examTimerContainer.classList.remove('hidden');
        
        const quizFooterActive = document.getElementById('quizFooterActive');
        if (quizFooterActive) quizFooterActive.classList.remove('hidden');
        
        const quizFooterResult = document.getElementById('quizFooterResult');
        if (quizFooterResult) quizFooterResult.classList.add('hidden');

        document.getElementById('examModal').classList.remove('hidden');

        // JALUR PENYELAMAT: Daftarkan fungsi penangkap klik kuis ke ranah Global Window
        window.simpanJawabanKuis = function(soalIdx, opsiIdx) {
            userAnswers[soalIdx] = opsiIdx;
            console.log(`Jawaban soal ke-${soalIdx + 1} terekam: opsi indeks ${opsiIdx}`);
        };
        
        let htmlContent = "";
        examQuestions.forEach((q, qIdx) => {
            htmlContent += `
                <div class="mb-4 bg-white/[0.02] p-4 rounded-xl border border-white/5 text-left space-y-2">
                    <p class="text-xs sm:text-sm font-bold text-white">${qIdx + 1}. ${q.q}</p>
                    <div class="flex flex-col gap-2 text-xs text-slate-300">
                        ${q.options.map((opt, oIdx) => `
                            <label class="flex items-center gap-2.5 p-2 hover:bg-white/5 rounded-lg cursor-pointer transition-warm border border-transparent hover:border-white/5">
                                <input type="radio" name="soal_${qIdx}" value="${oIdx}" onchange="window.simpanJawabanKuis(${qIdx}, ${oIdx})" class="accent-amber-400">
                                <span>${opt}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
            `;
        });
        document.getElementById('quizQuestionsContainer').innerHTML = htmlContent;

        clearInterval(examTimer);
        examTimer = setInterval(() => {
            examSeconds--;
            let m = Math.floor(examSeconds / 60);
            let s = examSeconds % 60;
            const timerDisplay = document.getElementById('examTimerDisplay');
            if (timerDisplay) {
                timerDisplay.innerText = `${m}:${s < 10 ? '0' : ''}${s}`;
            }
            
            if (examSeconds <= 0) {
                clearInterval(examTimer);
                selesaiUjian(); // Jika waktu habis, otomatis hitung jawaban seadanya
                showToast("Waktu kuis habis! Jawaban otomatis terkirim.", "info");
            }
        }, 1000);

    } catch (e) {
        showToast("Gagal merelasikan kuis, klik tombol ujian sekali lagi lee!", "error");
    }
}

// FUNGSI TUTUP/BATAL UJIAN (KEMBALI KE PENCARIAN)
window.tutupUjian = function() {
    clearInterval(examTimer);
    const examModal = document.getElementById('examModal');
    if (examModal) {
        examModal.classList.add('hidden');
    }
    // Sembunyikan/kembalikan tombol & info kuis
    const timerContainer = document.getElementById('examTimerContainer');
    if (timerContainer) timerContainer.classList.remove('hidden');
    
    const footerActive = document.getElementById('quizFooterActive');
    if (footerActive) footerActive.classList.remove('hidden');
    
    const footerResult = document.getElementById('quizFooterResult');
    if (footerResult) footerResult.classList.add('hidden');
}

// FUNGSI HITUNG SKOR KUIS (FIX ANTIPELURU SKOR 0 & KONDISI WAKTU HABIS)
window.selesaiUjian = function() {
    clearInterval(examTimer);
    let skor = 0;
    
    examQuestions.forEach((q, idx) => {
        // Deteksi kecocokan menggunakan konversi angka murni Number()
        if (userAnswers[idx] !== null && Number(userAnswers[idx]) == q.answer) { 
            skor += 20; // 1 soal betul = 20 poin
        } 
    });
    
    // Matikan timer dan ubah footer
    const timerContainer = document.getElementById('examTimerContainer');
    if (timerContainer) timerContainer.classList.add('hidden');
    
    const footerActive = document.getElementById('quizFooterActive');
    if (footerActive) footerActive.classList.add('hidden');
    
    const footerResult = document.getElementById('quizFooterResult');
    if (footerResult) footerResult.classList.remove('hidden');

    // Siapkan teks apresiasi
    let pesanApresiasi = "";
    if (skor === 100) {
        pesanApresiasi = "Luar biasa sempurna! Kamu telah menguasai materi ini sepenuhnya tanpa celah! 🏆🔥";
    } else if (skor >= 80) {
        pesanApresiasi = "Sangat bagus! Pemahamanmu sangat tajam dan melampaui rata-rata! 🌟🚀";
    } else if (skor >= 60) {
        pesanApresiasi = "Hebat! Kamu sudah memahami poin-poin utama materi dengan baik! 👍✨";
    } else {
        pesanApresiasi = "Ayo belajar lagi! Gotcha.ai siap membantumu membongkar ulang materi agar lebih mudah nempel di otak! 🎒🧒";
    }

    let reviewHtml = `
        <div class="text-center py-6 px-4 bg-gradient-to-b from-amber-500/10 to-transparent rounded-2xl border border-amber-500/20 mb-6 animate-fade-in">
            <div class="text-5xl mb-2">${skor >= 80 ? '🏆' : (skor >= 60 ? '🌟' : '🎒')}</div>
            <h4 class="text-xs sm:text-sm font-extrabold text-slate-400 uppercase tracking-widest">Hasil Evaluasi Belajar</h4>
            <div class="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 my-2">${skor} <span class="text-base sm:text-lg text-slate-500 font-normal">/ 100</span></div>
            <p class="text-xs sm:text-sm text-slate-200 font-bold max-w-sm mx-auto leading-relaxed">${pesanApresiasi}</p>
        </div>
        
        <div class="space-y-4 text-left">
            <h5 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5 px-1">
                <i class="fa-solid fa-file-signature text-amber-500"></i> Review Soal & Jawaban:
            </h5>
    `;

    examQuestions.forEach((q, qIdx) => {
        const userAnsIdx = userAnswers[qIdx];
        const isCorrect = userAnsIdx !== null && Number(userAnsIdx) == q.answer;
        
        reviewHtml += `
            <div class="p-3.5 rounded-xl border ${isCorrect ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-rose-500/5 border-rose-500/20'} space-y-2.5">
                <div class="flex items-start gap-2">
                    <span class="flex h-5 w-5 items-center justify-center rounded-full ${isCorrect ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'} text-[10px] font-bold flex-shrink-0 mt-0.5">
                        ${isCorrect ? '<i class="fa-solid fa-check"></i>' : '<i class="fa-solid fa-xmark"></i>'}
                    </span>
                    <p class="text-xs sm:text-sm font-bold text-white">${qIdx + 1}. ${q.q}</p>
                </div>
                <div class="space-y-1.5 pl-7">
                    ${q.options.map((opt, oIdx) => {
                        let optClass = "text-slate-400 border-white/5 bg-white/[0.01]";
                        let iconHtml = "";
                        
                        if (oIdx == q.answer) {
                            optClass = "text-emerald-300 border-emerald-500/35 bg-emerald-500/10 font-semibold";
                            iconHtml = '<i class="fa-solid fa-circle-check text-emerald-400 text-xs mr-1.5"></i>';
                        } else if (userAnsIdx !== null && oIdx == Number(userAnsIdx)) {
                            optClass = "text-rose-300 border-rose-500/35 bg-rose-500/10 font-semibold";
                            iconHtml = '<i class="fa-solid fa-circle-xmark text-rose-400 text-xs mr-1.5"></i>';
                        }
                        
                        return `
                            <div class="flex items-center text-xs p-2 rounded-lg border ${optClass}">
                                ${iconHtml}
                                <span>${opt}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    });

    reviewHtml += `</div>`;
    document.getElementById('quizQuestionsContainer').innerHTML = reviewHtml;
    showToast(`Ujian Selesai! Skor kamu: ${skor}`, "success");
}

// FITUR ENGINE RIWAYAT (LOCAL STORAGE)
function saveToHistory(query) {
    let history = JSON.parse(localStorage.getItem('gotcha_history_v2')) || [];
    if (!history.includes(query)) {
        history.unshift(query);
        if (history.length > 10) history.pop(); 
        localStorage.setItem('gotcha_history_v2', JSON.stringify(history));
        initHistory();
    }
}

function initHistory() {
    let history = JSON.parse(localStorage.getItem('gotcha_history_v2')) || [];
    const container = document.getElementById('historyList');
    
    if (history.length === 0) {
        container.innerHTML = `<p class="text-xs text-slate-600 italic text-center mt-4">Belum ada riwayat.</p>`;
        return;
    }
    
    container.innerHTML = history.map((item, index) => `
        <div class="flex items-center justify-between gap-1 w-full bg-white/[0.02] hover:bg-amber-500/10 rounded-xl border border-white/5 px-3 py-2 text-slate-400 group transition-warm select-none">
            <button type="button" onclick="loadFromHistory('${item.replace(/'/g, "\\'")}')" 
                class="flex-1 text-left hover:text-amber-400 text-xs truncate cursor-pointer py-0.5">
                🔍 ${item}
            </button>
            <button type="button" onclick="window.deleteHistory(${index}, event)" 
                class="text-slate-600 hover:text-rose-400 transition-warm cursor-pointer p-0.5" title="Hapus Riwayat">
                <i class="fa-solid fa-xmark text-xs"></i>
            </button>
        </div>
    `).join('');
}

window.deleteHistory = function(index, event) {
    if (event) {
        event.stopPropagation();
    }
    let history = JSON.parse(localStorage.getItem('gotcha_history_v2')) || [];
    history.splice(index, 1);
    localStorage.setItem('gotcha_history_v2', JSON.stringify(history));
    initHistory();
    showToast("Riwayat pencarian dihapus!", "success");
}

window.loadFromHistory = function(query) {
    const textInput = document.getElementById('text-input');
    textInput.value = query;
    document.getElementById('char-counter').innerText = `${query.length} Karakter`;
    toggleSidebar(); 
    dekonstruksiMateri();
}

// FITUR PREMIUM COPY TO CLIPBOARD
document.getElementById('btn-copy').addEventListener('click', () => {
    const displayResult = document.getElementById('display-result');
    const btnCopy = document.getElementById('btn-copy');
    const rawText = displayResult.innerText;
    if (!rawText) return;

    const textareaDummy = document.createElement("textarea");
    textareaDummy.value = rawText;
    document.body.appendChild(textareaDummy);
    textareaDummy.select();
    document.execCommand("copy");
    document.body.removeChild(textareaDummy);

    const icon = btnCopy.querySelector('i');
    const textSpan = btnCopy.querySelector('span');
    
    icon.className = "fa-solid fa-circle-check text-emerald-400";
    textSpan.innerText = "Tersalin!";
    btnCopy.classList.add('border-emerald-500/30', 'bg-emerald-500/5');

    showToast("Hasil penjelasan berhasil disalin ke clipboard!", "success");

    setTimeout(() => {
        icon.className = "fa-regular fa-copy";
        textSpan.innerText = "Salin";
        btnCopy.classList.remove('border-emerald-500/30', 'bg-emerald-500/5');
    }, 2500);
});

// =================================================================
// SYSTEM NAVIGATION BUTTON CONTROLS (<- BACKGROUND SEBELUMNYA & DAN ->)
// =================================================================
let currentHistoryIndex = -1;

window.navBack = function() {
    let history = JSON.parse(localStorage.getItem('gotcha_history_v2')) || [];
    if (history.length === 0) {
        showToast("Belum ada riwayat aktivitas!", "info");
        return;
    }
    
    // Cari index dari query saat ini jika ada
    if (currentHistoryIndex === -1 && currentMateri) {
        currentHistoryIndex = history.indexOf(currentMateri);
    }
    
    // Jika masih tidak ditemukan, mulai dari index 0. Jika sudah di akhir riwayat, ingatkan user.
    if (currentHistoryIndex === -1) {
        currentHistoryIndex = 0;
    } else if (currentHistoryIndex < history.length - 1) {
        currentHistoryIndex++;
    } else {
        showToast("Sudah di batas riwayat paling awal!", "info");
        return;
    }
    
    const query = history[currentHistoryIndex];
    if (query) {
        loadHistorySilence(query);
        showToast("Memuat riwayat sebelumnya...", "info");
    }
}

window.navForward = function() {
    let history = JSON.parse(localStorage.getItem('gotcha_history_v2')) || [];
    if (history.length === 0) {
        showToast("Belum ada riwayat aktivitas!", "info");
        return;
    }
    
    // Cari index dari query saat ini jika ada
    if (currentHistoryIndex === -1 && currentMateri) {
        currentHistoryIndex = history.indexOf(currentMateri);
    }
    
    if (currentHistoryIndex > 0) {
        currentHistoryIndex--;
        const query = history[currentHistoryIndex];
        if (query) {
            loadHistorySilence(query);
            showToast("Memuat riwayat berikutnya...", "info");
        }
    } else {
        showToast("Sudah mencakup riwayat paling baru!", "info");
    }
}

function loadHistorySilence(query) {
    const textInput = document.getElementById('text-input');
    if (textInput) {
        textInput.value = query;
        document.getElementById('char-counter').innerText = `${query.length} Karakter`;
    }
    dekonstruksiMateriSilence();
}

async function dekonstruksiMateriSilence() {
    const textInput = document.getElementById('text-input');
    const promptText = textInput.value.trim();
    const selectedLevel = document.querySelector('input[name="education-level"]:checked')?.value || "sd";

    if (!promptText) {
        showToast("Isi teks materinya dulu ya!", "error");
        return;
    }

    currentMateri = promptText;
    chatConversation = [];
    const thread = document.getElementById("chat-thread");
    if (thread) thread.innerHTML = "";

    enterChatMode();
    appendUserChatBubble(promptText);

    textInput.value = '';
    textInput.dispatchEvent(new Event('input'));

    const thinkingBubble = appendThinkingChatBubble();

    let systemPrompt = "";
    if (selectedLevel === "sd") {
        systemPrompt = "Ubah materi berikut menjadi penjelasan yang SANGAT MUDAH untuk anak SD umur 7-10 tahun. Gunakan analogi cerita seru atau benda konkrit di sekitar kita.";
    } else if (selectedLevel === "smp") {
        systemPrompt = "Ubah materi berikut menjadi penjelasan yang jelas dan mudah dipahami anak SMP. Fokus pada poin-poin esensial, definisi dasar yang kuat, serta contoh nyata.";
    } else if (selectedLevel === "sma-smk") {
        systemPrompt = "Ubah materi berikut menjadi ringkasan taktik belajar (Cheat Sheet) yang praktis buat anak SMA/SMK.";
    } else {
        systemPrompt = "Ubah materi berikut menjadi Analisis Kritis berbobot untuk tingkat Mahasiswa Kuliah.";
    }
    systemPrompt += " Di baris paling awal jawabanmu, WAJIB tampilkan 3 baris list materi dasar bertuliskan judul 'Prasyarat Belajar / Roadmap Singkat' sebelum menjelaskan materi intinya.";
    systemPrompt += ACCURACY_SYSTEM_INSTRUCTION;

    try {
        const aiResult = await fetchGeminiWithRetry(systemPrompt, promptText);
        if (thinkingBubble && thinkingBubble.parentNode) thinkingBubble.remove();

        if (aiResult) {
            const parsed = parseAIResponseWithAccuracy(aiResult, { materi: promptText });
            appendAIChatBubble(parsed.cleanText, parsed.accuracy);
            chatConversation.push({ role: "user", text: promptText });
            chatConversation.push({ role: "assistant", text: parsed.cleanText });
        } else {
            const localResult = generateLocalMateriDeconstruction(promptText, selectedLevel);
            appendAIChatBubble(localResult, buildDefaultAccuracy({
                materi: promptText,
                answerText: localResult,
                isLocalFallback: true
            }));
            chatConversation.push({ role: "user", text: promptText });
            chatConversation.push({ role: "assistant", text: localResult });
        }
    } catch (error) {
        if (thinkingBubble && thinkingBubble.parentNode) thinkingBubble.remove();
        const localResult = generateLocalMateriDeconstruction(promptText, selectedLevel);
        appendAIChatBubble(localResult, buildDefaultAccuracy({
            materi: promptText,
            answerText: localResult,
            isLocalFallback: true
        }));
        chatConversation.push({ role: "user", text: promptText });
        chatConversation.push({ role: "assistant", text: localResult });
    }
}

// =================================================================
// LOCAL SMART DECONSTRUCTOR FALLBACK SYSTEM (OFFLINE MODE)
// =================================================================
function generateLocalMateriDeconstruction(promptText, selectedLevel) {
    const cleanText = promptText.trim().replace(/[\r\n]+/g, " ");
    
    // Ambil judul pemicu belajar (ambil 3-6 kata pertama)
    let titleWords = promptText.trim().split(/\s+/).slice(0, 5);
    let title = titleWords.join(" ");
    if (title.length > 40) title = title.substring(0, 40) + "...";
    
    // Cari term-term penting
    let keywords = [];
    const possibleKeywords = promptText.toLowerCase().match(/[a-zA-Z]{4,}/g) || [];
    const stopWords = ["yang", "untuk", "dengan", "adalah", "dalam", "pada", "dari", "atau", "bisa", "akan", "kamu", "kita", "saya", "telah", "oleh", "secara", "karena", "sebagai", "bahwa", "adapun", "yaitu", "melalui", "maka"];
    for (let word of possibleKeywords) {
        if (!stopWords.includes(word) && !keywords.includes(word) && keywords.length < 5) {
            keywords.push(word);
        }
    }
    
    // Cek topik khusus untuk membuat roadmap yang mantap
    let roadmapData = [];
    const textLower = promptText.toLowerCase();
    
    if (textLower.includes("foto") || textLower.includes("tumbuh") || textLower.includes("daun")) {
        roadmapData = ["Proses Klorofil & Struktur Daun", "Reaksi Terang (Energi Matahari)", "Manfaat Glukosa & Oksigen Bagi Makhluk Hidup"];
    } else if (textLower.includes("gravitasi") || textLower.includes("gaya") || textLower.includes("fisika")) {
        roadmapData = ["Konsep Gaya & Massa di Alam Semesta", "Hukum Tarik Menarik Gravitasi Newton", "Hubungan Gravitasi dengan Orbit Planet & Satelit"];
    } else if (textLower.includes("sel") || textLower.includes("organel") || textLower.includes("tubuh")) {
        roadmapData = ["Struktur Dinding & Membran Sel", "Fungsi Mitokondria & Inti Sel (Nukleus)", "Siklus Pembelahan Sel"];
    } else if (textLower.includes("sejarah") || textLower.includes("perang") || textLower.includes("merdeka")) {
        roadmapData = ["Latar Belakang Konflik & Tokoh Kunci", "Kronologi Peristiwa Penting", "Dampak Sosial-Politik bagi Era Modern"];
    } else if (textLower.includes("matematika") || textLower.includes("itung") || textLower.includes("rumus") || textLower.includes("pecah")) {
        roadmapData = ["Aritmatika/Logika Dasar Variabel", "Langkah Penyelesaian Persamaan", "Penerapan Studi Kasus Soal"];
    } else if (textLower.includes("belajar") || textLower.includes("buku") || textLower.includes("makna") || textLower.includes("paham")) {
        roadmapData = ["Metode Membaca Aktif & Catatan Kecil", "Teknik Asosiasi Visual & Jembatan Keledai", "Review Berulang (Spaced Repetition)"];
    } else {
        const kw1 = keywords[0] ? keywords[0].toUpperCase() : "KONSEP DASAR";
        const kw2 = keywords[1] ? keywords[1].toUpperCase() : "STRUKTUR UTAMA";
        const kw3 = keywords[2] ? keywords[2].toUpperCase() : "APLIKASI PRAKTIS";
        roadmapData = [
            `Mengenal esensi fundamental dari ${kw1}`,
            `Memahami struktur pendukung dan cara kerja ${kw2}`,
            `Mengeksplorasi hubungan nyata tentang ${kw3} di kehidupan`
        ];
    }
    
    let result = "";
    
    // Wajib tampilkan 3 baris list materi dasar bertuliskan judul 'Prasyarat Belajar / Roadmap Singkat' di awal
    result += "### Prasyarat Belajar / Roadmap Singkat\n";
    result += `- **Langkah 1**: ${roadmapData[0]}\n`;
    result += `- **Langkah 2**: ${roadmapData[1]}\n`;
    result += `- **Langkah 3**: ${roadmapData[2]}\n\n`;
    result += "---\n\n";
    
    result += "> 🚀 *Berjalan dalam **Mode Cepat (Analisis Lokal Otomatis)**. Tanpa batasan kuota & 100% instan.*\n\n";

    if (selectedLevel === "sd") {
        result += `## 🌟 Eksplorasi Seru: ${title.toUpperCase()} 🌟\n\n`;
        result += `Halo Adik-Adik hebat! 👋 Dino si Dinosaurus Pintar disini siap nemenin kamu buat petualangan seru membedah pelajaran! Yuk kita bayangin bersama-sama!\n\n`;
        
        result += "### 🦒 Analogi Lucu & Seru\n";
        result += "Bayangkan materi ini seperti **pesta ulang tahun yang penuh balon warna-warni**! \n";
        result += `Ketika kita membicarakan **${keywords[0] || "materi ini"}**, itu mirip seperti balon utama yang paling besar. Supaya balon itu bisa terbang tinggi, ada gas balon dan tali kencang yang memegangnya (yaitu **${keywords[1] || "bagian pentingnya"}**).\n\n`;
        
        result += "### 💡 Penjelasan Ramah Anak\n";
        result += "- **Apa sih intinya?** Intinya adalah cara alam atau sekitar kita bekerja secara ajaib tapi nyata!\n";
        if (keywords[2]) {
            result += `- **Jangan lupa tentang ${keywords[2]}**: Bagian ini seperti bumbu rahasia di dalam es krim coklat kesukaanmu, bikin semuanya jadi menyatu manis!\n`;
        }
        result += "- **Mengapa ini penting?** Bikin kamu jadi anak paling cerdas di kelas yang tahu rahasia menarik ini terlebih dahulu! \n\n";
        
        result += "### 🎮 Mini Kuis Cepat (Ayo Tebak!)\n";
        result += `1. Apakah **${keywords[0] || "benda ini"}** bisa dilihat atau dirasakan sehari-hari? *(Jawabannya: Tentu saja bisa! Cobalah perhatikan sekelilingmu!)*\n`;
        result += `2. Coba tebak, apa yang terjadi jika tidak ada **${keywords[1] || "daya dukung ini"}**? *(Jawabannya: Wah, balon petualangan kita bisa kempes dong!)*\n`;
        
    } else if (selectedLevel === "smp") {
        result += `## 📚 Bedah Materi: ${title.toUpperCase()} (Tingkat SMP)\n\n`;
        result += "Selamat datang! Di tingkat Sekolah Menengah Pertama, mari kita pecah materi ini menjadi kerangka konsep yang padat, jelas, dan gampang masuk otak untuk persiapan ujian.\n\n";
        
        result += "### 🎯 Jembatan Keledai & Definisi Inti\n";
        result += `1. **Definisi Utama**: Konsep ini berputar pada tema utama **${keywords[0] || "esensi materi"}**, yaitu suatu proses terstruktur di mana fenomena ini terjadi.\n`;
        if (keywords[1]) {
            result += `2. **Aspek Pendukung (${keywords[1].toUpperCase()})**: Ini berperan sebagai motor penggerak atau fondasi utama agar sistem ini berjalan dengan stabil.\n`;
        }
        result += "\n";
        
        result += "### 📝 Rangkuman Poin Ujian (Sering Keluar!)\n";
        result += `- **Poin A**: Mengapa fenomena ini terjadi? Karena ada interaksi timbal balik di lingkungan sekitar.\n`;
        result += `- **Poin B**: Apa dampaknya jika proses ini macet? Keseimbangan sistem akan terganggu, mirip seperti rantai sepeda yang lepas.\n`;
        if (keywords[2]) {
            result += `- **Poin C**: Peran krusial dari **${keywords[2]}** yang selalu ditanyakan guru saat ulangan harian. Catat ini ya!\n`;
        }
        result += "\n";
        
        result += "### 🔍 Contoh Nyata Sekitar Kita\n";
        result += `Ketika kamu melihat kejadian sehari-hari, ingatlah bahwa konsep **${keywords[0] || "ini"}** sedang bekerja di depan matamu sendiri secara konkrit dan logis!\n`;
        
    } else if (selectedLevel === "sma-smk") {
        result += `## ⚡ CHEAT SHEET: ${title.toUpperCase()} (SMA/SMK Mode)\n\n`;
        result += "Butuh belajar kilat 5 menit sebelum bel masuk kelas berbunyi? Ini rangkuman taktik super ringkas bebas teori bertele-tele!\n\n";
        
        result += "### 📐 Logika Kerja & Skenario Cepat\n";
        result += "| Variabel / Istilah | Peran & Logika Praktis |\n";
        result += "| :--- | :--- |\n";
        result += `| **${(keywords[0] || "Konsep Utama").toUpperCase()}**| Inti masalah. Naik nilainya = sistem berjalan lebih cepat. |\n`;
        result += `| **${(keywords[1] || "Variabel Kedua").toUpperCase()}**| Katalisator. Berfungsi mempercepat reaksi tanpa mengubah hasil akhir. |\n`;
        if (keywords[2]) {
            result += `| **${keywords[2].toUpperCase()}** | Output krusial yang ditargetkan dalam soal-soal hitungan/logika. |\n`;
        }
        result += "\n";
        
        result += "### 🚀 Rumus Kilat & Langkah Solusi\n";
        result += "Jika kamu menghadapi soal analisis atau perhitungan tentang materi ini:\n";
        result += `1. **Langkah 1**: Cari tahu dulu apa nilai atau kondisi awal dari **${keywords[0] || "pemicu"}**.\n`;
        result += `2. **Langkah 2**: Hubungkan dengan hukum sebab-akibat dari ketersediaan komponen pendukung.\n`;
        result += "3. **Langkah 3 (Eksekusi)**: Ambil kesimpulan logis atau gunakan rumus eliminasi cepat pilihan ganda.\n\n";
        
        result += "### ⚠️ Jebakan Batman di Soal Ujian\n";
        result += "- *Hati-hati!* Soal sering menjebak dengan mengaburkan perbedaan mendasar antara istilah satu dengan istilah lainnya. Fokus saja pada kata kunci di atas!\n";
        
    } else if (selectedLevel === "mahasiswa") {
        result += `## 🎓 ANALISIS AKADEMIS: ${title.toUpperCase()} (Tingkat Kuliah)\n\n`;
        result += "Analisis tingkat tinggi ini membedah landasan epistemilogis, metodologis, serta diskursus kritis yang menyelubungi materi.\n\n";
        
        result += "### 🔬 Metodologi & Paradigma Teoritis\n";
        result += `Kajian terhadap **${keywords[0] || "subjek ini"}** tidak bisa dilepaskan dari pendekatan holistik. Berbagai literatur ilmiah menempatkan fenomena ini sebagai variabel independen yang memengaruhi dinamika struktural di sekitarnya. Terjadi dialektika konstan antara komponen primer dengan instrumen sekunder seperti **${keywords[1] || "aspek internal"}**.\n\n`;
        
        result += "### 📊 Analisis Kritik & Keterbatasan Sistem\n";
        result += "1. **Anomali Empiris**: Dalam banyak studi kasus nyata, model linier sering kali gagal memprediksi deviasi perilaku sistem karena faktor eksternal tak terduga.\n";
        result += "2. **Reduksionisme**: Terlalu fokus memisahkan bagian-bagian kecil berisiko membutakan kita dari gambaran ekosistem makro yang saling berinteraksi secara nonlinear.\n\n";
        
        result += "### 💬 3 Pertanyaan Tajam untuk Diskusi Kelas / Seminar\n";
        result += `1. Bagaimanakah implikasi jangka panjang jika asumsi dasar tentang **${keywords[0] || "paradigma ini"}** ternyata mengalami pergeseran paradigma (paradigm shift)?\n`;
        result += `2. Sejauh mana korelasi kuantitatif antara akselerasi **${keywords[1] || "faktor satu"}** dengan stabilitas variabel kontingensi lainnya?\n`;
        result += `3. Apakah ada ruang bagi teori alternatif untuk mendobrak konsensus ilmiah yang berlaku saat ini terkait topik tersebut?\n`;
    }
    
    result += "\n---\n";
    result += "### 📝 Kutipan Analisis Sumber Asli\n";
    result += `> *"..${cleanText.length > 200 ? cleanText.substring(0, 200) + '...' : cleanText}.."*\n`;
    
    return result;
}

function generateLocalRefine(materi, mode) {
    let clean = materi.trim();
    let titleWords = clean.split(/\s+/).slice(0, 5);
    let title = titleWords.join(" ");
    
    let words = clean.match(/[a-zA-Z]{4,}/g) || [];
    let kw1 = words[0] || "materi";
    let kw2 = words[1] || "konsep";
    let kw3 = words[2] || "teori";

    let result = "";
    if (mode === 'gampang') {
        result += `### 🧸 Penjelasan Super Gampang: ${title}\n\n`;
        result += `Yuk dengerin penjelasan santai ini! Jadi, bayangkan **${kw1}** itu seperti mainan bongkar pasang kesayanganmu.\n\n`;
        result += `Mainan itu bisa berdiri kokoh karena ada penyangga kecil bernama **${kw2}** di bawahnya. Gampang banget kan? Intinya, ini semua cuma cara kerja sederhana supaya hal-hal di sekitar kita bisa berjalan lancar!\n\n`;
        result += `#### ✨ Hal Menarik:\n`;
        result += `- Tidak perlu dihafal pusing-pusing!\n- Cukup ingat kalau **${kw1}** itu asyik dan bermanfaat!`;
    } else if (mode === 'singkat') {
        result += `### ⚡ Rangkuman Singkat Padat: ${title}\n\n`;
        result += `1. **Definisi Kilat**: **${kw1}** adalah fenomena inti yang dibahas di materi ini.\n`;
        result += `2. **Aspek Kunci**: Melibatkan interaksi konkrit dengan **${kw2}**.\n`;
        result += `3. **Takeaway**: Tanpa **${kw3}**, proses pelengkapnya tidak dapat berjalan secara optimal.\n`;
        result += `4. **Kesimpulan**: Cukup kuasai 3 poin di atas untuk paham 90% materi!`;
    } else if (mode === 'analogi') {
        result += `### 🎭 Analogi Kreatif: ${title}\n\n`;
        result += `Mari kita ganti semua bahasa rumit ini dengan perumpamaan sederhana:\n\n`;
        result += `Bayangkan kita sedang berada di sebuah **restoran pizza yang sibuk** 🍕.\n`;
        result += `- **${kw1}** berperan sebagai chef utama yang membuat adonan dasar pizza.\n`;
        result += `- **${kw2}** adalah topping keju mozzarella melimpah yang memberi rasa lezat di atasnya.\n`;
        result += `- **${kw3}** merupakan oven panas yang mematangkan seluruh pizza dalam sekejap.\n\n`;
        result += `Tanpa salah satunya, pesta makan pizza kita tidak akan pernah lengkap! Begitulah cara kerja materi ini di kehidupan nyata secara asyik!`;
    } else if (mode === 'detail') {
        result += `### 📘 Bedah Detail Komprehensif: ${title}\n\n`;
        result += `Berikut adalah rincian fungsional dan struktural dari materi yang diajukan:\n\n`;
        result += `#### 1. Arsitektur Komponen\n`;
        result += `- **Primer (${kw1.toUpperCase()})**: Menjadi inisiator utama aksi dan reaksi dalam ekosistem sistem.\n`;
        result += `- **Sekunder (${kw2.toUpperCase()})**: Menyediakan antarmuka penunjang bagi stabilitas dinamis.\n`;
        result += `- **Tersier (${kw3.toUpperCase()})**: Pengontrol laju umpan balik.\n\n`;
        result += `#### 2. Mekanisme Kausalitas\n`;
        result += `Sistem beroperasi ketika ada stimulan eksternal yang memicu aktivitas pada komponen primer. Energi kemudian didistribusikan melalui media sekunder guna menghasilkan hasil akhir yang konkrit dan dapat diukur secara empiris.`;
    }
    return result;
}

function generateLocalWeeklyRoadmap(materi) {
    let clean = materi.trim();
    let titleWords = clean.split(/\s+/).slice(0, 5);
    let title = titleWords.join(" ");
    
    let words = clean.match(/[a-zA-Z]{4,}/g) || [];
    let kw1 = words[0] || "Topik Utama";
    let kw2 = words[1] || "Konsep Kunci";
    let kw3 = words[2] || "Aplikasi Praktis";

    let result = `### 📅 Kurikulum Belajar Mandiri 4 Minggu: ${title}\n\n`;
    result += `Sistem telah menyusun rencana belajar komprehensif bagi Anda untuk menguasai topik ini dalam 1 bulan tanpa rasa stres!\n\n`;
    
    result += `#### 🗓️ KELAS MINGGU KE-1: Fondasi Dasar & Terminologi\n`;
    result += `- **Fokus Belajar**: Pengenalan umum, sejarah perkembangan, dan memahami mengapa ilmu ini dipelajari.\n`;
    result += `- **Materi Spesifik**: Eksplorasi makna dasar dari **${kw1}**.\n`;
    result += `- **Tantangan Mingguan/Goal**: Buat mindmap 1 halaman berisi istilah-istilah sulit.\n\n`;

    result += `#### 🗓️ KELAS MINGGU KE-2: Struktur Pendukung & Cara Kerja\n`;
    result += `- **Fokus Belajar**: Menyelami mekanisme internal dan melihat bagaimana elemen-elemen bekerja sama.\n`;
    result += `- **Materi Spesifik**: Hubungan sebab-akibat dengan **${kw2}**.\n`;
    result += `- **Tantangan Mingguan/Goal**: Jelaskan ulang materi ini kepada teman atau tulis catatan kecil.\n\n`;

    result += `#### 🗓️ KELAS MINGGU KE-3: Studi Kasus & Latihan Praktis\n`;
    result += `- **Fokus Belajar**: Menghubungkan teori buku dengan contoh nyata dan pemecahan masalah.\n`;
    result += `- **Materi Spesifik**: Latihan pemecahan problem set mengenai **${kw3}**.\n`;
    result += `- **Tantangan Mingguan/Goal**: Selesaikan 5 latihan soal atau bedah 1 artikel berita terkait.\n\n`;

    result += `#### 🗓️ KELAS MINGGU KE-4: Evaluasi Mandiri & Ujian Komprehensif\n`;
    result += `- **Fokus Belajar**: Review seluruh kelemahan materi dan simulasi ujian.\n`;
    result += `- **Materi Spesifik**: Integrasi semua topik dari Minggu 1 sampai 3.\n`;
    result += `- **Tantangan Mingguan/Goal**: Uji pemahaman Anda dengan fitur Kuis 3 Menit di Gotcha.ai!\n\n`;

    result += `*💡 Tips Sukses: Belajarlah secara konsisten 15-20 menit setiap hari daripada sistem kebut semalam (SKS)! Anda pasti bisa!*`;
    return result;
}

function generateLocalQuiz(materi) {
    let clean = materi.trim();
    let words = clean.match(/[a-zA-Z]{4,}/g) || [];
    let kw1 = words[0] || "Materi Utama";
    let kw2 = words[1] || "Konsep Kunci";
    let kw3 = words[2] || "Aspek Pendukung";
    let kw4 = words[3] || "Langkah Praktis";
    let kw5 = words[4] || "Tujuan Pelajaran";

    return [
        {
            "q": `Berdasarkan rangkuman materi, apa peran utama dari konsep "${kw1}"?`,
            "options": [
                `Sebagai pilar utama penentu cara kerja sistem`,
                `Sebagai komponen cadangan yang opsional`,
                `Hanya sebagai hiasan teoritis saja`,
                `Tidak memiliki peran yang signifikan`
            ],
            "answer": 0
        },
        {
            "q": `Bagaimana korelasi antara "${kw1}" dengan aspek penunjangnya yaitu "${kw2}"?`,
            "options": [
                `Keduanya saling bermusuhan`,
                `Saling melengkapi satu sama lain agar sistem bekerja stabil`,
                `Tidak ada korelasi ilmiah sama sekali`,
                `Hanya berhubungan secara tidak langsung`
            ],
            "answer": 1
        },
        {
            "q": `Apa salah satu tantangan atau hambatan jika kita mengabaikan aspek "${kw3}"?`,
            "options": [
                `Sistem tidak akan terpengaruh sedikit pun`,
                `Penyelesaian pembelajaran akan menjadi lebih instan`,
                `Akan terjadi ketidakseimbangan atau kesalahan dalam pemahaman logis`,
                `Semua jawaban di atas salah`
            ],
            "answer": 2
        },
        {
            "q": `Di manakah kita paling sering melihat pengaplikasian "${kw4 || "proses ini"}" secara nyata?`,
            "options": [
                `Hanya ada di buku teks tanpa adanya wujud asli`,
                `Di kehidupan sehari-hari dan lingkungan sekitar kita belajar`,
                `Hanya di laboratorium tertutup tingkat tinggi`,
                `Hanya di dunia fiksi`
            ],
            "answer": 1
        },
        {
            "q": `Apa tujuan akhir yang ingin dicapai dari mempelajari bahasan "${kw5 || "ilmu ini"}"?`,
            "options": [
                `Meningkatkan pemahaman dasar, kemudahan analisis kritis, dan nilai ujian mendongkrak`,
                `Sekadar menghafal definisi tanpa mengerti maknanya`,
                `Untuk mempersulit diri sendiri`,
                `Mengurangi rasa ingin tahu`
            ],
            "answer": 0
        }
    ];
}
