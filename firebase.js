const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let db;
let bucket;
let isMock = false;

const bucketName = process.env.FIREBASE_STORAGE_BUCKET;

// Direct initialization via .env variables
if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
  try {
    let privateKey = process.env.FIREBASE_PRIVATE_KEY;
    // Strip external quotes if any and handle escaped newlines
    if (privateKey.startsWith('"') && privateKey.endsWith('"')) {
      privateKey = privateKey.slice(1, -1);
    }
    privateKey = privateKey.replace(/\\n/g, '\n');

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: privateKey
      }),
      storageBucket: bucketName
    });
    db = admin.firestore();
    bucket = admin.storage().bucket();
    console.log('Successfully initialized Firebase Admin SDK from environment keys.');
  } catch (error) {
    console.error('Failed to initialize Firebase using .env variables:', error.message);
    isMock = true;
  }
} else {
  // Check fallback service account file
  const serviceAccountPath = path.join(__dirname, process.env.FIREBASE_SERVICE_ACCOUNT_PATH || 'serviceAccountKey.json');
  if (fs.existsSync(serviceAccountPath)) {
    try {
      const serviceAccount = require(serviceAccountPath);
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        storageBucket: bucketName
      });
      db = admin.firestore();
      bucket = admin.storage().bucket();
      console.log('Successfully initialized Firebase Admin SDK using serviceAccountKey.json.');
    } catch (error) {
      console.error('Failed to initialize Firebase Admin with serviceAccountKey.json:', error.message);
      isMock = true;
    }
  } else {
    console.warn('WARNING: No Firebase configuration variables or JSON files found.');
    console.warn('Falling back to IN-MEMORY MOCK DATABASE for testing.');
    isMock = true;
  }
}

if (isMock) {
  // In-memory Mock Firestore for direct testing
  const mockStorage = {
    rooms: {},
    catalog: {},
    quotations: {},
    settings: {}
  };

  const clone = (obj) => JSON.parse(JSON.stringify(obj));

  db = {
    collection: (colName) => {
      if (!mockStorage[colName]) {
        mockStorage[colName] = {};
      }
      return {
        doc: (docId) => {
          const id = docId || Math.random().toString(36).substring(2, 11);
          return {
            id,
            get: async () => {
              const data = mockStorage[colName][id];
              return {
                exists: !!data,
                id,
                data: () => data ? clone(data) : undefined
              };
            },
            set: async (data, options) => {
              if (options && options.merge) {
                mockStorage[colName][id] = { ...mockStorage[colName][id], ...clone(data) };
              } else {
                mockStorage[colName][id] = clone(data);
              }
              mockStorage[colName][id].id = id;
              return { writeTime: new Date() };
            },
            update: async (data) => {
              if (!mockStorage[colName][id]) throw new Error('Document does not exist');
              mockStorage[colName][id] = { ...mockStorage[colName][id], ...clone(data) };
              return { writeTime: new Date() };
            },
            delete: async () => {
              delete mockStorage[colName][id];
              return { writeTime: new Date() };
            }
          };
        },
        add: async (data) => {
          const id = Math.random().toString(36).substring(2, 11);
          const docData = clone(data);
          docData.id = id;
          mockStorage[colName][id] = docData;
          return {
            id,
            get: async () => ({
              exists: true,
              id,
              data: () => clone(docData)
            })
          };
        },
        get: async () => {
          const docs = Object.values(mockStorage[colName]).map(doc => ({
            id: doc.id,
            data: () => clone(doc)
          }));
          return {
            docs,
            forEach: (callback) => docs.forEach(callback)
          };
        },
        where: function(field, op, value) {
          return {
            get: async () => {
              const allDocs = Object.values(mockStorage[colName]);
              const filtered = allDocs.filter(doc => {
                if (op === '==') return doc[field] === value;
                if (op === '>=') return doc[field] >= value;
                if (op === '<=') return doc[field] <= value;
                return false;
              });
              const docs = filtered.map(doc => ({
                id: doc.id,
                data: () => clone(doc)
              }));
              return {
                docs,
                forEach: (callback) => docs.forEach(callback)
              };
            }
          };
        }
      };
    }
  };

  // Mock Storage Bucket
  bucket = {
    file: (fileName) => {
      return {
        save: async (buffer, options) => {
          console.log(`[MOCK STORAGE] Saved file: ${fileName} (${buffer.length} bytes)`);
          return true;
        },
        getSignedUrl: async (config) => {
          return [`/uploads/mock_${path.basename(fileName)}`];
        },
        delete: async () => {
          console.log(`[MOCK STORAGE] Deleted file: ${fileName}`);
          return true;
        }
      };
    }
  };
}

module.exports = { db, bucket, isMock };
