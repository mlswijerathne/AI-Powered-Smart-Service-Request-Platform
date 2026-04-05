import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  TextInput,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { requestsApi, type ServiceRequest } from '../src/api/client';
import { PriorityBadge, StatusBadge } from '../src/components/Badge';

const STATUSES = ['', 'NEW', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED'];
const PRIORITIES = ['', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export default function RequestsScreen() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['requests', status, priority],
    queryFn: () =>
      requestsApi.list({
        status: status || undefined,
        priority: priority || undefined,
      }),
    refetchInterval: 15000,
  });

  const statusMut = useMutation({
    mutationFn: ({ id, s }: { id: string; s: string }) =>
      requestsApi.updateStatus(id, s),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['requests'] }),
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      {/* Filters */}
      <View style={styles.filterRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {STATUSES.map((s) => (
            <Pressable
              key={s}
              onPress={() => setStatus(s)}
              style={[styles.chip, status === s && styles.chipActive]}
            >
              <Text style={[styles.chipText, status === s && styles.chipTextActive]}>
                {s || 'All Status'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={[styles.filterRow, { paddingTop: 0 }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {PRIORITIES.map((p) => (
            <Pressable
              key={p}
              onPress={() => setPriority(p)}
              style={[styles.chip, priority === p && styles.chipActive]}
            >
              <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>
                {p || 'All Priority'}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#2563eb" />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 10 }}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
          }
        >
          {data.length === 0 && (
            <Text style={styles.empty}>No requests found.</Text>
          )}
          {data.map((req: ServiceRequest) => (
            <View
              key={req.id}
              style={[styles.card, req.sla_breached && styles.cardBreached]}
            >
              <Pressable
                onPress={() =>
                  setExpanded(expanded === req.id ? null : req.id)
                }
                style={styles.cardHeader}
              >
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {req.sla_breached ? '⚠️ ' : ''}{req.title}
                  </Text>
                  <Text style={styles.cardMeta}>
                    {req.category ?? 'Uncategorized'} ·{' '}
                    {new Date(req.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <View style={{ gap: 4, alignItems: 'flex-end' }}>
                  <PriorityBadge priority={req.priority} />
                  <StatusBadge status={req.status} />
                </View>
              </Pressable>

              {expanded === req.id && (
                <View style={styles.cardBody}>
                  <Text style={styles.desc}>{req.description}</Text>

                  {req.ai_summary ? (
                    <View style={styles.aiBox}>
                      <Text style={styles.aiTitle}>AI Summary</Text>
                      <Text style={styles.aiText}>{req.ai_summary}</Text>
                    </View>
                  ) : null}

                  {req.ai_resolution_steps ? (
                    <View style={[styles.aiBox, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}>
                      <Text style={[styles.aiTitle, { color: '#1d4ed8' }]}>Resolution Steps</Text>
                      <Text style={styles.aiText}>{req.ai_resolution_steps}</Text>
                    </View>
                  ) : null}

                  {req.assigned_to ? (
                    <Text style={styles.meta}>Assigned: {req.assigned_to}</Text>
                  ) : null}

                  <Text style={styles.sectionLabel}>Update Status</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {['NEW', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED'].map((s) => (
                        <Pressable
                          key={s}
                          disabled={req.status === s || statusMut.isPending}
                          onPress={() => statusMut.mutate({ id: req.id, s })}
                          style={[
                            styles.statusBtn,
                            req.status === s && styles.statusBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBtnText,
                              req.status === s && { color: '#1d4ed8' },
                            ]}
                          >
                            {s.replace('_', ' ')}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </ScrollView>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: '#f3f4f6',
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { fontSize: 12, color: '#4b5563', fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  empty: { textAlign: 'center', color: '#9ca3af', marginTop: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  cardBreached: { borderColor: '#fca5a5' },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  cardTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  cardMeta: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  cardBody: {
    padding: 14,
    paddingTop: 0,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: '#f9fafb',
  },
  desc: { fontSize: 13, color: '#4b5563', lineHeight: 18 },
  aiBox: {
    backgroundColor: '#faf5ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
    borderRadius: 8,
    padding: 10,
  },
  aiTitle: { fontSize: 12, fontWeight: '700', color: '#7e22ce', marginBottom: 4 },
  aiText: { fontSize: 12, color: '#374151', lineHeight: 16 },
  meta: { fontSize: 12, color: '#6b7280' },
  sectionLabel: { fontSize: 12, fontWeight: '600', color: '#374151' },
  statusBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  statusBtnActive: { borderColor: '#2563eb', backgroundColor: '#eff6ff' },
  statusBtnText: { fontSize: 11, color: '#6b7280', fontWeight: '500' },
});
