import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { aiApi, requestsApi, type AnalyzeResponse } from '../src/api/client';

const CATEGORIES = ['AUTO', 'IT', 'Maintenance', 'Security', 'Facilities', 'Other'];
const PRIORITIES = ['AUTO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export default function NewRequestScreen() {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('AUTO');
  const [priority, setPriority] = useState('AUTO');
  const [location, setLocation] = useState('');
  const [preview, setPreview] = useState<AnalyzeResponse | null>(null);

  const analyzeMut = useMutation({
    mutationFn: () => aiApi.analyze(description),
    onSuccess: setPreview,
  });

  const createMut = useMutation({
    mutationFn: () =>
      requestsApi.create({
        title,
        description,
        category,
        priority,
        location: location || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['requests'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      setTitle('');
      setDescription('');
      setCategory('AUTO');
      setPriority('AUTO');
      setLocation('');
      setPreview(null);
      Alert.alert('Success', 'Request submitted! AI is analyzing it in background.');
    },
    onError: () => Alert.alert('Error', 'Failed to submit request. Try again.'),
  });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#f9fafb' }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Title *</Text>
      <TextInput
        style={styles.input}
        placeholder="Brief title of the issue"
        value={title}
        onChangeText={setTitle}
        placeholderTextColor="#9ca3af"
      />

      <Text style={styles.label}>Description *</Text>
      <TextInput
        style={[styles.input, styles.textarea]}
        placeholder="Describe the issue in detail..."
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        placeholderTextColor="#9ca3af"
      />

      <Text style={styles.label}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[styles.chip, category === c && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>
                {c}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <Text style={styles.label}>Priority</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {PRIORITIES.map((p) => (
            <Pressable
              key={p}
              onPress={() => setPriority(p)}
              style={[styles.chip, priority === p && styles.chipActive]}
            >
              <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>
                {p}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <Text style={styles.label}>Location (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Lab 3, Room 201"
        value={location}
        onChangeText={setLocation}
        placeholderTextColor="#9ca3af"
      />

      {/* AI Preview */}
      {description.length > 10 && (
        <Pressable
          onPress={() => analyzeMut.mutate()}
          disabled={analyzeMut.isPending}
          style={styles.aiBtn}
        >
          {analyzeMut.isPending ? (
            <ActivityIndicator size="small" color="#7c3aed" />
          ) : (
            <Text style={styles.aiBtnText}>✨ Preview AI Analysis</Text>
          )}
        </Pressable>
      )}

      {preview && (
        <View style={styles.previewBox}>
          <Text style={styles.previewTitle}>AI Analysis</Text>
          <Text style={styles.previewRow}>
            <Text style={{ fontWeight: '600' }}>Priority: </Text>
            {preview.priority}
          </Text>
          <Text style={styles.previewRow}>
            <Text style={{ fontWeight: '600' }}>Category: </Text>
            {preview.category}
          </Text>
          <Text style={styles.previewRow}>
            <Text style={{ fontWeight: '600' }}>Summary: </Text>
            {preview.summary}
          </Text>
          <Text style={[styles.previewRow, { color: '#9ca3af', fontSize: 11 }]}>
            Confidence: {(preview.confidence * 100).toFixed(0)}%
          </Text>
        </View>
      )}

      <Pressable
        onPress={() => createMut.mutate()}
        disabled={!title || !description || createMut.isPending}
        style={[
          styles.submitBtn,
          (!title || !description) && { opacity: 0.5 },
        ]}
      >
        {createMut.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>Submit Request</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: '#374151' },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
  },
  textarea: { minHeight: 90, textAlignVertical: 'top' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: '#f3f4f6',
  },
  chipActive: { backgroundColor: '#2563eb' },
  chipText: { fontSize: 13, color: '#4b5563', fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  aiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#7c3aed',
  },
  aiBtnText: { color: '#7c3aed', fontWeight: '600', fontSize: 14 },
  previewBox: {
    backgroundColor: '#faf5ff',
    borderWidth: 1,
    borderColor: '#e9d5ff',
    borderRadius: 10,
    padding: 14,
    gap: 4,
  },
  previewTitle: {
    fontWeight: '700',
    color: '#7e22ce',
    fontSize: 13,
    marginBottom: 4,
  },
  previewRow: { fontSize: 13, color: '#374151' },
  submitBtn: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 24,
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
