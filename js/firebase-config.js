// Firebase configuration and initialization for GIRAR IMPORT
const firebaseConfig = {
  apiKey: "AIzaSyBfXhtN0R1ShmhYNKeXut_vetQlYioWi4I",
  authDomain: "girar-3dbc9.firebaseapp.com",
  projectId: "girar-3dbc9",
  storageBucket: "girar-3dbc9.firebasestorage.app",
  messagingSenderId: "1056944321334",
  appId: "1:1056944321334:web:8bc5f034ac6738690db997",
  measurementId: "G-CDPZE38Q64"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
