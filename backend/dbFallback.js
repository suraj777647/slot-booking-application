import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

class JSONModel {
  constructor(collectionName) {
    this.filePath = path.join(DATA_DIR, `${collectionName}.json`);
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([]));
    }
  }

  _read() {
    try {
      const data = fs.readFileSync(this.filePath, 'utf8');
      return JSON.parse(data || '[]');
    } catch (e) {
      console.error(`Error reading ${this.filePath}:`, e);
      return [];
    }
  }

  _write(data) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2));
    } catch (e) {
      console.error(`Error writing ${this.filePath}:`, e);
    }
  }

  _matches(item, query) {
    if (!query) return true;
    return Object.entries(query).every(([key, val]) => {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        // Simple support for MongoDB operators like $gte, $lte, $ne
        return Object.entries(val).every(([op, opVal]) => {
          if (op === '$gte') return item[key] >= opVal;
          if (op === '$lte') return item[key] <= opVal;
          if (op === '$gt') return item[key] > opVal;
          if (op === '$lt') return item[key] < opVal;
          if (op === '$ne') return item[key] !== opVal;
          if (op === '$in') return Array.isArray(opVal) && opVal.includes(item[key]);
          return false;
        });
      }
      return item[key] === val;
    });
  }

  async find(query = {}) {
    const items = this._read();
    return items.filter(item => this._matches(item, query));
  }

  async findOne(query = {}) {
    const items = this._read();
    return items.find(item => this._matches(item, query)) || null;
  }

  async findById(id) {
    return this.findOne({ _id: id });
  }

  async create(data) {
    const items = this._read();
    const newItem = {
      _id: Math.random().toString(36).substring(2, 11),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...data
    };
    items.push(newItem);
    this._write(items);
    return newItem;
  }

  async findOneAndUpdate(query, update, options = {}) {
    const items = this._read();
    const index = items.findIndex(item => this._matches(item, query));
    if (index === -1) {
      if (options.upsert) {
        return this.create({ ...query, ...update.$set, ...update });
      }
      return null;
    }
    
    // Apply updates
    let updatedFields = { ...update };
    if (update.$set) {
      updatedFields = { ...updatedFields, ...update.$set };
      delete updatedFields.$set;
    }
    
    items[index] = {
      ...items[index],
      ...updatedFields,
      updatedAt: new Date().toISOString()
    };
    
    this._write(items);
    return items[index];
  }

  async findByIdAndUpdate(id, update, options = {}) {
    return this.findOneAndUpdate({ _id: id }, update, options);
  }

  async updateOne(query, update, options = {}) {
    const res = await this.findOneAndUpdate(query, update, options);
    return { modifiedCount: res ? 1 : 0, matchedCount: res ? 1 : 0 };
  }

  async deleteOne(query) {
    const items = this._read();
    const index = items.findIndex(item => this._matches(item, query));
    if (index === -1) return { deletedCount: 0 };
    items.splice(index, 1);
    this._write(items);
    return { deletedCount: 1 };
  }

  async deleteMany(query = {}) {
    const items = this._read();
    const initialLength = items.length;
    const filteredItems = items.filter(item => !this._matches(item, query));
    this._write(filteredItems);
    return { deletedCount: initialLength - filteredItems.length };
  }
}

export const dbFallback = {
  User: new JSONModel('users'),
  Service: new JSONModel('services'),
  BookingSlot: new JSONModel('slots'),
  Booking: new JSONModel('bookings'),
};
