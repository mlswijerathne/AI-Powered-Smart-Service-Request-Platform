import { View, Text, StyleSheet } from 'react-native';

const PRIORITY_COLORS: Record<string, { bg: string; text: string }> = {
  CRITICAL: { bg: '#fee2e2', text: '#991b1b' },
  HIGH:     { bg: '#ffedd5', text: '#9a3412' },
  MEDIUM:   { bg: '#fef9c3', text: '#854d0e' },
  LOW:      { bg: '#dcfce7', text: '#166534' },
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  NEW:         { bg: '#dbeafe', text: '#1e40af' },
  ASSIGNED:    { bg: '#ede9fe', text: '#5b21b6' },
  IN_PROGRESS: { bg: '#fef9c3', text: '#854d0e' },
  COMPLETED:   { bg: '#dcfce7', text: '#166534' },
};

export function PriorityBadge({ priority }: { priority: string }) {
  const colors = PRIORITY_COLORS[priority] ?? { bg: '#f3f4f6', text: '#374151' };
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>{priority}</Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status] ?? { bg: '#f3f4f6', text: '#374151' };
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.text, { color: colors.text }]}>
        {status.replace('_', ' ')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
});
