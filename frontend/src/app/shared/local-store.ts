/**
 * Data kept on the phone between visits, by key: e.g. the last known habits, the changes not sent yet.
 *
 * A port, like the backend's repositories: the app uses IndexedDbStore (wired in app.config.ts),
 * the tests use MemoryStore. Both pass the same contract tests (local-store.contract.ts).
 */
export abstract class LocalStore {
    /** The value saved under this key, or undefined. */
    abstract get<T>(key: string): Promise<T | undefined>;

    /** Saves a copy of the value, replacing any value saved under this key. */
    abstract set(key: string, value: unknown): Promise<void>;

    /** Forgets every value, e.g. when the user signs out: the next user must find nothing. */
    abstract clear(): Promise<void>;
}

const DATABASE_NAME = "habits";
const DATABASE_VERSION = 1;
const STORE_NAME = "keyValue";

/**
 * LocalStore on IndexedDB, the browser's database. Unlike localStorage, it never blocks the screen
 * (it is asynchronous), and a service worker can read it too.
 *
 * The phone's storage is a bonus: if it fails (e.g. it is full or disabled), the app keeps working
 * with the server, so errors are logged instead of thrown.
 */
export class IndexedDbStore extends LocalStore {
    private readonly database = openDatabase();

    async get<T>(key: string): Promise<T | undefined> {
        try {
            const database = await this.database;
            const store = database.transaction(STORE_NAME).objectStore(STORE_NAME);
            return (await result(store.get(key))) as T | undefined;
        } catch (error) {
            console.warn(`Could not read "${key}" on the phone`, error);
            return undefined;
        }
    }

    async set(key: string, value: unknown): Promise<void> {
        try {
            const database = await this.database;
            const transaction = database.transaction(STORE_NAME, "readwrite");
            transaction.objectStore(STORE_NAME).put(value, key);
            await completion(transaction);
        } catch (error) {
            console.warn(`Could not save "${key}" on the phone`, error);
        }
    }

    async clear(): Promise<void> {
        try {
            const database = await this.database;
            const transaction = database.transaction(STORE_NAME, "readwrite");
            transaction.objectStore(STORE_NAME).clear();
            await completion(transaction);
        } catch (error) {
            console.warn("Could not clear the data saved on the phone", error);
        }
    }
}

// IndexedDB predates promises: it reports through events. These helpers turn them into promises.

function openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const opening = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
        // Runs when the database is created, or when DATABASE_VERSION goes up: a migration.
        opening.onupgradeneeded = () => opening.result.createObjectStore(STORE_NAME);
        opening.onsuccess = () => resolve(opening.result);
        opening.onerror = () => reject(opening.error);
    });
}

function result<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function completion(transaction: IDBTransaction): Promise<void> {
    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
}
