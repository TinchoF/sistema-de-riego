import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, Animated, Platform, ScrollView, Alert,
} from 'react-native';
import { BleManager, Device } from 'react-native-ble-plx';
import { colors, spacing, radius, typography, shadow } from '../theme';
import { useIrrigationStore } from '../store/useIrrigationStore';

// UUIDs BLE — deben coincidir con el firmware
const SERVICE_UUID  = '12345678-1234-1234-1234-123456789abc';
const SSID_CHAR     = '12345678-1234-1234-1234-123456789ab1';
const PASS_CHAR     = '12345678-1234-1234-1234-123456789ab2';
const CMD_CHAR      = '12345678-1234-1234-1234-123456789ab3';
const STATUS_CHAR   = '12345678-1234-1234-1234-123456789ab4';

type Step = 'scan' | 'credentials' | 'connecting' | 'success' | 'error';

interface Props {
  onConnected: () => void;
}

export default function ProvisioningScreen({ onConnected }: Props) {
  const [step, setStep]           = useState<Step>('scan');
  const [bleManager]              = useState(() => new BleManager());
  const [device, setDevice]       = useState<Device | null>(null);
  const [ssid, setSsid]           = useState('');
  const [password, setPassword]   = useState('');
  const [statusMsg, setStatusMsg] = useState('Buscando dispositivo...');
  const [showPass, setShowPass]   = useState(false);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const { setDeviceIp } = useIrrigationStore();

  // Animación de pulso para el escaneo
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 900, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Iniciar escaneo BLE automáticamente
  useEffect(() => {
    if (step !== 'scan') return;
    startScan();
    return () => bleManager.stopDeviceScan();
  }, [step]);

  const startScan = () => {
    setStatusMsg('Buscando dispositivo de riego...');
    bleManager.startDeviceScan([SERVICE_UUID], null, (error, scannedDevice) => {
      if (error) {
        setStatusMsg('Error de Bluetooth. ¿Está activado?');
        return;
      }
      if (scannedDevice && scannedDevice.name?.startsWith('Riego')) {
        bleManager.stopDeviceScan();
        setDevice(scannedDevice);
        setStatusMsg(`Encontrado: ${scannedDevice.name}`);
        setStep('credentials');
      }
    });
  };

  const sendCredentials = async () => {
    if (!device || !ssid.trim()) {
      Alert.alert('Falta el nombre de la red WiFi');
      return;
    }
    setStep('connecting');
    setStatusMsg('Conectando al dispositivo...');

    try {
      const connected = await device.connect();
      await connected.discoverAllServicesAndCharacteristics();
      setStatusMsg('Enviando datos de WiFi...');

      // Escribir SSID y contraseña
      await connected.writeCharacteristicWithResponseForService(
        SERVICE_UUID, SSID_CHAR, btoa(ssid)
      );
      await connected.writeCharacteristicWithResponseForService(
        SERVICE_UUID, PASS_CHAR, btoa(password)
      );

      // Suscribir a notificaciones de estado
      connected.monitorCharacteristicForService(SERVICE_UUID, STATUS_CHAR, (err, char) => {
        if (err || !char?.value) return;
        try {
          const data = JSON.parse(atob(char.value));
          if (data.status === 'ok' && data.ip) {
            setStatusMsg(`¡Conectado! IP: ${data.ip}`);
            setDeviceIp(data.ip).then(onConnected);
            setStep('success');
          } else if (data.status === 'error') {
            setStatusMsg('No se pudo conectar. ¿Contraseña correcta?');
            setStep('error');
          }
        } catch {}
      });

      setStatusMsg('Conectando a tu WiFi...');
      // Dar orden de conectar
      await connected.writeCharacteristicWithResponseForService(
        SERVICE_UUID, CMD_CHAR, btoa('connect')
      );
    } catch (e) {
      setStatusMsg('Error de conexión. Intentá de nuevo.');
      setStep('error');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>💧</Text>
          <Text style={styles.title}>Sistema de Riego</Text>
          <Text style={styles.subtitle}>
            {step === 'scan'        ? 'Buscando tu dispositivo...' :
             step === 'credentials' ? '¡Encontrado! Conectalo a tu WiFi' :
             step === 'connecting'  ? 'Conectando...' :
             step === 'success'     ? '¡Todo listo!' : 'Algo salió mal'}
          </Text>
        </View>

        {/* Indicador visual */}
        <View style={styles.indicatorContainer}>
          {step === 'scan' && (
            <Animated.View style={[styles.scanRing, { transform: [{ scale: pulseAnim }] }]}>
              <View style={styles.scanInner}>
                <Text style={styles.scanIcon}>📡</Text>
              </View>
            </Animated.View>
          )}
          {step === 'credentials' && (
            <View style={styles.foundBadge}>
              <Text style={styles.foundIcon}>✅</Text>
            </View>
          )}
          {step === 'connecting' && (
            <ActivityIndicator size="large" color={colors.primary} />
          )}
          {step === 'success' && (
            <View style={styles.successBadge}>
              <Text style={styles.successIcon}>🎉</Text>
            </View>
          )}
          {step === 'error' && (
            <View style={styles.errorBadge}>
              <Text style={styles.errorIcon}>⚠️</Text>
            </View>
          )}
        </View>

        {/* Estado */}
        <Text style={styles.statusMsg}>{statusMsg}</Text>

        {/* Formulario de credenciales */}
        {step === 'credentials' && (
          <View style={styles.form}>
            <Text style={styles.label}>Nombre de tu WiFi</Text>
            <TextInput
              style={styles.input}
              value={ssid}
              onChangeText={setSsid}
              placeholder="Ej: MiCasa_2.4G"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>Contraseña del WiFi</Text>
            <View style={styles.passRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={password}
                onChangeText={setPassword}
                placeholder="Contraseña"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={styles.eyeBtn}
                onPress={() => setShowPass(!showPass)}
              >
                <Text style={styles.eyeIcon}>{showPass ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.hint}>
              💡 Tu contraseña no se guarda en ningún servidor. Solo se envía al dispositivo.
            </Text>

            <TouchableOpacity
              style={styles.btnPrimary}
              onPress={sendCredentials}
              activeOpacity={0.85}
            >
              <Text style={styles.btnText}>Conectar dispositivo</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Error — reintentar */}
        {step === 'error' && (
          <TouchableOpacity
            style={styles.btnSecondary}
            onPress={() => setStep('scan')}
          >
            <Text style={styles.btnSecondaryText}>Intentar de nuevo</Text>
          </TouchableOpacity>
        )}

        {/* Instrucciones de ayuda */}
        {step === 'scan' && (
          <View style={styles.helpBox}>
            <Text style={styles.helpTitle}>📋 ¿Cómo funciona?</Text>
            <Text style={styles.helpText}>1. Enchufá el dispositivo de riego</Text>
            <Text style={styles.helpText}>2. La app lo detecta automáticamente</Text>
            <Text style={styles.helpText}>3. Ingresá tu contraseña WiFi</Text>
            <Text style={styles.helpText}>4. ¡Listo! Todo queda configurado</Text>
            <Text style={styles.helpNote}>
              Si no aparece en 30 segundos, apagá y volvé a encender el dispositivo.
            </Text>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scroll: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingTop: 60,
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  emoji: {
    fontSize: 52,
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSub,
    textAlign: 'center',
  },
  indicatorContainer: {
    marginVertical: spacing.xl,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryGlow,
  },
  scanInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${colors.primary}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanIcon: { fontSize: 36 },
  foundBadge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.activeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foundIcon: { fontSize: 46 },
  successBadge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.activeLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIcon: { fontSize: 46 },
  errorBadge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.dangerGlow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorIcon: { fontSize: 46 },
  statusMsg: {
    ...typography.body,
    color: colors.textSub,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  form: {
    width: '100%',
    marginTop: spacing.sm,
  },
  label: {
    ...typography.sm,
    color: colors.textSub,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    ...typography.body,
  },
  passRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  eyeBtn: {
    padding: spacing.sm,
  },
  eyeIcon: { fontSize: 20 },
  hint: {
    ...typography.xs,
    color: colors.textMuted,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  btnPrimary: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
    ...shadow.primary,
  },
  btnText: {
    ...typography.body,
    fontWeight: '700',
    color: '#000',
  },
  btnSecondary: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    marginTop: spacing.lg,
  },
  btnSecondaryText: {
    ...typography.body,
    color: colors.textSub,
  },
  helpBox: {
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    padding: spacing.lg,
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.xl,
  },
  helpTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  helpText: {
    ...typography.body,
    color: colors.textSub,
    marginBottom: spacing.xs,
  },
  helpNote: {
    ...typography.sm,
    color: colors.textMuted,
    marginTop: spacing.md,
    fontStyle: 'italic',
  },
});
