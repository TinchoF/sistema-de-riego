import { create } from 'zustand';
import { DeviceStatus, LineState, FullSchedule } from '../types';
import { api, storage } from '../services/api';

interface IrrigationStore {
  // Conexión
  deviceIp: string | null;
  isConnected: boolean;
  isConnecting: boolean;

  // Estado de las líneas
  lines: LineState[];
  activeLine: number; // -1 = ninguna

  // Horarios
  schedule: FullSchedule | null;

  // Config
  nLines: number;

  // UI
  selectedLine: number | null;
  showTimer: boolean;
  showSchedule: boolean;

  // Acciones
  setDeviceIp: (ip: string) => Promise<void>;
  disconnect: () => void;
  updateStatus: (status: DeviceStatus) => void;
  refreshStatus: () => Promise<void>;
  turnOn: (lineId: number) => Promise<void>;
  turnOff: (lineId: number) => Promise<void>;
  startTimer: (lineId: number, minutes: number) => Promise<void>;
  loadSchedule: () => Promise<void>;
  saveSchedule: (schedule: FullSchedule) => Promise<void>;
  setLineName: (lineId: number, name: string) => Promise<void>;
  selectLine: (lineId: number | null) => void;
  setShowTimer: (v: boolean) => void;
  setShowSchedule: (v: boolean) => void;
}

export const useIrrigationStore = create<IrrigationStore>((set, get) => ({
  deviceIp: null,
  isConnected: false,
  isConnecting: false,
  lines: [],
  activeLine: -1,
  schedule: null,
  nLines: 3,
  selectedLine: null,
  showTimer: false,
  showSchedule: false,

  setDeviceIp: async (ip: string) => {
    set({ isConnecting: true });
    try {
      api.setBaseUrl(ip);
      const config = await api.getConfig();
      const status = await api.getStatus();

      await storage.setDeviceIp(ip);
      set({
        deviceIp: ip,
        isConnected: true,
        isConnecting: false,
        nLines: config.nLines,
        lines: status.lines,
        activeLine: status.activeLine,
      });
    } catch (e) {
      set({ isConnecting: false, isConnected: false });
      throw e;
    }
  },

  disconnect: () => {
    storage.clearDeviceIp();
    set({ deviceIp: null, isConnected: false, lines: [], activeLine: -1 });
  },

  updateStatus: (status: DeviceStatus) => {
    set({ lines: status.lines, activeLine: status.activeLine });
  },

  refreshStatus: async () => {
    try {
      const status = await api.getStatus();
      get().updateStatus(status);
    } catch (e) {
      set({ isConnected: false });
    }
  },

  turnOn: async (lineId: number) => {
    await api.turnOn(lineId);
    await get().refreshStatus();
  },

  turnOff: async (lineId: number) => {
    await api.turnOff(lineId);
    await get().refreshStatus();
  },

  startTimer: async (lineId: number, minutes: number) => {
    await api.setTimer(lineId, minutes);
    set({ showTimer: false });
    await get().refreshStatus();
  },

  loadSchedule: async () => {
    const schedule = await api.getSchedule();
    set({ schedule });
  },

  saveSchedule: async (schedule: FullSchedule) => {
    await api.saveSchedule(schedule);
    set({ schedule, showSchedule: false });
  },

  setLineName: async (lineId: number, name: string) => {
    await api.setLineName(lineId, name);
    set((state) => ({
      lines: state.lines.map((l) => (l.id === lineId ? { ...l, name } : l)),
    }));
  },

  selectLine: (lineId) => set({ selectedLine: lineId }),
  setShowTimer: (v) => set({ showTimer: v }),
  setShowSchedule: (v) => set({ showSchedule: v }),
}));
