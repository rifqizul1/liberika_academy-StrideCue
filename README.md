# StrideCue 👟⌚

**Alat pakai (wearable) yang membantu penderita Parkinson agar tidak "membeku" saat berjalan.**

Panduan ini dibuat untuk pemula. Ikuti langkahnya **berurutan dari atas ke bawah**, jangan
dilompati. Kalau bingung dengan suatu istilah, lihat [Kamus Istilah](#-kamus-istilah) di bagian bawah.

---

## 📑 Daftar isi

1. [Apa itu StrideCue?](#-apa-itu-stridecue)
2. [Yang perlu disiapkan](#-yang-perlu-disiapkan)
3. [Video tutorial](#-video-tutorial)
4. [Langkah 1 — Instal Git](#langkah-1--instal-git)
5. [Langkah 2 — Instal VS Code dan PlatformIO](#langkah-2--instal-vs-code-dan-platformio)
6. [Langkah 3 — Ambil (clone) project ini](#langkah-3--ambil-clone-project-ini)
   - [Langkah 3b — (Opsional) Instal requirements.txt](#langkah-3b--opsional-instal-requirementstxt)
7. [Langkah 4 — Pastikan ESP32 terbaca komputer](#langkah-4--pastikan-esp32-terbaca-komputer)
8. [Langkah 5 — Rangkai alatnya](#langkah-5--rangkai-alatnya)
9. [Langkah 6 — Upload program ke kedua ESP32](#langkah-6--upload-program-ke-kedua-esp32)
10. [Langkah 7 — Coba alatnya](#langkah-7--coba-alatnya)
11. [Daftar tombol perintah](#-daftar-tombol-perintah)
12. [Kalau ada masalah](#-kalau-ada-masalah)
13. [Kamus istilah](#-kamus-istilah)
14. [Untuk pengguna lanjut](#-untuk-pengguna-lanjut)

---

## 🧠 Apa itu StrideCue?

Penderita **Parkinson** kadang tiba-tiba merasa kakinya "menempel" di lantai dan tidak bisa
melangkah, padahal ingin berjalan. Kejadian ini disebut **Freezing of Gait (FoG)**.
Para peneliti menemukan bahwa **ketukan berirama** (seperti metronom) bisa membantu mereka
melangkah lagi.

StrideCue terdiri dari **dua alat**:

| Alat | Dipasang di | Isinya | Tugasnya |
|---|---|---|---|
| **Anklet** | Pergelangan kaki | ESP32, sensor gerak (MPU6050), sensor tekanan (FSR) | Merekam gerakan kaki |
| **Wristband** | Pergelangan tangan | ESP32, motor getar, sensor kulit (GSR) | Memberi getaran berirama |

Kedua alat saling "mengobrol" **tanpa kabel** (pakai fitur ESP-NOW di ESP32).
Anklet dihubungkan ke laptop dengan kabel USB untuk menyimpan data.

> ℹ️ Saat ini alat **belum bisa mendeteksi FoG sendiri**. Kita sedang di tahap
> **mengumpulkan data**. Data ini nanti dipakai untuk melatih kecerdasan buatan (AI).
> Getaran masih dinyalakan manual dengan menekan tombol di laptop.

> ⚠️ **Keselamatan:** Ini alat percobaan, **bukan alat medis**. Jangan mencoba alat ini
> pada penderita Parkinson atau orang lain tanpa izin dan pendampingan.

---

## 🧰 Yang perlu disiapkan

**Barang (hardware):**
- [ ] 2 buah ESP32 DevKit V1 (beri label **KAKI** dan **TANGAN** pakai selotip)
- [ ] 1 sensor MPU6050
- [ ] 1 sensor FSR + 1 resistor (untuk pembagi tegangan)
- [ ] 1 motor getar + transistor + dioda (rangkaian driver motor)
- [ ] 1 modul sensor GSR + elektroda jari
- [ ] Kabel jumper dan breadboard
- [ ] Kabel USB **data** (bukan kabel yang hanya untuk mengecas)
- [ ] Power bank kecil untuk menyalakan wristband

**Program (software), semuanya gratis:**
- [ ] Git
- [ ] Visual Studio Code (VS Code)
- [ ] Ekstensi PlatformIO di VS Code

**Akun:**
- [ ] Akun GitHub (opsional, hanya perlu kalau mau menyimpan perubahan ke GitHub)

---

## 🎬 Video tutorial

Tonton video ini dulu supaya lebih mudah mengikuti langkah-langkah di bawah.
*(Semua video berbahasa Indonesia dan dibuat oleh pihak lain. Tampilan di videomu mungkin
sedikit berbeda karena versi program terus diperbarui.)*

**Belajar Git dan GitHub:**
- [Tutorial Git & GitHub untuk Pemula — dari nol sampai push project](https://www.youtube.com/watch?v=xQRR1OUg8tM)
- [Install Git for Windows dan konfigurasinya](https://www.youtube.com/watch?v=5lCPTuegJIE)
- [Tutorial Git Dasar](https://www.youtube.com/watch?v=fQbTeNX1mvM)

**Cara clone (mengambil) repository GitHub di VS Code:**
- [Clone/Download Repository GitHub dengan Visual Studio Code](https://www.youtube.com/watch?v=0CD5dNzdA3Q)

**Instal PlatformIO untuk ESP32:**
- [Cara Install PlatformIO dan Mulai Menggunakan ESP32](https://www.youtube.com/watch?v=jAl6a5tNwoI)
- [Belajar PlatformIO VSCode ESP32 Arduino #1](https://www.youtube.com/watch?v=0VcG0UuilC8)

---

## Langkah 1 — Instal Git

Git adalah program untuk mengambil dan menyimpan project dari GitHub.

**Windows:**
1. Buka https://git-scm.com/download/win — unduhan akan mulai otomatis.
2. Jalankan file yang terunduh.
3. Klik **Next** terus sampai selesai (pengaturan bawaan sudah benar), lalu klik **Finish**.

**Linux (Ubuntu):** buka Terminal, ketik `sudo apt install git`, tekan Enter.

✅ **Cek berhasil:** buka *Command Prompt* (Windows) atau *Terminal* (Linux), ketik
`git --version`, tekan Enter. Kalau muncul tulisan seperti `git version 2.xx`, berarti berhasil.

---

## Langkah 2 — Instal VS Code dan PlatformIO

**A. Instal VS Code**
1. Buka https://code.visualstudio.com/ dan klik tombol **Download**.
2. Jalankan file yang terunduh, klik **Next** sampai selesai.
   Di Windows, centang **"Add to PATH"** jika ada pilihannya.

**B. Instal PlatformIO di dalam VS Code**
1. Buka VS Code.
2. Klik ikon **Extensions** di sebelah kiri (ikon 4 kotak), atau tekan `Ctrl + Shift + X`.
3. Ketik **PlatformIO IDE** di kotak pencarian.
4. Klik **Install** pada hasil yang bergambar kepala semut 🐜.
5. **Tunggu** sampai selesai (bisa 5–10 menit, perlu internet). Lihat pojok kanan bawah VS Code.
6. Jika diminta, klik **Reload** atau tutup lalu buka lagi VS Code.

✅ **Cek berhasil:** muncul ikon **kepala semut** 🐜 di bilah kiri VS Code.

---

## Langkah 3 — Ambil (clone) project ini

"Clone" artinya menyalin project dari GitHub ke komputermu.

> 💡 Simpan project di folder dengan nama sederhana, misalnya `C:\Proyek\`.
> Hindari nama folder yang mengandung huruf/simbol aneh, karena PlatformIO kadang error.

**Cara A — Clone lewat VS Code (disarankan)**
1. Di halaman GitHub project ini, klik tombol hijau **`<> Code`**, lalu klik ikon 📋
   untuk menyalin link (alamatnya berakhiran `.git`).
2. Di VS Code, tekan `Ctrl + Shift + P`, ketik **Git: Clone**, tekan Enter.
3. Tempel link tadi (`Ctrl + V`), tekan Enter.
4. Pilih folder tempat menyimpan (misalnya `C:\Proyek\`).
5. Saat ditanya *"Would you like to open the cloned repository?"*, klik **Open**.
6. Jika muncul *"Do you trust the authors?"*, klik **Yes, I trust the authors**.

**Cara B — Download ZIP (kalau Git bermasalah)**
1. Di halaman GitHub, klik tombol hijau **`<> Code`** → **Download ZIP**.
2. Klik kanan file ZIP → **Extract All** → **Extract**.
3. Di VS Code: **File → Open Folder** → pilih folder hasil ekstrak.
   Pastikan yang kamu buka adalah folder yang **langsung berisi file `platformio.ini`**
   (kadang ada folder di dalam folder).

✅ **Cek berhasil:** di panel kiri VS Code terlihat folder `src`, `docs`, `tools`, dan file
`platformio.ini`. PlatformIO akan otomatis mengunduh bahan yang dibutuhkan —
**tunggu sampai selesai** (pertama kali bisa beberapa menit).

---

## Langkah 3b — (Opsional) Instal `requirements.txt`

File `requirements.txt` berisi daftar program Python yang dibutuhkan project ini
(isinya: **PlatformIO**).

> ✅ **Kalau kamu memakai PlatformIO di VS Code (Langkah 2), langkah ini BOLEH DILEWATI.**
> Ekstensi PlatformIO sudah membawa semua yang dibutuhkan. Langsung ke
> [Langkah 4](#langkah-4--pastikan-esp32-terbaca-komputer).

Langkah ini hanya perlu jika kamu ingin memakai perintah `pio` dari terminal biasa
**tanpa** ekstensi VS Code.

**1. Instal Python (sekali saja)**
- **Windows:** unduh dari https://www.python.org/downloads/ lalu jalankan installernya.
  ⚠️ **Wajib centang kotak "Add python.exe to PATH"** di layar pertama, lalu klik **Install Now**.
- **Linux (Ubuntu):** `sudo apt install python3 python3-venv python3-pip`

**2. Buka terminal di folder project**
Di VS Code, klik menu **Terminal → New Terminal**. Terminal akan otomatis terbuka di folder project.

**3. Ketik perintah berikut satu per satu** (tekan Enter setelah setiap baris):

Windows:
```powershell
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Linux:
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Penjelasan singkat:
- Baris 1 membuat "kotak" khusus bernama `.venv` agar program Python project ini tidak
  tercampur dengan program lain di komputermu.
- Baris 2 "membuka" kotak tersebut. Jika berhasil, muncul tulisan `(.venv)` di awal baris terminal.
- Baris 3 menginstal semua yang tertulis di `requirements.txt`.

✅ **Cek berhasil:** ketik `pio --version` lalu Enter. Kalau muncul `PlatformIO Core, version ...`,
berarti berhasil.

> 💡 Setiap kali membuka terminal baru, jalankan lagi **baris 2** (aktifkan `.venv`)
> sebelum memakai perintah `pio`.

| Masalah | Coba ini |
|---|---|
| `py` / `python` tidak dikenali | Instal ulang Python dan **centang "Add python.exe to PATH"**, lalu tutup dan buka lagi VS Code |
| `running scripts is disabled on this system` | Ketik `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, tekan Enter, ketik `Y`, lalu ulangi baris 2 |
| `pio` tidak dikenali | Pastikan ada tulisan `(.venv)` di terminal; kalau tidak ada, jalankan lagi baris 2 |

---

## Langkah 4 — Pastikan ESP32 terbaca komputer

1. Colokkan **satu** ESP32 ke laptop dengan kabel USB.
2. **Windows:** klik kanan tombol Start → **Device Manager** → buka **Ports (COM & LPT)**.
   Harus muncul tulisan seperti `Silicon Labs CP210x ... (COM3)` atau `USB-SERIAL CH340 (COM4)`.
3. Kalau **tidak muncul**:
   - Coba kabel USB lain (banyak kabel hanya untuk mengecas).
   - Lihat tulisan di chip kecil dekat colokan USB pada ESP32, lalu instal drivernya:
     - Tulisan **CP2102** → [driver CP210x](https://www.silabs.com/developers/usb-to-uart-bridge-vcp-drivers)
     - Tulisan **CH340** → [driver CH340](https://www.wch-ic.com/downloads/CH341SER_EXE.html)
   - Cabut lalu colok lagi ESP32 setelah driver terpasang.

**Linux:** biasanya langsung terbaca. Jika nanti muncul *Permission denied*, minta bantuan pendamping
(lihat [dokumentasi teknis](docs/technical.md#4-instalasi)).

---

## Langkah 5 — Rangkai alatnya

> ⚠️ **Selalu cabut kabel USB/baterai sebelum memasang atau melepas kabel!**
> Minta pendamping memeriksa rangkaian sebelum dinyalakan pertama kali.

### Anklet (ESP32 berlabel KAKI)

| Komponen | Kaki komponen | Sambungkan ke ESP32 |
|---|---|---|
| MPU6050 | VCC | 3V3 |
| MPU6050 | GND | GND |
| MPU6050 | SDA | D21 (GPIO21) |
| MPU6050 | SCL | D22 (GPIO22) |
| FSR | Titik tengah pembagi tegangan (FSR + resistor) | D35 (GPIO35) |

### Wristband (ESP32 berlabel TANGAN)

| Komponen | Kaki komponen | Sambungkan ke ESP32 |
|---|---|---|
| Motor getar | Lewat transistor (kaki basis/gate) | D25 (GPIO25) |
| Sensor GSR | Sinyal (SIG) | D34 (GPIO34) |
| Sensor GSR | VCC | 3V3 |
| Sensor GSR | GND | GND |
| Power bank | Kabel USB | Colokan USB ESP32 (cara paling mudah dan aman) |

Catatan penting:
- Motor getar **jangan** disambung langsung ke pin ESP32. Arusnya terlalu besar dan bisa
  merusak ESP32. Gunakan transistor.
- Sensor dihubungkan ke **3V3**, bukan 5V.
- Elektroda GSR dipasang di **jari telunjuk dan jari tengah**.

---

## Langkah 6 — Upload program ke kedua ESP32

Project ini punya **dua program**: satu untuk **anklet**, satu untuk **wristband**.
Kita upload **satu per satu**.

### 6A. Upload ke anklet
1. Colokkan **hanya** ESP32 berlabel **KAKI**.
2. Klik ikon **kepala semut** 🐜 di bilah kiri VS Code.
3. Di bagian **PROJECT TASKS**, buka folder **`anklet`** → **General** → klik **Upload**.
4. Tunggu sampai di terminal bawah muncul tulisan hijau **`SUCCESS`**.

### 6B. Upload ke wristband
1. Cabut ESP32 KAKI, lalu colokkan **hanya** ESP32 berlabel **TANGAN**.
2. Di **PROJECT TASKS**, buka folder **`wristband`** → **General** → klik **Upload**.
3. Tunggu sampai muncul **`SUCCESS`**.

> ⚠️ Jangan tertukar! Program `anklet` hanya untuk ESP32 KAKI, program `wristband` hanya
> untuk ESP32 TANGAN.

> 💡 Kalau upload macet di tulisan `Connecting........`, **tekan dan tahan tombol BOOT**
> di ESP32 sampai upload berjalan, lalu lepaskan.

---

## Langkah 7 — Coba alatnya

1. Nyalakan **wristband** (colok ke power bank/baterai).
2. Colokkan **anklet** ke laptop.
3. Di **PROJECT TASKS** → **`anklet`** → **General** → klik **Monitor**.
4. Klik di dalam jendela terminal bawah supaya kamu bisa mengetik.
5. Ikuti tabel ini dan centang yang berhasil:

| ✔ | Lakukan ini | Yang harus terjadi |
|---|---|---|
| [ ] | Tunggu beberapa detik | Muncul `# sensors_ok`, lalu `# link_up`. **Lampu biru** di wristband menyala |
| [ ] | Tekan tombol **`s`** | Muncul banyak baris angka yang terus bergerak (data sensor) |
| [ ] | Gerakkan sensor MPU6050 | Angka di kolom `ax ay az gx gy gz` berubah |
| [ ] | Tekan sensor FSR dengan jari | Angka di kolom `fsr` berubah |
| [ ] | Pegang elektroda GSR | Angka di kolom `gsr` berubah pelan-pelan |
| [ ] | Tekan **`c`** | Wristband **bergetar berirama** |
| [ ] | Tekan **`+`** beberapa kali | Getaran menjadi lebih cepat |
| [ ] | Tekan **`x`** | Getaran berhenti |
| [ ] | Tekan **`s`** lagi | Data berhenti, muncul `# session_stop ... missed_ticks=0` |

🎉 Kalau semua tercentang, alatmu sudah bekerja!

Semua yang tampil di Monitor otomatis disimpan sebagai file
`platformio-device-monitor-....log` di folder project.

---

## ⌨️ Daftar tombol perintah

Ketik satu huruf di jendela Monitor anklet (tidak perlu tekan Enter):

| Tombol | Fungsinya |
|---|---|
| `s` | Mulai / berhenti merekam data |
| `c` | Nyalakan getaran di wristband |
| `x` | Matikan getaran |
| `+` / `-` | Getaran lebih cepat / lebih lambat |
| `]` / `[` | Getaran lebih lama / lebih singkat setiap ketukan |
| `m` | Beri tanda (marker) pada data |
| `0` – `9` | Beri label aktivitas (misalnya 1 = berdiri, 2 = berjalan) |
| `?` | Tampilkan bantuan |

Baris yang diawali tanda `#` adalah pesan, bukan data sensor.

---

## 🆘 Kalau ada masalah

| Masalah | Coba ini |
|---|---|
| ESP32 tidak muncul di Device Manager | Ganti kabel USB, instal driver ([Langkah 4](#langkah-4--pastikan-esp32-terbaca-komputer)) |
| Upload macet di `Connecting....` | Tahan tombol **BOOT** di ESP32 saat upload |
| `Access is denied` / port sedang dipakai | Tutup jendela Monitor yang masih terbuka (klik ikon 🗑️ di terminal), lalu upload lagi |
| Tulisan di Monitor berupa huruf acak | Buka Monitor lewat **PROJECT TASKS → anklet → Monitor**, bukan aplikasi lain |
| Muncul `ERROR MPU6050 tidak ditemukan` | Cek kabel SDA (D21), SCL (D22), VCC (3V3), GND |
| Tidak muncul `link_up`, lampu biru wristband mati | Pastikan wristband menyala; upload ulang **kedua** ESP32 (mungkin programnya tertukar) |
| Wristband tidak bergetar | Cek rangkaian transistor dan kabel motor ke D25 |
| Kolom `gsr` isinya `-1` | Wristband belum tersambung (lihat baris di atas) |
| Kolom `fsr` atau `gsr` selalu 0 atau 4095 | Cek kabel sensor dan resistor |
| PlatformIO lama sekali / error saat pertama dibuka | Pastikan internet lancar, tunggu sampai selesai, lalu tutup dan buka lagi VS Code |

Masih bingung? Catat **tulisan error-nya** (atau foto layar), lalu tanyakan ke pendamping.

---

## 📖 Kamus istilah

| Istilah | Artinya |
|---|---|
| **ESP32** | Komputer mini (mikrokontroler) yang menjalankan program alat ini |
| **Sensor** | Komponen yang "merasakan" sesuatu, misalnya gerakan atau tekanan |
| **MPU6050** | Sensor gerak: mengukur percepatan dan putaran |
| **FSR** | Sensor tekanan: makin ditekan, nilainya makin berubah |
| **GSR** | Sensor kulit: mengukur perubahan keringat di kulit (bisa menandakan stres) |
| **Motor getar** | Motor kecil yang bergetar, seperti di HP |
| **Wearable** | Alat elektronik yang dipakai di badan |
| **ESP-NOW** | Cara dua ESP32 berkirim pesan tanpa kabel dan tanpa Wi-Fi rumah |
| **Git** | Program untuk mengambil dan menyimpan versi project |
| **GitHub** | Situs tempat menyimpan project secara online |
| **Repository (repo)** | Folder project yang disimpan di GitHub |
| **Clone** | Menyalin repository dari GitHub ke komputer |
| **VS Code** | Aplikasi untuk menulis dan membuka kode program |
| **PlatformIO** | Ekstensi VS Code untuk memprogram ESP32 |
| **Upload** | Mengirim program dari laptop ke ESP32 |
| **Serial Monitor** | Jendela untuk melihat pesan dari ESP32 dan mengirim perintah |
| **Port COM** | "Alamat" colokan USB tempat ESP32 terhubung di Windows |
| **Driver** | Program kecil agar komputer bisa mengenali ESP32 |
| **Python** | Bahasa pemrograman; dipakai oleh PlatformIO dan alat pengolah data project ini |
| **requirements.txt** | Daftar program Python yang perlu diinstal untuk project ini |
| **venv (.venv)** | "Kotak" khusus berisi program Python untuk satu project, agar tidak tercampur |
| **Terminal** | Jendela untuk mengetik perintah ke komputer |
| **Dataset** | Kumpulan data yang nanti dipakai untuk melatih AI |
| **FoG** | *Freezing of Gait*, kaki tiba-tiba "membeku" saat berjalan |

---

## 🛠️ Untuk pengguna lanjut

- [Dokumentasi teknis](docs/technical.md) — arsitektur sistem, instalasi lewat command line
  (Windows & Linux), upload dengan port tertentu, format data CSV, cara menyiapkan dataset,
  troubleshooting lengkap, dan roadmap.
- [Protokol rekaman dataset](docs/recording_protocol.md) — tata cara merekam data, termasuk
  etika dan keselamatan.
- Semua pengaturan pin ada di [`src/common/config.h`](src/common/config.h).
