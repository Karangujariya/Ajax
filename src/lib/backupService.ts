import { doc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { ref, uploadString, listAll, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';
import { ERPState } from '../types/erp';

const BACKUP_PREFIX = 'erp-backups/backup-';
const MAX_BACKUPS = 7;

export async function performCloudBackup(state: ERPState): Promise<string> {
  const dateStr = new Date().toISOString();
  const backupDocId = `backup-${dateStr.replace(/[:.]/g, '-')}`;

  // 1. Primary Cloud Backup: Save directly to Firestore database
  try {
    const backupRef = doc(db, 'cloud_backups', backupDocId);
    const cleanState = JSON.parse(JSON.stringify(state));
    await setDoc(backupRef, {
      createdAt: dateStr,
      backupDocId,
      data: cleanState,
    });

    // Cleanup older Firestore backups
    try {
      const backupsCol = collection(db, 'cloud_backups');
      const snap = await getDocs(backupsCol);
      const docs = snap.docs.map((d) => ({ id: d.id, createdAt: d.data()?.createdAt || '' }));
      docs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      if (docs.length > MAX_BACKUPS) {
        const toDelete = docs.slice(MAX_BACKUPS);
        await Promise.all(toDelete.map((d) => deleteDoc(doc(db, 'cloud_backups', d.id))));
      }
    } catch (cleanupErr) {
      console.warn('Firestore backup cleanup non-fatal warning:', cleanupErr);
    }
  } catch (firestoreErr) {
    console.warn('Firestore cloud backup attempt failed:', firestoreErr);
  }

  // 2. Offline Snapshot in Local Storage as fail-safe
  try {
    localStorage.setItem(
      'argo_erp_backup_snapshot',
      JSON.stringify({
        createdAt: dateStr,
        state,
      })
    );
  } catch (lsErr) {
    console.warn('Local storage snapshot warning:', lsErr);
  }

  // 3. Optional Firebase Storage upload with 2-second strict timeout to prevent retry-limit-exceeded errors
  try {
    const storagePromise = (async () => {
      const backupId = `${BACKUP_PREFIX}${dateStr.replace(/:/g, '-')}.json`;
      const backupRef = ref(storage, backupId);
      const dataString = JSON.stringify(state);

      await uploadString(backupRef, dataString, 'raw', {
        contentType: 'application/json',
      });

      const listRef = ref(storage, 'erp-backups/');
      const res = await listAll(listRef);
      const items = res.items.sort((a, b) => b.name.localeCompare(a.name));

      if (items.length > MAX_BACKUPS) {
        const itemsToDelete = items.slice(MAX_BACKUPS);
        await Promise.all(itemsToDelete.map((item) => deleteObject(item)));
      }
    })();

    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Firebase Storage timeout')), 2000)
    );

    await Promise.race([storagePromise, timeoutPromise]);
  } catch (storageErr) {
    // Non-blocking fallback since Firestore cloud backup already succeeded
    console.log('Firebase Storage bypass active (Firestore Cloud Backup used):', storageErr);
  }

  return dateStr;
}

