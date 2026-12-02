import type {
  EssayQuestion,
  McDetailResult,
  McGradingSummary,
  McOptionKey,
  McQuestion,
} from '../types/exam';

export const EXAM_DURATION_SECONDS = 3 * 60 * 60; // 3 Jam (10.800 detik)
export const MAX_VIOLATIONS = 3;

export const MC_QUESTIONS: McQuestion[] = [
  {
    number: 1,
    competency: 'Numerasi',
    topic: 'Service Level Agreement (SLA)',
    question:
      'Sebuah perusahaan logistik menetapkan standar Service Level Agreement (SLA) bahwa maksimal 5% dari total keluhan bulanan boleh melewati batas waktu penyelesaian 24 jam. Pada bulan Oktober, tercatat 1.240 keluhan masuk. Dari jumlah tersebut, 1.116 keluhan selesai di bawah 12 jam, 74 keluhan selesai antara 12 hingga 24 jam, dan sisanya melewati batas waktu. Berdasarkan data operasional tersebut, bagaimanakah evaluasi kinerja tim layanan pelanggan pada bulan Oktober?',
    options: [
      {
        key: 'A',
        text: 'Kinerja tim gagal memenuhi target karena terdapat 50 keluhan yang melewati batas waktu 24 jam.',
      },
      {
        key: 'B',
        text: 'Kinerja tim melampaui target karena tingkat penyelesaian tepat waktu mencapai 95,97%.',
      },
      {
        key: 'C',
        text: 'Kinerja tim berada tepat di ambang batas minimal karena keluhan terlambat berjumlah 5%.',
      },
      {
        key: 'D',
        text: 'Kinerja tim menurun karena hanya 90% keluhan yang berhasil diselesaikan di bawah 12 jam.',
      },
      {
        key: 'E',
        text: 'Kinerja tim tidak dapat dievaluasi karena proporsi keluhan di atas 24 jam melebihi 60 kasus.',
      },
    ],
    correctAnswer: 'B',
    explanation:
      'Total selesai tepat waktu (≤ 24 jam) = 1.116 + 74 = 1.190 keluhan. Persentase tepat waktu = (1.190 / 1.240) × 100% = 95,97%. Keluhan terlambat = 4,03% (di bawah batas maksimal 5%), sehingga kinerja melampaui target.',
  },
  {
    number: 2,
    competency: 'Literasi',
    topic: 'Penanganan Keluhan Pelanggan',
    question:
      'Bacalah kutipan keluhan pelanggan berikut:\n"Saya sudah memesan paket peralatan kantor sejak Senin pagi dengan layanan pengiriman kilat satu hari sampai. Namun hingga Rabu sore, status pengiriman di sistem masih tertahan di gudang transit. Saya sangat kecewa karena besok pagi barang tersebut wajib digunakan untuk rapat direksi. Jika besok pukul 08.00 belum tiba, saya akan membatalkan pesanan dan meminta pengembalian dana penuh!"\n\nSebagai staf Customer Support, tindakan pertama yang paling strategis untuk meredam eskalasi konflik sekaligus memberikan solusi konkret adalah...',
    options: [
      {
        key: 'A',
        text: 'Menjelaskan secara rinci bahwa keterlambatan disebabkan oleh cuaca buruk dan lonjakan volume paket di gudang transit.',
      },
      {
        key: 'B',
        text: 'Langsung memproses pengembalian dana penuh agar pelanggan tidak semakin marah dan mencegah ulasan negatif.',
      },
      {
        key: 'C',
        text: 'Menyampaikan empati atas kendala yang dialami, berkoordinasi dengan tim gudang untuk pengiriman prioritas pagi hari, dan memberikan nomor pelacakan kurir khusus.',
      },
      {
        key: 'D',
        text: 'Meminta pelanggan bersabar menunggu hingga esok siang sesuai prosedur standar operasional perusahaan logistik.',
      },
      {
        key: 'E',
        text: 'Menawarkan voucher diskon 10% untuk pembelian berikutnya tanpa mengubah jadwal pengiriman paket yang tertahan.',
      },
    ],
    correctAnswer: 'C',
    explanation:
      'Prinsip service recovery memadukan validasi emosi (empati) dengan tindakan korektif langsung yang menjawab kebutuhan mendesak pelanggan (pengiriman sebelum pukul 08.00).',
  },
  {
    number: 3,
    competency: 'Numerasi',
    topic: 'Net Promoter Score (NPS)',
    question:
      'Sebuah pusat layanan pelanggan melakukan survei Net Promoter Score (NPS) kepada 500 responden dengan skala penilaian 0 hingga 10. Hasil survei menunjukkan 310 responden memberikan nilai 9–10 (Promoters), 115 responden memberikan nilai 7–8 (Passives), dan 75 responden memberikan nilai 0–6 (Detractors). Pada kuartal berikutnya, perusahaan menargetkan skor NPS meningkat sebesar 12 poin dari skor saat ini. Berapakah skor NPS target yang harus dicapai perusahaan?',
    options: [
      { key: 'A', text: '47' },
      { key: 'B', text: '59' },
      { key: 'C', text: '62' },
      { key: 'D', text: '74' },
      { key: 'E', text: '82' },
    ],
    correctAnswer: 'B',
    explanation:
      '% Promoters = (310/500) × 100% = 62%. % Detractors = (75/500) × 100% = 15%. Skor NPS saat ini = 62 - 15 = 47. Target kuartal berikutnya = 47 + 12 = 59.',
  },
  {
    number: 4,
    competency: 'Literasi',
    topic: 'SOP Eskalasi Tiket Layanan',
    question:
      "Perhatikan kutipan SOP Eskalasi Tiket Layanan berikut:\n1. Tier 1 (Frontline Support) menangani pertanyaan umum, reset kata sandi, dan kendala administratif dengan batas waktu maksimal 30 menit.\n2. Tier 2 (Technical Specialist) menangani gangguan sistem aplikasi dan kegagalan integrasi data yang tidak dapat diselesaikan oleh Tier 1.\n3. Tier 3 (Engineering & Vendor) menangani kerentanan keamanan siber dan kerusakan server pusat.\n\nSeorang klien korporat melaporkan bahwa fitur ekspor laporan keuangan pada portal mereka selalu menampilkan pesan kesalahan 'Database Connection Timeout' setiap kali mengunduh data tahunan, meskipun jaringan internet klien stabil. Berdasarkan SOP tersebut, keputusan alur kerja yang paling tepat dilakukan oleh staf Tier 1 adalah...",
    options: [
      {
        key: 'A',
        text: 'Memandu klien melakukan reset kata sandi dan menghapus cache peramban selama 45 menit.',
      },
      {
        key: 'B',
        text: 'Langsung meneruskan tiket ke Tier 3 karena berkaitan dengan koneksi database server.',
      },
      {
        key: 'C',
        text: 'Mencatat detail pesan kesalahan, memverifikasi akun klien, lalu mengeskalasi tiket ke Tier 2 sebelum melewati batas 30 menit.',
      },
      {
        key: 'D',
        text: 'Menutup tiket layanan karena masalah berasal dari ukuran data tahunan klien yang terlalu besar.',
      },
      {
        key: 'E',
        text: 'Meminta klien menghubungi tim engineering secara mandiri melalui surel resmi perusahaan.',
      },
    ],
    correctAnswer: 'C',
    explanation:
      "'Database Connection Timeout' pada fitur spesifik aplikasi merupakan gangguan teknis aplikasi (ranah Tier 2), dan Tier 1 wajib mengeskalasi sebelum batas waktu 30 menit habis.",
  },
  {
    number: 5,
    competency: 'Numerasi',
    topic: 'Kebutuhan Agen Call Center',
    question:
      'Dalam manajemen antrean pusat panggilan (call center), rata-rata waktu penanganan satu panggilan (Average Handle Time / AHT) adalah 6 menit. Setiap agen bekerja efektif selama 7 jam per hari dengan target tingkat okupansi (occupancy rate) sebesar 85%. Jika perusahaan memprediksi akan menerima 595 panggilan masuk pada hari Senin, berapakah jumlah minimal agen yang harus dijadwalkan bertugas agar seluruh panggilan tertangani tanpa lembur?',
    options: [
      { key: 'A', text: '8 agen' },
      { key: 'B', text: '9 agen' },
      { key: 'C', text: '10 agen' },
      { key: 'D', text: '11 agen' },
      { key: 'E', text: '12 agen' },
    ],
    correctAnswer: 'C',
    explanation:
      'Total beban kerja = 595 × 6 menit = 3.570 menit. Kapasitas efektif 1 agen = 7 jam × 60 menit × 85% = 357 menit. Minimal agen = 3.570 / 357 = 10 agen.',
  },
  {
    number: 6,
    competency: 'Literasi',
    topic: 'Komunikasi Empatik & Asertif',
    question:
      'Sebuah perusahaan perangkat lunak perkantoran merilis kebijakan baru: biaya langganan bulanan naik sebesar 20% mulai bulan depan. Sebagian besar pelanggan lama mengirimkan surel protes karena merasa tidak mendapatkan pemberitahuan awal yang memadai. Manajer layanan pelanggan meminta Anda menyusun draf balasan surel massal yang menerapkan prinsip komunikasi asertif dan empatik. Kalimat pembuka manakah yang paling tepat mencerminkan prinsip tersebut?',
    options: [
      {
        key: 'A',
        text: '"Sesuai dengan syarat dan ketentuan kontrak yang telah Anda tandatangani pada poin ke-14, perusahaan berhak mengubah tarif langganan sewaktu-waktu tanpa persetujuan."',
      },
      {
        key: 'B',
        text: '"Kami memohon maaf sebesar-besarnya atas kebijakan yang tidak populer ini dan berjanji akan membatalkan kenaikan harga jika banyak pelanggan merasa keberatan."',
      },
      {
        key: 'C',
        text: '"Kami memahami bahwa penyesuaian harga ini berdampak pada perencanaan anggaran perusahaan Anda, dan kami memohon maaf atas keterlambatan informasi yang Anda terima."',
      },
      {
        key: 'D',
        text: '"Kenaikan tarif sebesar 20% adalah hal yang wajar mengingat biaya operasional server kami juga terus meningkat tajam sepanjang tahun ini."',
      },
      {
        key: 'E',
        text: '"Terima kasih atas masukan Anda, silakan segera melakukan pembayaran sebelum tanggal jatuh tempo agar layanan kantor Anda tidak terputus otomatis."',
      },
    ],
    correctAnswer: 'C',
    explanation:
      'Komunikasi empatik mengakui dampak kebijakan pada pelanggan dan meminta maaf atas kurangnya pemberitahuan, namun tetap asertif (tidak membatalkan kebijakan perusahaan secara sepihak).',
  },
  {
    number: 7,
    competency: 'Numerasi',
    topic: 'Proyeksi Retensi & FCR',
    question:
      'Data evaluasi layanan pelanggan selama satu semester menunjukkan hubungan antara First Contact Resolution (FCR) dan tingkat retensi pelanggan:\n- Kuartal I: FCR sebesar 65%, tingkat retensi pelanggan 78%.\n- Kuartal II: FCR meningkat menjadi 80%, tingkat retensi pelanggan naik menjadi 87%.\n\nJika tren linear antara kenaikan FCR dan tingkat retensi terus berlanjut secara konsisten, dan pada Kuartal III perusahaan berhasil meningkatkan FCR menjadi 90%, berapakah proyeksi tingkat retensi pelanggan pada Kuartal III?',
    options: [
      { key: 'A', text: '91%' },
      { key: 'B', text: '92%' },
      { key: 'C', text: '93%' },
      { key: 'D', text: '95%' },
      { key: 'E', text: '96%' },
    ],
    correctAnswer: 'C',
    explanation:
      'Kenaikan FCR 15% (dari 65% ke 80%) menaikkan retensi sebesar 9% (dari 78% ke 87%). Rasio = 9/15 = 0,6% retensi per 1% FCR. Kenaikan FCR dari 80% ke 90% (+10%) akan menaikkan retensi sebesar 10 × 0,6% = 6%. Jadi retensi Kuartal III = 87% + 6% = 93%.',
  },
  {
    number: 8,
    competency: 'Literasi',
    topic: 'Analisis Knowledge Base',
    question:
      "Dalam mengelola basis pengetahuan (Knowledge Base) untuk layanan mandiri pelanggan (self-service), tim dokumentasi menemukan bahwa artikel panduan 'Cara Mengatur Tanda Tangan Digital' memiliki tingkat kunjungan tinggi (4.500 tayangan/bulan), tetapi tingkat penyelesaian mandiri (deflection rate) hanya 22%. Sebagian besar pembaca akhirnya tetap menghubungi agen live chat dengan pertanyaan yang sama. Analisis manakah yang paling logis untuk memperbaiki efektivitas artikel tersebut?",
    options: [
      {
        key: 'A',
        text: 'Menghapus artikel tersebut dari pusat bantuan agar pelanggan langsung terhubung dengan agen live chat tanpa membuang waktu membaca panduan.',
      },
      {
        key: 'B',
        text: 'Meningkatkan optimasi mesin pencari (SEO) pada judul artikel agar jumlah tayangan bulanan meningkat hingga dua kali lipat dari kondisi saat ini.',
      },
      {
        key: 'C',
        text: 'Melakukan audit struktur artikel untuk menyederhanakan bahasa teknis dan menambahkan ilustrasi langkah demi langkah pada bagian yang sering memicu pertanyaan.',
      },
      {
        key: 'D',
        text: 'Mewajibkan pelanggan mengisi survei kepuasan sebelum mereka diizinkan membuka jendela percakapan dengan agen live chat.',
      },
      {
        key: 'E',
        text: 'Mengganti seluruh artikel teks menjadi dokumen PDF yang harus diunduh terlebih dahulu oleh pelanggan sebelum dibaca.',
      },
    ],
    correctAnswer: 'C',
    explanation:
      'Tayangan tinggi menandakan artikel mudah ditemukan, namun deflection rate rendah (22%) menandakan kontennya membingungkan atau kurang visual sehingga gagal menyelesaikan masalah pengguna.',
  },
  {
    number: 9,
    competency: 'Numerasi',
    topic: 'Efisiensi Biaya Omnichannel',
    question:
      'Sebuah perusahaan menyediakan dua kanal layanan pelanggan: Telepon dan Chatbot AI. Biaya operasional rata-rata untuk menangani satu interaksi melalui Telepon adalah Rp18.000, sedangkan melalui Chatbot AI adalah Rp2.500. Pada bulan lalu, dari total 8.000 interaksi pelanggan, 60% ditangani melalui Telepon dan sisanya melalui Chatbot AI. Pada bulan ini, perusahaan berhasil mengalihkan 25% dari volume interaksi Telepon bulan lalu agar dapat diselesaikan sepenuhnya oleh Chatbot AI. Berapakah total penghematan biaya operasional yang diperoleh perusahaan pada bulan ini?',
    options: [
      { key: 'A', text: 'Rp14.880.000' },
      { key: 'B', text: 'Rp18.600.000' },
      { key: 'C', text: 'Rp21.600.000' },
      { key: 'D', text: 'Rp24.000.000' },
      { key: 'E', text: 'Rp31.000.000' },
    ],
    correctAnswer: 'B',
    explanation:
      'Interaksi telepon bulan lalu = 60% × 8.000 = 4.800 interaksi. Volume yang dialihkan ke Chatbot = 25% × 4.800 = 1.200 interaksi. Selisih biaya per interaksi = Rp18.000 - Rp2.500 = Rp15.500. Total penghematan = 1.200 × Rp15.500 = Rp18.600.000.',
  },
  {
    number: 10,
    competency: 'Literasi',
    topic: 'Analisis Voice of Customer',
    question:
      'Perhatikan ringkasan umpan balik pelanggan (Voice of Customer) berikut:\n- Pelanggan A: "Aplikasi sering keluar sendiri saat saya mengunggah lampiran PDF berukuran di atas 5 MB."\n- Pelanggan B: "Agen sangat ramah saat menjawab telepon, tetapi saya harus mengulang kronologi masalah yang sama kepada tiga agen berbeda."\n- Pelanggan C: "Formulir pengajuan klaim garansi terlalu panjang dan meminta data yang sebenarnya sudah ada di profil akun saya."\n\nJika tim manajemen harus memprioritaskan perbaikan proses internal berdasarkan ketiga keluhan tersebut, masalah sistemik apakah yang sebenarnya dialami oleh organisasi?',
    options: [
      {
        key: 'A',
        text: 'Rendahnya kompetensi komunikasi interpersonal dan kurangnya pelatihan etika pelayanan bagi agen garda depan.',
      },
      {
        key: 'B',
        text: 'Lemahnya integrasi sistem data antarunit layanan dan keterbatasan kapasitas teknis platform digital.',
      },
      {
        key: 'C',
        text: 'Kurangnya jumlah staf administrasi untuk memverifikasi dokumen fisik pengajuan klaim garansi pelanggan.',
      },
      {
        key: 'D',
        text: 'Tingginya ekspektasi pelanggan terhadap kecepatan layanan yang tidak sebanding dengan biaya langganan.',
      },
      {
        key: 'E',
        text: 'Ketidakpatuhan pelanggan dalam mengikuti panduan ukuran berkas dan prosedur pengisian formulir standar.',
      },
    ],
    correctAnswer: 'B',
    explanation:
      'Keluhan B dan C menunjukkan data pelanggan tidak terintegrasi antar-sistem/agen (silo data), sedangkan Keluhan A menunjukkan bug/keterbatasan teknis aplikasi.',
  },
];

export const ESSAY_QUESTIONS: EssayQuestion[] = [
  {
    number: 1,
    competency: 'Literasi',
    topic: 'Strategi Pemulihan Layanan (Service Recovery)',
    question:
      'Seorang klien B2B (perusahaan mitra) mengancam akan memutus kontrak kerja sama senilai Rp250 juta/tahun karena staf administrasi layanan pelanggan salah mengirimkan faktur penagihan milik klien lain ke surel mereka (pelanggaran kerahasiaan data). Susunlah draf respons profesional (maksimal 2 paragraf) yang mencakup permintaan maaf resmi, langkah mitigasi keamanan data, dan jaminan perbaikan agar klien tetap bertahan!',
    rubric: [
      '(3 poin) Mengakui kesalahan secara tulus tanpa menyalahkan pihak lain/empatik.',
      '(4 poin) Menyebutkan tindakan mitigasi konkret (penarikan/penghapusan dokumen salah kirim, audit internal akses data, pelaporan ke tim keamanan/DPO).',
      '(3 poin) Memberikan jaminan pencegahan ke depan (SOP verifikasi ganda sebelum pengiriman dokumen) dengan bahasa bisnis yang santun dan profesional.',
    ],
    maxPoints: 10,
  },
  {
    number: 2,
    competency: 'Numerasi',
    topic: 'Keputusan Manajerial (CSAT vs Waktu Tunggu)',
    question:
      'Data bulanan menunjukkan rata-rata waktu tunggu antrean telepon (Average Speed of Answer) meningkat dari 20 detik menjadi 95 detik, yang menyebabkan skor Customer Satisfaction (CSAT) turun dari 92% menjadi 76%. Jika perusahaan memiliki anggaran terbatas yang hanya cukup untuk memilih SATU opsi: (Opsi 1) merekrut 2 agen baru, atau (Opsi 2) memasang sistem IVR (Interactive Voice Response) dengan fitur callback otomatis. Opsi mana yang Anda rekomendasikan sebagai staf administrasi perkantoran? Jelaskan alasan logis dan dampak efisiensinya!',
    rubric: [
      '(3 poin) Menentukan pilihan secara tegas (Opsi 1 atau Opsi 2).',
      '(4 poin) Analisis dampak terhadap waktu tunggu & CSAT (misal: jika memilih IVR/callback, pelanggan tidak perlu menunggu lama di telepon sehingga menurunkan rasa frustrasi secara skalabel; atau jika memilih 2 agen baru, menangani kompleksitas masalah secara langsung/FCR lebih tinggi).',
      '(3 poin) Pertimbangan efisiensi biaya jangka panjang bagi perusahaan dengan anggaran terbatas.',
    ],
    maxPoints: 10,
  },
  {
    number: 3,
    competency: 'Literasi',
    topic: 'Etika Komunikasi & Manajemen Konflik',
    question:
      'Dalam sebuah percakapan live chat, seorang pelanggan menggunakan kata-kata kasar dan merendahkan profesi Anda karena barang yang ia terima rusak saat pengiriman, padahal kerusakan tersebut terjadi akibat kelalaian pelanggan saat membuka kemasan dengan benda tajam (terlihat dari foto bukti yang dikirim). Bagaimana cara Anda menyampaikan penolakan klaim garansi secara asertif tanpa memancing emosi pelanggan lebih jauh dan tetap menjaga citra perusahaan? Tuliskan contoh kalimat penyampaiannya!',
    rubric: [
      '(3 poin) Tetap tenang, tidak terpancing emosi/membalas kata kasar, dan mengapresiasi bukti foto yang dikirim.',
      '(4 poin) Menyampaikan fakta/kebijakan garansi secara objektif dan halus (fokus pada kondisi fisik barang, bukan menyalahkan karakter pelanggan).',
      '(3 poin) Memberikan solusi alternatif (win-win solution), seperti menawarkan diskon pembelian suku cadang/perbaikan berbayar dengan harga khusus.',
    ],
    maxPoints: 10,
  },
  {
    number: 4,
    competency: 'Numerasi',
    topic: 'Perhitungan Produktivitas & Beban Kerja',
    question:
      'Sebuah tim Customer Support beranggotakan 5 orang menerima rata-rata 400 tiket surel per hari. Setiap staf membutuhkan waktu rata-rata 6 menit untuk menyelesaikan 1 tiket. Jika jam kerja efektif masing-masing staf adalah 7,5 jam per hari (sudah dipotong istirahat), hitunglah tingkat utilisasi (beban kerja) tim tersebut dalam persentase! Apakah kondisi beban kerja tersebut masih ideal (standar ideal: 75%–85%), dan apa rekomendasi penjadwalan Anda jika terjadi lonjakan tiket sebesar 20% saat hari promo?',
    rubric: [
      '(4 poin) Perhitungan akurat: Total waktu kerja tiket = 400 × 6 = 2.400 menit. Total kapasitas tim = 5 × 7,5 jam × 60 menit = 2.250 menit. Utilisasi = (2.400 / 2.250) × 100% = 106,67% (overload/kelebihan beban).',
      '(3 poin) Kesimpulan tepat bahwa kondisi saat ini sudah tidak ideal (>85%, bahkan melebihi kapasitas 100%).',
      '(3 poin) Rekomendasi konkret saat lonjakan +20% (480 tiket): penambahan lembur terukur, rekrutmen agen part-time/freelance, atau otomatisasi balasan template/FAQ.',
    ],
    maxPoints: 10,
  },
  {
    number: 5,
    competency: 'Literasi',
    topic: 'Transformasi Layanan Kantor (Omnichannel CRM)',
    question:
      'Banyak kantor layanan pelanggan masih memisahkan pencatatan keluhan antara WhatsApp, Instagram DM, dan Surel ke dalam file Excel yang berbeda-beda. Analisislah 3 risiko operasional utama dari metode pencatatan terpisah tersebut dan jelaskan bagaimana penerapan sistem Omnichannel CRM dapat mengatasinya!',
    rubric: [
      '(5 poin) Menyebutkan 3 risiko logis (misal: duplikasi penanganan/tiket ganda, hilangnya riwayat interaksi pelanggan saat berpindah kanal, lambatnya pelaporan/analisis data secara real-time, atau human error saat input manual).',
      '(5 poin) Menjelaskan fungsi Omnichannel CRM sebagai solusi (menyatukan semua pesan ke dalam satu dasbor terpadu, profil pelanggan tunggal/360-degree view, dan pelaporan otomatis).',
    ],
    maxPoints: 10,
  },
];

export function gradeMultipleChoice(
  mcAnswers: Record<string, McOptionKey>
): McGradingSummary {
  let correctCount = 0;
  let literacyCorrect = 0;
  let literacyTotal = 0;
  let numeracyCorrect = 0;
  let numeracyTotal = 0;

  const details: McDetailResult[] = MC_QUESTIONS.map((q) => {
    const key = String(q.number);
    const studentAnswer = mcAnswers[key] ?? null;
    const isCorrect = studentAnswer === q.correctAnswer;

    if (q.competency === 'Literasi') {
      literacyTotal += 1;
      if (isCorrect) literacyCorrect += 1;
    } else {
      numeracyTotal += 1;
      if (isCorrect) numeracyCorrect += 1;
    }

    if (isCorrect) correctCount += 1;

    return {
      number: q.number,
      competency: q.competency,
      topic: q.topic,
      studentAnswer,
      correctAnswer: q.correctAnswer,
      isCorrect,
      points: isCorrect ? 5 : 0,
    };
  });

  return {
    mcScore: correctCount * 5,
    correctCount,
    literacyCorrect,
    literacyTotal,
    numeracyCorrect,
    numeracyTotal,
    details,
  };
}

export function getPredicate(totalScore: number): string {
  if (totalScore >= 85) return 'Sangat Kompeten (A)';
  if (totalScore >= 75) return 'Kompeten (B)';
  if (totalScore >= 60) return 'Cukup Kompeten (C)';
  return 'Perlu Bimbingan (D)';
}
