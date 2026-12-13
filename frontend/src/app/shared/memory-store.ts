import { LocalStore } from "./local-store";

/**
 * LocalStore in memory, for the tests: fast, and empty at each test.
 * Like IndexedDB, it keeps copies: changing a value after saving it does not change what is saved.
 */
export class MemoryStore extends LocalStore {
    private readonly values = new Map<string, unknown>();

    async get<T>(key: string): Promise<T | undefined> {
        return structuredClone(this.values.get(key)) as T | undefined;
    }

    async set(key: string, value: unknown): Promise<void> {
        this.values.set(key, structuredClone(value));
    }

    async clear(): Promise<void> {
        this.values.clear();
    }
}
