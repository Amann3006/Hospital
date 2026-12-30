import mongoose from 'mongoose';

export type DatabaseStatus = 'disconnected' | 'connected' | 'connecting' | 'disconnecting';

const READY_STATE_MAP: Record<number, DatabaseStatus> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersAttached = false;

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[mediorbit-db] connection error: ${message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[mediorbit-db] disconnected from MongoDB');
  });
}

export async function connectDatabase(mongoUri: string): Promise<void> {
  attachConnectionListeners();

  if (mongoose.connection.readyState === 1) {
    return;
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus(): DatabaseStatus {
  return READY_STATE_MAP[mongoose.connection.readyState] ?? 'disconnected';
}
