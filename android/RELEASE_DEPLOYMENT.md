# DAYFLOW Android Native — Panduan Release, Signing & Deployment

Dokumen ini menjadi panduan resmi untuk membangun, menandatangani (*signing*), memverifikasi, memasang, dan memperbarui **DAYFLOW** versi Android Native (Local-Only: Room Database + DataStore + Android Keystore).

---

## 1. Spesifikasi Release Aplikasi

| Atribut | Nilai |
|---|---|
| **Nama Aplikasi** | `DAYFLOW` |
| **Tagline** | `Organize Your Day. Shape Your Life.` |
| **Version Name** | `1.0.0` |
| **Version Code** | `1` |
| **Application ID** | `com.dayflow.app` |
| **Minimum Android SDK** | `26` (Android 8.0 Oreo) |
| **Target / Compile SDK** | `35` (Android 15) |
| **Tipe Penyimpanan** | Local-Only (Room Database + DataStore Preferences + Android Keystore AES-GCM). Nihil cloud/Supabase/Firebase. |
| **Lokasi Output APK Release** | `android/app/build/outputs/apk/release/app-release.apk` (setelah Gradle build berhasil) |

---

## 2. Keamanan Signing & Keystore

Konfigurasi release pada `android/app/build.gradle.kts` **tidak menanam password maupun kunci privat di source code**. Kredensial dibaca dari `android/keystore.properties` (yang sudah masuk `.gitignore`) atau environment variables.

### A. Membuat Keystore Release Baru (Sekali Saja)
Jalankan perintah `keytool` dari JDK 17 di direktori `android/`:

```bash
mkdir -p keystore
keytool -genkeypair -v \
  -keystore keystore/dayflow-release.jks \
  -alias dayflow_release_key \
  -keyalg RSA \
  -keysize 4096 \
  -validity 10000
```

### B. Mengisi Konfigurasi Signing Lokal
Salin template yang tersedia:

```bash
cp keystore.properties.example keystore.properties
```

Isi `android/keystore.properties`:

```properties
storeFile=keystore/dayflow-release.jks
storePassword=PASSWORD_KEYSTORE_ANDA
keyAlias=dayflow_release_key
keyPassword=PASSWORD_KEY_ANDA
```

Atau gunakan environment variables tanpa membuat file:
- `DAYFLOW_KEYSTORE_PATH`
- `DAYFLOW_KEYSTORE_PASSWORD`
- `DAYFLOW_KEY_ALIAS`
- `DAYFLOW_KEY_PASSWORD`

### C. Aturan Keamanan Keystore (Wajib)
1. **Jangan pernah melakukan commit** file `.jks`, `.keystore`, atau `keystore.properties` ke Git/repositori publik.
2. Simpan salinan terenkripsi keystore dan kata sandinya di Password Manager / brankas offline terpisah.
3. Kehilangan keystore berarti Anda tidak dapat memperbarui aplikasi (`com.dayflow.app`) secara langsung di perangkat yang sudah terpasang.

---

## 3. Cara Membangun & Memverifikasi APK Release

Buka folder `android/` menggunakan **Android Studio (JDK 17 + Android SDK 35)** atau jalankan melalui terminal:

```bash
# 1. Jalankan unit test lokal terlebih dahulu
./gradlew testDebugUnitTest

# 2. Bangun APK Release yang sudah dioptimasi R8 & ditandatangani
./gradlew clean assembleRelease
```

*(Catatan: jika folder `android/` belum memiliki binary wrapper `gradlew`, buka folder `android/` di Android Studio agar Gradle Sync mengunduh distribusi Gradle 8.9 dan men-generate wrapper, atau jalankan `gradle wrapper --gradle-version 8.9`.)*

### Verifikasi Tanda Tangan Digital & Konfigurasi Release
Setelah `app-release.apk` terbentuk di `android/app/build/outputs/apk/release/app-release.apk`, verifikasi signature dan status non-debuggable:

```bash
apksigner verify --verbose --print-certs app/build/outputs/apk/release/app-release.apk
ls -lh app/build/outputs/apk/release/app-release.apk
```

---

## 4. Petunjuk Instalasi di HP Android

1. Salin file `app-release.apk` ke ponsel Android (via kabel USB, Google Drive pribadi, atau `adb install app/build/outputs/apk/release/app-release.apk`).
2. Di HP Android, buka **File Manager** lalu ketuk file `app-release.apk`.
3. Jika diminta izin keamanan, pilih **Settings** → aktifkan **Allow from this source / Izinkan dari sumber ini** untuk File Manager tersebut.
4. Ketuk **Install**, tunggu hingga proses selesai, lalu pilih **Open**.
5. Pastikan ikon aplikasi **DAYFLOW**, Splash Screen bertema Navy/Cyan, serta seluruh fitur berjalan normal tanpa koneksi internet.

---

## 5. Cara Update Aplikasi ke Versi Berikutnya

Agar pengguna dapat menginstal pembaruan tanpa kehilangan data lokal di **Room Database** dan **DataStore**:
1. Pertahankan `applicationId = "com.dayflow.app"` (jangan diubah).
2. Naikkan `versionCode` (mis. `1` → `2`) dan perbarui `versionName` (mis. `"1.0.1"` atau `"1.1.0"`) di `android/app/build.gradle.kts`.
3. Jika ada perubahan skema tabel Room, tambahkan `Migration(oldVersion, newVersion)` di `DayflowDatabase.kt`.
4. Tandatangani APK update dengan **file keystore yang sama persis** (`dayflow-release.jks`).
5. Bangun ulang dengan `./gradlew assembleRelease` lalu instal di atas versi sebelumnya.

---

## 6. Checklist Pengujian Instalasi (Sebelum Distribusi Akhir)

Centang seluruh poin berikut pada perangkat Android nyata / emulator setelah `app-release.apk` terpasang:
- [ ] Instalasi bersih APK release berhasil tanpa error parser/signature.
- [ ] Splash Screen & ikon launcher DAYFLOW tampil sesuai Brand Kit.
- [ ] Registrasi akun lokal baru dan Login dengan akun terdaftar berhasil (serta penolakan password salah).
- [ ] Membuat, mengubah, menyelesaikan, dan menghapus Aktivitas Schedule & Tugas + Subtask.
- [ ] Menandai Habit Tracker & melihat perubahan streak.
- [ ] Membuat Goal + Milestone dan Journal + Daily Review.
- [ ] Membuka Analytics & memastikan angka berubah sesuai data aplikasi.
- [ ] Memberikan izin notifikasi (Android 13+) & menguji Test Notification.
- [ ] Melakukan Export JSON dan Import/Restore JSON dari Settings.
- [ ] Menutup penuh aplikasi (*force close* / hapus dari Recents), membukanya kembali, dan memastikan seluruh data & sesi tetap tersimpan utuh.
