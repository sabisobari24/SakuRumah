/**
 * Konfigurasi Capacitor untuk membungkus aplikasi web SakuRumah menjadi file .APK Android native.
 * Jalankan perintah di ANDROID_APK_GUIDE.md atau gunakan GitHub Actions.
 */
const config = {
  appId: 'id.sakurumah.keuangan',
  appName: 'SakuRumah',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#005CE6',
  },
};

export default config;
