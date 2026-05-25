import fs from 'fs';
import path from 'path';

// Define persistent database storage directly in the root workspace directory
const DB_FILE = path.join(process.cwd(), 'ladies_corner_db.json');

// Memory store structure
interface DbStore {
  [collection: string]: {
    [docId: string]: {
      id: string;
      data: any;
      subcollections?: { [subcol: string]: { [subdocId: string]: any } };
    };
  };
}

// Custom FieldValue
export class LocalFieldValue {
  constructor(public type: string, public value: any) {}
  static increment(n: number) {
    return new LocalFieldValue('increment', n);
  }
}

// Generate empty initial structures so the database remains pristine without mock overwrites
function getInitialData(): DbStore {
  const store: DbStore = {
    categories: {},
    products: {},
    orders: {},
    notifications: {},
    coupons: {},
    pincodes: {}
  };

  return store;
}

// In-Memory Database Manager
class LocalDbManager {
  private data: DbStore;

  constructor() {
    this.data = getInitialData();
    this.loadFromDisk();
  }

  private loadFromDisk() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
      }
    } catch (e) {
      console.error('Failed to parse local DB from disk, starting fresh', e);
    }
  }

  public saveToDisk() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to write local DB to disk', e);
    }
  }

  public getRawCollection(name: string) {
    if (!this.data[name]) {
      this.data[name] = {};
    }
    return this.data[name];
  }

  public getRawSubcollection(parentCol: string, parentId: string, subName: string) {
    const parentColData = this.getRawCollection(parentCol);
    if (!parentColData[parentId]) {
      parentColData[parentId] = { id: parentId, data: {} };
    }
    if (!parentColData[parentId].subcollections) {
      parentColData[parentId].subcollections = {};
    }
    if (!parentColData[parentId].subcollections![subName]) {
      parentColData[parentId].subcollections![subName] = {};
    }
    return parentColData[parentId].subcollections![subName];
  }

  public resolveValueIncrement(existingValue: any, increment: LocalFieldValue) {
    const base = typeof existingValue === 'number' ? existingValue : 0;
    return base + increment.value;
  }
}

export const dbManager = new LocalDbManager();

// Document Snapshot Implementation
class LocalDocumentSnapshot {
  public ref: any;
  constructor(public id: string, public _data: any, public exists: boolean, ref?: any) {
    this.ref = ref || new LocalDocumentReference('', id);
  }
  data() {
    return this._data ? { ...this._data } : undefined;
  }
}

// Query Snapshot Implementation
class LocalQuerySnapshot {
  constructor(public docs: LocalDocumentSnapshot[]) {}
  get size() {
    return this.docs.length;
  }
  get empty() {
    return this.docs.length === 0;
  }
  forEach(callback: (doc: LocalDocumentSnapshot) => void) {
    this.docs.forEach(callback);
  }
}

// Document Reference Mock Implementation
class LocalDocumentReference {
  constructor(
    private parentCol: string,
    private docId: string,
    private isSubcollection: boolean = false,
    private parentId: string = ''
  ) {}

  get id() {
    return this.docId;
  }

  get ref() {
    return this;
  }

  collection(subName: string) {
    return new LocalCollectionReference(this.parentCol, subName, this.docId);
  }

  async get(): Promise<LocalDocumentSnapshot> {
    let rawDoc: any;
    if (this.isSubcollection) {
      const sub = dbManager.getRawSubcollection(this.parentCol, this.parentId, 'variants');
      rawDoc = sub[this.docId];
    } else {
      const col = dbManager.getRawCollection(this.parentCol);
      rawDoc = col[this.docId];
    }

    if (!rawDoc) {
      return new LocalDocumentSnapshot(this.docId, null, false, this);
    }
    return new LocalDocumentSnapshot(this.docId, rawDoc.data, true, this);
  }

  async set(data: any, options?: { merge?: boolean }): Promise<void> {
    let col: any;
    if (this.isSubcollection) {
      col = dbManager.getRawSubcollection(this.parentCol, this.parentId, 'variants');
    } else {
      col = dbManager.getRawCollection(this.parentCol);
    }

    const previous = col[this.docId] ? col[this.docId].data : {};
    let finalData = { ...previous };

    if (options?.merge) {
      Object.assign(finalData, data);
    } else {
      finalData = { id: this.docId, ...data };
    }

    // Process increment values
    for (const key of Object.keys(finalData)) {
      const val = finalData[key];
      if (val instanceof LocalFieldValue && val.type === 'increment') {
        finalData[key] = dbManager.resolveValueIncrement(previous[key], val);
      } else if (val && typeof val === 'object' && val.constructor && (val.constructor.name === 'FieldValue' || val.constructor.name === 'NumericIncrementTransform' || val._methodName === 'FieldValue.increment')) {
        const incValue = typeof val.operand === 'number' ? val.operand : (val.value !== undefined ? val.value : 1);
        finalData[key] = (typeof previous[key] === 'number' ? previous[key] : 0) + incValue;
      }
    }

    if (this.isSubcollection) {
      col[this.docId] = { id: this.docId, data: finalData };
    } else {
      col[this.docId] = { id: this.docId, data: finalData, subcollections: col[this.docId]?.subcollections };
    }

    dbManager.saveToDisk();
  }

  async update(data: any): Promise<void> {
    return this.set(data, { merge: true });
  }

  async delete(): Promise<void> {
    if (this.isSubcollection) {
      const sub = dbManager.getRawSubcollection(this.parentCol, this.parentId, 'variants');
      delete sub[this.docId];
    } else {
      const col = dbManager.getRawCollection(this.parentCol);
      delete col[this.docId];
    }
    dbManager.saveToDisk();
  }
}

// Query / Collection Reference Implementation
class LocalQuery {
  protected docsList: LocalDocumentSnapshot[] = [];

  constructor(protected baseDocs: LocalDocumentSnapshot[]) {
    this.docsList = [...baseDocs];
  }

  where(field: string, op: string, value: any): LocalQuery {
    this.docsList = this.docsList.filter(doc => {
      const data = doc.data();
      if (!data) return false;
      const actualVal = data[field];

      switch (op) {
        case '==':
          return String(actualVal) === String(value);
        case '!=':
          return String(actualVal) !== String(value);
        case '>':
          return actualVal > value;
        case '<':
          return actualVal < value;
        case 'array-contains':
          return Array.isArray(actualVal) && actualVal.includes(value);
        default:
          return true;
      }
    });
    return this;
  }

  orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): LocalQuery {
    this.docsList.sort((a, b) => {
      const valA = a.data()?.[field];
      const valB = b.data()?.[field];
      if (valA === undefined) return 1;
      if (valB === undefined) return -1;
      
      let comp = 0;
      if (typeof valA === 'string' && typeof valB === 'string') {
        comp = valA.localeCompare(valB);
      } else {
        comp = valA > valB ? 1 : valA < valB ? -1 : 0;
      }
      return direction === 'asc' ? comp : -comp;
    });
    return this;
  }

  limit(n: number): LocalQuery {
    this.docsList = this.docsList.slice(0, n);
    return this;
  }

  async get(): Promise<LocalQuerySnapshot> {
    return new LocalQuerySnapshot(this.docsList);
  }
}

// Collection Reference Implementation
class LocalCollectionReference extends LocalQuery {
  constructor(
    private rawColName: string,
    private subColName?: string,
    private parentId?: string
  ) {
    super([]);
    this.fetchBaseDocs();
  }

  private fetchBaseDocs() {
    let rawDocs: { [key: string]: any } = {};
    if (this.subColName && this.parentId) {
      rawDocs = dbManager.getRawSubcollection(this.rawColName, this.parentId, this.subColName);
    } else {
      rawDocs = dbManager.getRawCollection(this.rawColName);
    }

    this.docsList = Object.keys(rawDocs).map(id => {
      const doc = rawDocs[id];
      const docRef = new LocalDocumentReference(this.rawColName, id, !!this.subColName, this.parentId || '');
      return new LocalDocumentSnapshot(id, doc.data, true, docRef);
    });
    this.baseDocs = [...this.docsList];
  }

  doc(id?: string): LocalDocumentReference {
    const finalId = id || 'doc-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    return new LocalDocumentReference(
      this.rawColName,
      finalId,
      !!this.subColName,
      this.parentId || ''
    );
  }

  async add(data: any): Promise<LocalDocumentReference> {
    const id = 'doc-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    const docRef = this.doc(id);
    await docRef.set(data);
    return docRef;
  }
}

// Transaction implementation
class LocalTransaction {
  async get(docRef: LocalDocumentReference): Promise<LocalDocumentSnapshot> {
    return docRef.get();
  }
  set(docRef: LocalDocumentReference, data: any, options?: any) {
    docRef.set(data, options);
    return this;
  }
  update(docRef: LocalDocumentReference, data: any) {
    docRef.update(data);
    return this;
  }
}

// Write batch implementation for atomicity
class LocalWriteBatch {
  private operations: Array<() => Promise<void> | void> = [];

  delete(docRef: any) {
    this.operations.push(() => docRef.delete());
    return this;
  }

  set(docRef: any, data: any, options?: any) {
    this.operations.push(() => docRef.set(data, options));
    return this;
  }

  update(docRef: any, data: any) {
    this.operations.push(() => docRef.update(data));
    return this;
  }

  async commit(): Promise<void> {
    for (const op of this.operations) {
      await op();
    }
  }
}

// Mock Firestore root instance
export class MockFirestoreLocal {
  collection(name: string) {
    return new LocalCollectionReference(name);
  }

  async runTransaction(callback: (txn: LocalTransaction) => Promise<any>): Promise<any> {
    const txn = new LocalTransaction();
    return callback(txn);
  }

  batch() {
    return new LocalWriteBatch();
  }
}
