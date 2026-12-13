import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  type Auth,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createResilientAuth(): Auth {
  if (typeof window === 'undefined') {
    return getAuth(app);
  }
  let isEmbeddedIframe = false;
  try {
    isEmbeddedIframe = window.self !== window.top;
  } catch {
    isEmbeddedIframe = true;
  }
  try {
    return initializeAuth(app, {
      persistence: isEmbeddedIframe
        ? [browserLocalPersistence, browserSessionPersistence, inMemoryPersistence]
        : [
            indexedDBLocalPersistence,
            browserLocalPersistence,
            browserSessionPersistence,
            inMemoryPersistence,
          ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    // Already initialized (e.g. Fast Refresh / HMR)
    return getAuth(app);
  }
}

// CRITICAL: Pass firebaseConfig.firestoreDatabaseId so Firestore targets the provisioned database
const PROVISIONED_FIRESTORE_DATABASE_ID =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId ||
  'ai-studio-wwmedoptestwebpo-1a17df35-d0f9-44f5-aa35-1017a07af89a';

function createResilientFirestore(): Firestore {
  if (typeof window === 'undefined') {
    return getFirestore(app, PROVISIONED_FIRESTORE_DATABASE_ID);
  }
  try {
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      PROVISIONED_FIRESTORE_DATABASE_ID
    );
  } catch {
    // Already initialized (e.g. Fast Refresh / HMR)
    return getFirestore(app, PROVISIONED_FIRESTORE_DATABASE_ID);
  }
}

export const db = createResilientFirestore();
export const auth = createResilientAuth();

export const GOOGLE_SHEETS_SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope(GOOGLE_SHEETS_SCOPE);
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function createGoogleSheetsProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope(GOOGLE_SHEETS_SCOPE);
  provider.setCustomParameters({ prompt: 'consent select_account' });
  return provider;
}

export const MASTER_ZET_FIREBASE_EMAIL = 'jonathan.s.catalla@gmail.com';
export const MASTER_ZET_FIREBASE_EMAILS = new Set([
  'jonathan.s.catalla@gmail.com',
  'jonathanedenwwmedop@gmail.com',
]);

export function isBootstrappedMasterZetEmail(email: string | null | undefined): boolean {
  return MASTER_ZET_FIREBASE_EMAILS.has((email ?? '').trim().toLowerCase());
}

// Blueprint-synchronized validation constants (matching firebase-blueprint.json)
export const BLUEPRINT_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const BLUEPRINT_LIMITS = {
  id: 128,
  email: 200,
  displayName: 140,
  profileDisplayName: 160,
  homeParish: 160,
  memberStatus: 64,
  activeBoardRole: 100,
  phone: 40,
  homeAddress: 300,
  dietaryRestrictions: 300,
  medicalMobilityNotes: 400,
  emergencyContactName: 120,
  memorialNotes: 500,
  weekendTitle: 160,
  venueName: 160,
  venueAddress: 240,
  dateString: 40,
  weekendCode: 64,
  ledgerCategory: 80,
  ledgerDescription: 240,
  safeguardingSummary: 2000,
  loveCircleName: 140,
  meetingCadence: 140,
  lcdjTopic: 240,
  eventTitle: 160,
  eventVenue: 200,
  timeSlot: 64,
  messengerName: 120,
  paymentReference: 100,
  roomAssignment: 40,
  milestoneTag: 80,
  taskTitle: 180,
  remarks: 600,
  pastoralNotes: 1000,
  batchLabel: 140,
  eventTheme: 240,
  readinessNotes: 1000,
  checkInMessage: 600,
  vicariate: 120,
  welcomeNotes: 1000,
  careSummary: 1200,
  eventDescription: 1000,
  volunteerNotes: 600,
  slotHour: 64,
  loveLetterText: 5000,
  generalArea: 140,
  amountOrScope: 160,
  giftNotes: 500,
  logisticsNotes: 400,
  maxFlaggedPillars: 4,
  maxUidList: 20,
  maxAttendeeList: 60,
  maxCircleMembers: 80,
  maxEventRsvps: 200,
  maxCheckInLogs: 30,
  maxTalksCovered: 15,
} as const;

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'doc'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, BLUEPRINT_LIMITS.id);
  if (cleaned.length >= 1 && BLUEPRINT_ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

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

let connectionTested = false;

/**
 * Startup connectivity check to detect offline or misconfigured Firestore early.
 */
export async function testConnection(): Promise<void> {
  if (connectionTested || typeof window === 'undefined') return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
