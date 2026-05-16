declare module "node:http" {
  export interface AddressInfo {
    address: string;
    family: string;
    port: number;
  }

  export interface IncomingMessage extends AsyncIterable<Uint8Array | string> {
    method?: string;
    url?: string;
  }

  export interface ServerResponse {
    statusCode: number;
    setHeader(name: string, value: string): void;
    end(body?: string): void;
  }

  export interface Server {
    listen(
      port: number,
      host: string,
      callback?: () => void
    ): void;
    close(callback?: (error?: Error | null) => void): void;
    address(): AddressInfo | string | null;
  }

  export function createServer(
    handler: (request: IncomingMessage, response: ServerResponse) => void | Promise<void>
  ): Server;
}

declare module "node:fs/promises" {
  export interface Dirent {
    name: string;
    isFile(): boolean;
  }

  export function mkdir(
    path: string,
    options?: { recursive?: boolean }
  ): Promise<void>;
  export function readFile(path: string): Promise<Buffer>;
  export function readFile(path: string, encoding: string): Promise<string>;
  export function readdir(
    path: string,
    options?: { withFileTypes?: boolean }
  ): Promise<Array<string> | Dirent[]>;
  export function writeFile(
    path: string,
    data: string | Uint8Array,
    encoding?: string
  ): Promise<void>;
  export function mkdtemp(prefix: string): Promise<string>;
  export function rm(
    path: string,
    options?: { recursive?: boolean; force?: boolean }
  ): Promise<void>;
}

declare module "node:path" {
  export function resolve(...paths: string[]): string;
  export function join(...paths: string[]): string;
  export function dirname(path: string): string;
}

declare module "node:os" {
  export function tmpdir(): string;
}

declare module "node:url" {
  export function fileURLToPath(url: string | URL): string;
}

declare class Buffer extends Uint8Array {
  toString(encoding?: string): string;
  writeUInt16LE(value: number, offset: number): number;
  writeUInt32LE(value: number, offset: number): number;
  static from(data: string, encoding?: string): Buffer;
  static from(data: Uint8Array): Buffer;
  static alloc(size: number): Buffer;
  static concat(chunks: readonly Uint8Array[]): Buffer;
}

declare const process: {
  argv: string[];
  env: Record<string, string | undefined>;
};

declare const console: {
  log(message?: unknown, ...optionalParams: unknown[]): void;
};
