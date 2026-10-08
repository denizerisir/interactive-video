import 'dotenv/config';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db } from '../config/firebase.js';

async function testLastGroup() {
  const usersQuery = query(
    collection(db, 'users'),
    orderBy('createdAt', 'desc'),
    limit(1)
  );
  const snapshot = await getDocs(usersQuery);
  if (!snapshot.empty) {
    const data = snapshot.docs[0].data();
    console.log('Gerçekten son kullanıcı grubu:', data.group);
    console.log('createdAt:', data.createdAt);
    console.log('email:', data.email);
    console.log('fullName:', data.fullName);
  } else {
    console.log('Hiç kullanıcı yok.');
  }
}

// Çalıştır
await testLastGroup();
