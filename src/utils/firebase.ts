import * as admin from "firebase-admin";

let db: admin.firestore.Firestore;
let auth: admin.auth.Auth;

export function initializeFirebase(): void {
  if (!admin.apps.length) {
    admin.initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID,
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      databaseURL: process.env.FIREBASE_DATABASE_URL,
    });
  }
  db = admin.firestore();
  auth = admin.auth();
}

export function getFirestore(): admin.firestore.Firestore {
  if (!db) initializeFirebase();
  return db;
}

export function getAuth(): admin.auth.Auth {
  if (!auth) initializeFirebase();
  return auth;
}
