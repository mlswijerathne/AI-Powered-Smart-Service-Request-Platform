import { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { aiApi, requestsApi, type ChatResponse } from '../src/api/client';

interface Message {
  id: number;
  role: 'user' | 'ai';
  text: string;
  structured?: ChatResponse;
}

let _id = 0;

export default function ChatScreen() {
  const qc = useQueryClient();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'ai',
      text: "Hi! Describe your issue in plain language and I'll convert it into a service request.",
    },
  ]);
  const scrollRef = useRef<ScrollView>(null);

  const chatMut = useMutation({
    mutationFn: (text: string) => aiApi.chat(text),
    onSuccess: (data) => {
      const aiNote = data.ai_processed
        ? "I've structured your request:"
        : "⚠️ AI unavailable — created from your message. Review before submitting:";
      setMessages((prev) => [
        ...prev,
        {
          id: ++_id,
          role: 'ai',
          text: `${aiNote}\n\n📌 ${data.title}\n🏷 ${data.category} · ${data.priority}${data.location ? `\n📍 ${data.location}` : ''}\n\n${data.description}`,
          structured: data,
        },
      ]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    },
    onError: () =>
      setMessages((prev) => [
        ...prev,
        { id: ++_id, role: 'ai', text: '❌ Could not reach the server. Check your connection and try again.' },
      ]),
  });

  const submitMut = useMutation({
    mutationFn: (data: ChatResponse) =>
      requestsApi.create({
        title: data.title,
        description: data.description,
        category: data.category,
        priority: data.priority,
        location: data.location ?? undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['requests'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      Alert.alert('Submitted!', 'Your request has been created successfully.');
    },
  });

  const send = () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { id: ++_id, role: 'user', text }]);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    chatMut.mutate(text);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#f9fafb' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((m) => (
          <View key={m.id} style={m.role === 'user' ? styles.userBubble : styles.aiBubble}>
            <Text style={m.role === 'user' ? styles.userText : styles.aiText}>
              {m.text}
            </Text>
            {m.structured && (
              <Pressable
                onPress={() => submitMut.mutate(m.structured!)}
                disabled={submitMut.isPending}
                style={styles.submitBtn}
              >
                {submitMut.isPending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitText}>Submit this Request →</Text>
                )}
              </Pressable>
            )}
          </View>
        ))}

        {chatMut.isPending && (
          <View style={styles.aiBubble}>
            <ActivityIndicator color="#7c3aed" size="small" />
          </View>
        )}
      </ScrollView>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Describe your issue..."
          value={input}
          onChangeText={setInput}
          onSubmitEditing={send}
          returnKeyType="send"
          placeholderTextColor="#9ca3af"
          multiline
        />
        <Pressable onPress={send} disabled={!input.trim()} style={styles.sendBtn}>
          <Text style={styles.sendText}>→</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#2563eb',
    borderRadius: 16,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '80%',
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#fff',
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '85%',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 10,
  },
  userText: { color: '#fff', fontSize: 14, lineHeight: 20 },
  aiText: { color: '#111827', fontSize: 14, lineHeight: 20 },
  submitBtn: {
    backgroundColor: '#7c3aed',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  inputRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  input: {
    flex: 1,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 14,
    color: '#111827',
    maxHeight: 80,
  },
  sendBtn: {
    backgroundColor: '#2563eb',
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendText: { color: '#fff', fontSize: 20, fontWeight: '700' },
});
