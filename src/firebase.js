import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDGV-KCo1TebnLsXiDN2ontN6hikjy_V5Y",
  authDomain: "trading-simulator-1cdba.firebaseapp.com",
  projectId: "trading-simulator-1cdba",
  storageBucket: "trading-simulator-1cdba.appspot.com",
  messagingSenderId: "302932483183",
  appId: "1:302932483183:web:3b355b34cbd8c90e45019a"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
