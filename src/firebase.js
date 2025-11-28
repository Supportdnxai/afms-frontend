import { initializeApp } from "firebase/app";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCGKdW6NbFfBlIJfLio-h7d48ZtnL7cu_0",
  authDomain: "afms-e52df.firebaseapp.com",
  projectId: "afms-e52df",
  storageBucket: "afms-e52df.firebasestorage.app",
  messagingSenderId: "750253430311",
  appId: "1:750253430311:web:ab4a5391e5208c7cc36002",
  measurementId: "G-BLW3Z0G40T"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { auth, RecaptchaVerifier, signInWithPhoneNumber };
