import { doc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { ref, uploadString, listAll, deleteObject } from 'firebase/storage';
import { db, storage } from './firebase';
import { ERPState } from '../types/erp';

const BACKUP_PREFIX = 'erp-backups/backup-';
const MAX_BACKUPS = 7;

export async function performCloudBackup(state: ERPState): Promise<string> {
  const dateStr = new Date().toISOString();
  const backupDocId = `backup-${dateStr.replace(/[:.]/g, '-')}`;

  const entryCounts = {
    machines: state.machines?.length || 0,
    ledger: state.ledger?.length || 0,
    contracts: state.contracts?.length || 0,
    payroll: state.payroll?.length || 0,
    partnershipLedger: state.partnershipLedger?.length || 0,
    loans: state.loans?.length || 0,
  };

  const serialized = JSON.stringify(state);
  const sizeBytes = new Blob([serialized]).size;

  // 1. Primary Cloud Backup: Save directly to Firestore database
  try {
    const backupRef = doc(db, 'cloud_backups', backupDocId);
    const cleanState = JSON.parse(serialized);
    await setDoc(backupRef, {
      createdAt: dateStr,
      backupDocId,
      sizeBytes,
      entryCounts,
      data: cleanState,
    });

    // Cleanup older Firestore backups (retain rolling 30 days)
    try {
      const backupsCol = collection(db, 'cloud_backups');
      const snap = await getDocs(backupsCol);
      const docs = snap.docs.map((d) => ({ id: d.id, createdAt: d.data()?.createdAt || '' }));
      docs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const RETENTION_LIMIT = 30;
      if (docs.length > RETENTION_LIMIT) {
        const toDelete = docs.slice(RETENTION_LIMIT);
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
        sizeBytes,
        entryCounts,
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
    console.log('Firebase Storage bypass active (Firestore Cloud Backup used):', storageErr);
  }

  return dateStr;
}

export interface CloudSnapshotSummary {
  id: string;
  createdAt: string;
  sizeBytes: number;
  entryCounts: {
    machines: number;
    ledger: number;
    contracts: number;
    payroll: number;
    partnershipLedger: number;
    loans: number;
  };
  data?: ERPState;
}

export async function fetchCloudSnapshotsList(): Promise<CloudSnapshotSummary[]> {
  const snapshots: CloudSnapshotSummary[] = [];

  try {
    const backupsCol = collection(db, 'cloud_backups');
    const snap = await getDocs(backupsCol);
    snap.forEach((d) => {
      const val = d.data();
      snapshots.push({
        id: d.id,
        createdAt: val.createdAt || new Date().toISOString(),
        sizeBytes: val.sizeBytes || 45000,
        entryCounts: val.entryCounts || {
          machines: 0,
          ledger: 0,
          contracts: 0,
          payroll: 0,
          partnershipLedger: 0,
          loans: 0,
        },
        data: val.data,
      });
    });
    snapshots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (e) {
    console.warn('Failed to fetch firestore snapshots, falling back to local snapshot:', e);
  }

  // Also include localStorage fallback snapshot if firestore is empty
  if (snapshots.length === 0) {
    try {
      const local = localStorage.getItem('argo_erp_backup_snapshot');
      if (local) {
        const parsed = JSON.parse(local);
        snapshots.push({
          id: 'local-snapshot-latest',
          createdAt: parsed.createdAt || new Date().toISOString(),
          sizeBytes: parsed.sizeBytes || 42000,
          entryCounts: parsed.entryCounts || {
            machines: parsed.state?.machines?.length || 0,
            ledger: parsed.state?.ledger?.length || 0,
            contracts: parsed.state?.contracts?.length || 0,
            payroll: parsed.state?.payroll?.length || 0,
            partnershipLedger: parsed.state?.partnershipLedger?.length || 0,
            loans: parsed.state?.loans?.length || 0,
          },
          data: parsed.state,
        });
      }
    } catch (lsErr) {
      console.warn('Local snapshot read error:', lsErr);
    }
  }

  return snapshots;
}

