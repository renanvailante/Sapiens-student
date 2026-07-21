#!/usr/bin/env node
// Quick Firestore read probe — verifies the current rules allow read on `items`.
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, limit, query } from "firebase/firestore";

const app = initializeApp({
  apiKey: "AIzaSyCXeL8XnBHJZr6GCzqwSff8IQlkJEiUuQU",
  authDomain: "sapiens-dataset.firebaseapp.com",
  projectId: "sapiens-dataset",
  storageBucket: "sapiens-dataset.firebasestorage.app",
  messagingSenderId: "222338124837",
  appId: "1:222338124837:web:86300274d8983b07c043cc",
});
const db = getFirestore(app);
try {
  const snap = await getDocs(query(collection(db, "items"), limit(3)));
  console.log("read ok. count=", snap.size);
  snap.forEach((d) => console.log(" -", d.id, JSON.stringify(d.data()).slice(0, 120)));
} catch (e) {
  console.error("read failed:", e.code, e.message);
}
process.exit(0);
