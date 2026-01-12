
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { BluetoothConfig, TerminalLog, LogType, DeviceInfo, Macro } from './types';
import { DEFAULT_CONFIG, INITIAL_MACROS } from './constants';
import SettingsPanel from './components/SettingsPanel';
import TerminalOutput from './components/TerminalOutput';
import AIDebugger from './components/AIDebugger';
import ConnectionModal from './components/ConnectionModal';

const App: React.FC = () => {
  const [config, setConfig] = useState<BluetoothConfig>(DEFAULT_CONFIG);
  const [logs, setLogs] = useState<TerminalLog[]>([]);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [inputText, setInputText] = useState('');
  const [macros] = useState<Macro[]>(INITIAL_MACROS);
  
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [isConnectionModalOpen, setIsConnectionModalOpen] = useState(false);
  const [isSidebarVisible, setIsSidebarVisible] = useState(true);
  
  const deviceRef = useRef<any>(null);
  const rxCharRef = useRef<any>(null);
  const wakeLockRef = useRef<any>(null);

  const handleConfigChange = (updates: Partial<BluetoothConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  };

  // Helper to add logs with buffer pruning
  const addLog = useCallback((message: string, type: LogType = LogType.SYSTEM) => {
    setLogs(prev => {
      const newLogs = [...prev, {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: new Date(),
        type,
        message
      }];
      // Simplified buffer management
      if (newLogs.length > 200) {
        return newLogs.slice(newLogs.length - 200);
      }
      return newLogs;
    });
  }, []);

  // Wake Lock Logic
  useEffect(() => {
    const handleWakeLock = async () => {
      if (config.keepScreenOn && deviceInfo?.connected) {
        try {
          if ('wakeLock' in navigator) {
            wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
          }
        } catch (err) {
          console.warn('Wake Lock error:', err);
        }
      } else if (wakeLockRef.current) {
        wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
    handleWakeLock();
    return () => { wakeLockRef.current?.release(); };
  }, [config.keepScreenOn, deviceInfo?.connected]);

  // Notification Logic
  const notify = (title: string, body: string) => {
    if (config.connectionNotifications && "Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  };

  useEffect(() => {
    if (config.connectionNotifications && "Notification" in window && Notification.permission !== "granted") {
      Notification.requestPermission();
    }
  }, [config.connectionNotifications]);

  const handleDisconnect = useCallback(() => {
    if (deviceRef.current && deviceRef.current.gatt?.connected) {
      deviceRef.current.gatt.disconnect();
    }
    setDeviceInfo(null);
    rxCharRef.current = null;
    addLog('Disconnected from HC-05', LogType.SYSTEM);
    notify('HC-05 Link', 'Device disconnected');
  }, [addLog]);

  const handleDeviceConnection = async (device: any) => {
    try {
      setIsConnectionModalOpen(false);
      deviceRef.current = device;
      device.addEventListener('gattserverdisconnected', handleDisconnect);

      addLog(`Initializing ${device.name}...`, LogType.SYSTEM);
      const server = await device.gatt?.connect();
      if (!server) throw new Error('Failed to connect to HC-05 server');

      const service = await server.getPrimaryService(config.serviceUuid);
      const txChar = await service.getCharacteristic(config.txCharacteristicUuid);
      const rxChar = await service.getCharacteristic(config.rxCharacteristicUuid);
      
      rxCharRef.current = rxChar;

      await txChar.startNotifications();
      txChar.addEventListener('characteristicvaluechanged', (event: any) => {
        const value = event.target.value;
        const decoder = new TextDecoder('utf-8');
        const str = decoder.decode(value);
        addLog(str, LogType.INCOMING);
      });

      setDeviceInfo({
        name: device.name || 'HC-05 Module',
        id: device.id,
        connected: true
      });

      addLog(`Connection established!`, LogType.SYSTEM);
      notify('HC-05 Link', `Connected to ${device.name}`);
    } catch (error: any) {
      console.error(error);
      addLog(`Failed to connect: ${error.message}`, LogType.ERROR);
      setIsConnectionModalOpen(true);
    }
  };

  const sendData = async (text: string) => {
    if (!rxCharRef.current) return;
    try {
      const encoder = new TextEncoder();
      const message = text + config.sendNewline;
      await rxCharRef.current.writeValue(encoder.encode(message));
      addLog(text, LogType.OUTGOING);
    } catch (err: any) {
      addLog(`Send error: ${err.message}`, LogType.ERROR);
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText || !rxCharRef.current) return;
    await sendData(inputText);
    setInputText('');
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden">
      <div 
        className={`flex-shrink-0 bg-slate-900 border-r border-slate-800 transition-all duration-300 ease-in-out overflow-hidden ${
          isSidebarVisible ? 'w-80 opacity-100' : 'w-0 opacity-0'
        }`}
      >
        <div className="w-80 h-full">
          <SettingsPanel
            config={config}
            onConfigChange={handleConfigChange}
            deviceInfo={deviceInfo}
            onConnect={() => setIsConnectionModalOpen(true)}
            onDisconnect={handleDisconnect}
          />
        </div>
      </div>

      <main className="flex-1 flex flex-col relative h-full overflow-hidden">
        <header className="h-16 shrink-0 bg-slate-900 border-b border-slate-800 flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarVisible(!isSidebarVisible)}
              className="p-2 -ml-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all"
              title={isSidebarVisible ? "Hide Sidebar" : "Show Sidebar"}
            >
              <i className={`fa-solid ${isSidebarVisible ? 'fa-indent' : 'fa-bars'} text-lg`}></i>
            </button>
            
            <div className="flex items-center gap-3">
              <div className={`w-2.5 h-2.5 rounded-full ${deviceInfo ? 'bg-green-500 shadow-lg shadow-green-500/30' : 'bg-slate-700'}`}></div>
              <span className="font-bold text-sm tracking-tight">{deviceInfo ? deviceInfo.name : 'Ready to Connect'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsAiOpen(true)}
              className="px-4 py-1.5 bg-purple-600/10 hover:bg-purple-600/20 text-purple-400 border border-purple-500/20 rounded-lg text-xs font-bold transition-all flex items-center gap-2"
            >
              <i className="fa-solid fa-wand-magic-sparkles"></i>
              AI Debugger
            </button>
            <button 
              onClick={() => setLogs([])}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              title="Clear Terminal"
            >
              <i className="fa-solid fa-eraser"></i>
            </button>
          </div>
        </header>

        {config.macrosEnabled && (
          <div className="bg-slate-900/50 border-b border-slate-800 px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar scroll-smooth">
            {macros.map(m => (
              <button
                key={m.id}
                onClick={() => sendData(m.command)}
                disabled={!deviceInfo}
                className="shrink-0 px-4 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-700 rounded-xl text-[10px] font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-all shadow-sm"
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        <TerminalOutput logs={logs} config={config} />

        <footer className="p-6 bg-slate-900 border-t border-slate-800 shadow-2xl z-10">
          <form onSubmit={handleSend} className="max-w-6xl mx-auto flex gap-3">
            <div className="relative flex-1 group">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={deviceInfo ? "Type message to HC-05..." : "Connect your HC-05 to start sending"}
                disabled={!deviceInfo}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3.5 text-sm terminal-font focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all disabled:opacity-50 disabled:cursor-not-allowed group-hover:border-slate-700 shadow-inner"
              />
              <i className="fa-solid fa-terminal absolute left-5 top-1/2 -translate-y-1/2 text-slate-600"></i>
            </div>
            <button
              type="submit"
              disabled={!deviceInfo || !inputText}
              className="px-8 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:bg-slate-800 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition-all shadow-lg shadow-blue-500/10 active:scale-95 flex items-center gap-2"
            >
              <span>Send</span>
              <i className="fa-solid fa-paper-plane text-xs opacity-70"></i>
            </button>
          </form>
        </footer>

        {isAiOpen && <AIDebugger logs={logs} onClose={() => setIsAiOpen(false)} />}
        {isConnectionModalOpen && (
          <ConnectionModal
            currentConfig={config}
            onConfigChange={handleConfigChange}
            onClose={() => setIsConnectionModalOpen(false)}
            onConnect={handleDeviceConnection}
          />
        )}
      </main>
    </div>
  );
};

export default App;
