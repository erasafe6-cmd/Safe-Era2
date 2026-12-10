import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Briefcase,
  Camera,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  isUserAdmin,
  OperationType,
  serverTimestamp,
  updateProfile,
  type User,
} from '../lib/firebase';
import type { IssuedCredential, UserProfile } from '../types/platform';
import { mapCredentialsToEarnedStickerKeys } from '../services/courseStickerMapping';
import { resolveMembershipLevelFromStickers } from '../services/membershipLevelService';
import { resolveUserMemberId, syncUserMemberRecord } from '../utils/memberDirectory';

interface SubscriberProfileModalProps {
  open: boolean;
  user: User;
  profile: UserProfile | null;
  studentCode: string;
  credentials: IssuedCredential[];
  onClose: () => void;
  onSaved: (updatedProfile: UserProfile, syncedCredentialsCount: number) => void;
}

const USER_PHOTO_KEY = 'safe_era_user_photo';
const ENGLISH_NAME_KEY = 'safe_era_english_name';
const MAX_PHOTO_DATA_URL_LENGTH = 230000;

function compressImageToDataUrl(img: HTMLImageElement): string {
  const attempts: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 420, quality: 0.86 },
    { maxDim: 360, quality: 0.78 },
    { maxDim: 300, quality: 0.68 },
    { maxDim: 240, quality: 0.58 },
  ];

  for (const attempt of attempts) {
    const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
    if (dataUrl.length <= MAX_PHOTO_DATA_URL_LENGTH) {
      return dataUrl;
    }
  }
  return '';
}

export function SubscriberProfileModal({
  open,
  user,
  profile,
  studentCode,
  credentials,
  onClose,
  onSaved,
}: SubscriberProfileModalProps) {
  const [arabicName, setArabicName] = useState('');
  const [englishName, setEnglishName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    let storedEnglish = '';
    let storedPhoto = '';
    try {
      storedEnglish = localStorage.getItem(ENGLISH_NAME_KEY) || '';
      storedPhoto = localStorage.getItem(USER_PHOTO_KEY) || '';
    } catch {
      // Ignore storage access errors
    }

    setArabicName(profile?.displayName || user.displayName || user.email?.split('@')[0] || '');
    setEnglishName(profile?.englishName || storedEnglish || '');
    setJobTitle(profile?.jobTitle || '');
    setSpecialty(profile?.specialty || 'السلامة والصحة المهنية');
    setPhotoUrl(profile?.photoUrl || storedPhoto || '');
  }, [open, profile, user]);

  if (!open) return null;

  function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('يرجى اختيار ملف صورة صالح بصيغة JPG أو PNG.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const compressed = compressImageToDataUrl(img);
        if (!compressed) {
          setErrorMsg('حجم الصورة كبير جداً، يرجى اختيار صورة أصغر للكارنيه.');
          return;
        }
        setPhotoUrl(compressed);
      };
      img.onerror = () => {
        setErrorMsg('تعذر قراءة ملف الصورة. يرجى تجربة صورة أخرى.');
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const cleanArabic = arabicName.trim().slice(0, 120);
    const cleanEnglish = englishName.trim().slice(0, 120);
    const cleanJobTitle = jobTitle.trim().slice(0, 120);
    const cleanSpecialty = (specialty.trim() || 'السلامة والصحة المهنية').slice(0, 120);
    const cleanPhoto = photoUrl.trim();
    const cleanStudentCode = (studentCode || profile?.studentCode || user.uid.slice(0, 6))
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 10)
      .toUpperCase();

    if (cleanArabic.length < 2) {
      setErrorMsg('يرجى كتابة الاسم الكامل بالعربية كما تريد ظهوره على الشهادة.');
      return;
    }

    if (cleanPhoto && cleanPhoto.length > 250000) {
      setErrorMsg('حجم الصورة يتجاوز الحد المسموح. يرجى رفع صورة أخرى.');
      return;
    }

    setSaving(true);
    try {
      const resolvedMemberId =
        profile?.memberId || resolveUserMemberId(user, profile, credentials);
      const userRef = doc(db, 'users', user.uid);
      const existingSnap = await getDoc(userRef);

      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as Partial<UserProfile>;
        const userUpdatePayload: Record<string, unknown> = {
          displayName: cleanArabic,
          englishName: cleanEnglish || null,
          jobTitle: cleanJobTitle || null,
          specialty: cleanSpecialty,
          photoUrl: cleanPhoto || null,
          studentCode: cleanStudentCode,
          updatedAt: serverTimestamp(),
        };
        if (!existingData.memberId && resolvedMemberId) {
          userUpdatePayload.memberId = resolvedMemberId;
        }
        await updateDoc(userRef, userUpdatePayload);
      } else {
        await setDoc(userRef, {
          uid: user.uid,
          memberId: resolvedMemberId || undefined,
          displayName: cleanArabic,
          englishName: cleanEnglish || null,
          email: (user.email || '').slice(0, 160),
          role: isUserAdmin(user) ? 'admin' : 'member',
          specialty: cleanSpecialty,
          jobTitle: cleanJobTitle || null,
          photoUrl: cleanPhoto || null,
          studentCode: cleanStudentCode,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (user.displayName !== cleanArabic) {
        void updateProfile(user, { displayName: cleanArabic }).catch(() => {});
      }

      try {
        if (cleanEnglish) {
          localStorage.setItem(ENGLISH_NAME_KEY, cleanEnglish);
        } else {
          localStorage.removeItem(ENGLISH_NAME_KEY);
        }
        if (cleanPhoto) {
          localStorage.setItem(USER_PHOTO_KEY, cleanPhoto);
        } else {
          localStorage.removeItem(USER_PHOTO_KEY);
        }
        if (cleanStudentCode) {
          localStorage.setItem('safe_era_student_code', cleanStudentCode);
        }
      } catch {
        // Ignore storage errors
      }

      // Sync all previously issued credentials automatically with the new Arabic name, English name & photo
      let syncedCount = 0;
      const credSnap = await getDocs(
        query(collection(db, 'issuedCredentials'), where('userId', '==', user.uid), limit(100)),
      );
      if (!credSnap.empty) {
        const batch = writeBatch(db);
        credSnap.forEach((docSnap) => {
          batch.update(docSnap.ref, {
            userName: cleanArabic,
            certEnglishName: cleanEnglish || null,
            userPhotoUrl: cleanPhoto || null,
          });
          syncedCount += 1;
        });
        await batch.commit();
      }

      const updatedProfile: UserProfile = {
        uid: user.uid,
        memberId: resolvedMemberId || profile?.memberId,
        displayName: cleanArabic,
        englishName: cleanEnglish || undefined,
        email: user.email || profile?.email || '',
        role: profile?.role || (isUserAdmin(user) ? 'admin' : 'member'),
        specialty: cleanSpecialty,
        jobTitle: cleanJobTitle || undefined,
        photoUrl: cleanPhoto || undefined,
        studentCode: cleanStudentCode,
      };

      // Directly synchronize members/{memberId}.profilePhoto & memberName
      try {
        await syncUserMemberRecord({
          user,
          userProfile: updatedProfile,
          credentials,
          memberIdOverride: resolvedMemberId || undefined,
        });
      } catch (memberSyncErr) {
        console.warn('Direct member photo sync notice:', memberSyncErr);
      }

      onSaved(updatedProfile, syncedCount);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      } catch (wrapped) {
        setErrorMsg(
          wrapped instanceof Error ? wrapped.message : 'تعذر حفظ بيانات الملف الشخصي.',
        );
      }
    } finally {
      setSaving(false);
    }
  }

  const hasArabic = arabicName.trim().length >= 2;
  const hasEnglish = englishName.trim().length >= 2;
  const hasPhoto = Boolean(photoUrl);
  const completedCount = [hasArabic, hasEnglish, hasPhoto].filter(Boolean).length;
  const mappedStickersCount = mapCredentialsToEarnedStickerKeys(credentials).length;
  const unifiedLevel = resolveMembershipLevelFromStickers(mappedStickersCount);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl my-6">
        {/* Institutional Dark Navy & Gold Header */}
        <div className="bg-[#0F172A] border-b-2 border-[#C59B38] px-6 py-5 text-white flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#E5C158] font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>الهوية المهنية الموحدة للشهادات والكارنيهات</span>
            </div>
            <h3 className="text-xl font-bold">إدارة الملف الشخصي للمشترك</h3>
            <p className="text-xs text-slate-300">
              تُطبع هذه البيانات والصورة الشخصية تلقائياً على كل شهادة وكارنيه تدريب واستيكر خوذة.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الملف الشخصي"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Top Preview + Readiness Summary Card */}
          <div className="bg-[#F6F7F8] border border-slate-200 rounded-xl p-4 sm:p-5 grid sm:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-4 flex flex-col items-center gap-3">
              <div className="relative w-28 h-32 rounded-xl border-2 border-[#C59B38] bg-white overflow-hidden flex items-center justify-center shadow-xs">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={arabicName || 'صورة المشترك'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-3 text-slate-400 space-y-1">
                    <Camera className="w-7 h-7 mx-auto text-slate-400" />
                    <span className="text-[11px] block font-semibold">صورة الكارنيه</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <label className="px-3 py-1.5 rounded-lg bg-[#064E3B] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{photoUrl ? 'تغيير الصورة' : 'رفع صورة شخصية'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    aria-label="إزالة الصورة الشخصية"
                    className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="sm:col-span-8 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">معاينة بطاقة المتدرب المعتمدة</div>
                  <div className="text-lg font-bold text-slate-900 mt-0.5">
                    {arabicName.trim() || 'اسمك بالعربية'}
                  </div>
                  <div className="text-xs font-bold text-[#064E3B] uppercase tracking-wide ltr-inline">
                    {englishName.trim() || 'FULL NAME IN ENGLISH'}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="px-3 py-1 rounded-lg bg-[#0F172A] text-[#E5C158] text-xs font-mono-num font-bold ltr-inline">
                    ID: {studentCode}
                  </div>
                  <div className="px-2.5 py-0.5 rounded-md bg-[#0B5D4B]/10 border border-[#0B5D4B]/30 text-[#0B5D4B] text-[10px] font-bold ltr-inline">
                    {unifiedLevel.title} · {mappedStickersCount}/9 Stickers
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-[#064E3B]" />
                  <span>{jobTitle.trim() || 'المسمى الوظيفي'}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <BadgeCheck className="w-3.5 h-3.5 text-[#C59B38]" />
                  <span>{specialty.trim() || 'التخصص المهني'}</span>
                </span>
              </div>

              {/* Readiness Checklist */}
              <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-3 text-[11px]">
                <span className="font-bold text-slate-700">
                  جاهزية إصدار الشهادة والكارنيه ({completedCount}/3):
                </span>
                <span className={hasArabic ? 'text-[#047857] font-semibold' : 'text-amber-700'}>
                  {hasArabic ? '● الاسم العربي' : '○ الاسم العربي'}
                </span>
                <span className={hasEnglish ? 'text-[#047857] font-semibold' : 'text-amber-700'}>
                  {hasEnglish ? '● الاسم الإنجليزي' : '○ الاسم الإنجليزي'}
                </span>
                <span className={hasPhoto ? 'text-[#047857] font-semibold' : 'text-amber-700'}>
                  {hasPhoto ? '● الصورة الشخصية' : '○ الصورة الشخصية'}
                </span>
              </div>
            </div>
          </div>

          {/* Profile Form Fields */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-arabic-name"
                className="block text-xs font-bold text-slate-800 mb-1.5"
              >
                الاسم الكامل باللغة العربية (كما يظهر في الشهادة) <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="profile-arabic-name"
                  type="text"
                  required
                  maxLength={120}
                  value={arabicName}
                  onChange={(e) => setArabicName(e.target.value)}
                  placeholder="مثال: م. محمد زين عبد الرحمن"
                  className="w-full pr-9 pl-3 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#064E3B]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-english-name"
                className="block text-xs font-bold text-slate-800 mb-1.5"
              >
                الاسم الكامل باللغة الإنجليزية (Full Name in English)
              </label>
              <input
                id="profile-english-name"
                type="text"
                dir="ltr"
                maxLength={120}
                value={englishName}
                onChange={(e) => setEnglishName(e.target.value)}
                placeholder="MOHAMED ZEIN ABDELRAHMAN"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 uppercase placeholder:normal-case placeholder:font-normal focus:outline-none focus:border-[#064E3B]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-job-title"
                className="block text-xs font-bold text-slate-800 mb-1.5"
              >
                المسمى الوظيفي
              </label>
              <input
                id="profile-job-title"
                type="text"
                maxLength={120}
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="مثال: مهندس سلامة وصحة مهنية HSE"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#064E3B]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-specialty"
                className="block text-xs font-bold text-slate-800 mb-1.5"
              >
                التخصص المهني / القطاع
              </label>
              <input
                id="profile-specialty"
                type="text"
                maxLength={120}
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="مثال: السلامة الإنشائية والصناعية · أوشا"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#064E3B]"
              />
            </div>
          </div>

          {/* Sync Notice */}
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#064E3B] flex items-start gap-2.5">
            <RefreshCw className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>مزامنة تلقائية شاملة:</strong> عند حفظ التعديلات سيتم اعتماد اسمك العربي والإنجليزي وصورتك الشخصية تلقائياً على أي شهادة تصدر مستقبلاً،
              {credentials.length > 0 ? (
                <span>
                  {' '}
                  كما سيتم تحديث جميع شهاداتك وكارنيهاتك السابقة (
                  <span className="font-mono-num font-bold">{credentials.length}</span> شهادة) فوراً.
                </span>
              ) : (
                <span> لتكون جاهزاً لإصدار الشهادة والكارنيه واستيكر الخوذة بضغطة واحدة.</span>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 ltr-inline">{user.email}</span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-lg bg-[#064E3B] text-white text-xs font-bold hover:bg-[#047857] disabled:opacity-60 transition-colors flex items-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جارٍ الحفظ ومزامنة الشهادات...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>حفظ ومزامنة الشهادات</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
