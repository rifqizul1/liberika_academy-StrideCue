#pragma once
#include <stddef.h>
#include <stdint.h>

// Lapisan ESP-NOW bersama. Pairing otomatis: paket dikirim broadcast sampai
// paket valid (magic + pair ID sama) pertama diterima, lalu alamat pengirim
// disimpan dan pengiriman beralih ke unicast (dengan ACK + retry hardware).
namespace radio {

// Dipanggil dari task Wi-Fi (bukan loop()). Harus singkat dan thread-safe.
using RecvHandler = void (*)(const uint8_t *data, int len);

bool begin(RecvHandler handler);
void update();  // panggil dari loop(): mendaftarkan peer yang baru dikenali
bool send(const void *data, size_t len);
bool peerKnown();

}  // namespace radio
