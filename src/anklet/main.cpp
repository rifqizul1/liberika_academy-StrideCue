// StrideCue ANKLET — akuisisi data sensor terstruktur + perintah cue ke wristband.
// Nilai GSR diterima dari wristband dan ikut dicatat di CSV.
// Belum ada deteksi/prediksi FoG. Cue hanya dipicu manual oleh operator.

#include <Arduino.h>
#include <esp_timer.h>

#include "config.h"
#include "sensors.h"
#include "datalog.h"
#include "wrist_link.h"

namespace {
bool     g_streaming = false;
uint16_t g_session = 0;
uint8_t  g_label = 0;
uint16_t g_marker = 0;

uint32_t g_tick = 0;        // indeks tick dalam sesi
int64_t  g_nextTickUs = 0;  // jadwal tick berikutnya
uint32_t g_missedTicks = 0; // tick yang terlewat dalam sesi

void printHelp() {
  Serial.println("# Perintah:");
  Serial.println("#   s     mulai/berhenti streaming CSV");
  Serial.println("#   0..9  set label aktivitas (0 = tanpa label)");
  Serial.println("#   m     marker sinkronisasi (marker++)");
  Serial.println("#   c / x mulai / hentikan cue getaran di wristband");
  Serial.println("#   + / - BPM cue +/- 5");
  Serial.println("#   ] / [ lebar pulsa +/- 10 ms");
  Serial.println("#   ?     bantuan + status");
}

void printStatus() {
  Serial.printf("# status streaming=%d session=%u label=%u marker=%u link=%d "
                "cue=%d bpm=%d pulse_ms=%d missed_ticks=%lu rate_hz=%lu\n",
                g_streaming, g_session, g_label, g_marker, wrist_link::linkUp(),
                wrist_link::active(), wrist_link::bpm(), wrist_link::pulseMs(),
                (unsigned long)g_missedTicks, (unsigned long)SAMPLE_RATE_HZ);
}

void toggleStreaming() {
  if (!g_streaming) {
    g_session++;
    g_tick = 0;
    g_missedTicks = 0;
    g_nextTickUs = esp_timer_get_time();
    Serial.printf("# session_start %u\n", g_session);
    datalog::printHeader();
    g_streaming = true;
  } else {
    g_streaming = false;
    Serial.printf("# session_stop %u samples=%lu missed_ticks=%lu\n", g_session,
                  (unsigned long)g_tick, (unsigned long)g_missedTicks);
  }
}

void handleCommand(char c) {
  if (c >= '0' && c <= '9') {
    g_label = c - '0';
    Serial.printf("# label %u\n", g_label);
    return;
  }
  switch (c) {
    case 's': toggleStreaming(); break;
    case 'm': g_marker++; Serial.printf("# marker %u\n", g_marker); break;
    case 'c':
      wrist_link::start(millis());
      Serial.println(wrist_link::linkUp() ? "# cue_start" : "# cue_start (PERINGATAN: wristband belum terhubung)");
      break;
    case 'x': wrist_link::stop(); Serial.println("# cue_stop"); break;
    case '+': wrist_link::setBpm(wrist_link::bpm() + 5); printStatus(); break;
    case '-': wrist_link::setBpm(wrist_link::bpm() - 5); printStatus(); break;
    case ']': wrist_link::setPulseMs(wrist_link::pulseMs() + 10); printStatus(); break;
    case '[': wrist_link::setPulseMs(wrist_link::pulseMs() - 10); printStatus(); break;
    case '?': printHelp(); printStatus(); break;
    default: break;  // abaikan \r, \n, dan karakter lain
  }
}

void sampleIfDue() {
  int64_t now = esp_timer_get_time();
  if (now < g_nextTickUs) return;

  // Jika terlambat lebih dari satu periode, lompati tick yang hilang
  // agar jadwal tetap terkunci ke grid waktu (seq akan meloncat).
  uint32_t skipped = (uint32_t)((now - g_nextTickUs) / SAMPLE_PERIOD_US);
  g_tick += skipped;
  g_missedTicks += skipped;
  g_nextTickUs += (int64_t)(skipped + 1) * SAMPLE_PERIOD_US;

  SensorSample s;
  sensors::read(s);

  if (g_streaming) {
    RowMeta m{g_session, g_tick, now, g_label, g_marker,
              wrist_link::active(), wrist_link::motorOn(), wrist_link::gsr()};
    datalog::printRow(m, s);
  }
  g_tick++;
}
}  // namespace

void setup() {
  Serial.setTxBufferSize(2048);  // cegah Serial.write memblokir loop sampling
  Serial.begin(SERIAL_BAUD);
  delay(200);

  Serial.println("# StrideCue anklet");
  while (!sensors::begin()) {
    Serial.println("# ERROR MPU6050 tidak ditemukan, cek wiring SDA=21 SCL=22. Coba lagi...");
    delay(1000);
  }
  Serial.println("# sensors_ok");
  if (!wrist_link::begin()) {
    Serial.println("# ERROR ESP-NOW gagal diinisialisasi; cue tidak tersedia");
  }
  printHelp();
  printStatus();
}

void loop() {
  while (Serial.available()) {
    handleCommand((char)Serial.read());
  }
  wrist_link::update(millis());
  sampleIfDue();
}
