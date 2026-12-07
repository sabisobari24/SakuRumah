# Panduan Build File `SakuRumah-debug.apk` via GitHub Actions

Repository ini sudah dilengkapi workflow otomatis di **`.github/workflows/build-android-apk.yml`** dan konfigurasi **`capacitor.config.json`** (`id.sakurumah.keuangan`).

## Cara Mendapatkan `.apk` lewat GitHub
1. Push seluruh kode proyek ini ke repository GitHub Anda (`main` atau `master`).
2. Buka tab **Actions** di repository GitHub Anda.
3. Pilih workflow **Build SakuRumah Android APK** (berjalan otomatis saat push atau klik **Run workflow**).
4. Setelah selesai (~2–3 menit), buka bagian **Artifacts** di halaman workflow run tersebut dan unduh **`SakuRumah-Android-APK`** berisi file **`SakuRumah-debug.apk`**.
5. Pindahkan **`SakuRumah-debug.apk`** ke HP Android Anda dan instal seperti biasa.
