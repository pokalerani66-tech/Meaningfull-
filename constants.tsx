
import { BluetoothConfig, Macro } from './types';

// HC-05 and similar Serial-to-Bluetooth modules usually use the Standard Serial Port Profile (SPP)
// For Web Bluetooth (BLE), we often use the Nordic UART service as a fallback if the module is a BLE clone.
export const SERIAL_SERVICE_UUID = '00001101-0000-1000-8000-00805f9b34fb'; // Classic SPP
export const NORDIC_UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
export const NORDIC_UART_RX = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
export const NORDIC_UART_TX = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

export const DEFAULT_CONFIG: BluetoothConfig = {
  serviceUuid: NORDIC_UART_SERVICE, // Defaulting to Nordic UART as most BLE modules use this
  txCharacteristicUuid: NORDIC_UART_TX,
  rxCharacteristicUuid: NORDIC_UART_RX,
  
  fontSize: 14,
  fontStyle: 'JetBrains Mono',
  showTimestamps: true,
  timestampFormat: 'HH:mm:ss',
  autoScroll: true,
  showConnectionMessages: true,
  
  autoScan: false,
  autoReconnect: true,
  lastDeviceId: localStorage.getItem('last_hc05_id'),
  connectionNotifications: true,

  sendNewline: '\r\n',
  recvNewline: '\r\n',
  
  macrosEnabled: true,
  keepScreenOn: false,
};

export const INITIAL_MACROS: Macro[] = [
  { id: '1', label: 'Test', command: 'AT' },
  { id: '2', label: 'Version', command: 'AT+VERSION' },
  { id: '3', label: 'Role', command: 'AT+ROLE' },
  { id: '4', label: 'Reset', command: 'AT+RESET' }
];

export const NEWLINE_OPTIONS = [
  { label: 'None', value: '' },
  { label: 'LF (\\n)', value: '\n' },
  { label: 'CR (\\r)', value: '\r' },
  { label: 'CRLF (\\r\\n)', value: '\r\n' }
];
