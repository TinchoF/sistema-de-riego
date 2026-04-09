// ─── Tipos compartidos del sistema de riego ───────────────────────────────

export interface LineState {
  id: number;
  name: string;
  active: boolean;
  remainingSeconds: number;
}

export interface DeviceStatus {
  activeLine: number; // -1 si ninguna activa
  lines: LineState[];
  timestamp: number;
}

export interface ScheduleSlot {
  enabled: boolean;
  days: number;        // bitmask: bit0=Dom, bit1=Lun, ..., bit6=Sab
  hour: number;
  minute: number;
  duration: number;    // minutos
}

export interface LineSchedule {
  slots: ScheduleSlot[];
}

export interface FullSchedule {
  lines: ScheduleSlot[][];
}

export interface DeviceConfig {
  nLines: number;
  version: string;
}

// Abreviaciones de días de la semana (índice 0 = Domingo)
export const DAY_LABELS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá'];
export const DAY_LABELS_FULL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
