import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AiEvaluationResult,
  ExamSessionRecord,
  ExamSessionStatus,
  McOptionKey,
  ViolationLogItem,
  ViolationType,
} from '../types/exam';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function subscribeAuthState(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInTeacherWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutTeacher(): Promise<void> {
  await signOut(auth);
}

function sanitizeMcAnswers(
  answers: Record<string, McOptionKey>
): Record<string, McOptionKey> {
  const allowedKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
  const allowedValues: McOptionKey[] = ['A', 'B', 'C', 'D', 'E'];
  const cleaned: Record<string, McOptionKey> = {};
  for (const k of allowedKeys) {
    const val = answers[k];
    if (val && allowedValues.includes(val)) {
      cleaned[k] = val;
    }
  }
  return cleaned;
}

function sanitizeEssayAnswers(
  answers: Record<string, string>
): Record<string, string> {
  const allowedKeys = ['1', '2', '3', '4', '5'];
  const cleaned: Record<string, string> = {};
  for (const k of allowedKeys) {
    const val = answers[k];
    if (typeof val === 'string' && val.length > 0) {
      cleaned[k] = val.slice(0, 5000);
    }
  }
  return cleaned;
}

function timestampToMs(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  if (
    ts &&
    typeof ts === 'object' &&
    'seconds' in ts &&
    typeof (ts as { seconds: number }).seconds === 'number'
  ) {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

function mapDocToExamSession(
  id: string,
  data: Record<string, unknown>
): ExamSessionRecord {
  return {
    sessionId: typeof data.sessionId === 'string' ? data.sessionId : id,
    studentName: String(data.studentName ?? ''),
    studentClass: String(data.studentClass ?? ''),
    nisn: String(data.nisn ?? ''),
    status: (data.status as ExamSessionStatus) ?? 'in_progress',
    mcAnswers: (data.mcAnswers as Record<string, McOptionKey>) ?? {},
    essayAnswers: (data.essayAnswers as Record<string, string>) ?? {},
    mcScore: Number(data.mcScore ?? 0),
    essayScore: Number(data.essayScore ?? 0),
    totalScore: Number(data.totalScore ?? 0),
    predicate: String(data.predicate ?? ''),
    literacyScore: Number(data.literacyScore ?? 0),
    numeracyScore: Number(data.numeracyScore ?? 0),
    aiEvaluation: data.aiEvaluation as AiEvaluationResult | undefined,
    violationCount: Number(data.violationCount ?? 0),
    isLockedByViolation: Boolean(data.isLockedByViolation),
    durationSecondsUsed: Number(data.durationSecondsUsed ?? 0),
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export async function createExamSession(
  sessionId: string,
  studentName: string,
  studentClass: string,
  nisn: string
): Promise<void> {
  const docPath = `exam_sessions/${sessionId}`;
  try {
    await setDoc(doc(db, 'exam_sessions', sessionId), {
      sessionId,
      studentName: studentName.trim().slice(0, 100),
      studentClass: studentClass.trim().slice(0, 40),
      nisn: nisn.trim().replace(/\D/g, '').slice(0, 20),
      status: 'in_progress',
      mcAnswers: {},
      essayAnswers: {},
      mcScore: 0,
      essayScore: 0,
      totalScore: 0,
      predicate: '',
      literacyScore: 0,
      numeracyScore: 0,
      violationCount: 0,
      isLockedByViolation: false,
      durationSecondsUsed: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function getExamSession(
  sessionId: string
): Promise<ExamSessionRecord | null> {
  const docPath = `exam_sessions/${sessionId}`;
  try {
    const snap = await getDoc(doc(db, 'exam_sessions', sessionId));
    if (!snap.exists()) return null;
    return mapDocToExamSession(snap.id, snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function updateExamProgress(
  sessionId: string,
  params: {
    mcAnswers: Record<string, McOptionKey>;
    essayAnswers: Record<string, string>;
    violationCount: number;
    isLockedByViolation: boolean;
    durationSecondsUsed: number;
  }
): Promise<void> {
  const docPath = `exam_sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'exam_sessions', sessionId), {
      mcAnswers: sanitizeMcAnswers(params.mcAnswers),
      essayAnswers: sanitizeEssayAnswers(params.essayAnswers),
      violationCount: Math.max(0, Math.min(3, Math.floor(params.violationCount))),
      isLockedByViolation: Boolean(params.isLockedByViolation),
      durationSecondsUsed: Math.max(
        0,
        Math.min(14400, Math.floor(params.durationSecondsUsed))
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function logExamViolation(
  sessionId: string,
  params: {
    violationId: string;
    type: ViolationType;
    description: string;
    occurrenceNumber: number;
  }
): Promise<void> {
  const docPath = `exam_sessions/${sessionId}/violations/${params.violationId}`;
  try {
    await setDoc(
      doc(db, 'exam_sessions', sessionId, 'violations', params.violationId),
      {
        sessionId,
        type: params.type,
        description: params.description.slice(0, 250),
        occurrenceNumber: Math.max(
          1,
          Math.min(3, Math.floor(params.occurrenceNumber))
        ),
        createdAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function submitExamResult(
  sessionId: string,
  params: {
    status: 'completed' | 'auto_submitted';
    mcAnswers: Record<string, McOptionKey>;
    essayAnswers: Record<string, string>;
    mcScore: number;
    essayScore: number;
    totalScore: number;
    predicate: string;
    literacyScore: number;
    numeracyScore: number;
    aiEvaluation: AiEvaluationResult;
    violationCount: number;
    isLockedByViolation: boolean;
    durationSecondsUsed: number;
  }
): Promise<void> {
  const docPath = `exam_sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'exam_sessions', sessionId), {
      status: params.status,
      mcAnswers: sanitizeMcAnswers(params.mcAnswers),
      essayAnswers: sanitizeEssayAnswers(params.essayAnswers),
      mcScore: Math.max(0, Math.min(50, params.mcScore)),
      essayScore: Math.max(0, Math.min(50, params.essayScore)),
      totalScore: Math.max(0, Math.min(100, params.totalScore)),
      predicate: params.predicate.slice(0, 50),
      literacyScore: Math.max(0, Math.min(100, params.literacyScore)),
      numeracyScore: Math.max(0, Math.min(100, params.numeracyScore)),
      aiEvaluation: {
        hasil_esai: params.aiEvaluation.hasil_esai.slice(0, 5),
        evaluasi_keseluruhan:
          params.aiEvaluation.evaluasi_keseluruhan.slice(0, 3900),
      },
      violationCount: Math.max(0, Math.min(3, Math.floor(params.violationCount))),
      isLockedByViolation: Boolean(params.isLockedByViolation),
      durationSecondsUsed: Math.max(
        0,
        Math.min(14400, Math.floor(params.durationSecondsUsed))
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export function subscribeAllExamSessions(
  onData: (sessions: ExamSessionRecord[]) => void,
  onError: (err: Error) => void
) {
  const path = 'exam_sessions';
  const q = query(collection(db, path), orderBy('updatedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapDocToExamSession(d.id, d.data())
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeSessionViolations(
  sessionId: string,
  onData: (logs: ViolationLogItem[]) => void,
  onError: (err: Error) => void
) {
  const path = `exam_sessions/${sessionId}/violations`;
  const q = query(
    collection(db, 'exam_sessions', sessionId, 'violations'),
    orderBy('occurrenceNumber', 'asc')
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ViolationLogItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sessionId: String(data.sessionId ?? sessionId),
          type: (data.type as ViolationType) ?? 'tab_switch',
          description: String(data.description ?? ''),
          occurrenceNumber: Number(data.occurrenceNumber ?? 1),
          createdAtMs: timestampToMs(data.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function deleteExamSession(sessionId: string): Promise<void> {
  const docPath = `exam_sessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'exam_sessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
