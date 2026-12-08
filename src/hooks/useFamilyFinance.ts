import { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import {
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { createSafeId, getTodayISO } from '../lib/formatters';
import {
  Budget,
  BudgetGroup,
  ChatTopic,
  DEFAULT_MEMBER_LABELS,
  Family,
  FamilyInvite,
  FamilyMessage,
  Goal,
  GoalKind,
  STARTER_BUDGETS,
  STARTER_GOALS,
  Transaction,
  TransactionType,
  UserProfile,
} from '../types/finance';

export interface NewTransactionInput {
  type: TransactionType;
  category: string;
  amount: number;
  date: string;
  memberName: string;
  account: string;
  note: string;
  goalId: string;
}

export interface NewBudgetInput {
  category: string;
  limitAmount: number;
  alertThreshold: number;
  group: BudgetGroup;
}

export interface NewGoalInput {
  title: string;
  kind: GoalKind;
  instrument: string;
  targetAmount: number;
  currentAmount: number;
  monthlyTarget: number;
  expectedAnnualReturn: number;
  targetDate: string;
}

export interface NewMessageInput {
  text: string;
  topic: ChatTopic;
  senderRole: string;
  relatedAmount: number;
}

export function useFamilyFinance() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorDomain, setAuthErrorDomain] = useState<string | null>(null);
  const [appError, setAppError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [messages, setMessages] = useState<FamilyMessage[]>([]);
  const [activeInvite, setActiveInvite] = useState<FamilyInvite | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  // 1. Auth State Observer & Profile/Family Bootstrap
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setProfile(null);
        setFamily(null);
        setTransactions([]);
        setBudgets([]);
        setGoals([]);
        setMessages([]);
        return;
      }

      setLoadingData(true);
      try {
        const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
        if (!userSnap.exists()) {
          const familyId = `fam_${currentUser.uid}`.slice(0, 128);
          const batch = writeBatch(db);
          const safeDisplayName = (currentUser.displayName || 'Anggota Keluarga').slice(0, 80);
          const safeEmail = (currentUser.email || 'keluarga@local.app').slice(0, 160);

          batch.set(doc(db, 'users', currentUser.uid), {
            uid: currentUser.uid,
            displayName: safeDisplayName,
            email: safeEmail,
            familyId,
            memberRole: DEFAULT_MEMBER_LABELS[0],
            reminderEnabled: true,
            reminderTime: '20:00',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          batch.set(doc(db, 'families', familyId), {
            id: familyId,
            name: 'Keluarga Harmoni',
            ownerId: currentUser.uid,
            memberUids: [currentUser.uid],
            memberLabels: DEFAULT_MEMBER_LABELS,
            monthlyIncomeTarget: 12000000,
            needsRatio: 50,
            wantsRatio: 30,
            savingInvestRatio: 20,
            currency: 'IDR',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await batch.commit();
        }
      } catch (err) {
        setAppError(err instanceof Error ? err.message : 'Gagal menyiapkan profil keluarga.');
      } finally {
        setLoadingData(false);
      }
    });

    return unsubscribe;
  }, []);

  // 2. Live Profile Listener
  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}`;
    const unsubscribe = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
    return unsubscribe;
  }, [authReady, user]);

  // 3. Live Family + Subcollection Listeners (transactions, budgets, goals)
  const familyId = profile?.familyId ?? null;

  useEffect(() => {
    if (!authReady || !user || !familyId) return;

    setFamily(null);
    setTransactions([]);
    setBudgets([]);
    setGoals([]);
    setMessages([]);
    setActiveInvite(null);

    const familyPath = `families/${familyId}`;
    const unsubFamily = onSnapshot(
      doc(db, 'families', familyId),
      (snap) => {
        if (snap.exists()) {
          setFamily(snap.data() as Family);
          setLastSyncedAt(new Date());
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, familyPath)
    );

    const txPath = `families/${familyId}/transactions`;
    const txQuery = query(
      collection(db, txPath),
      orderBy('date', 'desc'),
      limit(1500)
    );
    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        setTransactions(snap.docs.map((d) => d.data() as Transaction));
        setLastSyncedAt(new Date());
      },
      (err) => handleFirestoreError(err, OperationType.LIST, txPath)
    );

    const budgetPath = `families/${familyId}/budgets`;
    const budgetQuery = query(collection(db, budgetPath), limit(100));
    const unsubBudgets = onSnapshot(
      budgetQuery,
      (snap) => {
        setBudgets(snap.docs.map((d) => d.data() as Budget));
        setLastSyncedAt(new Date());
      },
      (err) => handleFirestoreError(err, OperationType.LIST, budgetPath)
    );

    const goalPath = `families/${familyId}/goals`;
    const goalQuery = query(collection(db, goalPath), limit(50));
    const unsubGoals = onSnapshot(
      goalQuery,
      (snap) => {
        setGoals(snap.docs.map((d) => d.data() as Goal));
        setLastSyncedAt(new Date());
      },
      (err) => handleFirestoreError(err, OperationType.LIST, goalPath)
    );

    const invitePath = 'familyInvites';
    const inviteQuery = query(
      collection(db, invitePath),
      where('ownerId', '==', user.uid),
      limit(3)
    );
    const unsubInvites = onSnapshot(
      inviteQuery,
      (snap) => {
        const match = snap.docs
          .map((d) => d.data() as FamilyInvite)
          .find((inv) => inv.familyId === familyId);
        setActiveInvite(match ?? null);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, invitePath)
    );

    const msgPath = `families/${familyId}/messages`;
    const msgQuery = query(
      collection(db, msgPath),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const unsubMessages = onSnapshot(
      msgQuery,
      (snap) => {
        const getTimeMs = (val: unknown): number => {
          if (val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
            return (val as { toMillis: () => number }).toMillis();
          }
          if (val instanceof Date) return val.getTime();
          return Date.now();
        };
        const sorted = snap.docs
          .map((d) => d.data() as FamilyMessage)
          .sort((a, b) => getTimeMs(a.createdAt) - getTimeMs(b.createdAt));
        setMessages(sorted);
        setLastSyncedAt(new Date());
      },
      (err) => handleFirestoreError(err, OperationType.LIST, msgPath)
    );

    return () => {
      unsubFamily();
      unsubTx();
      unsubBudgets();
      unsubGoals();
      unsubInvites();
      unsubMessages();
    };
  }, [authReady, user, familyId]);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthErrorDomain(null);
    try {
      if (Capacitor.isNativePlatform()) {
        const isCancelError = (err: unknown): boolean => {
          const msg = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
          return (
            msg.includes('12501') ||
            msg.includes('12502') ||
            msg.includes('canceled') ||
            msg.includes('cancelled') ||
            msg.includes('user_canceled')
          );
        };

        let result;
        try {
          // Classic Google Sign-In Intent works reliably from Android 6.0 (API 23) through Android 15/16
          // and avoids "Your device doesn't support credential manager" on lower-spec or older devices.
          result = await FirebaseAuthentication.signInWithGoogle({
            skipNativeAuth: true,
            useCredentialManager: false,
          });
        } catch (classicErr) {
          if (isCancelError(classicErr)) {
            throw classicErr;
          }
          // Fallback to Credential Manager if classic sign-in encounters an issue on newer Android builds
          result = await FirebaseAuthentication.signInWithGoogle({
            skipNativeAuth: true,
            useCredentialManager: true,
          });
        }

        const idToken = result.credential?.idToken;
        if (!idToken) {
          throw new Error('Token akun Google tidak diterima dari perangkat Android.');
        }
        const credential = GoogleAuthProvider.credential(idToken);
        await signInWithCredential(auth, credential);
        return;
      }

      await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      const rawMessage = err instanceof Error ? err.message : String(err ?? '');
      const lowerRaw = rawMessage.toLowerCase();
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/unauthorized-domain' || rawMessage.includes('auth/unauthorized-domain')) {
        setAuthErrorDomain(currentHost || null);
        setAuthError(
          `Domain "${currentHost || 'aplikasi ini'}" belum diizinkan di Firebase Authentication. Tambahkan domain ini di Firebase Console → Authentication → Settings → Authorized domains.`
        );
        return;
      }

      if (
        code === 'auth/popup-blocked' ||
        rawMessage.includes('auth/popup-blocked')
      ) {
        setAuthError(
          'Pop-up login Google diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba masuk lagi.'
        );
        return;
      }

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        lowerRaw.includes('12501') ||
        lowerRaw.includes('12502') ||
        lowerRaw.includes('canceled') ||
        lowerRaw.includes('cancelled')
      ) {
        setAuthError('Proses masuk dengan Google dibatalkan.');
        return;
      }

      if (
        lowerRaw.includes('credential manager') ||
        lowerRaw.includes('play services') ||
        lowerRaw.includes('service_missing') ||
        lowerRaw.includes('service_version_update_required')
      ) {
        setAuthError(
          'Layanan Google Play di perangkat ini perlu diperbarui atau belum aktif. Pastikan Google Play Services aktif dan terpasang akun Google di Pengaturan HP.'
        );
        return;
      }

      if (
        rawMessage.includes('10:') ||
        rawMessage.includes('[16]') ||
        lowerRaw.includes('reauth failed') ||
        lowerRaw.includes('developer error') ||
        lowerRaw.includes('no credentials available')
      ) {
        setAuthError(
          'Autentikasi Google Android ditolak (pastikan aplikasi id.sakurumah.keuangan beserta Debug SHA-1 terbaru dari GitHub Actions sudah didaftarkan di Firebase Console → Project Settings → Your apps). Jika menggunakan akun sekolah/kantor, coba akun @gmail.com biasa.'
        );
        return;
      }

      setAuthError(rawMessage || 'Gagal masuk dengan akun Google.');
    }
  }, []);

  const logout = useCallback(async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await FirebaseAuthentication.signOut();
      } catch {
        // Ignore native signOut cleanup failures
      }
    }
    await signOut(auth);
  }, []);

  const addTransaction = useCallback(
    async (input: NewTransactionInput) => {
      if (!user || !familyId) return;
      const txId = createSafeId('tx');
      const txPath = `families/${familyId}/transactions/${txId}`;
      const cleanDate = input.date || getTodayISO();
      const monthKey = cleanDate.slice(0, 7);
      const safeAmount = Math.max(1, Math.round(input.amount));

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'families', familyId, 'transactions', txId), {
          id: txId,
          familyId,
          type: input.type,
          category: input.category.slice(0, 60),
          amount: safeAmount,
          date: cleanDate,
          monthKey,
          memberName: input.memberName.slice(0, 40),
          account: input.account.slice(0, 40),
          note: input.note.slice(0, 200),
          goalId: input.goalId.slice(0, 128),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (input.goalId && (input.type === 'saving' || input.type === 'investment')) {
          const targetGoal = goals.find((g) => g.id === input.goalId);
          if (targetGoal) {
            batch.update(doc(db, 'families', familyId, 'goals', input.goalId), {
              currentAmount: increment(safeAmount),
              updatedAt: serverTimestamp(),
            });
          }
        }

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, txPath);
      }
    },
    [user, familyId, goals]
  );

  const updateTransaction = useCallback(
    async (tx: Transaction, updates: NewTransactionInput) => {
      if (!user || !familyId) return;
      const txPath = `families/${familyId}/transactions/${tx.id}`;
      const cleanDate = updates.date || tx.date;
      const monthKey = cleanDate.slice(0, 7);
      const safeAmount = Math.max(1, Math.round(updates.amount));

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'families', familyId, 'transactions', tx.id), {
          type: updates.type,
          category: updates.category.slice(0, 60),
          amount: safeAmount,
          date: cleanDate,
          monthKey,
          memberName: updates.memberName.slice(0, 40),
          account: updates.account.slice(0, 40),
          note: updates.note.slice(0, 200),
          goalId: updates.goalId.slice(0, 128),
          updatedAt: serverTimestamp(),
        });

        // Adjust goal balance accurately if linked
        if (tx.goalId && tx.goalId === updates.goalId) {
          const goal = goals.find((g) => g.id === tx.goalId);
          if (goal) {
            const delta = safeAmount - tx.amount;
            batch.update(doc(db, 'families', familyId, 'goals', goal.id), {
              currentAmount: Math.max(0, goal.currentAmount + delta),
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          if (tx.goalId) {
            const oldGoal = goals.find((g) => g.id === tx.goalId);
            if (oldGoal) {
              batch.update(doc(db, 'families', familyId, 'goals', oldGoal.id), {
                currentAmount: Math.max(0, oldGoal.currentAmount - tx.amount),
                updatedAt: serverTimestamp(),
              });
            }
          }
          if (
            updates.goalId &&
            (updates.type === 'saving' || updates.type === 'investment')
          ) {
            const newGoal = goals.find((g) => g.id === updates.goalId);
            if (newGoal) {
              batch.update(doc(db, 'families', familyId, 'goals', newGoal.id), {
                currentAmount: newGoal.currentAmount + safeAmount,
                updatedAt: serverTimestamp(),
              });
            }
          }
        }

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, txPath);
      }
    },
    [user, familyId, goals]
  );

  const deleteTransaction = useCallback(
    async (tx: Transaction) => {
      if (!user || !familyId) return;
      const txPath = `families/${familyId}/transactions/${tx.id}`;
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'families', familyId, 'transactions', tx.id));
        if (tx.goalId) {
          const linkedGoal = goals.find((g) => g.id === tx.goalId);
          if (linkedGoal) {
            batch.update(doc(db, 'families', familyId, 'goals', linkedGoal.id), {
              currentAmount: Math.max(0, linkedGoal.currentAmount - tx.amount),
              updatedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, txPath);
      }
    },
    [user, familyId, goals]
  );

  const saveBudget = useCallback(
    async (input: NewBudgetInput, existingBudget?: Budget) => {
      if (!user || !familyId) return;
      const budgetId = existingBudget ? existingBudget.id : createSafeId('bdg');
      const budgetPath = `families/${familyId}/budgets/${budgetId}`;

      try {
        if (existingBudget) {
          await updateDoc(doc(db, 'families', familyId, 'budgets', budgetId), {
            category: input.category.slice(0, 60),
            limitAmount: Math.max(1, Math.round(input.limitAmount)),
            alertThreshold: Math.min(100, Math.max(50, Math.round(input.alertThreshold))),
            group: input.group,
            isActive: true,
            updatedAt: serverTimestamp(),
          });
        } else {
          const batch = writeBatch(db);
          batch.set(doc(db, 'families', familyId, 'budgets', budgetId), {
            id: budgetId,
            familyId,
            category: input.category.slice(0, 60),
            limitAmount: Math.max(1, Math.round(input.limitAmount)),
            alertThreshold: Math.min(100, Math.max(50, Math.round(input.alertThreshold))),
            group: input.group,
            isActive: true,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingBudget ? OperationType.UPDATE : OperationType.CREATE,
          budgetPath
        );
      }
    },
    [user, familyId]
  );

  const deleteBudget = useCallback(
    async (budgetId: string) => {
      if (!user || !familyId) return;
      const path = `families/${familyId}/budgets/${budgetId}`;
      try {
        await deleteDoc(doc(db, 'families', familyId, 'budgets', budgetId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user, familyId]
  );

  const saveGoal = useCallback(
    async (input: NewGoalInput, existingGoal?: Goal) => {
      if (!user || !familyId) return;
      const goalId = existingGoal ? existingGoal.id : createSafeId('goal');
      const path = `families/${familyId}/goals/${goalId}`;

      try {
        if (existingGoal) {
          await updateDoc(doc(db, 'families', familyId, 'goals', goalId), {
            title: input.title.slice(0, 80),
            kind: input.kind,
            instrument: input.instrument.slice(0, 60),
            targetAmount: Math.max(1, Math.round(input.targetAmount)),
            currentAmount: Math.max(0, Math.round(input.currentAmount)),
            monthlyTarget: Math.max(0, Math.round(input.monthlyTarget)),
            expectedAnnualReturn: Math.min(100, Math.max(0, input.expectedAnnualReturn)),
            targetDate: input.targetDate,
            updatedAt: serverTimestamp(),
          });
        } else {
          const batch = writeBatch(db);
          batch.set(doc(db, 'families', familyId, 'goals', goalId), {
            id: goalId,
            familyId,
            title: input.title.slice(0, 80),
            kind: input.kind,
            instrument: input.instrument.slice(0, 60),
            targetAmount: Math.max(1, Math.round(input.targetAmount)),
            currentAmount: Math.max(0, Math.round(input.currentAmount)),
            monthlyTarget: Math.max(0, Math.round(input.monthlyTarget)),
            expectedAnnualReturn: Math.min(100, Math.max(0, input.expectedAnnualReturn)),
            targetDate: input.targetDate,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        }
      } catch (err) {
        handleFirestoreError(
          err,
          existingGoal ? OperationType.UPDATE : OperationType.CREATE,
          path
        );
      }
    },
    [user, familyId]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      if (!user || !familyId) return;
      const path = `families/${familyId}/goals/${goalId}`;
      try {
        await deleteDoc(doc(db, 'families', familyId, 'goals', goalId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user, familyId]
  );

  const updateFamilySettings = useCallback(
    async (updates: {
      name: string;
      memberLabels: string[];
      monthlyIncomeTarget: number;
      needsRatio: number;
      wantsRatio: number;
      savingInvestRatio: number;
    }) => {
      if (!user || !familyId) return;
      const path = `families/${familyId}`;
      const cleanLabels = Array.from(
        new Set(
          updates.memberLabels
            .map((m) => m.trim().slice(0, 30))
            .filter(Boolean)
        )
      ).slice(0, 10);
      try {
        await updateDoc(doc(db, 'families', familyId), {
          name: updates.name.slice(0, 80),
          memberLabels: cleanLabels.length > 0 ? cleanLabels : DEFAULT_MEMBER_LABELS,
          monthlyIncomeTarget: Math.max(0, Math.round(updates.monthlyIncomeTarget)),
          needsRatio: updates.needsRatio,
          wantsRatio: updates.wantsRatio,
          savingInvestRatio: updates.savingInvestRatio,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, familyId]
  );

  const updateFamilyMemberLabels = useCallback(
    async (memberLabels: string[]) => {
      if (!user || !familyId) return;
      const path = `families/${familyId}`;
      const cleanLabels = Array.from(
        new Set(
          memberLabels
            .map((m) => m.trim().slice(0, 30))
            .filter(Boolean)
        )
      ).slice(0, 10);
      if (cleanLabels.length === 0) return;
      try {
        await updateDoc(doc(db, 'families', familyId), {
          memberLabels: cleanLabels,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user, familyId]
  );

  const updateUserMemberRole = useCallback(
    async (memberRole: string) => {
      if (!user) return;
      const cleanRole = memberRole.trim().slice(0, 40);
      if (!cleanRole) return;
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          memberRole: cleanRole,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const updateReminderPreferences = useCallback(
    async (reminderEnabled: boolean, reminderTime: string) => {
      if (!user) return;
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          reminderEnabled,
          reminderTime,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const applyStarterPlan = useCallback(async () => {
    if (!user || !familyId) return;
    const path = `families/${familyId}/starter`;
    try {
      const batch = writeBatch(db);
      if (budgets.length === 0) {
        for (const item of STARTER_BUDGETS) {
          const bId = createSafeId('bdg');
          batch.set(doc(db, 'families', familyId, 'budgets', bId), {
            id: bId,
            familyId,
            category: item.category,
            limitAmount: item.limitAmount,
            alertThreshold: item.alertThreshold,
            group: item.group,
            isActive: true,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (goals.length === 0) {
        for (const item of STARTER_GOALS) {
          const gId = createSafeId('goal');
          batch.set(doc(db, 'families', familyId, 'goals', gId), {
            id: gId,
            familyId,
            title: item.title,
            kind: item.kind,
            instrument: item.instrument,
            targetAmount: item.targetAmount,
            currentAmount: item.currentAmount,
            monthlyTarget: item.monthlyTarget,
            expectedAnnualReturn: item.expectedAnnualReturn,
            targetDate: item.targetDate,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }, [user, familyId, budgets.length, goals.length]);

  const createInviteCode = useCallback(async (): Promise<string | null> => {
    if (!user || !family) return null;
    const code = `SAKU${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const path = `familyInvites/${code}`;
    try {
      await setDoc(doc(db, 'familyInvites', code), {
        code,
        familyId: family.id,
        familyName: family.name.slice(0, 80),
        ownerId: user.uid,
        createdAt: serverTimestamp(),
      });
      return code;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }, [user, family]);

  const joinFamilyByCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      if (!user) return { ok: false, message: 'Silakan masuk terlebih dahulu.' };
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (!code || code.length < 4) {
        return { ok: false, message: 'Kode undangan tidak valid.' };
      }
      const invitePath = `familyInvites/${code}`;
      try {
        const inviteSnap = await getDoc(doc(db, 'familyInvites', code));
        if (!inviteSnap.exists()) {
          return { ok: false, message: 'Kode keluarga tidak ditemukan.' };
        }
        const invite = inviteSnap.data() as FamilyInvite;
        if (invite.familyId === familyId) {
          return { ok: false, message: 'Akun Anda sudah terhubung di keluarga ini.' };
        }
        // Check whether user is already in target family's memberUids (allowed only if already a member)
        let alreadyInMemberUids = false;
        try {
          const targetFamSnap = await getDoc(doc(db, 'families', invite.familyId));
          if (targetFamSnap.exists()) {
            const existingMembers = (targetFamSnap.data() as Family).memberUids ?? [];
            alreadyInMemberUids = existingMembers.includes(user.uid);
          }
        } catch {
          alreadyInMemberUids = false;
        }

        const batch = writeBatch(db);
        if (!alreadyInMemberUids) {
          batch.update(doc(db, 'families', invite.familyId), {
            memberUids: arrayUnion(user.uid),
            lastInviteCode: code,
            updatedAt: serverTimestamp(),
          });
        }
        batch.update(doc(db, 'users', user.uid), {
          familyId: invite.familyId,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return {
          ok: true,
          message: `Berhasil bergabung ke ${invite.familyName} secara realtime.`,
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, invitePath);
      }
    },
    [user, familyId]
  );

  const sendFamilyMessage = useCallback(
    async (input: NewMessageInput) => {
      if (!user || !familyId) return;
      const cleanText = input.text.trim().slice(0, 500);
      if (!cleanText) return;
      const msgId = createSafeId('msg');
      const msgPath = `families/${familyId}/messages/${msgId}`;
      const safeName = (profile?.displayName || user.displayName || 'Anggota').slice(0, 80);
      const safeRole = (input.senderRole || 'Keluarga').slice(0, 40);
      const safeAmount = Math.max(
        0,
        Math.min(100_000_000_000, Math.round(input.relatedAmount || 0))
      );

      try {
        await setDoc(doc(db, 'families', familyId, 'messages', msgId), {
          id: msgId,
          familyId,
          senderUid: user.uid,
          senderName: safeName,
          senderRole: safeRole,
          text: cleanText,
          topic: input.topic,
          relatedAmount: safeAmount,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, msgPath);
      }
    },
    [user, familyId, profile?.displayName]
  );

  const deleteFamilyMessage = useCallback(
    async (messageId: string) => {
      if (!user || !familyId) return;
      const msgPath = `families/${familyId}/messages/${messageId}`;
      try {
        await deleteDoc(doc(db, 'families', familyId, 'messages', messageId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, msgPath);
      }
    },
    [user, familyId]
  );

  return {
    user,
    authReady,
    loadingData,
    authError,
    authErrorDomain,
    appError,
    clearAppError: () => setAppError(null),
    profile,
    family,
    transactions,
    budgets,
    goals,
    messages,
    activeInvite,
    lastSyncedAt,
    loginWithGoogle,
    logout,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    saveBudget,
    deleteBudget,
    saveGoal,
    deleteGoal,
    updateFamilySettings,
    updateFamilyMemberLabels,
    updateUserMemberRole,
    updateReminderPreferences,
    applyStarterPlan,
    createInviteCode,
    joinFamilyByCode,
    sendFamilyMessage,
    deleteFamilyMessage,
  };
}
