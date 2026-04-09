// ─── Design System — Sistema de Riego ────────────────────────────────────

export const colors = {
  // Fondos
  bg:          '#0A0E1A',
  bgCard:      '#111827',
  bgCardAlt:   '#141E2E',
  bgModal:     '#0D1520',

  // Primario (agua / azul eléctrico)
  primary:     '#00C6FF',
  primaryDark: '#0077B6',
  primaryGlow: 'rgba(0, 198, 255, 0.15)',

  // Activo / encendido
  active:      '#00E5A0',
  activeGlow:  'rgba(0, 229, 160, 0.2)',
  activeLight: 'rgba(0, 229, 160, 0.08)',

  // Peligro / apagar
  danger:      '#FF4F6A',
  dangerGlow:  'rgba(255, 79, 106, 0.2)',

  // Neutros
  text:        '#F0F4FF',
  textSub:     '#8896B3',
  textMuted:   '#4B5A77',
  border:      '#1E2A3E',
  borderLight: '#2A3A55',

  // Gradientes (usados en StyleSheet como arrays)
  gradientPrimary: ['#0077B6', '#00C6FF'],
  gradientActive:  ['#00875A', '#00E5A0'],
  gradientCard:    ['#111827', '#141E2E'],
  gradientBg:      ['#0A0E1A', '#0D1824'],
} as const;

export const spacing = {
  xs:  4,
  sm:  8,
  md:  16,
  lg:  24,
  xl:  32,
  xxl: 48,
} as const;

export const radius = {
  sm:   8,
  md:   12,
  lg:   20,
  xl:   28,
  full: 9999,
} as const;

export const typography = {
  h1:   { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2:   { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3:   { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  sm:   { fontSize: 13, fontWeight: '400' as const },
  xs:   { fontSize: 11, fontWeight: '500' as const, letterSpacing: 0.5 },
  mono: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -1 },
} as const;

export const shadow = {
  primary: {
    shadowColor: '#00C6FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  active: {
    shadowColor: '#00E5A0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
} as const;
