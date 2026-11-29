#include "datalog.h"

#include <Arduino.h>

namespace datalog {

void printHeader() {
  Serial.println("session,seq,t_us,ax,ay,az,gx,gy,gz,fsr,gsr,label,marker,cue,motor");
}

void printRow(const RowMeta &m, const SensorSample &s) {
  char buf[160];
  int n = snprintf(buf, sizeof(buf),
                   "%u,%lu,%lld,%.3f,%.3f,%.3f,%.4f,%.4f,%.4f,%u,%d,%u,%u,%d,%d\n",
                   m.session, (unsigned long)m.seq, (long long)m.tUs,
                   s.ax, s.ay, s.az, s.gx, s.gy, s.gz,
                   s.fsr, m.gsr, m.label, m.marker, m.cue ? 1 : 0, m.motor ? 1 : 0);
  if (n > 0) {
    Serial.write(reinterpret_cast<const uint8_t *>(buf), min(n, (int)sizeof(buf) - 1));
  }
}

}  // namespace datalog
