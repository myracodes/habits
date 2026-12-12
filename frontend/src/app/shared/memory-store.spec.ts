import { describeLocalStoreContract } from "./local-store.contract";
import { MemoryStore } from "./memory-store";

describeLocalStoreContract("MemoryStore", () => new MemoryStore());
