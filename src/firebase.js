import { initializeApp } from 'firebase/app';
import { getAnalytics } from 'firebase/analytics';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: 'AIzaSyBoXnOjd8Fqzsh4xd0uPLSC0urwoJYW3EY',
    authDomain: 'handley-interact.web.app',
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
export const db = initializeFirestore(app, {
    localCache: persistentLocalCache(/*settings*/ {}),
});
