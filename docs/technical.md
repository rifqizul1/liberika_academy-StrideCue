# StrideCue — Dokumentasi Teknis

> Untuk guru dan pengguna lanjut. Panduan pemula ada di [README](../README.md).

**An AI-Powered Predictive Wearable for Preventing Freezing of Gait (FoG) in Parkinson's Disease**

StrideCue adalah sistem wearable dua perangkat (anklet + wristband) berbasis ESP32 untuk
merekam pola berjalan dan memberikan *rhythmic haptic cueing* (getaran ritmis) sebagai
bantuan eksternal bagi penderita Parkinson.

> **Status: Tahap 2 — akuisisi data dan penyusunan dataset.**
> Firmware saat ini **belum** melakukan deteksi atau prediksi FoG. Cue getaran hanya
> dipicu manual oleh operator. Model AI akan dikembangkan setelah dataset berlabel tersedia.
>
> Ini adalah prototipe riset, **bukan perangkat medis**. Pengujian dengan pasien memerlukan
> persetujuan komite etik, informed consent, dan pendamping (lihat
> [docs/recording_protocol.md](recording_protocol.md)).

---

## Daftar isi

1. [Arsitektur sistem](#1-arsitektur-sistem)
2. [Hardware dan wiring](#2-hardware-dan-wiring)
3. [Struktur repository](#3-struktur-repository)
4. [Instalasi](#4-instalasi)
5. [Build dan upload](#5-build-dan-upload)
6. [Pengujian](#6-pengujian)
7. [Perintah Serial (anklet)](#7-perintah-serial-anklet)
8. [Format data CSV](#8-format-data-csv)
9. [Merekam dan menyiapkan dataset](#9-merekam-dan-menyiapkan-dataset)
10. [Troubleshooting](#10-troubleshooting)
11. [Roadmap](#11-roadmap)

---

## 1. Arsitektur sistem

```
          ANKLET (kaki)                                WRISTBAND (tangan)
 ┌──────────────────────────────┐   ESP-NOW     ┌──────────────────────────────┐
 │ ESP32 DevKit V1              │  status cue   │ ESP32 DevKit V1              │
 │  ├─ MPU6050 (accel + gyro)   │ ────────────► │  ├─ Vibration motor          │
 │  ├─ FSR (tekanan tumit)      │   (5 Hz)      │  ├─ GSR (respons kulit)      │
 │  └─ Sampling 100 Hz, CSV     │ ◄──────────── │  └─ LED status link          │
 └──────────────┬───────────────┘ motor + GSR   └──────────────────────────────┘
                │ USB Serial (460800)            (20 Hz)        Daya: baterai
                ▼
             Laptop ──► file .log ──► tools/prepare_dataset.py ──► dataset/
```

- **Anklet** membaca MPU6050 dan FSR secara sinkron pada 100 Hz, menerima nilai GSR dan
  status motor dari wristband, lalu mengirim semuanya sebagai satu baris CSV per sampel.
- **Wristband** membangkitkan ritme getaran secara lokal (tidak terpengaruh jitter radio),
  membaca GSR, dan melaporkan status motor aktual ke anklet.
- **Pairing otomatis**: kedua alat saling menemukan lewat ESP-NOW, tanpa perlu memasukkan
  alamat MAC.
- **Failsafe**: jika wristband tidak menerima paket dari anklet selama 1 detik, motor berhenti.
  Cue juga berhenti otomatis setelah 30 detik.

## 2. Hardware dan wiring

### Komponen

| Perangkat | Komponen |
|---|---|
| Anklet | ESP32 DevKit V1, MPU6050, FSR + resistor pembagi tegangan, kabel USB |
| Wristband | ESP32 DevKit V1, vibration motor + driver (transistor NPN/MOSFET + dioda flyback), modul GSR + elektroda jari, baterai (LiPo 1 sel + regulator 3.3 V, atau power bank) |

### Wiring anklet

| Komponen | Pin komponen | Pin ESP32 |
|---|---|---|
| MPU6050 | VCC / GND | 3V3 / GND |
| MPU6050 | SDA | GPIO21 |
| MPU6050 | SCL | GPIO22 |
| FSR | Output pembagi tegangan | GPIO35 (ADC1) |

### Wiring wristband

| Komponen | Pin komponen | Pin ESP32 |
|---|---|---|
| Vibration motor | Input driver (basis/gate) | GPIO25 |
| GSR | Sinyal analog | GPIO34 (ADC1) |
| GSR | VCC / GND | 3V3 / GND |
| LED status | — (LED onboard) | GPIO2 |

Catatan:
- Jangan menyambung motor langsung ke GPIO; gunakan transistor/driver. Arus motor getar
  (60–100 mA) melebihi batas aman pin ESP32.
- FSR dan GSR sengaja memakai pin **ADC1** (GPIO32–39) karena ADC2 tidak dapat dipakai
  saat radio Wi-Fi/ESP-NOW aktif.
- Semua pin diatur di [`src/common/config.h`](../src/common/config.h).

## 3. Struktur repository

```
StrideCue/
├── platformio.ini            dua environment: anklet & wristband
├── requirements.txt          dependensi Python (PlatformIO)
├── src/
│   ├── common/               dipakai kedua firmware
│   │   ├── config.h          pin, sampling rate, parameter cue & link
│   │   ├── protocol.h        format paket ESP-NOW
│   │   └── radio.*           lapisan ESP-NOW + pairing otomatis
│   ├── anklet/
│   │   ├── main.cpp          scheduler 100 Hz, perintah Serial, sesi rekaman
│   │   ├── sensors.*         pembacaan MPU6050 + FSR
│   │   ├── datalog.*         format baris CSV
│   │   └── wrist_link.*      status cue, komunikasi ke wristband, terima GSR
│   └── wristband/
│       ├── main.cpp          terima cue, baca GSR, kirim status, failsafe
│       └── haptics.*         pemutar pola getaran ritmis non-blocking
├── tools/
│   └── prepare_dataset.py    log Serial → dataset per trial + metrik kualitas
└── docs/
    └── recording_protocol.md protokol rekaman dataset
```

## 4. Instalasi

Pilih **Opsi A (VS Code)** jika baru memakai PlatformIO; cara ini sama di Windows dan Linux.
Opsi B dan C untuk pengguna command line.

### Opsi A — VS Code (Windows & Linux, disarankan)

1. Instal [Git](https://git-scm.com/downloads) dan [VS Code](https://code.visualstudio.com/).
2. Di VS Code, buka tab **Extensions** (`Ctrl+Shift+X`), cari dan instal **PlatformIO IDE**.
   Ekstensi ini sudah membawa Python dan PlatformIO Core sendiri; tunggu hingga instalasi
   selesai lalu restart VS Code.
3. Clone repository:
   - `Ctrl+Shift+P` → **Git: Clone** → tempel URL repository, atau
   - di terminal: `git clone https://github.com/<username>/StrideCue.git`
4. Buka foldernya (`File → Open Folder`). PlatformIO akan mengunduh platform ESP32 dan
   library secara otomatis (unduhan pertama bisa beberapa menit).
5. Untuk menjalankan perintah `pio` dari terminal VS Code, buka sidebar PlatformIO →
   **Quick Access → Miscellaneous → PlatformIO Core CLI**.
6. Pasang driver USB dan cek port (lihat [Driver USB dan port serial](#driver-usb-dan-port-serial)).

### Opsi B — Command line di Linux

```bash
git clone https://github.com/<username>/StrideCue.git
cd StrideCue
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pio run                            # build kedua firmware (unduhan pertama agak lama)
```

Izin akses port serial (sekali saja):

```bash
sudo usermod -aG dialout $USER     # Ubuntu/Debian
sudo usermod -aG uucp $USER        # Arch Linux
# logout lalu login kembali
```

### Opsi C — Command line di Windows

1. Instal [Python 3](https://www.python.org/downloads/windows/) (≥ 3.8). Pada installer,
   **centang "Add python.exe to PATH"**.
2. Instal [Git for Windows](https://git-scm.com/download/win).
3. Buka **PowerShell**, lalu jalankan:

```powershell
git clone https://github.com/<username>/StrideCue.git
cd StrideCue
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pio run                            # build kedua firmware (unduhan pertama agak lama)
```

Jika muncul error *"running scripts is disabled on this system"* saat aktivasi venv,
jalankan sekali lalu ulangi aktivasi:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

Pengguna Command Prompt (cmd) memakai `.venv\Scripts\activate.bat`. Setiap membuka
terminal baru, aktifkan venv lagi sebelum memakai `pio`.

### Driver USB dan port serial

ESP32 DevKit V1 memakai chip USB-serial **CP2102** (Silicon Labs) atau **CH340** (WCH);
tulisan pada chip kecil di dekat port USB menunjukkan jenisnya.

| | Windows | Linux |
|---|---|---|
| Driver | Biasanya terpasang otomatis lewat Windows Update. Jika tidak: [CP210x](https://www.silabs.com/developers/usb-to-uart-bridge-vcp-drivers) atau [CH340](https://www.wch-ic.com/downloads/CH341SER_EXE.html) | Sudah ada di kernel |
| Nama port | `COM3`, `COM4`, ... | `/dev/ttyUSB0`, `/dev/ttyUSB1`, ... |
| Cara cek | **Device Manager → Ports (COM & LPT)** atau `pio device list` | `pio device list` |

Jika board tidak muncul sama sekali, kemungkinan besar kabel USB hanya untuk charging;
gunakan kabel data.

## 5. Build dan upload

Project ini berisi **dua firmware**. Setiap ESP32 di-upload dengan environment yang berbeda.
Beri label fisik pada tiap board (mis. "KAKI" dan "TANGAN") agar tidak tertukar.

### Satu board per upload (paling mudah)

```bash
# Colok HANYA ESP32 anklet
pio run -e anklet -t upload

# Cabut, colok HANYA ESP32 wristband
pio run -e wristband -t upload
```

### Kedua board tercolok bersamaan

```bash
pio device list                                             # lihat port masing-masing

# Linux
pio run -e anklet    -t upload --upload-port /dev/ttyUSB0
pio run -e wristband -t upload --upload-port /dev/ttyUSB1

# Windows (sesuaikan nomor COM dari Device Manager)
pio run -e anklet    -t upload --upload-port COM3
pio run -e wristband -t upload --upload-port COM4
```

Nomor port bisa berubah setelah board dicabut-colok; cek ulang dengan `pio device list`.
Untuk Serial Monitor, tambahkan `--port <port>` dengan cara yang sama.

### Lewat VS Code

Sidebar PlatformIO → **Project Tasks** → buka `anklet` atau `wristband` → **Upload**.
Hindari tombol upload di status bar saat environment "Default" terpilih, karena itu akan
meng-upload kedua firmware ke board yang sama.

### Membuka Serial Monitor

```bash
pio device monitor -e anklet       # data CSV + perintah; otomatis disimpan ke file .log
pio device monitor -e wristband    # opsional: status link & cue
```

## 6. Pengujian

Lakukan berurutan setelah kedua board di-upload.

| # | Langkah | Hasil yang diharapkan |
|---|---|---|
| 1 | Nyalakan wristband, buka monitor wristband | `# StrideCue wristband`, LED mati |
| 2 | Nyalakan anklet, buka monitor anklet | `# sensors_ok`, lalu `# link_paired ...` dan `# link_up`; LED wristband menyala |
| 3 | Tekan `s` di anklet | Header CSV lalu ±100 baris/detik; diam → `az` ≈ ±9.8, gyro ≈ 0 |
| 4 | Tekan FSR / gerakkan kaki | Kolom `fsr` dan `ax..gz` berubah |
| 5 | Sentuh elektroda GSR | Kolom `gsr` berisi 0–4095 dan berubah perlahan |
| 6 | Tekan `c` | Wristband bergetar 100 BPM; kolom `cue`=1, `motor` berganti 1/0 |
| 7 | Tekan `+` / `-` / `]` / `[` | Ritme getaran berubah |
| 8 | Tekan `x`, lalu `s` | Getaran berhenti; `# session_stop ... missed_ticks=0` |
| 9 | Saat cue aktif, matikan anklet | Dalam ±1 s motor berhenti, wristband: `# cue_failsafe_stop`, LED mati |

## 7. Perintah Serial (anklet)

Satu karakter, tanpa Enter.

| Tombol | Fungsi |
|---|---|
| `s` | Mulai / berhenti streaming CSV (satu kali mulai–berhenti = satu trial) |
| `0`–`9` | Set label aktivitas (lihat protokol rekaman) |
| `m` | Marker sinkronisasi video (`marker` +1) |
| `c` / `x` | Mulai / hentikan cue getaran di wristband |
| `+` / `-` | BPM cue ±5 (40–180) |
| `]` / `[` | Lebar pulsa ±10 ms |
| `?` | Bantuan dan status |

Baris yang diawali `#` adalah pesan status, bukan data.

## 8. Format data CSV

```
session,seq,t_us,ax,ay,az,gx,gy,gz,fsr,gsr,label,marker,cue,motor
```

| Kolom | Satuan / arti |
|---|---|
| `session` | Nomor trial sejak boot |
| `seq` | Indeks tick sampling; loncatan = sampel hilang |
| `t_us` | Waktu sampel, mikrodetik sejak boot |
| `ax, ay, az` | Akselerasi, m/s² (range ±8 g) |
| `gx, gy, gz` | Kecepatan sudut, rad/s (range ±500 °/s) |
| `fsr` | ADC raw 0–4095 (anklet) |
| `gsr` | ADC raw 0–4095 dari wristband (rata-rata 8 pembacaan, update 20 Hz); `-1` = wristband tidak terhubung |
| `label` | Label aktivitas operator (bukan ground truth FoG) |
| `marker` | Penghitung marker sinkronisasi |
| `cue` | 1 = cue diperintahkan anklet |
| `motor` | 1 = motor wristband menyala (laporan wristband) |

Data disimpan **mentah** (tanpa filter) agar pemrosesan dapat diulang dan diubah pada tahap
analisis.

## 9. Merekam dan menyiapkan dataset

1. Ikuti [docs/recording_protocol.md](recording_protocol.md) (pemasangan, sinkronisasi
   video, daftar trial, label).
2. Rekam lewat `pio device monitor -e anklet`. Output tersimpan otomatis sebagai
   `platformio-device-monitor-<tanggal>-<jam>.log`.
3. Ubah log menjadi dataset:

Linux:

```bash
python3 tools/prepare_dataset.py platformio-device-monitor-261129-101500.log \
    --subject S01 --condition OFF \
    --trial T0_calib,T1_straight,T2_turn,T3_doorway,T4_dualtask,T5_cue \
    --notes "ankle=R wrist=L video=S01_OFF_20261129.mp4"
```

Windows (PowerShell; baris lanjutan memakai backtick `` ` ``):

```powershell
py tools\prepare_dataset.py platformio-device-monitor-261129-101500.log `
    --subject S01 --condition OFF `
    --trial T0_calib,T1_straight,T2_turn,T3_doorway,T4_dualtask,T5_cue `
    --notes "ankle=R wrist=L video=S01_OFF_20261129.mp4"
```

Hasil:

```
dataset/logs/               salinan log mentah
dataset/sessions/S01/*.csv  satu file per trial (+ kolom t_s)
dataset/sessions.csv        indeks + metrik kualitas (rate, sampel hilang, saturasi, QC)
```

Folder `dataset/` dan file `.log` **tidak** di-commit ke Git (data kesehatan).
Gunakan ID pseudonim (`S01`, `S02`, ...), jangan nama asli.

## 10. Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| Karakter acak di monitor | Baud bukan 460800; jalankan monitor dari folder project ini |
| Upload berhenti di `Connecting....` | Tahan tombol **BOOT** sampai upload berjalan |
| `Permission denied` pada port (Linux) | Tambahkan user ke grup `dialout`/`uucp` (lihat Instalasi) |
| Board tidak muncul di Device Manager (Windows) | Pasang driver CP210x/CH340; gunakan kabel USB data |
| `Access is denied` / `could not open port 'COMx'` (Windows) | Port sedang dipakai Serial Monitor lain atau Arduino IDE; tutup lalu ulangi |
| `pio` / `python` tidak dikenali (Windows) | Aktifkan venv (`.venv\Scripts\Activate.ps1`), atau pakai terminal **PlatformIO Core CLI** di VS Code; pastikan Python dicentang "Add to PATH" |
| `# ERROR MPU6050 tidak ditemukan` | Cek SDA/SCL, VCC 3.3 V; kabel panjang → turunkan `I2C_CLOCK_HZ` |
| `link_up` tidak pernah muncul | Firmware tertukar / versi lama; upload ulang keduanya. `LINK_PAIR_ID` dan `LINK_CHANNEL` harus sama |
| `link_lost` berulang | Jarak terlalu jauh atau baterai wristband lemah |
| `gsr` selalu `-1` | Wristband tidak terhubung |
| `gsr` selalu 0 atau 4095 | Cek wiring modul GSR dan elektroda |
| `missed_ticks` bertambah | Kabel USB kurang baik; ganti kabel |
| `prepare_dataset.py` → `CEK: ...` | Lihat tabel QC di [docs/recording_protocol.md](recording_protocol.md) |

## 11. Roadmap

| Tahap | Isi | Status |
|---|---|---|
| 1 | Akuisisi data sensor terstruktur 100 Hz | ✅ |
| 2 | Protokol rekaman + tool dataset; dua perangkat via ESP-NOW | ✅ (perlu uji hardware) |
| 3 | Pelabelan episode FoG dari video tersinkron | ⏳ |
| 4 | Ekstraksi fitur offline (deteksi langkah, cadence, freeze index, dll.) | ⏳ |
| 5 | Pelatihan & validasi model (validasi per subjek) | ⏳ |
| 6 | Deployment model ke ESP32, cue otomatis | ⏳ |
| 7 | Perekaman mandiri (microSD), aplikasi monitoring | ⏳ |
