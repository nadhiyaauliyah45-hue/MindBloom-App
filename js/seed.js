/* ==========================================================================
   MAINBLOOM — seed.js
   All demo/dummy data lives here (not hardcoded inside components), so it's
   easy to swap for a real API/database later without touching UI logic.
   ========================================================================== */

/* Fixed leaderboard cast — the logged-in user is merged in dynamically by
   leaderboard.js, ranked by their real points (0 for a brand new account). */
const DC_LEADERBOARD_SEED = [
  { name:"Gojo",    points:18500, streak:21, badge:"Deep Work" },
  { name:"Nadhiya", points:16200, streak:18, badge:"Consistency King" },
  { name:"Lisya",   points:14800, streak:15, badge:"Fokus Warrior" },
  { name:"Nasswa",  points:13100, streak:12, badge:"Mindful Star" },
  { name:"Lingga",  points:11700, streak:10, badge:"Early Bird" },
  { name:"Mutiara", points:9900,  streak:9,  badge:"Streak Master" },
  { name:"Ovita",   points:8200,  streak:7,  badge:"Fokus Warrior" },
  { name:"Ahmad",   points:6400,  streak:5,  badge:"Early Bird" },
  { name:"Aulia",   points:4100,  streak:3,  badge:"Deep Work" }
];

/* Neutral name pool for the demo activity feed (kept separate from the
   leaderboard cast and from room chat, which now uses bots instead). */
const DC_ACTIVITY_NAMES = ["Gojo","Lisya","Nasswa","Lingga","Mutiara","Ovita","Ahmad","Aulia","Bagas","Citra","Rani","Yusuf"];

/* ==========================================================================
   OASIS — single AI Focus Companion identity used across every room.
   Conversation is guided (quick-reply first), not free-typed random chat.
   ========================================================================== */
const OASIS = {
  label: "🤖 Oasis",
  tagline: "AI Focus Companion",

  /* Opening message, shown before the room-specific topic choices */
  greeting: [
    "Halo {name} 👋",
    "Aku Oasis, pendamping fokusmu di {room}.",
    "Aku akan membantumu tetap fokus selama sesi ini."
  ],

  /* Generic top-level activities, used only for rooms without a specific category */
  genericTopics: ["📚 Belajar", "💻 Coding", "📝 Mengerjakan Tugas", "📖 Membaca", "☕ Istirahat"],

  /* Topic list per room category (item 4 of the brief) */
  topicsByCategory: {
    coding:   ["Belajar HTML", "Belajar CSS", "Belajar JavaScript", "Python", "Debug Program"],
    reading:  ["Novel", "Artikel", "Jurnal", "Buku Kuliah"],
    project:  ["Frontend", "Backend", "Database", "UI/UX"],
    english:  ["Grammar", "Listening", "Speaking", "Vocabulary"],
    islamic:  ["Menghafal Al-Qur'an", "Tafsir", "Hadis", "Fiqih"],
    morning:  ["Fokus Kerja", "Journaling", "Meditasi Singkat", "Peregangan"]
  },

  askTopicPrompt: "Apa yang ingin kamu fokuskan hari ini?",
  afterTopicPrompt: [
    "Bagus. Kita akan fokus pada sesi {topic}.",
    "Berapa lama target fokusmu hari ini?"
  ],
  durations: ["30 Menit", "1 Jam", "2 Jam", "3 Jam"],
  afterDuration: [
    "Baik. Target fokus selama {duration} sudah dicatat.",
    "Aku akan menemanimu selama sesi berlangsung.",
    "Tetap semangat, {name}."
  ],

  /* Short, calm, single-emoji-max supportive replies once the session is active
     and the user free-types in the chat box. */
  activeReplies: [
    "Kamu sudah berada di jalur yang benar 🙂",
    "Satu langkah kecil tetap berarti.",
    "Terus lanjutkan, aku menemanimu.",
    "Fokusmu tercatat, jangan berhenti sekarang.",
    "Ambil napas sejenak kalau perlu, lalu lanjut lagi."
  ]
};

/* Room list — status only ("Aktif" / not), no member counts (no real
   multi-user system exists yet). Each room maps to a topic category above;
   rooms without an explicit category fall back to Oasis' generic topics. */
const DC_ROOMS_SEED = [
  { name:"Coding Camp",     active:true,  category:"coding" },
  { name:"Reading Room",    active:true,  category:"reading" },
  { name:"Project Team",    active:true,  category:"project" },
  { name:"English Room",    active:true,  category:"english" },
  { name:"Islamic Study",   active:true,  category:"islamic" },
  { name:"UAS Sprint",      active:true,  category:null },
  { name:"Skripsi Squad",   active:true,  category:null },
  { name:"Riset Tugas Akhir", active:false, category:null },
  { name:"Desain UI Marathon", active:false, category:"project" },
  { name:"Morning Deep Work", active:false, category:"morning" }
];
