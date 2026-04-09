import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { colors } from './src/theme';
import { useIrrigationStore } from './src/store/useIrrigationStore';
import { api, storage } from './src/services/api';
import ProvisioningScreen from './src/screens/ProvisioningScreen';
import DashboardScreen    from './src/screens/DashboardScreen';

type AppScreen = 'loading' | 'provisioning' | 'dashboard';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('loading');
  const { setDeviceIp, disconnect } = useIrrigationStore();

  // Al arrancar, intentar reconectar con dispositivo guardado
  useEffect(() => {
    (async () => {
      const ip = await storage.getDeviceIp();
      if (ip) {
        try {
          api.setBaseUrl(ip);
          await setDeviceIp(ip);
          setScreen('dashboard');
        } catch {
          // Dispositivo no disponible → ir a provisioning
          setScreen('provisioning');
        }
      } else {
        setScreen('provisioning');
      }
    })();
  }, []);

  if (screen === 'loading') {
    return (
      <View style={styles.loading}>
        {/* Splash — el fondo oscuro mientras carga */}
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SafeAreaView style={styles.root} edges={['top']}>
          {screen === 'provisioning' ? (
            <ProvisioningScreen
              onConnected={() => setScreen('dashboard')}
            />
          ) : (
            <DashboardScreen
              onDisconnect={() => {
                disconnect();
                setScreen('provisioning');
              }}
            />
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loading: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
