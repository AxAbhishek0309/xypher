import mongoose from 'mongoose';

let lastConnectionError = null;

export async function connectDatabase(mongodbUri) {
  if (!mongodbUri) {
    lastConnectionError = 'MONGODB_URI is not configured in environment variables.';
    return { connected: false, error: lastConnectionError };
  }

  if (mongoose.connection.readyState === 1) {
    lastConnectionError = null;
    return { connected: true, error: null };
  }

  try {
    await mongoose.connect(mongodbUri, {
      serverSelectionTimeoutMS: 6000,
    });
    lastConnectionError = null;
    return { connected: true, error: null };
  } catch (err) {
    lastConnectionError = err?.message || 'Failed to connect to MongoDB.';
    return { connected: false, error: lastConnectionError };
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDbStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    connected: isDbConnected(),
    state: states[mongoose.connection.readyState] || 'unknown',
    error: lastConnectionError,
  };
}
