// hooks/useMCP.ts — Hook MCP Client BELENTANI
// Personalizar: servidores MCP del proyecto

import { useEffect, useRef, useCallback, useState } from 'react';
import { useStore } from '../store';

interface MCPServerConfig {
  name: string;
  transport: 'stdio' | 'streamable-http';
  command?: string;
  args?: string[];
  url?: string;
  env?: Record<string, string>;
  autoConnect?: boolean;
}

interface MCPTool {
  name: string;
  description: string;
  inputSchema: object;
  server: string;
}

interface MCPResource {
  uri: string;
  name: string;
  mimeType: string;
  description?: string;
}

interface MCPCallResult {
  content: Array<{
    type: 'text' | 'image' | 'resource';
    text?: string;
    data?: string;
    mimeType?: string;
    uri?: string;
  }>;
  isError?: boolean;
}

// Servidores MCP estándar del ecosistema
const STANDARD_MCP_SERVERS: MCPServerConfig[] = [
  {
    name: 'filesystem',
    transport: 'stdio',
    command: 'uvx',
    args: ['mcp-server-filesystem', '--root', '/allowed/path'],
    autoConnect: true,
  },
  {
    name: 'database',
    transport: 'stdio',
    command: 'uv',
    args: ['run', 'python', '-m', 'mcp_server_database'],
    autoConnect: true,
  },
  {
    name: 'audio',
    transport: 'stdio',
    command: 'uv',
    args: ['run', 'python', '-m', 'mcp_server_audio'],
    autoConnect: false,
  },
  {
    name: 'graphics',
    transport: 'stdio',
    command: 'uv',
    args: ['run', 'python', '-m', 'mcp_server_graphics'],
    autoConnect: false,
  },
  {
    name: 'webgl',
    transport: 'stdio',
    command: 'uv',
    args: ['run', 'python', '-m', 'mcp_server_webgl'],
    autoConnect: false,
  },
  {
    name: 'memory',
    transport: 'stdio',
    command: 'uvx',
    args: ['mcp-server-memory'],
    autoConnect: true,
  },
  {
    name: 'knowledge',
    transport: 'stdio',
    command: 'uv',
    args: ['run', 'python', '-m', 'mcp_server_knowledge'],
    autoConnect: false,
  },
  {
    name: 'analytics',
    transport: 'stdio',
    command: 'uv',
    args: ['run', 'python', '-m', 'mcp_server_analytics'],
    autoConnect: false,
  },
];

export function useMCP() {
  const {
    connections,
    tools,
    resources,
    connect,
    disconnect,
    callTool,
    getResource,
  } = useStore();

  const clientsRef = useRef<Map<string, MCPClient>>(new Map());
  const [availableTools, setAvailableTools] = useState<MCPTool[]>([]);
  const [availableResources, setAvailableResources] = useState<MCPResource[]>([]);
  const [isConnecting, setIsConnecting] = useState<Set<string>>(new Set());

  // ── MCP Client Implementation ──────────────────────────────────────

  class MCPClient {
    private transport: 'stdio' | 'streamable-http';
    private process: any = null; // ChildProcess para stdio
    private eventSource: EventSource | null = null;
    private requestId = 0;
    private pendingRequests = new Map<number, { resolve: Function; reject: Function }>();
    private baseUrl: string;
    private connected = false;

    constructor(private config: MCPServerConfig) {
      this.transport = config.transport;
      this.baseUrl = config.url || '';
    }

    async connect(): Promise<void> {
      if (this.transport === 'stdio') {
        await this.connectStdio();
      } else {
        await this.connectHttp();
      }
      this.connected = true;
      await this.discover();
    }

    private async connectStdio(): Promise<void> {
      // En navegador, stdio no está disponible directamente
      // Usar WebSocket proxy o conectar via backend
      // Para desarrollo local, usar endpoint HTTP que haga bridge
      this.baseUrl = '/api/mcp/stdio-bridge';
      // Implementar bridge en backend Python
    }

    private async connectHttp(): Promise<void> {
      // Streamable HTTP: POST + SSE
      this.eventSource = new EventSource(`${this.baseUrl}/sse`);
      this.eventSource.onmessage = (e) => this.handleMessage(JSON.parse(e.data));
      this.eventSource.onerror = () => this.handleError();
    }

    async callTool(name: string, args: unknown): Promise<MCPCallResult> {
      const id = ++this.requestId;
      const request = {
        jsonrpc: '2.0',
        id,
        method: 'tools/call',
        params: { name, arguments: args },
      };

      return new Promise((resolve, reject) => {
        this.pendingRequests.set(id, { resolve, reject });
        this.send(request);
        // Timeout 30s
        setTimeout(() => {
          if (this.pendingRequests.has(id)) {
            this.pendingRequests.delete(id);
            reject(new Error('MCP request timeout'));
          }
        }, 30000);
      });
    }

    async getResource(uri: string): Promise<unknown> {
      const id = ++this.requestId;
      const request = {
        jsonrpc: '2.0',
        id,
        method: 'resources/read',
        params: { uri },
      };

      return new Promise((resolve, reject) => {
        this.pendingRequests.set(id, { resolve, reject });
        this.send(request);
        setTimeout(() => {
          if (this.pendingRequests.has(id)) {
            this.pendingRequests.delete(id);
            reject(new Error('MCP resource timeout'));
          }
        }, 10000);
      });
    }

    private send(message: object): void {
      if (this.transport === 'streamable-http') {
        fetch(`${this.baseUrl}/mcp`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Mcp-Method': 'tools/call',
            'Mcp-Name': this.config.name,
          },
          body: JSON.stringify(message),
        }).catch(console.error);
      } else {
        // stdio bridge
        fetch(`${this.baseUrl}/send`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(message),
        }).catch(console.error);
      }
    }

    private handleMessage(message: any): void {
      if (message.id && this.pendingRequests.has(message.id)) {
        const { resolve, reject } = this.pendingRequests.get(message.id)!;
        this.pendingRequests.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      }
      // Notificaciones (subscriptions)
      if (message.method === 'notifications/resources/updated') {
        this.discover();
      }
    }

    private handleError(): void {
      this.connected = false;
      this.pendingRequests.forEach(({ reject }) => reject(new Error('Connection lost')));
      this.pendingRequests.clear();
    }

    private async discover(): Promise<void> {
      try {
        // tools/list
        const toolsResult = await this.sendRequest('tools/list', {});
        if (toolsResult.tools) {
          toolsResult.tools.forEach((tool: any) => {
            tools.set(`${this.config.name}.${tool.name}`, {
              name: tool.name,
              description: tool.description,
              inputSchema: tool.inputSchema,
              server: this.config.name,
            });
          });
        }

        // resources/list
        const resourcesResult = await this.sendRequest('resources/list', {});
        if (resourcesResult.resources) {
          resourcesResult.resources.forEach((res: any) => {
            resources.set(res.uri, {
              uri: res.uri,
              name: res.name,
              mimeType: res.mimeType,
              description: res.description,
            });
          });
        }

        setAvailableTools(Array.from(tools.values()));
        setAvailableResources(Array.from(resources.values()));
      } catch (error) {
        console.error(`MCP discover failed for ${this.config.name}:`, error);
      }
    }

    private sendRequest(method: string, params: object): Promise<any> {
      const id = ++this.requestId;
      const request = { jsonrpc: '2.0', id, method, params };
      return new Promise((resolve, reject) => {
        this.pendingRequests.set(id, { resolve, reject });
        this.send(request);
        setTimeout(() => {
          if (this.pendingRequests.has(id)) {
            this.pendingRequests.delete(id);
            reject(new Error('MCP request timeout'));
          }
        }, 10000);
      });
    }

    async disconnect(): Promise<void> {
      this.connected = false;
      if (this.eventSource) {
        this.eventSource.close();
        this.eventSource = null;
      }
      if (this.process) {
        this.process.kill();
        this.process = null;
      }
      this.pendingRequests.forEach(({ reject }) => reject(new Error('Disconnected')));
      this.pendingRequests.clear();
    }

    isConnected(): boolean {
      return this.connected;
    }
  }

  // ── Conectar/Desconectar servidores ────────────────────────────────

  const connectServer = useCallback(async (config: MCPServerConfig) => {
    setIsConnecting(prev => new Set(prev).add(config.name));
    try {
      const client = new MCPClient(config);
      await client.connect();
      clientsRef.current.set(config.name, client);
    } catch (error) {
      console.error(`Failed to connect to MCP server ${config.name}:`, error);
    } finally {
      setIsConnecting(prev => {
        const next = new Set(prev);
        next.delete(config.name);
        return next;
      });
    }
  }, []);

  const disconnectServer = useCallback(async (name: string) => {
    const client = clientsRef.current.get(name);
    if (client) {
      await client.disconnect();
      clientsRef.current.delete(name);
    }
  }, []);

  // Auto-conectar servidores estándar
  useEffect(() => {
    STANDARD_MCP_SERVERS
      .filter(s => s.autoConnect)
      .forEach(config => connectServer(config));

    return () => {
      clientsRef.current.forEach((client, name) => client.disconnect());
      clientsRef.current.clear();
    };
  }, [connectServer]);

  // ── Wrappers tipados para herramientas comunes ────────────────────

  const queryDatabase = useCallback(async (sql: string, params?: unknown[]) => {
    return callTool('database', 'query', { sql, params });
  }, [callTool]);

  const searchAudio = useCallback(async (query: string, limit = 20) => {
    return callTool('audio', 'search', { query, limit });
  }, [callTool]);

  const analyzeAudio = useCallback(async (assetId: string, analyses: string[]) => {
    return callTool('audio', 'analyze', { asset_id: assetId, analysis: analyses });
  }, [callTool]);

  const exportWebGL = useCallback(async (sceneId: string, format: 'glb' | 'gltf' = 'glb') => {
    return callTool('webgl', 'export', { scene_id: sceneId, format });
  }, [callTool]);

  const getArrowStream = useCallback(async (streamId: string) => {
    return getResource(`arrow://streams/${streamId}`);
  }, [getResource]);

  const readFile = useCallback(async (path: string) => {
    return callTool('filesystem', 'read', { path });
  }, [callTool]);

  const writeFile = useCallback(async (path: string, content: string) => {
    return callTool('filesystem', 'write', { path, content });
  }, [callTool]);

  const listDirectory = useCallback(async (path: string) => {
    return callTool('filesystem', 'list', { path });
  }, [callTool]);

  // ── State derived ──────────────────────────────────────────────────

  const connectedServers = Array.from(clientsRef.current.keys());
  const toolsByServer = new Map<string, MCPTool[]>();
  availableTools.forEach(tool => {
    const serverTools = toolsByServer.get(tool.server) || [];
    serverTools.push(tool);
    toolsByServer.set(tool.server, serverTools);
  });

  return {
    // Connection state
    connectedServers,
    isConnecting,
    toolsByServer,
    availableTools,
    availableResources,

    // Connection management
    connectServer,
    disconnectServer,

    // Generic calls
    callTool,
    getResource,

    // Typed helpers
    queryDatabase,
    searchAudio,
    analyzeAudio,
    exportWebGL,
    getArrowStream,
    readFile,
    writeFile,
    listDirectory,

    // Raw client access
    getClient: (name: string) => clientsRef.current.get(name),
  };
}