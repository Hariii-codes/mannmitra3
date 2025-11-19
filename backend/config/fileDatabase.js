const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

class FileDatabase {
  constructor() {
    this.dataDir = path.join(__dirname, '../data');
    this.collections = new Map();
    this.init();
  }

  async init() {
    try {
      // Create data directory if it doesn't exist
      await fs.mkdir(this.dataDir, { recursive: true });
      console.log('✅ File Database initialized');
    } catch (error) {
      console.error('❌ Failed to initialize file database:', error);
    }
  }

  // Get file path for a collection
  getFilePath(collectionName) {
    return path.join(this.dataDir, `${collectionName}.json`);
  }

  // Load collection data from file
  async loadCollection(collectionName) {
    try {
      const filePath = this.getFilePath(collectionName);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      // If file doesn't exist, return empty array
      if (error.code === 'ENOENT') {
        return [];
      }
      throw error;
    }
  }

  // Save collection data to file
  async saveCollection(collectionName, data) {
    try {
      const filePath = this.getFilePath(collectionName);
      await fs.writeFile(filePath, JSON.stringify(data, null, 2));
      return true;
    } catch (error) {
      console.error(`❌ Failed to save collection ${collectionName}:`, error);
      return false;
    }
  }

  // Find documents in a collection
  async find(collectionName, query = {}) {
    try {
      let data = await this.loadCollection(collectionName);

      // Apply filters
      if (Object.keys(query).length > 0) {
        data = data.filter(doc => {
          return Object.keys(query).every(key => {
            if (query[key] instanceof RegExp) {
              return query[key].test(doc[key]);
            }
            if (typeof query[key] === 'object' && query[key] !== null) {
              // Handle special operators like $ne, $in, etc.
              if (query[key].$ne) {
                return doc[key] !== query[key].$ne;
              }
              if (query[key].$in) {
                return query[key].$in.includes(doc[key]);
              }
            }
            return doc[key] === query[key];
          });
        });
      }

      return data;
    } catch (error) {
      console.error(`❌ Failed to find in collection ${collectionName}:`, error);
      return [];
    }
  }

  // Find one document
  async findOne(collectionName, query = {}) {
    try {
      const data = await this.find(collectionName, query);
      return data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error(`❌ Failed to findOne in collection ${collectionName}:`, error);
      return null;
    }
  }

  // Find document by ID
  async findById(collectionName, id) {
    try {
      const data = await this.loadCollection(collectionName);
      return data.find(doc => doc._id === id) || null;
    } catch (error) {
      console.error(`❌ Failed to findById in collection ${collectionName}:`, error);
      return null;
    }
  }

  // Insert a document
  async insertOne(collectionName, document) {
    try {
      const data = await this.loadCollection(collectionName);

      // Generate unique ID if not provided
      if (!document._id) {
        document._id = this.generateId();
      }

      // Add timestamps
      const now = new Date();
      document.createdAt = document.createdAt || now;
      document.updatedAt = now;

      data.push(document);
      await this.saveCollection(collectionName, data);

      return document;
    } catch (error) {
      console.error(`❌ Failed to insert into collection ${collectionName}:`, error);
      return null;
    }
  }

  // Insert multiple documents
  async insertMany(collectionName, documents) {
    try {
      const data = await this.loadCollection(collectionName);

      const now = new Date();
      documents.forEach(doc => {
        if (!doc._id) {
          doc._id = this.generateId();
        }
        doc.createdAt = doc.createdAt || now;
        doc.updatedAt = now;
        data.push(doc);
      });

      await this.saveCollection(collectionName, data);
      return documents;
    } catch (error) {
      console.error(`❌ Failed to insertMany into collection ${collectionName}:`, error);
      return null;
    }
  }

  // Update one document
  async updateOne(collectionName, query, update) {
    try {
      const data = await this.loadCollection(collectionName);
      const index = data.findIndex(doc => {
        return Object.keys(query).every(key => doc[key] === query[key]);
      });

      if (index === -1) {
        return null;
      }

      // Apply updates
      const updatedDoc = { ...data[index], ...update, updatedAt: new Date() };
      data[index] = updatedDoc;
      await this.saveCollection(collectionName, data);

      return updatedDoc;
    } catch (error) {
      console.error(`❌ Failed to updateOne in collection ${collectionName}:`, error);
      return null;
    }
  }

  // Update many documents
  async updateMany(collectionName, query, update) {
    try {
      const data = await this.loadCollection(collectionName);
      const now = new Date();

      let updatedCount = 0;
      data.forEach((doc, index) => {
        const matches = Object.keys(query).every(key => doc[key] === query[key]);
        if (matches) {
          data[index] = { ...doc, ...update, updatedAt: now };
          updatedCount++;
        }
      });

      await this.saveCollection(collectionName, data);
      return { modifiedCount: updatedCount };
    } catch (error) {
      console.error(`❌ Failed to updateMany in collection ${collectionName}:`, error);
      return { modifiedCount: 0 };
    }
  }

  // Delete one document
  async deleteOne(collectionName, query) {
    try {
      const data = await this.loadCollection(collectionName);
      const index = data.findIndex(doc => {
        return Object.keys(query).every(key => doc[key] === query[key]);
      });

      if (index === -1) {
        return null;
      }

      const deletedDoc = data.splice(index, 1)[0];
      await this.saveCollection(collectionName, data);

      return deletedDoc;
    } catch (error) {
      console.error(`❌ Failed to deleteOne from collection ${collectionName}:`, error);
      return null;
    }
  }

  // Delete many documents
  async deleteMany(collectionName, query) {
    try {
      const data = await this.loadCollection(collectionName);
      const originalLength = data.length;

      const filteredData = data.filter(doc => {
        return !Object.keys(query).every(key => doc[key] === query[key]);
      });

      const deletedCount = originalLength - filteredData.length;
      await this.saveCollection(collectionName, filteredData);

      return { deletedCount };
    } catch (error) {
      console.error(`❌ Failed to deleteMany from collection ${collectionName}:`, error);
      return { deletedCount: 0 };
    }
  }

  // Count documents
  async countDocuments(collectionName, query = {}) {
    try {
      const data = await this.find(collectionName, query);
      return data.length;
    } catch (error) {
      console.error(`❌ Failed to countDocuments in collection ${collectionName}:`, error);
      return 0;
    }
  }

  // Generate unique ID
  generateId() {
    return crypto.randomBytes(12).toString('hex');
  }

  // Create index (mock for compatibility)
  createIndex(collectionName, index) {
    console.log(`📄 Creating index for ${collectionName}:`, index);
    return this;
  }

  // Close database connection
  async close() {
    console.log('📄 File Database closed');
  }
}

// Create singleton instance
const fileDatabase = new FileDatabase();

module.exports = fileDatabase;