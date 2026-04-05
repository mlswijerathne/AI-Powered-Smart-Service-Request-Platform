import { createContext, useContext, useState, ReactNode } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useWebSocket, type WsMessage } from '../hooks/useWebSocket';

interface Alert {
  id: number;
  type: string;
  message: string;
}

let _id = 0;
const AlertCtx = createContext<null>(null);

export function AlertProvider({ children }: { children: ReactNode }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useWebSocket((msg: WsMessage) => {
    if (msg.type === 'CRITICAL_CREATED' || msg.type === 'SLA_BREACHED') {
      setAlerts((prev) =>
        [{ id: ++_id, type: msg.type, message: msg.message ?? '' }, ...prev].slice(0, 3)
      );
    }
  });

  const dismiss = (id: number) =>
    setAlerts((prev) => prev.filter((a) => a.id !== id));

  return (
    <AlertCtx.Provider value={null}>
      {children}
      {alerts.map((a) => (
        <View key={a.id} style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>{a.type.replace('_', ' ')}</Text>
            <Text style={styles.bannerMsg} numberOfLines={2}>{a.message}</Text>
          </View>
          <Pressable onPress={() => dismiss(a.id)} style={styles.dismiss}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>✕</Text>
          </Pressable>
        </View>
      ))}
    </AlertCtx.Provider>
  );
}

export const useAlertCtx = () => useContext(AlertCtx);

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    backgroundColor: '#dc2626',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 999,
  },
  bannerTitle: { color: '#fff', fontWeight: '700', fontSize: 13 },
  bannerMsg: { color: '#fecaca', fontSize: 12, marginTop: 2 },
  dismiss: { paddingLeft: 12 },
});
