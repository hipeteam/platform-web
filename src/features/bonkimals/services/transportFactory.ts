import type { BMGameTransport, TransportConfig, TransportFactory } from '../types/transport';
import { createRustBackendTransport } from './rustBackendTransport';
import { createFastAPITransport } from './fastapiTransport';

export function createTransportFactory(): TransportFactory {
  return (config: TransportConfig): BMGameTransport => {
    if (config.useRustBackend) {
      return createRustBackendTransport(config);
    }
    return createFastAPITransport(config);
  };
}

export function getDefaultTransportConfig(): TransportConfig {
  const apiUrl = import.meta.env.VITE_API_URL || '/api';
  const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsHost = import.meta.env.VITE_WS_HOST || window.location.host;
  
  return {
    backendUrl: apiUrl,
    wsUrl: `${wsProtocol}//${wsHost}`,
    useRustBackend: import.meta.env.VITE_USE_RUST_BACKEND === 'true',
  };
}