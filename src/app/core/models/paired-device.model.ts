export interface PairedDevice {
  id: string;           // BLE deviceId
  name: string;         // nome display (dal dispositivo)
  pin: number;          // PIN memorizzato per riconnessione
  alias?: string;       // nome personalizzato memorizzato solo nell'app
  deviceType?: string;  // 'esp32dev', 'nodemcu-32s', 'oraquadra', 'fcWave', ... (dalla characteristic STATUS)
  // FreeClock Wave: dopo la configurazione il Bluetooth si spegne e l'app parla via Wi-Fi (HTTP)
  ip?: string;          // ultimo indirizzo noto
  host?: string;        // nome mDNS, es. 'phosphor-8bd0.local' (riserva se l'IP cambia)
}
