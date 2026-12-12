import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import bundledFirebaseConfig from '../../firebase-applet-config.json';

const LEGACY_STARTER_PROJECT_ID = 'splendid-apogee-02w8r';
const LEGACY_STARTER_DATABASE_ID = 'ai-studio-a2a04d59-63cf-40bc-a14d-cac93860774f';

function cleanClientEnv(value: string | undefined): string {
  const trimmed = (value || '').trim();
  if (!trimmed || /^(MY_|YOUR_|REPLACE_|<.+>|remixed-project-id)/i.test(trimmed)) {
    return '';
  }
  return trimmed;
}

const bundledProjectIdRaw = cleanClientEnv(bundledFirebaseConfig.projectId);
const bundledDatabaseIdRaw = cleanClientEnv(bundledFirebaseConfig.firestoreDatabaseId);
const isLegacyBundledProject = bundledProjectIdRaw === LEGACY_STARTER_PROJECT_ID;
const safeBundledDatabaseId =
  bundledDatabaseIdRaw && bundledDatabaseIdRaw !== LEGACY_STARTER_DATABASE_ID
    ? bundledDatabaseIdRaw
    : '';

const envProjectId = cleanClientEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const envApiKey = cleanClientEnv(import.meta.env.VITE_FIREBASE_API_KEY);
const envAuthDomain = cleanClientEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
const envAppId = cleanClientEnv(import.meta.env.VITE_FIREBASE_APP_ID);
const envStorageBucket = cleanClientEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET);
const envMessagingSenderId = cleanClientEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID);
const envDatabaseId = cleanClientEnv(import.meta.env.VITE_FIREBASE_DATABASE_ID);

const canUseBundledConfig = !isLegacyBundledProject && Boolean(bundledProjectIdRaw);

const resolvedFirebaseConfig = {
  apiKey: envApiKey || (canUseBundledConfig ? cleanClientEnv(bundledFirebaseConfig.apiKey) : ''),
  authDomain:
    envAuthDomain || (canUseBundledConfig ? cleanClientEnv(bundledFirebaseConfig.authDomain) : ''),
  projectId: envProjectId || (canUseBundledConfig ? bundledProjectIdRaw : ''),
  appId: envAppId || (canUseBundledConfig ? cleanClientEnv(bundledFirebaseConfig.appId) : ''),
  storageBucket:
    envStorageBucket ||
    (canUseBundledConfig ? cleanClientEnv(bundledFirebaseConfig.storageBucket) : ''),
  messagingSenderId:
    envMessagingSenderId ||
    (canUseBundledConfig ? cleanClientEnv(bundledFirebaseConfig.messagingSenderId) : ''),
};

const resolvedFirestoreDatabaseId =
  envDatabaseId || (canUseBundledConfig && safeBundledDatabaseId ? safeBundledDatabaseId : '(default)');

const missingClientFirebaseVars: string[] = [];
if (!resolvedFirebaseConfig.apiKey) missingClientFirebaseVars.push('VITE_FIREBASE_API_KEY');
if (!resolvedFirebaseConfig.authDomain) missingClientFirebaseVars.push('VITE_FIREBASE_AUTH_DOMAIN');
if (!resolvedFirebaseConfig.projectId) missingClientFirebaseVars.push('VITE_FIREBASE_PROJECT_ID');
if (!resolvedFirebaseConfig.appId) missingClientFirebaseVars.push('VITE_FIREBASE_APP_ID');
if (!resolvedFirebaseConfig.messagingSenderId) {
  missingClientFirebaseVars.push('VITE_FIREBASE_MESSAGING_SENDER_ID');
}

if (missingClientFirebaseVars.length > 0) {
  console.warn(
    `[Bhritak Bandhu] Missing Firebase web configuration variables: ${missingClientFirebaseVars.join(', ')}`,
  );
}

const app = initializeApp(resolvedFirebaseConfig);
export const db =
  resolvedFirestoreDatabaseId && resolvedFirestoreDatabaseId !== '(default)'
    ? getFirestore(app, resolvedFirestoreDatabaseId)
    : getFirestore(app);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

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
  path: string | null,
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
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
