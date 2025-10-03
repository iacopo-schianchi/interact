import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: 'AIzaSyBoXnOjd8Fqzsh4xd0uPLSC0urwoJYW3EY',
    authDomain: 'interact-946ae.firebaseapp.com',
    projectId: 'interact-946ae',
    storageBucket: 'interact-946ae.firebasestorage.app',
    messagingSenderId: '227407001608',
    appId: '1:227407001608:web:ca4d89dfe791b6e32e39bd',
    measurementId: 'G-9QBPFKMRJZ',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const auth = getAuth();
export const db = getDatabase(app); // temporary; to be removed once all replaced
export const _db = getFirestore(app);
