#!/usr/bin/env node
/**
 * seed_firestore.mjs
 * Dev-only helper: inserts a single test item into Firestore following the
 * exact schema_version 1.2 contract expected from App 2.
 *
 * Usage:
 *   node scripts/seed_firestore.mjs
 *
 * Requires the Firestore rules to permit writes to `items` from an anonymous
 * client (dev only) OR the CLI to be authenticated via `firebase login`.
 * If the current rules deny writes (recommended for production), seed via
 * the Firebase Console or a temporary rule window.
 */
import { initializeApp } from "firebase/app";
import { getFirestore, doc, setDoc } from "firebase/firestore";
import crypto from "node:crypto";
import "dotenv/config";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "AIzaSyCXeL8XnBHJZr6GCzqwSff8IQlkJEiUuQU",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "sapiens-dataset.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "sapiens-dataset",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "sapiens-dataset.firebasestorage.app",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "222338124837",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:222338124837:web:86300274d8983b07c043cc",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const items = [
  {
    item_id: "ITEM-ENEM-2023-AZUL-MAT-137",
    item_schema_version: "1.2",
    prova_id: "ENEM-2023-AZUL-MAT",
    fonte: { banca: "ENEM", ano: 2023, caderno: "AZUL", numero: 137 },
    disciplina: "matematica",
    tema_objetivo: "geometria plana - areas",
    dificuldade_global: 0.62,
    enunciado:
      "Um terreno retangular tem 40 m de comprimento e 25 m de largura. Deseja-se cercar toda a área com um muro. A quantidade mínima de metros de muro necessária para cercar completamente o terreno é:",
    alternativas: {
      A: "65 m",
      B: "100 m",
      C: "130 m",
      D: "150 m",
      E: "1000 m",
    },
    gabarito: "C",
    recursos_visuais: [],
    processos_cognitivos: ["aplicacao_formula", "leitura_enunciado"],
    analise_distratores: {
      A: "Soma apenas dois lados",
      B: "Confunde perímetro com semi-perímetro",
      D: "Adiciona incorretamente",
      E: "Confunde perímetro com área",
    },
  },
  {
    item_id: "ITEM-ENEM-2023-AZUL-MAT-138",
    item_schema_version: "1.2",
    prova_id: "ENEM-2023-AZUL-MAT",
    fonte: { banca: "ENEM", ano: 2023, caderno: "AZUL", numero: 138 },
    disciplina: "matematica",
    tema_objetivo: "porcentagem",
    dificuldade_global: 0.45,
    enunciado:
      "Um produto que custava R$ 200,00 recebeu um desconto de 15%. Qual é o valor final do produto após o desconto?",
    alternativas: {
      A: "R$ 30,00",
      B: "R$ 170,00",
      C: "R$ 185,00",
      D: "R$ 215,00",
      E: "R$ 230,00",
    },
    gabarito: "B",
    recursos_visuais: [],
  },
  {
    item_id: "ITEM-ENEM-2022-AMARELO-CN-91",
    item_schema_version: "1.2",
    prova_id: "ENEM-2022-AMARELO-CN",
    fonte: { banca: "ENEM", ano: 2022, caderno: "AMARELO", numero: 91 },
    disciplina: "ciencias-da-natureza",
    tema_objetivo: "cinematica",
    dificuldade_global: 0.7,
    enunciado:
      "Um carro parte do repouso e atinge a velocidade de 20 m/s em 10 segundos, com aceleração constante. Qual foi a aceleração média do carro?",
    alternativas: {
      A: "0,5 m/s²",
      B: "1,0 m/s²",
      C: "2,0 m/s²",
      D: "10 m/s²",
      E: "200 m/s²",
    },
    gabarito: "C",
    recursos_visuais: [],
  },
];

function itemHash(it) {
  return crypto.createHash("sha256").update(JSON.stringify(it)).digest("hex");
}

async function main() {
  for (const it of items) {
    const doc_ = { ...it, item_hash: itemHash(it) };
    await setDoc(doc(db, "items", it.item_id), doc_);
    console.log("upserted", it.item_id);
  }
  console.log(`done. seeded ${items.length} items.`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
