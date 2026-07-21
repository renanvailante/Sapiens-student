// Firestore data access layer for App 1 (read-only for items, append-only for events).
// Uses onSnapshot only for narrow, scoped queries (specific prova being viewed).
import {
  collection,
  doc,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

// ============ ITEMS (read-only) ============
// Note: item documents live exclusively in the `items` collection, populated by App 2.
// App 1 NEVER duplicates or reprocesses these documents.

const ITEMS_COLLECTION = "items";
const PAGE_SIZE = 20;

/**
 * Paginated infinite feed: reads items from Firestore ordered by fonte.ano DESC then fonte.numero ASC.
 * No global onSnapshot listener — pure paginated getDocs (cheaper, cached by SDK).
 * @param {DocumentSnapshot|null} cursor - last document from previous page
 */
export async function fetchItemsPage(cursor = null, pageSize = PAGE_SIZE) {
  const parts = [
    collection(db, ITEMS_COLLECTION),
    orderBy("fonte.ano", "desc"),
    orderBy("fonte.numero", "asc"),
  ];
  if (cursor) parts.push(startAfter(cursor));
  parts.push(limit(pageSize));
  const q = query(...parts);
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => ({ _docId: d.id, ...d.data() }));
  const lastCursor = snap.docs[snap.docs.length - 1] || null;
  return { items, cursor: lastCursor, hasMore: snap.docs.length === pageSize };
}

/**
 * Get all items for a specific prova. Uses onSnapshot for real-time updates
 * ONLY on this small, scoped subset (one exam ~ 45-90 items), never global.
 * @param {string} provaId - e.g. "ENEM-2023-AZUL-MAT"
 * @param {(items:any[])=>void} callback
 * @returns unsubscribe function
 */
export function subscribeProvaItems(provaId, callback, onError) {
  const q = query(
    collection(db, ITEMS_COLLECTION),
    where("prova_id", "==", provaId),
    orderBy("fonte.numero", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ _docId: d.id, ...d.data() }));
      callback(items);
    },
    (err) => { if (onError) onError(err); else console.error("subscribeProvaItems", err); }
  );
}

/**
 * List all distinct "provas" (groups) by scanning items with pagination.
 * Groups by fonte.banca + fonte.ano + fonte.caderno + disciplina.
 * For a production app with many items, App 2 should maintain a provas index doc;
 * here we aggregate from items with a bounded scan.
 */
export async function fetchProvasIndex(maxItems = 500) {
  const q = query(
    collection(db, ITEMS_COLLECTION),
    orderBy("fonte.ano", "desc"),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  const groups = new Map();
  snap.docs.forEach((d) => {
    const it = d.data();
    const f = it.fonte || {};
    const key = `${f.banca || "?"}-${f.ano || "?"}-${f.caderno || "?"}-${it.disciplina || "?"}`;
    if (!groups.has(key)) {
      groups.set(key, {
        prova_id: it.prova_id || key,
        banca: f.banca,
        ano: f.ano,
        caderno: f.caderno,
        disciplina: it.disciplina,
        label: `${f.banca || "?"} ${f.ano || ""} ${f.caderno || ""} — ${it.disciplina || ""}`.trim(),
        count: 0,
      });
    }
    groups.get(key).count += 1;
  });
  return Array.from(groups.values()).sort((a, b) => {
    if (a.ano !== b.ano) return (b.ano || 0) - (a.ano || 0);
    return String(a.disciplina).localeCompare(String(b.disciplina));
  });
}

// ============ RESPONSE EVENTS (append-only per student) ============
// Structure: students/{student_id}/response_events/{event_id}
// Never duplicates item content — only references item_id.

function eventsColRef(studentId) {
  return collection(db, "students", studentId, "response_events");
}

/**
 * Create an immutable response event. Rules enforce: only own subcollection,
 * only create (no update/delete), status/timestamp validated server-side.
 */
export async function createResponseEvent(studentId, event) {
  // Contract fields (schema_version 1.2). Extensible: unknown keys are preserved
  // so future `feedback` blocks can be added without schema break.
  const payload = {
    event_id: event.event_id,
    session_id: event.session_id,
    attempt_id: event.attempt_id,
    student_id: studentId,
    item_id: event.item_id,
    item_schema_version: event.item_schema_version || "1.2",
    item_hash: event.item_hash || null,
    timestamp: event.timestamp || new Date().toISOString(),
    contexto: event.contexto || { tipo: "prova", origem: "simulado" },
    resposta: event.resposta, // { alternativa_escolhida, acertou }
    desempenho: event.desempenho || {},
    status: event.status || "respondida",
    _created_at: serverTimestamp(),
  };
  const ref = await addDoc(eventsColRef(studentId), payload);
  return { docId: ref.id, ...payload };
}

/** Fetch this student's own events (paginated). Used for individual dashboard. */
export async function fetchMyEvents(studentId, cursor = null, pageSize = 50) {
  const parts = [
    eventsColRef(studentId),
    orderBy("timestamp", "desc"),
  ];
  if (cursor) parts.push(startAfter(cursor));
  parts.push(limit(pageSize));
  const snap = await getDocs(query(...parts));
  return {
    events: snap.docs.map((d) => ({ _docId: d.id, ...d.data() })),
    cursor: snap.docs[snap.docs.length - 1] || null,
    hasMore: snap.docs.length === pageSize,
  };
}
