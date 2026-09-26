import { supabase, isSupabaseConfigured } from './supabase';
import { useStore } from '../store/useStore';
import { REALTIME_TABLES } from './api';

let channel: any = null;
let timer: ReturnType<typeof setInterval> | null = null;
let debounce: ReturnType<typeof setTimeout> | null = null;
let busy = false;

const doSync = async () => {
  const { isAuthenticated, isBootSyncing } = useStore.getState();
  if (!isAuthenticated || isBootSyncing || busy) return;
  busy = true;
  try {
    await useStore.getState().syncNow();
  } catch {
    // Keep the last good dataset when a live sync fails (e.g. offline).
  } finally {
    busy = false;
  }
};

const queuedRefresh = () => {
  if (debounce) clearTimeout(debounce);
  debounce = setTimeout(() => {
    debounce = null;
    void doSync();
  }, 1500);
};

export const startAutoSync = () => {
  if (timer) return;
  timer = setInterval(() => { void doSync(); }, 30000);

  if (isSupabaseConfigured && !channel) {
    channel = supabase.channel('auto-sync');
    for (const table of REALTIME_TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, queuedRefresh);
    }
    channel.subscribe();
  }
};

export const stopAutoSync = () => {
  if (timer) { clearInterval(timer); timer = null; }
  if (debounce) { clearTimeout(debounce); debounce = null; }
  if (isSupabaseConfigured && channel) {
    supabase.removeChannel(channel);
    channel = null;
  }
};