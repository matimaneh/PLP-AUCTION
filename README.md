# Pak Login Pak — Season 4 Player Auction (Web & PWA)

Aplikasi lelang pemain interaktif untuk turnamen **Mobile Legends: Bang Bang — Pak Login Pak (PLP) Season 4**.

## Fitur Utama
- **Kartu Pemain Bingkai Emas:** Menampilkan foto pemain, Nama/Julukan, **Overall Rating (OVR)**, **Tier/Rank MLBB**, **Spesialisasi/Skill**, dan Hero Andalan.
- **Panel Kontrol Admin (PIN Default: `2026`):**
  - Tambah, edit, dan unggah foto pemain langsung dari HP/PC.
  - Atur tim peserta, nama PIC/Kapten, saldo koin awal, dan PIN masing-masing tim.
  - Kontrol lelang langsung (`-10`, `-5`, `-1`, `+1`, `+5`, `+10`), ketok palu **SOLD!**, atau **UNSOLD**.
- **Mode PIC/Kapten & Penonton:**
  - Setiap PIC tim dapat login menggunakan PIN timnya untuk menawar pemain secara langsung.
  - Mendukung sinkronisasi **Real-Time Multi-HP** via Firebase Realtime Database (opsional, tinggal tempel JSON config di menu Pengaturan).
- **Installable PWA:** Dapat langsung di-install ke layar utama Android, iPhone, maupun Desktop setelah di-deploy ke Vercel.

## Cara Deploy ke GitHub & Vercel
1. Buat repository baru di **GitHub** (misal: `plp-season4-auction`).
2. Unggah seluruh isi folder proyek ini ke repository GitHub tersebut.
3. Buka **[vercel.com](https://vercel.com)**, klik **Add New Project**, pilih repository `plp-season4-auction`, lalu klik **Deploy**.
4. Buka URL `.vercel.app` yang dihasilkan di HP, lalu pilih **Add to Home Screen / Install App**.
