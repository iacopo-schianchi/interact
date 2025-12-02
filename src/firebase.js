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

/**
 * =====================================================
 * FOR TESTING WITH EMULATORS (firebase emulators:start)
 * =====================================================
 */

// import {
//     initializeApp,
//     initializeApp as initializeProdApp,
// } from 'firebase/app';
// import { initializeApp as initializeEmuApp } from 'firebase/app';
// import { getAuth } from 'firebase/auth';
// import { getDatabase } from 'firebase/database';
// import {
//     getFirestore,
//     collection,
//     getDocs,
//     doc,
//     setDoc,
//     connectFirestoreEmulator,
// } from 'firebase/firestore';

// const prodConfig = {
//     apiKey: 'AIzaSyBoXnOjd8Fqzsh4xd0uPLSC0urwoJYW3EY',
//     authDomain: 'handley-interact.web.app',
//     projectId: 'interact-946ae',
//     storageBucket: 'interact-946ae.firebasestorage.app',
//     messagingSenderId: '227407001608',
//     appId: '1:227407001608:web:ca4d89dfe791b6e32e39bd',
//     measurementId: 'G-9QBPFKMRJZ',
// };

// const emuConfig = {
//     projectId: 'interact-946ae',
// };

// const prodApp = initializeApp(prodConfig, 'prodApp');
// export const auth = getAuth(prodApp);
// export const rtdb = getDatabase(prodApp);
// const prodDb = getFirestore(prodApp);

// const emuApp = initializeApp(emuConfig, 'emuApp');
// export const db = getFirestore(emuApp);
// connectFirestoreEmulator(db, '127.0.0.1', 8080);

// const collectionsToCopy = {
//     roles: [],
//     statistics: {
//         users: {
//             years: [],
//         },
//     },
//     meetings: {
//         events: {
//             participationInfo: ['preferences', 'participants'],
//         },
//     },
// };

// async function copyCollectionRecursively(
//     prodDb,
//     emuDb,
//     pathParts,
//     subcollections
// ) {
//     const collectionPath = pathParts.join('/');
//     const prodCollectionRef = collection(prodDb, collectionPath);
//     const emuCollectionRef = collection(emuDb, collectionPath);

//     const snapshot = await getDocs(prodCollectionRef);

//     for (const docSnap of snapshot.docs) {
//         const data = docSnap.data();
//         const docId = docSnap.id;

//         await setDoc(doc(emuCollectionRef, docId), data);
//         console.log(`Copied document ${collectionPath}/${docId}`);

//         for (const [subcolName, nestedSubcols] of Object.entries(
//             subcollections || {}
//         )) {
//             await copyCollectionRecursively(
//                 prodDb,
//                 emuDb,
//                 [...pathParts, docId, subcolName],
//                 nestedSubcols
//             );
//         }
//     }
// }

// async function copyAllCollections(prodDb, emuDb) {
//     for (const [topLevelCol, nestedSubcollections] of Object.entries(
//         collectionsToCopy
//     )) {
//         await copyCollectionRecursively(
//             prodDb,
//             emuDb,
//             [topLevelCol],
//             nestedSubcollections
//         );
//     }
//     console.log('All collections and nested subcollections copied!');
// }

// copyAllCollections(prodDb, db);
