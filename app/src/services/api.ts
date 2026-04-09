import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceStatus, FullSchedule } from '../types';

const DEVICE_IP_KEY = '@riego_device_ip';
const DEVICE_NAMES_KEY = '@riego_line_names';

export const storage = {
  getDeviceIp: () => AsyncStorage.getItem(DEVICE_IP_KEY),
  setDeviceIp: (ip: string) => AsyncStorage.setItem(DEVICE_IP_KEY, ip),
  clearDeviceIp: () => AsyncStorage.removeItem(DEVICE_IP_KEY),
  getLineNames: async (): Promise<Record<number, string>> => {
    const raw = await AsyncStorage.getItem(DEVICE_NAMES_KEY);
    return raw ? JSON.parse(raw) : {};
  },
  setLineNames: (names: Record<number, string>) =>
    AsyncStorage.setItem(DEVICE_NAMES_KEY, JSON.stringify(names)),
};

class IrrigationAPI {
  private baseUrl = '';

  setBaseUrl(ip: string) {
    this.baseUrl = `http://${ip}`;
  }

  private async fetch<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options?.headers },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  getStatus(): Promise<DeviceStatus> {
    return this.fetch('/api/status');
  }

  getConfig() {
    return this.fetch<{ nLines: number; version: string }>('/api/config');
  }

  turnOn(lineId: number) {
    return this.fetch<{ ok: boolean }>(`/api/line/${lineId}/on`, { method: 'POST' });
  }

  turnOff(lineId: number) {
    return this.fetch<{ ok: boolean }>(`/api/line/${lineId}/off`, { method: 'POST' });
  }

  setTimer(lineId: number, minutes: number) {
    return this.fetch<{ ok: boolean }>(`/api/line/${lineId}/timer`, {
      method: 'POST',
      body: JSON.stringify({ minutes }),
    });
  }

  getSchedule(): Promise<FullSchedule> {
    return this.fetch('/api/schedule');
  }

  saveSchedule(schedule: FullSchedule) {
    return this.fetch<{ ok: boolean }>('/api/schedule', {
      method: 'POST',
      body: JSON.stringify(schedule),
    });
  }

  setLineName(lineId: number, name: string) {
    return this.fetch<{ ok: boolean }>(`/api/line/${lineId}/name`, {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }
}

export const api = new IrrigationAPI();
