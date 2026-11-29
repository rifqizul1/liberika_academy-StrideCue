#include "radio.h"
#include "protocol.h"

#include <Arduino.h>
#include <WiFi.h>
#include <esp_now.h>
#include <esp_wifi.h>
#include <string.h>

namespace {
const uint8_t BROADCAST[6] = {0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF};

radio::RecvHandler g_handler = nullptr;
uint8_t g_peer[6];
volatile bool g_peerKnown = false;

portMUX_TYPE g_mux = portMUX_INITIALIZER_UNLOCKED;
uint8_t g_pending[6];
volatile bool g_hasPending = false;

bool addPeer(const uint8_t *mac) {
  esp_now_peer_info_t info = {};
  memcpy(info.peer_addr, mac, 6);
  info.channel = LINK_CHANNEL;
  info.ifidx = WIFI_IF_STA;
  info.encrypt = false;
  return esp_now_add_peer(&info) == ESP_OK;
}

void onRecv(const esp_now_recv_info_t *info, const uint8_t *data, int len) {
  if (len < (int)sizeof(MsgHeader)) return;
  MsgHeader hdr;
  memcpy(&hdr, data, sizeof(hdr));
  if (hdr.magic != PROTO_MAGIC || hdr.pairId != LINK_PAIR_ID) return;

  if (g_peerKnown) {
    if (memcmp(info->src_addr, g_peer, 6) != 0) return;  // abaikan alat lain
  } else {
    // Pendaftaran peer ditunda ke loop(); jangan panggil API berat di callback.
    portENTER_CRITICAL(&g_mux);
    memcpy(g_pending, info->src_addr, 6);
    g_hasPending = true;
    portEXIT_CRITICAL(&g_mux);
  }
  if (g_handler) g_handler(data, len);
}
}  // namespace

namespace radio {

bool begin(RecvHandler handler) {
  g_handler = handler;
  WiFi.mode(WIFI_STA);
  WiFi.disconnect();
  if (esp_wifi_set_channel(LINK_CHANNEL, WIFI_SECOND_CHAN_NONE) != ESP_OK) return false;
  if (esp_now_init() != ESP_OK) return false;
  if (!addPeer(BROADCAST)) return false;
  return esp_now_register_recv_cb(onRecv) == ESP_OK;
}

void update() {
  if (g_peerKnown || !g_hasPending) return;
  uint8_t mac[6];
  portENTER_CRITICAL(&g_mux);
  memcpy(mac, g_pending, 6);
  g_hasPending = false;
  portEXIT_CRITICAL(&g_mux);

  if (addPeer(mac)) {
    memcpy(g_peer, mac, 6);
    g_peerKnown = true;
    Serial.printf("# link_paired %02X:%02X:%02X:%02X:%02X:%02X\n",
                  mac[0], mac[1], mac[2], mac[3], mac[4], mac[5]);
  }
}

bool send(const void *data, size_t len) {
  const uint8_t *dst = g_peerKnown ? g_peer : BROADCAST;
  return esp_now_send(dst, static_cast<const uint8_t *>(data), len) == ESP_OK;
}

bool peerKnown() { return g_peerKnown; }

}  // namespace radio
