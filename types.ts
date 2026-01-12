
export enum LogType {
  INCOMING = 'INCOMING',
  OUTGOING = 'OUTGOING',
  SYSTEM = 'SYSTEM',
  ERROR = 'ERROR'
}

export interface TerminalLog {
  id: string;
  timestamp: Date;
  type: LogType;
  message: string;
}

export interface Macro {
  id: string;
  label: string;
  command: string;
}

export interface BluetoothConfig {
  // GATT
  serviceUuid: string;
  txCharacteristicUuid: string;
  rxCharacteristicUuid: string;
  
  // Terminal Aesthetics
  fontSize: number;
  fontStyle: string;
  showTimestamps: boolean;
  timestampFormat: string;
  autoScroll: boolean;
  showConnectionMessages: boolean;
  
  // HC-05 Specific Connection Settings
  autoScan: boolean;
  autoReconnect: boolean;
  lastDeviceId: string | null;
  connectionNotifications: boolean;

  // Newline
  sendNewline: string;
  recvNewline: string;

  // UI
  macrosEnabled: boolean;
  keepScreenOn: boolean;
}

export interface DeviceInfo {
  name: string;
  id: string;
  connected: boolean;
}
