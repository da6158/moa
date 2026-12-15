import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  getDoc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot, 
  collection, 
  serverTimestamp,
  increment
} from 'firebase/firestore';
import { 
  Search, Bell, User, Home, Compass, PlusCircle, Heart, 
  ShieldAlert, ShieldCheck, BarChart3, Users, TrendingUp, 
  Package, Flag, CheckCircle2, Clock, AlertCircle, 
  ChevronRight, ArrowUpRight, Filter, SlidersHorizontal,
  Edit3, Trash2, Eye, EyeOff, X, Sparkles, Info, Lock,
  Menu, LogOut, Award, ShoppingBag, Layers, Calendar
} from 'lucide-react';

// ============================================================================
// 1. FIREBASE CONFIGURATION & INITIALIZATION
// ============================================================================
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  throw new Error('Firebase 설정이 없습니다. .env.local 파일을 확인해 주세요.');
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'moa-student-groupbuy';

// Strict Firestore Path Helpers (RULE 1)
const getPublicCol = (colName) => collection(db, 'artifacts', appId, 'public', 'data', colName);
const getPublicDoc = (colName, docId) => doc(db, 'artifacts', appId, 'public', 'data', colName, docId);
const getPrivateCol = (uid, colName) => collection(db, 'artifacts', appId, 'users', uid, colName);

// ============================================================================
// 2. CONSTANTS & SAMPLE DATA (예시 데이터)
// ============================================================================
const CATEGORIES = [
  { id: 'all', label: '전체', icon: '🛍️' },
  { id: 'stationery', label: '문구류', icon: '✏️' },
  { id: 'study', label: '학습용품', icon: '📚' },
  { id: 'dorm', label: '기숙사 및 생활용품', icon: '🏠' },
  { id: 'fashion', label: '패션 및 잡화', icon: '🎒' },
  { id: 'beauty', label: '뷰티', icon: '✨' },
  { id: 'food', label: '간식 및 식품', icon: '🍪' },
  { id: 'digital', label: '디지털 기기 및 액세서리', icon: '🎧' },
  { id: 'etc', label: '기타', icon: '📦' }
];

// Clean SVG Data URI generators for reliable, crisp product illustrations without external image failures
const createProductSvg = (bg1, bg2, emoji, label) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="600" height="400" fill="url(#g)"/>
    <circle cx="300" cy="175" r="82" fill="rgba(255,255,255,0.75)"/>
    <text x="300" y="198" font-size="76" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
    <text x="300" y="305" font-family="sans-serif" font-size="22" font-weight="700" fill="#142B4A" text-anchor="middle">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const PRESET_IMAGES = [
  { label: '문구/필기구', url: createProductSvg('#DCE6F0', '#EEF3F8', '✒️', 'MOA 문구 컬렉션') },
  { label: '디지털/기기', url: createProductSvg('#D6E4F0', '#E8EEF5', '🖱️', 'MOA 스마트 기기') },
  { label: '기숙사/생활', url: createProductSvg('#E2E8F0', '#F1F5F9', '🧺', 'MOA 캠퍼스 라이프') },
  { label: '학습/플래너', url: createProductSvg('#DCE6F0', '#F8FAFC', '📓', 'MOA 스터디 에센셜') },
  { label: '간식/식품', url: createProductSvg('#E6ECF5', '#F4F7FA', '🥨', 'MOA 야식 & 간식') },
  { label: '텀블러/보온', url: createProductSvg('#D9E2EC', '#F0F4F8', '🥤', 'MOA 에코 텀블러') },
];

const INITIAL_SAMPLE_ITEMS = [
  {
    id: 'sample-1',
    title: '무지 젤잉크 필기구 세트 (12색 + 리필심 10개)',
    category: '문구류',
    description: '시험 기간 필기량이 많은 학생들을 위한 부드러운 필기감의 0.38mm 중성펜 풀세트입니다. 대량 공동구매로 문구점 정가 대비 42% 절약할 수 있습니다.',
    imageUrl: createProductSvg('#DCE6F0', '#EFF4F9', '✒️', '젤잉크 필기구 세트'),
    originalPrice: 15000,
    groupPrice: 8700,
    targetCount: 30,
    currentCount: 26,
    deadline: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: 'MOA 학생기획단',
    status: 'active',
    isSample: true,
    viewsCount: 142,
    notice: '색상 혼합 세트 단일 구성입니다. 수령 방식은 모집 완료 후 참여자 안내 공지로 전달됩니다.',
    createdAtMs: Date.now() - 5 * 86400000
  },
  {
    id: 'sample-2',
    title: '저소음 블루투스 멀티페어링 무선 마우스',
    category: '디지털 기기 및 액세서리',
    description: '도서관이나 강의실에서도 눈치 보지 않고 사용할 수 있는 무소음 클릭 무선 마우스입니다. 태블릿과 노트북 동시 연결을 지원합니다.',
    imageUrl: createProductSvg('#D3E0EE', '#EBF1F6', '🖱️', '저소음 무선 마우스'),
    originalPrice: 28000,
    groupPrice: 17900,
    targetCount: 25,
    currentCount: 21,
    deadline: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: '공대생공구장',
    status: 'active',
    isSample: true,
    viewsCount: 198,
    notice: 'C타입 충전 케이블 기본 포함, 1년 무상 A/S 보증서 동봉 상품입니다.',
    createdAtMs: Date.now() - 4 * 86400000
  },
  {
    id: 'sample-3',
    title: '기숙사 침대 옆 걸이식 멀티 수납용품 바스켓',
    category: '기숙사 및 생활용품',
    description: '좁은 기숙사 2층 침대나 책상 파티션에 걸어두고 태블릿, 충전기, 안경, 물병을 깔끔하게 보관하는 모듈형 수납함입니다.',
    imageUrl: createProductSvg('#E1E8F0', '#F3F6FA', '🧺', '기숙사 걸이식 수납함'),
    originalPrice: 14000,
    groupPrice: 8500,
    targetCount: 20,
    currentCount: 14,
    deadline: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: '기숙사생연합',
    status: 'active',
    isSample: true,
    viewsCount: 89,
    notice: '화이트 / 네이비 2가지 컬러 중 선택 가능하며 내하중 5kg까지 견딥니다.',
    createdAtMs: Date.now() - 3 * 86400000
  },
  {
    id: 'sample-4',
    title: '진공 단열 스테인리스 대용량 텀블러 750ml',
    category: '기숙사 및 생활용품',
    description: '아침부터 저녁 자습까지 얼음이 녹지 않는 24시간 보냉/12시간 보온 텀블러입니다. 빨대 뚜껑과 일반 음용 뚜껑 2종 모두 증정합니다.',
    imageUrl: createProductSvg('#D8E3EE', '#EEF3F8', '🥤', '진공 단열 텀블러'),
    originalPrice: 24000,
    groupPrice: 14500,
    targetCount: 40,
    currentCount: 38,
    deadline: new Date(Date.now() + 1 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: '에코캠퍼스',
    status: 'active',
    isSample: true,
    viewsCount: 230,
    notice: '마감 임박! 2명 추가 참여 시 목표 인원 40명 즉시 달성됩니다.',
    createdAtMs: Date.now() - 6 * 86400000
  },
  {
    id: 'sample-5',
    title: '알루미늄 6단 각도조절 접이식 노트북 거치대',
    category: '학습용품',
    description: '거북목 예방을 위한 필수 학습템! 가벼운 알루미늄 합금 소재에 전용 파우치가 포함되어 백팩에 쏙 들어갑니다.',
    imageUrl: createProductSvg('#DCE6F0', '#F0F4F8', '💻', '접이식 노트북 거치대'),
    originalPrice: 19500,
    groupPrice: 11800,
    targetCount: 30,
    currentCount: 19,
    deadline: new Date(Date.now() + 6 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: '도서관지박령',
    status: 'active',
    isSample: true,
    viewsCount: 115,
    notice: '최대 17인치 노트북 및 아이패드 프로 거치 가능합니다.',
    createdAtMs: Date.now() - 2 * 86400000
  },
  {
    id: 'sample-6',
    title: '초경량 10000mAh PD 22.5W 고속 휴대용 충전기',
    category: '디지털 기기 및 액세서리',
    description: '일체형 C타입/8핀 케이블이 내장되어 별도 선을 챙길 필요가 없는 도킹형 보조배터리입니다. 기내 반입 가능 규격입니다.',
    imageUrl: createProductSvg('#D5E1ED', '#EAF0F6', '🔋', '초경량 휴대용 충전기'),
    originalPrice: 26000,
    groupPrice: 16900,
    targetCount: 35,
    currentCount: 35,
    deadline: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: '전자과학회',
    status: 'completed',
    isSample: true,
    viewsCount: 265,
    notice: '목표 인원 달성 완료! 추가 수요 조사는 운영진 문의를 이용해 주세요.',
    createdAtMs: Date.now() - 7 * 86400000
  },
  {
    id: 'sample-7',
    title: '100일 집중 루틴 만년형 스터디 플래너 (2권 묶음)',
    category: '학습용품',
    description: '10분 단위 타임트래커와 주간 복습 체크리스트가 수록된 120g 고급 모조지 스터디 플래너 2권 패키지입니다.',
    imageUrl: createProductSvg('#E0E8F2', '#F4F7FB', '📓', '100일 스터디 플래너'),
    originalPrice: 16000,
    groupPrice: 9600,
    targetCount: 50,
    currentCount: 32,
    deadline: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: '수능만점루틴',
    status: 'active',
    isSample: true,
    viewsCount: 164,
    notice: '네이비 표지 1권 + 라이트그레이 표지 1권 세트로 구성됩니다.',
    createdAtMs: Date.now() - 1 * 86400000
  },
  {
    id: 'sample-8',
    title: '시험기간 야식 대용 고단백 에너지바 & 견과 간식 세트',
    category: '간식 및 식품',
    description: '늦은 밤 공부할 때 부담 없이 챙겨 먹는 저당 프로틴바 10개 + 하루견과 10봉 실속 대용량 간식 박스입니다.',
    imageUrl: createProductSvg('#DCE5EF', '#F1F5F9', '🥨', '시험기간 야식 간식 세트'),
    originalPrice: 22000,
    groupPrice: 13900,
    targetCount: 20,
    currentCount: 11,
    deadline: new Date(Date.now() + 8 * 86400000).toISOString().split('T')[0],
    creatorId: 'system-sample',
    creatorName: '야식연구회',
    status: 'active',
    isSample: true,
    viewsCount: 95,
    notice: '유통기한 제조일로부터 10개월 이상 넉넉한 최신 생산분으로 발송됩니다.',
    createdAtMs: Date.now() - 12 * 3600000
  }
];

// ============================================================================
// 3. HELPER FUNCTIONS
// ============================================================================
const formatPrice = (num) => {
  if (typeof num !== 'number' || isNaN(num)) return '0';
  return num.toLocaleString('ko-KR');
};

const getDiscountRate = (original, group) => {
  if (!original || original <= 0 || group >= original) return 0;
  return Math.round(((original - group) / original) * 100);
};

const getDaysLeft = (deadlineStr) => {
  if (!deadlineStr) return 0;
  const target = new Date(deadlineStr + 'T23:59:59').getTime();
  const diff = target - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const formatTimeAgo = (ms) => {
  if (!ms) return '방금 전';
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return '방금 전';
  if (mins < 60) return `${mins}분 전`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  return `${days}일 전`;
};

// ============================================================================
// 4. REUSABLE UI COMPONENTS
// ============================================================================

// Brand Logo Component
const MoaLogo = ({ onClick, subtitle = false }) => (
  <button 
    onClick={onClick} 
    className="flex items-center gap-2.5 text-left focus:outline-none group"
  >
    <div className="w-9 h-9 rounded-xl bg-[#142B4A] flex items-center justify-center shadow-sm group-hover:bg-[#263F60] transition-colors">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M4 18V7L12 13L20 7V18" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="12" cy="6" r="2.2" fill="#DCE6F0"/>
      </svg>
    </div>
    <div>
      <div className="flex items-center gap-1.5">
        <span className="text-xl font-extrabold tracking-tight text-[#142B4A]">MOA</span>
        <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#DCE6F0] text-[#142B4A]">모아</span>
      </div>
      {subtitle && (
        <p className="text-[11px] text-[#778391] -mt-0.5">함께 모으고, 합리적으로 소비하다.</p>
      )}
    </div>
  </button>
);

// Status Badge Component
const StatusBadge = ({ status, daysLeft }) => {
  if (status === 'hidden') {
    return <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-gray-200 text-gray-700">숨김 처리됨</span>;
  }
  if (status === 'completed') {
    return <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[#DCE6F0] text-[#142B4A]">모집 완료</span>;
  }
  if (status === 'closed' || daysLeft < 0) {
    return <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-gray-100 text-[#778391]">모집 마감</span>;
  }
  if (daysLeft <= 2) {
    return <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-amber-50 text-amber-700 border border-amber-200">마감 임박 D-{daysLeft === 0 ? 'Day' : daysLeft}</span>;
  }
  return <span className="px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[#142B4A] text-white">모집 중 · D-{daysLeft}</span>;
};

// Product Card Component
const GroupBuyCard = ({ item, isFavorite, onToggleFavorite, onSelect }) => {
  const discount = getDiscountRate(item.originalPrice, item.groupPrice);
  const progress = Math.min(100, Math.round((item.currentCount / Math.max(1, item.targetCount)) * 100));
  const daysLeft = getDaysLeft(item.deadline);

  return (
    <div 
      onClick={() => onSelect(item)}
      className="bg-white rounded-2xl border border-[#E5E9F0] overflow-hidden hover:shadow-md hover:border-[#263F60]/40 transition-all cursor-pointer flex flex-col justify-between group"
    >
      <div>
        {/* Image Container */}
        <div className="relative aspect-[16/10] bg-[#F5F6F8] overflow-hidden">
          <img 
            src={item.imageUrl || PRESET_IMAGES[0].url} 
            alt={item.title}
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
            onError={(e) => { e.target.src = PRESET_IMAGES[0].url; }}
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <StatusBadge status={item.status} daysLeft={daysLeft} />
            {item.isSample && (
              <span className="px-2 py-0.5 text-[10px] font-semibold rounded-md bg-white/90 text-[#778391] border border-[#E5E9F0] backdrop-blur-xs">
                예시 데이터
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(item.id);
            }}
            aria-label="관심 상품 등록"
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs hover:bg-white transition-colors"
          >
            <Heart 
              className={`w-4 h-4 transition-colors ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-[#778391]'}`} 
            />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          <div className="flex items-center justify-between text-xs text-[#778391] mb-1">
            <span className="font-medium text-[#263F60]">{item.category}</span>
            <span>개설: {item.creatorName || '익명 학생'}</span>
          </div>
          <h3 className="font-bold text-[#202B38] text-[15px] leading-snug line-clamp-2 mb-3 min-h-[42px]">
            {item.title}
          </h3>

          {/* Pricing */}
          <div className="mb-3">
            <div className="text-xs text-[#778391] line-through">
              기존가 {formatPrice(item.originalPrice)}원
            </div>
            <div className="flex items-baseline gap-1.5">
              {discount > 0 && (
                <span className="text-base font-extrabold text-[#142B4A]">{discount}%</span>
              )}
              <span className="text-lg font-extrabold text-[#202B38]">
                {formatPrice(item.groupPrice)}원
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Footer */}
      <div className="px-4 pb-4 pt-2 border-t border-[#F5F6F8]">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-[#142B4A]">
            {item.currentCount}명 참여 <span className="font-normal text-[#778391]">/ 목표 {item.targetCount}명</span>
          </span>
          <span className="font-bold text-[#263F60]">{progress}%</span>
        </div>
        <div className="w-full h-2 bg-[#DCE6F0]/60 rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full transition-all duration-500 ${progress >= 100 ? 'bg-emerald-600' : 'bg-[#142B4A]'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  // Auth & User Profile State
  const [authUser, setAuthUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);

  // Core Data Collections
  const [groupBuys, setGroupBuys] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [reports, setReports] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState([]);

  // Navigation & UI State
  const [appMode, setAppMode] = useState('user'); // 'user' | 'admin'
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'explore' | 'create' | 'mypage'
  const [adminTab, setAdminTab] = useState('overview'); // 'overview' | 'users' | 'trends' | 'groupbuys' | 'reports'
  const [selectedGroupBuyId, setSelectedGroupBuyId] = useState(null);
  const [editingGroupBuy, setEditingGroupBuy] = useState(null);

  // Search & Explore Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'deadline' | 'priceLow' | 'newest'
  const [onlyActive, setOnlyActive] = useState(false);

  // Modals & Drawers
  const [showNotifDrawer, setShowNotifDrawer] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showJoinConfirm, setShowJoinConfirm] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [toastMessage, setToastMessage] = useState(null);

  // Admin Analytics Controls
  const [adminPeriod, setAdminPeriod] = useState('all'); // 'today' | '7d' | '30d' | 'all'
  const [includeSampleInAdmin, setIncludeSampleInAdmin] = useState(false);

  const showToast = (msg, type = 'info') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --------------------------------------------------------------------------
  // STEP 1: INITIALIZE FIREBASE AUTH (RULE 3)
  // --------------------------------------------------------------------------
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (err) {
        console.error('Auth initialization error:', err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          const userRef = getPublicDoc('users', user.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const defaultName = user.displayName || `학생_${user.uid.slice(0, 5)}`;
            const newProfile = {
              uid: user.uid,
              displayName: defaultName,
              email: user.email || `${user.uid.slice(0, 6)}@student.moa.kr`,
              role: 'user',
              createdAtMs: Date.now(),
              lastActiveAtMs: Date.now()
            };
            await setDoc(userRef, newProfile);
            setUserProfile(newProfile);

            // Log initial signup/login activity
            await addDoc(getPublicCol('activityLogs'), {
              type: 'login',
              userId: user.uid,
              timestampMs: Date.now()
            });
          } else {
            const data = snap.data();
            setUserProfile(data);
            await updateDoc(userRef, { lastActiveAtMs: Date.now() });
          }
        } catch (e) {
          console.error('User profile sync error:', e);
        }
      } else {
        setUserProfile(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // --------------------------------------------------------------------------
  // STEP 2: REAL-TIME FIRESTORE LISTENERS & SAMPLE SEEDING (RULES 1, 2, 3)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!authUser) return;

    // 1. Listen to GroupBuys & Seed Initial Sample Data if empty
    const unsubGroupBuys = onSnapshot(
      getPublicCol('groupBuys'),
      async (snapshot) => {
        if (snapshot.empty) {
          // Seed initial 8 sample items once
          for (const item of INITIAL_SAMPLE_ITEMS) {
            await setDoc(getPublicDoc('groupBuys', item.id), item);
          }
        } else {
          const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          setGroupBuys(list);
        }
      },
      (error) => console.error('groupBuys listener error:', error)
    );

    // 2. Listen to Users (for Admin analytics)
    const unsubUsers = onSnapshot(
      getPublicCol('users'),
      (snapshot) => {
        setAllUsers(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => console.error('users listener error:', error)
    );

    // 3. Listen to Participants
    const unsubParticipants = onSnapshot(
      getPublicCol('participants'),
      (snapshot) => {
        setParticipants(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => console.error('participants listener error:', error)
    );

    // 4. Listen to Favorites
    const unsubFavorites = onSnapshot(
      getPublicCol('favorites'),
      (snapshot) => {
        setFavorites(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => console.error('favorites listener error:', error)
    );

    // 5. Listen to Notifications
    const unsubNotifications = onSnapshot(
      getPublicCol('notifications'),
      (snapshot) => {
        setNotifications(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => console.error('notifications listener error:', error)
    );

    // 6. Listen to Reports
    const unsubReports = onSnapshot(
      getPublicCol('reports'),
      (snapshot) => {
        setReports(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => console.error('reports listener error:', error)
    );

    // 7. Listen to ActivityLogs
    const unsubLogs = onSnapshot(
      getPublicCol('activityLogs'),
      (snapshot) => {
        setActivityLogs(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => console.error('activityLogs listener error:', error)
    );

    return () => {
      unsubGroupBuys();
      unsubUsers();
      unsubParticipants();
      unsubFavorites();
      unsubNotifications();
      unsubReports();
      unsubLogs();
    };
  }, [authUser]);

  // --------------------------------------------------------------------------
  // DERIVED USER DATA
  // --------------------------------------------------------------------------
  const visibleGroupBuys = useMemo(() => {
    return groupBuys.filter(item => item.status !== 'hidden');
  }, [groupBuys]);

  const userFavoritesIds = useMemo(() => {
    if (!authUser) return new Set();
    return new Set(favorites.filter(f => f.userId === authUser.uid).map(f => f.groupBuyId));
  }, [favorites, authUser]);

  const userParticipations = useMemo(() => {
    if (!authUser) return [];
    return participants.filter(p => p.userId === authUser.uid);
  }, [participants, authUser]);

  const userNotifications = useMemo(() => {
    if (!authUser) return [];
    return notifications
      .filter(n => n.userId === authUser.uid)
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }, [notifications, authUser]);

  const unreadNotifCount = useMemo(() => {
    return userNotifications.filter(n => !n.isRead).length;
  }, [userNotifications]);

  const selectedGroupBuy = useMemo(() => {
    return groupBuys.find(g => g.id === selectedGroupBuyId) || null;
  }, [groupBuys, selectedGroupBuyId]);

  // --------------------------------------------------------------------------
  // USER ACTIONS (VIEW, FAVORITE, JOIN, CREATE, EDIT, DELETE, REPORT, ROLE)
  // --------------------------------------------------------------------------
  const handleSelectGroupBuy = async (item) => {
    setSelectedGroupBuyId(item.id);
    setRecentlyViewedIds(prev => [item.id, ...prev.filter(id => id !== item.id)].slice(0, 10));

    if (!authUser) return;
    try {
      // Increment views count
      await updateDoc(getPublicDoc('groupBuys', item.id), {
        viewsCount: increment(1)
      });
      // Record anonymized view activity log
      await addDoc(getPublicCol('activityLogs'), {
        type: 'view',
        userId: authUser.uid,
        groupBuyId: item.id,
        category: item.category,
        isSample: Boolean(item.isSample),
        timestampMs: Date.now()
      });
    } catch (e) {
      console.error('View log error:', e);
    }
  };

  const handleToggleFavorite = async (groupBuyId) => {
    if (!authUser) return;
    const existing = favorites.find(f => f.userId === authUser.uid && f.groupBuyId === groupBuyId);
    try {
      if (existing) {
        await deleteDoc(getPublicDoc('favorites', existing.id));
        showToast('관심 상품에서 해제되었습니다.');
      } else {
        await addDoc(getPublicCol('favorites'), {
          userId: authUser.uid,
          groupBuyId,
          createdAtMs: Date.now()
        });
        showToast('관심 상품에 추가되었습니다.');
      }
    } catch (e) {
      console.error('Favorite toggle error:', e);
    }
  };

  const handleJoinGroupBuy = async () => {
    if (!authUser || !selectedGroupBuy) return;

    // Prevent duplicate participation
    const alreadyJoined = userParticipations.some(p => p.groupBuyId === selectedGroupBuy.id);
    if (alreadyJoined) {
      showToast('이미 참여한 공동구매입니다.', 'error');
      setShowJoinConfirm(false);
      return;
    }

    if (selectedGroupBuy.status !== 'active') {
      showToast('현재 참여 가능한 상태가 아닙니다.', 'error');
      setShowJoinConfirm(false);
      return;
    }

    try {
      const nextCount = (selectedGroupBuy.currentCount || 0) + 1;
      const reachedTarget = nextCount >= selectedGroupBuy.targetCount;
      const newStatus = reachedTarget ? 'completed' : 'active';

      // 1. Add participant record
      await addDoc(getPublicCol('participants'), {
        groupBuyId: selectedGroupBuy.id,
        userId: authUser.uid,
        userName: userProfile?.displayName || '학생 이용자',
        joinedAtMs: Date.now(),
        isSample: Boolean(selectedGroupBuy.isSample)
      });

      // 2. Update groupBuy count & status
      await updateDoc(getPublicDoc('groupBuys', selectedGroupBuy.id), {
        currentCount: nextCount,
        status: newStatus
      });

      // 3. Log participation activity
      await addDoc(getPublicCol('activityLogs'), {
        type: 'join',
        userId: authUser.uid,
        groupBuyId: selectedGroupBuy.id,
        category: selectedGroupBuy.category,
        isSample: Boolean(selectedGroupBuy.isSample),
        timestampMs: Date.now()
      });

      // 4. Notification for Participant
      await addDoc(getPublicCol('notifications'), {
        userId: authUser.uid,
        type: 'join_complete',
        message: `[참여 완료] '${selectedGroupBuy.title}' 공동구매 참여가 확정되었습니다.`,
        isRead: false,
        groupBuyId: selectedGroupBuy.id,
        createdAtMs: Date.now()
      });

      // 5. Notification for Creator (if real user and not self)
      if (selectedGroupBuy.creatorId && selectedGroupBuy.creatorId !== 'system-sample' && selectedGroupBuy.creatorId !== authUser.uid) {
        await addDoc(getPublicCol('notifications'), {
          userId: selectedGroupBuy.creatorId,
          type: reachedTarget ? 'target_reached' : 'new_participant',
          message: reachedTarget
            ? `[목표 달성] 개설하신 '${selectedGroupBuy.title}' 공구가 목표 인원(${selectedGroupBuy.targetCount}명)을 달성했습니다!`
            : `[새 참여자] '${selectedGroupBuy.title}' 공구에 새로운 참여자가 합류했습니다. (${nextCount}/${selectedGroupBuy.targetCount}명)`,
          isRead: false,
          groupBuyId: selectedGroupBuy.id,
          createdAtMs: Date.now()
        });
      }

      setShowJoinConfirm(false);
      showToast('공동구매 참여가 완료되었습니다!');
    } catch (e) {
      console.error('Join error:', e);
      showToast('참여 처리 중 오류가 발생했습니다.', 'error');
    }
  };

  const handleSubmitReport = async () => {
    if (!authUser || !selectedGroupBuy || !reportReason.trim()) return;
    try {
      await addDoc(getPublicCol('reports'), {
        groupBuyId: selectedGroupBuy.id,
        groupBuyTitle: selectedGroupBuy.title,
        reporterId: authUser.uid,
        reason: reportReason.trim(),
        status: 'pending',
        createdAtMs: Date.now()
      });
      setReportReason('');
      setShowReportModal(false);
      showToast('신고가 접수되었습니다. 운영진이 검토 후 조치하겠습니다.');
    } catch (e) {
      console.error('Report error:', e);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const unread = userNotifications.filter(n => !n.isRead);
    for (const n of unread) {
      await updateDoc(getPublicDoc('notifications', n.id), { isRead: true });
    }
  };

  const handleUpdateUserProfile = async (newName, newRole) => {
    if (!authUser) return;
    try {
      const updated = {
        displayName: newName.trim() || userProfile?.displayName || '학생 이용자',
        role: userProfile?.role === 'admin' ? 'admin' : 'user'
      };
      await updateDoc(getPublicDoc('users', authUser.uid), updated);
      setUserProfile(prev => ({ ...prev, ...updated }));
      if (newRole !== 'admin' && appMode === 'admin') {
        setAppMode('user');
      }
      showToast('계정 정보가 업데이트되었습니다. 관리자 권한은 별도의 안전한 절차로만 부여됩니다.');
    } catch (e) {
      console.error('Profile update error:', e);
    }
  };

  // --------------------------------------------------------------------------
  // HOME & EXPLORE FILTERED LISTS
  // --------------------------------------------------------------------------
  const popularGroupBuys = useMemo(() => {
    return [...visibleGroupBuys]
      .sort((a, b) => (b.currentCount + b.viewsCount * 0.1) - (a.currentCount + a.viewsCount * 0.1))
      .slice(0, 4);
  }, [visibleGroupBuys]);

  const urgentGroupBuys = useMemo(() => {
    return [...visibleGroupBuys]
      .filter(g => g.status === 'active' && getDaysLeft(g.deadline) >= 0)
      .sort((a, b) => getDaysLeft(a.deadline) - getDaysLeft(b.deadline))
      .slice(0, 4);
  }, [visibleGroupBuys]);

  const newestGroupBuys = useMemo(() => {
    return [...visibleGroupBuys]
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      .slice(0, 4);
  }, [visibleGroupBuys]);

  const recommendedGroupBuys = useMemo(() => {
    return [...visibleGroupBuys]
      .sort((a, b) => getDiscountRate(b.originalPrice, b.groupPrice) - getDiscountRate(a.originalPrice, a.groupPrice))
      .slice(0, 4);
  }, [visibleGroupBuys]);

  const exploredGroupBuys = useMemo(() => {
    return visibleGroupBuys
      .filter(item => {
        if (onlyActive && item.status !== 'active') return false;
        if (selectedCategory !== 'all') {
          const catObj = CATEGORIES.find(c => c.id === selectedCategory);
          if (catObj && item.category !== catObj.label) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = item.title.toLowerCase().includes(q);
          const matchDesc = (item.description || '').toLowerCase().includes(q);
          const matchCat = (item.category || '').toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'popular') return b.currentCount - a.currentCount;
        if (sortBy === 'deadline') return getDaysLeft(a.deadline) - getDaysLeft(b.deadline);
        if (sortBy === 'priceLow') return a.groupPrice - b.groupPrice;
        return (b.createdAtMs || 0) - (a.createdAtMs || 0);
      });
  }, [visibleGroupBuys, onlyActive, selectedCategory, searchQuery, sortBy]);

  // --------------------------------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------------------------------
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F6F8] flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-[#142B4A] flex items-center justify-center animate-pulse mb-4">
          <span className="text-white font-black text-xl">M</span>
        </div>
        <p className="text-[#142B4A] font-bold text-base">MOA 플랫폼 데이터를 불러오는 중입니다...</p>
        <p className="text-[#778391] text-xs mt-1">함께 모으고, 합리적으로 소비하다.</p>
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // ADMIN PORTAL VIEW (STRICT SERVER/FIRESTORE ROLE CHECK)
  // --------------------------------------------------------------------------
  if (appMode === 'admin') {
    if (userProfile?.role !== 'admin') {
      return (
        <div className="min-h-screen bg-[#F5F6F8] flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white rounded-2xl border border-[#E5E9F0] p-8 text-center shadow-sm">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-[#202B38] mb-2">접근 권한 없음 (관리자 전용)</h2>
            <p className="text-sm text-[#778391] leading-relaxed mb-6">
              관리자 대시보드는 서비스 제작자 및 인증된 운영자 계정만 접근할 수 있습니다. 
              데이터베이스 권한 검증 결과 일반 이용자 계정으로 확인되었습니다.
            </p>
            <button
              onClick={() => setAppMode('user')}
              className="w-full py-3 rounded-xl bg-[#142B4A] text-white font-semibold text-sm hover:bg-[#263F60] transition-colors"
            >
              일반 이용자 홈으로 돌아가기
            </button>
          </div>
        </div>
      );
    }

    return (
      <AdminDashboard
        userProfile={userProfile}
        allUsers={allUsers}
        groupBuys={groupBuys}
        participants={participants}
        reports={reports}
        activityLogs={activityLogs}
        adminTab={adminTab}
        setAdminTab={setAdminTab}
        adminPeriod={adminPeriod}
        setAdminPeriod={setAdminPeriod}
        includeSample={includeSampleInAdmin}
        setIncludeSample={setIncludeSampleInAdmin}
        onExitAdmin={() => setAppMode('user')}
        showToast={showToast}
      />
    );
  }

  // --------------------------------------------------------------------------
  // GENERAL USER APPLICATION VIEW
  // --------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#202B38] pb-20 md:pb-10 font-sans">
      {/* Global Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-fade-in">
          <div className={`px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2 ${
            toastMessage.type === 'error' ? 'bg-rose-600 text-white' : 'bg-[#142B4A] text-white'
          }`}>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMessage.msg}</span>
          </div>
        </div>
      )}

      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E9F0]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <MoaLogo 
            onClick={() => { setActiveTab('home'); setSelectedGroupBuyId(null); }} 
            subtitle={false}
          />

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {[
              { id: 'home', label: '홈' },
              { id: 'explore', label: '공구 찾기' },
              { id: 'create', label: '공구 만들기' },
              { id: 'mypage', label: '마이페이지' }
            ].map(nav => (
              <button
                key={nav.id}
                onClick={() => {
                  setActiveTab(nav.id);
                  setSelectedGroupBuyId(null);
                  if (nav.id !== 'create') setEditingGroupBuy(null);
                }}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                  activeTab === nav.id 
                    ? 'bg-[#142B4A] text-white' 
                    : 'text-[#778391] hover:text-[#202B38] hover:bg-[#F5F6F8]'
                }`}
              >
                {nav.label}
              </button>
            ))}
          </nav>

          {/* Search Bar (Desktop) & Action Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden lg:flex items-center bg-[#F5F6F8] border border-[#E5E9F0] rounded-xl px-3 py-1.5 w-60 focus-within:border-[#142B4A] focus-within:bg-white transition-all">
              <Search className="w-4 h-4 text-[#778391] mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'explore') setActiveTab('explore');
                }}
                placeholder="필요한 공동구매 검색..."
                className="bg-transparent text-sm w-full focus:outline-none text-[#202B38] placeholder-[#778391]"
              />
            </div>

            {/* Admin Portal Button — ONLY VISIBLE WHEN FIRESTORE ROLE === 'admin' */}
            {userProfile?.role === 'admin' && (
              <button
                onClick={() => setAppMode('admin')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DCE6F0] text-[#142B4A] text-xs font-bold hover:bg-[#142B4A] hover:text-white transition-colors"
                title="관리자 분석 대시보드 전환"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">관리자 대시보드</span>
              </button>
            )}

            {/* Notification Bell */}
            <button
              onClick={() => setShowNotifDrawer(true)}
              className="relative p-2 rounded-xl text-[#202B38] hover:bg-[#F5F6F8] transition-colors"
              aria-label="알림"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </span>
              )}
            </button>

            {/* Profile / Role Test Button */}
            <button
              onClick={() => setShowAccountModal(true)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-[#E5E9F0] hover:bg-[#F5F6F8] transition-colors"
            >
              <div className="w-6 h-6 rounded-full bg-[#142B4A] text-white text-xs font-bold flex items-center justify-center">
                {(userProfile?.displayName || 'M')[0]}
              </div>
              <span className="text-xs font-semibold text-[#202B38] hidden sm:inline max-w-[80px] truncate">
                {userProfile?.displayName || '내 계정'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 pt-6">
        {/* ================================================================ */}
        {/* TAB 1: HOME SCREEN (홈)                                          */}
        {/* ================================================================ */}
        {activeTab === 'home' && (
          <div className="space-y-8">
            {/* Mobile Quick Search Bar */}
            <div className="lg:hidden relative">
              <Search className="w-4 h-4 text-[#778391] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveTab('explore');
                }}
                placeholder="어떤 공동구매를 찾고 계신가요?"
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
              />
            </div>

            {/* Hero Promotion Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#142B4A] via-[#1C375B] to-[#263F60] text-white p-6 sm:p-10 shadow-sm">
              <div className="relative z-10 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-[#DCE6F0] mb-4">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>학생 중심 참여형 공동구매 플랫폼</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight mb-3">
                  함께 모으고, 더 합리적으로.
                </h1>
                <p className="text-sm sm:text-base text-[#DCE6F0] leading-relaxed mb-6">
                  필요한 상품을 함께 구매하고 더 좋은 소비 경험을 만들어 보세요.
                  원하는 상품이 없다면 직접 공동구매를 제안할 수 있습니다.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => setActiveTab('explore')}
                    className="px-5 py-3 rounded-xl bg-white text-[#142B4A] font-bold text-sm hover:bg-[#DCE6F0] transition-colors"
                  >
                    공동구매 둘러보기
                  </button>
                  <button
                    onClick={() => { setEditingGroupBuy(null); setActiveTab('create'); }}
                    className="px-5 py-3 rounded-xl bg-[#263F60] text-white border border-white/20 font-bold text-sm hover:bg-white/10 transition-colors"
                  >
                    + 직접 공구 개설하기
                  </button>
                </div>
              </div>

              {/* Subtle Geometric Decor */}
              <div className="hidden md:block absolute -right-10 -bottom-12 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />
              <div className="hidden md:block absolute right-24 top-6 w-36 h-36 rounded-full bg-[#DCE6F0]/10 pointer-events-none" />
            </section>

            {/* Category Quick Grid */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-extrabold text-[#202B38]">카테고리별 탐색</h2>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2.5">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat.id);
                      setActiveTab('explore');
                    }}
                    className="bg-white border border-[#E5E9F0] rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 hover:border-[#142B4A] hover:bg-[#DCE6F0]/20 transition-all"
                  >
                    <span className="text-xl">{cat.icon}</span>
                    <span className="text-xs font-semibold text-[#202B38] text-center line-clamp-1">
                      {cat.label}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Section: 인기 공동구매 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#202B38]">인기 공동구매</h2>
                  <p className="text-xs text-[#778391]">지금 학생들이 가장 많이 참여하고 있는 공동구매</p>
                </div>
                <button 
                  onClick={() => { setSortBy('popular'); setActiveTab('explore'); }}
                  className="text-xs font-bold text-[#263F60] flex items-center hover:underline"
                >
                  전체보기 <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {popularGroupBuys.map(item => (
                  <GroupBuyCard
                    key={item.id}
                    item={item}
                    isFavorite={userFavoritesIds.has(item.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onSelect={handleSelectGroupBuy}
                  />
                ))}
              </div>
            </section>

            {/* Section: 마감 임박 공동구매 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#202B38]">마감 임박 공동구매</h2>
                  <p className="text-xs text-[#778391]">목표 인원 달성까지 얼마 남지 않은 공동구매</p>
                </div>
                <button 
                  onClick={() => { setSortBy('deadline'); setActiveTab('explore'); }}
                  className="text-xs font-bold text-[#263F60] flex items-center hover:underline"
                >
                  전체보기 <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {urgentGroupBuys.map(item => (
                  <GroupBuyCard
                    key={item.id}
                    item={item}
                    isFavorite={userFavoritesIds.has(item.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onSelect={handleSelectGroupBuy}
                  />
                ))}
              </div>
            </section>

            {/* Section: 신규 공동구매 */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#202B38]">신규 공동구매</h2>
                  <p className="text-xs text-[#778391]">방금 등록된 따끈따끈한 학생 제안 공동구매</p>
                </div>
                <button 
                  onClick={() => { setSortBy('newest'); setActiveTab('explore'); }}
                  className="text-xs font-bold text-[#263F60] flex items-center hover:underline"
                >
                  전체보기 <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {newestGroupBuys.map(item => (
                  <GroupBuyCard
                    key={item.id}
                    item={item}
                    isFavorite={userFavoritesIds.has(item.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onSelect={handleSelectGroupBuy}
                  />
                ))}
              </div>
            </section>

            {/* Section: 추천 공동구매 (최대 할인율) */}
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#202B38]">추천 공동구매 · 높은 절약 혜택</h2>
                  <p className="text-xs text-[#778391]">기존 판매가 대비 할인율이 가장 높은 상품</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {recommendedGroupBuys.map(item => (
                  <GroupBuyCard
                    key={item.id}
                    item={item}
                    isFavorite={userFavoritesIds.has(item.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onSelect={handleSelectGroupBuy}
                  />
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: EXPLORE SCREEN (공구 찾기)                                */}
        {/* ================================================================ */}
        {activeTab === 'explore' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-[#E5E9F0] p-4 sm:p-6">
              <h1 className="text-xl font-extrabold text-[#202B38] mb-4">공동구매 탐색</h1>
              
              {/* Search & Sort Controls */}
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#778391] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="상품명, 카테고리, 키워드로 실시간 검색..."
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E5E9F0] text-sm focus:outline-none focus:bg-white focus:border-[#142B4A]"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#778391] hover:text-[#202B38]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E9F0] text-sm font-semibold text-[#202B38] focus:outline-none focus:border-[#142B4A]"
                  >
                    <option value="popular">인기순 (참여자순)</option>
                    <option value="deadline">마감 임박순</option>
                    <option value="priceLow">낮은 가격순</option>
                    <option value="newest">최신 등록순</option>
                  </select>

                  <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] bg-[#F5F6F8] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={onlyActive}
                      onChange={(e) => setOnlyActive(e.target.checked)}
                      className="accent-[#142B4A] w-4 h-4"
                    />
                    <span className="text-xs font-semibold text-[#202B38] whitespace-nowrap">진행 중만 보기</span>
                  </label>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCategory === cat.id
                        ? 'bg-[#142B4A] text-white'
                        : 'bg-[#F5F6F8] text-[#778391] hover:text-[#202B38]'
                    }`}
                  >
                    {cat.icon} {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Result Counter */}
            <div className="flex items-center justify-between px-1">
              <p className="text-sm font-semibold text-[#202B38]">
                총 <span className="text-[#142B4A] font-extrabold">{exploredGroupBuys.length}</span>개의 공동구매
              </p>
            </div>

            {/* Results Grid */}
            {exploredGroupBuys.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E5E9F0] p-12 text-center">
                <ShoppingBag className="w-10 h-10 text-[#778391] mx-auto mb-3 opacity-50" />
                <h3 className="font-bold text-[#202B38] mb-1">조건에 맞는 공동구매가 없습니다</h3>
                <p className="text-xs text-[#778391] mb-4">검색어를 변경하거나 직접 필요한 공동구매를 열어보세요!</p>
                <button
                  onClick={() => { setEditingGroupBuy(null); setActiveTab('create'); }}
                  className="px-4 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-bold"
                >
                  새 공동구매 제안하기
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {exploredGroupBuys.map(item => (
                  <GroupBuyCard
                    key={item.id}
                    item={item}
                    isFavorite={userFavoritesIds.has(item.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onSelect={handleSelectGroupBuy}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: CREATE / EDIT GROUP BUY SCREEN (공구 만들기)              */}
        {/* ================================================================ */}
        {activeTab === 'create' && (
          <CreateGroupBuyForm
            authUser={authUser}
            userProfile={userProfile}
            editingItem={editingGroupBuy}
            onSuccess={(createdId) => {
              setEditingGroupBuy(null);
              setActiveTab('explore');
              if (createdId) setSelectedGroupBuyId(createdId);
            }}
            onCancel={() => {
              setEditingGroupBuy(null);
              setActiveTab('home');
            }}
            showToast={showToast}
          />
        )}

        {/* ================================================================ */}
        {/* TAB 4: MY PAGE (마이페이지)                                      */}
        {/* ================================================================ */}
        {activeTab === 'mypage' && (
          <MyPageView
            authUser={authUser}
            userProfile={userProfile}
            groupBuys={groupBuys}
            userParticipations={userParticipations}
            userFavoritesIds={userFavoritesIds}
            recentlyViewedIds={recentlyViewedIds}
            userNotifications={userNotifications}
            onSelectGroupBuy={handleSelectGroupBuy}
            onToggleFavorite={handleToggleFavorite}
            onEditGroupBuy={(item) => {
              setEditingGroupBuy(item);
              setActiveTab('create');
            }}
            onDeleteGroupBuy={async (item) => {
              try {
                await deleteDoc(getPublicDoc('groupBuys', item.id));
                showToast('개설한 공동구매가 삭제되었습니다.');
              } catch (e) {
                showToast('삭제 중 오류가 발생했습니다.', 'error');
              }
            }}
            onMarkAllRead={handleMarkAllNotificationsRead}
            onOpenAccountModal={() => setShowAccountModal(true)}
          />
        )}
      </main>

      {/* ================================================================== */}
      {/* MOBILE FIXED BOTTOM NAVIGATION                                     */}
      {/* ================================================================== */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E5E9F0] flex items-center justify-around h-16 px-2">
        {[
          { id: 'home', label: '홈', icon: Home },
          { id: 'explore', label: '공구 찾기', icon: Compass },
          { id: 'create', label: '공구 만들기', icon: PlusCircle },
          { id: 'mypage', label: '마이페이지', icon: User }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedGroupBuyId(null);
                if (tab.id !== 'create') setEditingGroupBuy(null);
              }}
              className={`flex flex-col items-center justify-center flex-1 py-1.5 transition-colors ${
                isActive ? 'text-[#142B4A]' : 'text-[#778391]'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              <span className={`text-[11px] ${isActive ? 'font-extrabold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ================================================================== */}
      {/* GROUP BUY DETAIL MODAL                                             */}
      {/* ================================================================== */}
      {selectedGroupBuy && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-2xl max-h-[92vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-[#E5E9F0]">
            {/* Modal Top Bar */}
            <div className="px-5 py-3.5 border-b border-[#E5E9F0] flex items-center justify-between bg-white sticky top-0 z-10">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#263F60] bg-[#DCE6F0]/60 px-2.5 py-1 rounded-lg">
                  {selectedGroupBuy.category}
                </span>
                {selectedGroupBuy.isSample && (
                  <span className="text-xs font-semibold text-[#778391] bg-[#F5F6F8] px-2.5 py-1 rounded-lg border border-[#E5E9F0]">
                    예시 데이터
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowReportModal(true)}
                  className="p-2 rounded-xl text-[#778391] hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  title="게시물 신고하기"
                >
                  <Flag className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedGroupBuyId(null)}
                  className="p-2 rounded-xl text-[#778391] hover:text-[#202B38] hover:bg-[#F5F6F8] transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
              {/* Product Image */}
              <div className="aspect-[16/9] rounded-2xl overflow-hidden bg-[#F5F6F8] border border-[#E5E9F0]">
                <img
                  src={selectedGroupBuy.imageUrl || PRESET_IMAGES[0].url}
                  alt={selectedGroupBuy.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Title & Creator */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <StatusBadge status={selectedGroupBuy.status} daysLeft={getDaysLeft(selectedGroupBuy.deadline)} />
                  <span className="text-xs text-[#778391]">
                    마감일: {selectedGroupBuy.deadline} · 조회 {selectedGroupBuy.viewsCount || 0}회
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#202B38] leading-snug mb-2">
                  {selectedGroupBuy.title}
                </h2>
                <p className="text-xs text-[#778391]">
                  개설자: <span className="font-semibold text-[#202B38]">{selectedGroupBuy.creatorName}</span>
                </p>
              </div>

              {/* Price & Savings Card */}
              <div className="bg-[#F5F6F8] rounded-2xl p-4 border border-[#E5E9F0] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#778391] line-through mb-0.5">
                    기존 판매가 {formatPrice(selectedGroupBuy.originalPrice)}원
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-[#142B4A]">
                      {getDiscountRate(selectedGroupBuy.originalPrice, selectedGroupBuy.groupPrice)}%
                    </span>
                    <span className="text-2xl font-black text-[#202B38]">
                      {formatPrice(selectedGroupBuy.groupPrice)}원
                    </span>
                  </div>
                </div>
                {selectedGroupBuy.originalPrice > selectedGroupBuy.groupPrice && (
                  <div className="px-3.5 py-2 rounded-xl bg-white border border-[#DCE6F0] text-right">
                    <div className="text-[11px] text-[#778391]">1인당 예상 절약 금액</div>
                    <div className="text-sm font-extrabold text-[#142B4A]">
                      -{formatPrice(selectedGroupBuy.originalPrice - selectedGroupBuy.groupPrice)}원 절약
                    </div>
                  </div>
                )}
              </div>

              {/* Recruitment Progress */}
              <div className="bg-white rounded-2xl p-4 border border-[#E5E9F0]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-[#202B38]">
                    현재 <span className="text-[#142B4A] text-base font-extrabold">{selectedGroupBuy.currentCount}명</span> 참여 중
                  </span>
                  <span className="text-xs font-semibold text-[#778391]">
                    목표 {selectedGroupBuy.targetCount}명 ({Math.min(100, Math.round((selectedGroupBuy.currentCount / Math.max(1, selectedGroupBuy.targetCount)) * 100))}%)
                  </span>
                </div>
                <div className="w-full h-3 bg-[#DCE6F0]/60 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-[#142B4A] rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.round((selectedGroupBuy.currentCount / Math.max(1, selectedGroupBuy.targetCount)) * 100))}%` }}
                  />
                </div>
                <p className="text-xs text-[#778391]">
                  {selectedGroupBuy.currentCount >= selectedGroupBuy.targetCount
                    ? '목표 참여 인원이 달성되었습니다!'
                    : `목표 달성까지 ${Math.max(0, selectedGroupBuy.targetCount - selectedGroupBuy.currentCount)}명 남았습니다.`}
                </p>
              </div>

              {/* Description */}
              <div>
                <h3 className="text-sm font-extrabold text-[#202B38] mb-2">상품 및 공동구매 상세 설명</h3>
                <p className="text-sm text-[#202B38] leading-relaxed whitespace-pre-line bg-white p-4 rounded-2xl border border-[#E5E9F0]">
                  {selectedGroupBuy.description}
                </p>
              </div>

              {/* Additional Notice */}
              {selectedGroupBuy.notice && (
                <div>
                  <h3 className="text-sm font-extrabold text-[#202B38] mb-2">개설자 추가 안내 사항</h3>
                  <div className="text-xs text-[#263F60] bg-[#DCE6F0]/35 p-3.5 rounded-xl border border-[#DCE6F0]">
                    {selectedGroupBuy.notice}
                  </div>
                </div>
              )}

              {/* Safety & MVP Policy Box */}
              <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-[#E5E9F0] flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#142B4A] shrink-0 mt-0.5" />
                <div className="text-[11px] text-[#778391] leading-relaxed">
                  <strong className="text-[#202B38] block mb-0.5">MOA 안전 이용 안내 (초기 MVP 정책)</strong>
                  본 서비스는 학생들의 구매 수요를 연결하는 공동구매 플랫폼입니다. 현재 버전에서는 실제 금전 송금 및 결제가 이루어지지 않으며, 연락처 노출 없이 안전한 수요 참여 확인만 진행됩니다.
                </div>
              </div>
            </div>

            {/* Bottom Sticky CTA */}
            <div className="p-4 border-t border-[#E5E9F0] bg-white flex items-center gap-3">
              <button
                onClick={() => handleToggleFavorite(selectedGroupBuy.id)}
                className="p-3.5 rounded-xl border border-[#E5E9F0] hover:bg-[#F5F6F8] transition-colors"
                aria-label="찜하기"
              >
                <Heart className={`w-5 h-5 ${userFavoritesIds.has(selectedGroupBuy.id) ? 'fill-rose-500 text-rose-500' : 'text-[#778391]'}`} />
              </button>

              {userParticipations.some(p => p.groupBuyId === selectedGroupBuy.id) ? (
                <button
                  disabled
                  className="flex-1 py-3.5 rounded-xl bg-[#DCE6F0] text-[#142B4A] font-bold text-sm cursor-not-allowed"
                >
                  ✓ 이미 참여한 공동구매입니다
                </button>
              ) : selectedGroupBuy.status !== 'active' ? (
                <button
                  disabled
                  className="flex-1 py-3.5 rounded-xl bg-gray-200 text-gray-500 font-bold text-sm cursor-not-allowed"
                >
                  모집이 완료되었거나 마감된 공구입니다
                </button>
              ) : (
                <button
                  onClick={() => setShowJoinConfirm(true)}
                  className="flex-1 py-3.5 rounded-xl bg-[#142B4A] text-white font-bold text-sm hover:bg-[#263F60] transition-colors shadow-sm"
                >
                  공동구매 참여하기 ({formatPrice(selectedGroupBuy.groupPrice)}원)
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* PARTICIPATION CONFIRMATION MODAL                                   */}
      {/* ================================================================== */}
      {showJoinConfirm && selectedGroupBuy && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 border border-[#E5E9F0] shadow-xl">
            <h3 className="text-lg font-extrabold text-[#202B38] mb-2">공동구매 참여 확인</h3>
            <p className="text-sm text-[#778391] mb-4">
              아래 상품의 공동구매 수요 모집에 참여하시겠습니까?
            </p>
            <div className="bg-[#F5F6F8] rounded-xl p-3.5 border border-[#E5E9F0] mb-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#778391]">상품명</span>
                <span className="font-bold text-[#202B38] text-right max-w-[220px] truncate">{selectedGroupBuy.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778391]">공동구매 목표가</span>
                <span className="font-bold text-[#142B4A]">{formatPrice(selectedGroupBuy.groupPrice)}원</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#778391]">참여자 닉네임</span>
                <span className="font-semibold text-[#202B38]">{userProfile?.displayName}</span>
              </div>
            </div>
            <p className="text-[11px] text-[#778391] mb-5">
              * 확인을 누르면 참여 인원이 즉시 반영되며 마이페이지에서 내역을 확인할 수 있습니다. (실제 결제는 진행되지 않습니다.)
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowJoinConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#E5E9F0] text-sm font-semibold text-[#778391] hover:bg-[#F5F6F8]"
              >
                취소
              </button>
              <button
                onClick={handleJoinGroupBuy}
                className="flex-1 py-2.5 rounded-xl bg-[#142B4A] text-white text-sm font-bold hover:bg-[#263F60]"
              >
                참여 확정하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* REPORT MODAL                                                       */}
      {/* ================================================================== */}
      {showReportModal && selectedGroupBuy && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 border border-[#E5E9F0] shadow-xl">
            <h3 className="text-lg font-extrabold text-[#202B38] mb-1">공동구매 게시물 신고</h3>
            <p className="text-xs text-[#778391] mb-4">
              허위 가격 정보, 부적절한 상품, 외부 송금 유도 등 운영 정책 위반 사항을 알려주세요.
            </p>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="신고 사유를 구체적으로 입력해 주세요..."
              className="w-full p-3 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A] mb-4"
            />
            <div className="flex gap-2.5">
              <button
                onClick={() => { setShowReportModal(false); setReportReason(''); }}
                className="flex-1 py-2.5 rounded-xl border border-[#E5E9F0] text-sm font-semibold text-[#778391]"
              >
                취소
              </button>
              <button
                onClick={handleSubmitReport}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-sm font-bold hover:bg-rose-700"
              >
                신고 접수
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* NOTIFICATIONS DRAWER                                               */}
      {/* ================================================================== */}
      {showNotifDrawer && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#E5E9F0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#142B4A]" />
                <h3 className="font-extrabold text-[#202B38]">알림 내역</h3>
              </div>
              <div className="flex items-center gap-3">
                {unreadNotifCount > 0 && (
                  <button
                    onClick={handleMarkAllNotificationsRead}
                    className="text-xs font-semibold text-[#263F60] hover:underline"
                  >
                    모두 읽음 처리
                  </button>
                )}
                <button onClick={() => setShowNotifDrawer(false)}>
                  <X className="w-5 h-5 text-[#778391]" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {userNotifications.length === 0 ? (
                <div className="text-center py-16 text-[#778391] text-sm">
                  도착한 알림이 없습니다.
                </div>
              ) : (
                userNotifications.map(n => (
                  <div
                    key={n.id}
                    onClick={async () => {
                      if (!n.isRead) {
                        await updateDoc(getPublicDoc('notifications', n.id), { isRead: true });
                      }
                      if (n.groupBuyId) {
                        setSelectedGroupBuyId(n.groupBuyId);
                        setShowNotifDrawer(false);
                      }
                    }}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      n.isRead 
                        ? 'bg-white border-[#E5E9F0]' 
                        : 'bg-[#DCE6F0]/35 border-[#263F60]/30'
                    }`}
                  >
                    <p className="text-xs font-medium text-[#202B38] leading-relaxed mb-1">{n.message}</p>
                    <span className="text-[11px] text-[#778391]">{formatTimeAgo(n.createdAtMs)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* ACCOUNT & ROLE VERIFICATION MODAL                                  */}
      {/* ================================================================== */}
      {showAccountModal && (
        <AccountRoleModal
          userProfile={userProfile}
          onClose={() => setShowAccountModal(false)}
          onSave={handleUpdateUserProfile}
          onSwitchAdmin={() => {
            setShowAccountModal(false);
            setAppMode('admin');
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// 6. SUB-COMPONENT: CREATE / EDIT GROUP BUY FORM (공구 만들기)
// ============================================================================
function CreateGroupBuyForm({ authUser, userProfile, editingItem, onSuccess, onCancel, showToast }) {
  const [title, setTitle] = useState(editingItem?.title || '');
  const [category, setCategory] = useState(editingItem?.category || '문구류');
  const [imageUrl, setImageUrl] = useState(editingItem?.imageUrl || PRESET_IMAGES[0].url);
  const [description, setDescription] = useState(editingItem?.description || '');
  const [originalPrice, setOriginalPrice] = useState(editingItem?.originalPrice || '');
  const [groupPrice, setGroupPrice] = useState(editingItem?.groupPrice || '');
  const [targetCount, setTargetCount] = useState(editingItem?.targetCount || 10);
  const [deadline, setDeadline] = useState(
    editingItem?.deadline || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]
  );
  const [notice, setNotice] = useState(editingItem?.notice || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!authUser) return;

    const origNum = Number(originalPrice);
    const grpNum = Number(groupPrice);
    const targetNum = Number(targetCount);

    if (!title.trim() || !description.trim() || origNum <= 0 || grpNum <= 0 || targetNum < 2) {
      showToast('모든 필수 항목과 올바른 가격/인원(최소 2명)을 입력해 주세요.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (editingItem) {
        await updateDoc(getPublicDoc('groupBuys', editingItem.id), {
          title: title.trim(),
          category,
          imageUrl: imageUrl.trim() || PRESET_IMAGES[0].url,
          description: description.trim(),
          originalPrice: origNum,
          groupPrice: grpNum,
          targetCount: targetNum,
          deadline,
          notice: notice.trim()
        });
        showToast('공동구매 정보가 수정되었습니다.');
        onSuccess(editingItem.id);
      } else {
        const newDocRef = await addDoc(getPublicCol('groupBuys'), {
          title: title.trim(),
          category,
          imageUrl: imageUrl.trim() || PRESET_IMAGES[0].url,
          description: description.trim(),
          originalPrice: origNum,
          groupPrice: grpNum,
          targetCount: targetNum,
          currentCount: 1, // Creator automatically counts as 1st participant
          deadline,
          creatorId: authUser.uid,
          creatorName: userProfile?.displayName || '학생 개설자',
          status: 'active',
          isSample: false, // Real user-generated data!
          viewsCount: 1,
          notice: notice.trim(),
          createdAtMs: Date.now()
        });

        // Creator auto-joins their own group buy
        await addDoc(getPublicCol('participants'), {
          groupBuyId: newDocRef.id,
          userId: authUser.uid,
          userName: userProfile?.displayName || '학생 개설자',
          joinedAtMs: Date.now(),
          isSample: false
        });

        // Log creation activity
        await addDoc(getPublicCol('activityLogs'), {
          type: 'create',
          userId: authUser.uid,
          groupBuyId: newDocRef.id,
          category,
          isSample: false,
          timestampMs: Date.now()
        });

        // Notification
        await addDoc(getPublicCol('notifications'), {
          userId: authUser.uid,
          type: 'create_complete',
          message: `[개설 완료] '${title.trim()}' 공동구매가 등록되었습니다.`,
          isRead: false,
          groupBuyId: newDocRef.id,
          createdAtMs: Date.now()
        });

        showToast('새로운 공동구매가 개설되었습니다!');
        onSuccess(newDocRef.id);
      }
    } catch (err) {
      console.error('Create groupBuy error:', err);
      showToast('저장 중 오류가 발생했습니다.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#202B38]">
          {editingItem ? '공동구매 수정하기' : '새 공동구매 제안하기'}
        </h1>
        <p className="text-xs sm:text-sm text-[#778391] mt-1">
          필요한 상품을 직접 제안하고 함께 구매할 학생들을 모아보세요.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 bg-white rounded-2xl border border-[#E5E9F0] p-5 sm:p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#202B38] mb-1.5">상품명 *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 시험기간 집중 스터디 플래너 3권 세트"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#202B38] mb-1.5">카테고리 *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm bg-white focus:outline-none focus:border-[#142B4A]"
              >
                {CATEGORIES.filter(c => c.id !== 'all').map(cat => (
                  <option key={cat.id} value={cat.label}>{cat.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#202B38] mb-1.5">모집 마감일 *</label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
              />
            </div>
          </div>

          {/* Image Picker & URL */}
          <div>
            <label className="block text-xs font-bold text-[#202B38] mb-1.5">상품 대표 이미지 선택 또는 URL 입력</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {PRESET_IMAGES.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                    imageUrl === preset.url
                      ? 'bg-[#142B4A] text-white border-[#142B4A]'
                      : 'bg-[#F5F6F8] text-[#778391] border-[#E5E9F0] hover:text-[#202B38]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="이미지 URL을 직접 입력하거나 위 프리셋을 선택하세요"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E5E9F0] text-xs text-[#778391] focus:outline-none focus:border-[#142B4A]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#202B38] mb-1.5">기존 판매가 (원) *</label>
              <input
                type="number"
                required
                min="100"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="15000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#202B38] mb-1.5">공동구매 목표가 (원) *</label>
              <input
                type="number"
                required
                min="100"
                value={groupPrice}
                onChange={(e) => setGroupPrice(e.target.value)}
                placeholder="9500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#202B38] mb-1.5">목표 참여 인원 (명) *</label>
              <input
                type="number"
                required
                min="2"
                max="500"
                value={targetCount}
                onChange={(e) => setTargetCount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#202B38] mb-1.5">상품 상세 설명 *</label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="상품의 특징, 공동구매로 진행하려는 이유, 구성품 등을 자세히 적어주세요."
              className="w-full p-3.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#202B38] mb-1.5">추가 안내 사항 (선택)</label>
            <input
              type="text"
              value={notice}
              onChange={(e) => setNotice(e.target.value)}
              placeholder="예: 목표 인원 달성 후 수령 방식 안내 예정"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-3 rounded-xl border border-[#E5E9F0] text-sm font-semibold text-[#778391] hover:bg-[#F5F6F8]"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 rounded-xl bg-[#142B4A] text-white text-sm font-bold hover:bg-[#263F60] transition-colors disabled:opacity-50"
            >
              {submitting ? '저장 중...' : editingItem ? '공동구매 수정 완료' : '공동구매 개설하기'}
            </button>
          </div>
        </form>

        {/* Live Preview Column */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#778391] uppercase tracking-wider">등록 전 카드 미리보기</h3>
          <GroupBuyCard
            item={{
              id: 'preview',
              title: title || '입력하신 상품명이 여기에 표시됩니다',
              category,
              imageUrl: imageUrl || PRESET_IMAGES[0].url,
              originalPrice: Number(originalPrice) || 15000,
              groupPrice: Number(groupPrice) || 9900,
              targetCount: Number(targetCount) || 10,
              currentCount: editingItem ? editingItem.currentCount : 1,
              deadline,
              creatorName: userProfile?.displayName || '내 닉네임',
              status: 'active',
              isSample: false
            }}
            isFavorite={false}
            onToggleFavorite={() => {}}
            onSelect={() => {}}
          />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. SUB-COMPONENT: MY PAGE VIEW (마이페이지)
// ============================================================================
function MyPageView({
  authUser,
  userProfile,
  groupBuys,
  userParticipations,
  userFavoritesIds,
  recentlyViewedIds,
  userNotifications,
  onSelectGroupBuy,
  onToggleFavorite,
  onEditGroupBuy,
  onDeleteGroupBuy,
  onMarkAllRead,
  onOpenAccountModal
}) {
  const [myTab, setMyTab] = useState('joined'); // 'joined' | 'created' | 'favorites' | 'recent' | 'notifs'

  const joinedGroupBuys = useMemo(() => {
    const joinedIds = new Set(userParticipations.map(p => p.groupBuyId));
    return groupBuys.filter(g => joinedIds.has(g.id));
  }, [groupBuys, userParticipations]);

  const createdGroupBuys = useMemo(() => {
    if (!authUser) return [];
    return groupBuys.filter(g => g.creatorId === authUser.uid);
  }, [groupBuys, authUser]);

  const favoriteGroupBuys = useMemo(() => {
    return groupBuys.filter(g => userFavoritesIds.has(g.id));
  }, [groupBuys, userFavoritesIds]);

  const recentGroupBuys = useMemo(() => {
    return recentlyViewedIds
      .map(id => groupBuys.find(g => g.id === id))
      .filter(Boolean);
  }, [recentlyViewedIds, groupBuys]);

  const estimatedTotalSavings = useMemo(() => {
    return joinedGroupBuys.reduce((acc, item) => {
      const diff = (item.originalPrice || 0) - (item.groupPrice || 0);
      return acc + (diff > 0 ? diff : 0);
    }, 0);
  }, [joinedGroupBuys]);

  return (
    <div className="space-y-6">
      {/* Profile Summary Card */}
      <div className="bg-white rounded-2xl border border-[#E5E9F0] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#142B4A] text-white text-xl font-extrabold flex items-center justify-center">
            {(userProfile?.displayName || 'M')[0]}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-[#202B38]">{userProfile?.displayName || '학생 이용자'}</h2>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#DCE6F0] text-[#142B4A]">
                {userProfile?.role === 'admin' ? '제작자/관리자' : '일반 회원'}
              </span>
            </div>
            <p className="text-xs text-[#778391] mt-0.5">{userProfile?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-xl bg-[#F5F6F8] border border-[#E5E9F0] text-right">
            <div className="text-[11px] text-[#778391]">나의 누적 예상 절약액</div>
            <div className="text-base font-extrabold text-[#142B4A]">{formatPrice(estimatedTotalSavings)}원</div>
          </div>
          <button
            onClick={onOpenAccountModal}
            className="px-4 py-2.5 rounded-xl border border-[#E5E9F0] text-xs font-bold text-[#202B38] hover:bg-[#F5F6F8]"
          >
            계정 설정
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'joined', label: `참여한 공구 (${joinedGroupBuys.length})` },
          { id: 'created', label: `개설한 공구 (${createdGroupBuys.length})` },
          { id: 'favorites', label: `관심 상품 (${favoriteGroupBuys.length})` },
          { id: 'recent', label: `최근 본 상품 (${recentGroupBuys.length})` },
          { id: 'notifs', label: `알림 내역 (${userNotifications.length})` }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setMyTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              myTab === tab.id
                ? 'bg-[#142B4A] text-white'
                : 'bg-white border border-[#E5E9F0] text-[#778391] hover:text-[#202B38]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {myTab === 'joined' && (
        joinedGroupBuys.length === 0 ? (
          <EmptyState message="아직 참여한 공동구매가 없습니다." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {joinedGroupBuys.map(item => (
              <GroupBuyCard
                key={item.id}
                item={item}
                isFavorite={userFavoritesIds.has(item.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectGroupBuy}
              />
            ))}
          </div>
        )
      )}

      {myTab === 'created' && (
        createdGroupBuys.length === 0 ? (
          <EmptyState message="직접 개설한 공동구매가 없습니다." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {createdGroupBuys.map(item => (
              <div key={item.id} className="bg-white rounded-2xl border border-[#E5E9F0] p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <StatusBadge status={item.status} daysLeft={getDaysLeft(item.deadline)} />
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onEditGroupBuy(item)}
                        className="p-1.5 rounded-lg text-[#778391] hover:text-[#142B4A] hover:bg-[#F5F6F8]"
                        title="수정"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteGroupBuy(item)}
                        className="p-1.5 rounded-lg text-[#778391] hover:text-rose-600 hover:bg-rose-50"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h4 
                    onClick={() => onSelectGroupBuy(item)}
                    className="font-bold text-[#202B38] text-sm mb-2 cursor-pointer hover:underline"
                  >
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#778391] mb-3">
                    공구가 {formatPrice(item.groupPrice)}원 · 참여 {item.currentCount}/{item.targetCount}명
                  </p>
                </div>
                <button
                  onClick={() => onSelectGroupBuy(item)}
                  className="w-full py-2 rounded-xl bg-[#F5F6F8] text-xs font-bold text-[#142B4A] hover:bg-[#DCE6F0]"
                >
                  상세 보기
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {myTab === 'favorites' && (
        favoriteGroupBuys.length === 0 ? (
          <EmptyState message="관심 등록한 상품이 없습니다." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {favoriteGroupBuys.map(item => (
              <GroupBuyCard
                key={item.id}
                item={item}
                isFavorite={true}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectGroupBuy}
              />
            ))}
          </div>
        )
      )}

      {myTab === 'recent' && (
        recentGroupBuys.length === 0 ? (
          <EmptyState message="최근 조회한 공동구매 내역이 없습니다." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentGroupBuys.map(item => (
              <GroupBuyCard
                key={item.id}
                item={item}
                isFavorite={userFavoritesIds.has(item.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectGroupBuy}
              />
            ))}
          </div>
        )
      )}

      {myTab === 'notifs' && (
        <div className="bg-white rounded-2xl border border-[#E5E9F0] p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm text-[#202B38]">전체 알림 내역</h3>
            <button onClick={onMarkAllRead} className="text-xs font-semibold text-[#263F60] hover:underline">
              모두 읽음 표시
            </button>
          </div>
          {userNotifications.length === 0 ? (
            <p className="text-center py-8 text-xs text-[#778391]">알림 내역이 없습니다.</p>
          ) : (
            <div className="space-y-2">
              {userNotifications.map(n => (
                <div key={n.id} className={`p-3 rounded-xl border text-xs ${n.isRead ? 'border-[#E5E9F0] bg-white' : 'border-[#263F60]/30 bg-[#DCE6F0]/30'}`}>
                  <p className="font-medium text-[#202B38]">{n.message}</p>
                  <span className="text-[11px] text-[#778391] mt-1 block">{formatTimeAgo(n.createdAtMs)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E5E9F0] p-12 text-center text-sm text-[#778391]">
      {message}
    </div>
  );
}

// ============================================================================
// 8. SUB-COMPONENT: ACCOUNT & ROLE VERIFICATION MODAL
// ============================================================================
function AccountRoleModal({ userProfile, onClose, onSave, onSwitchAdmin }) {
  const [name, setName] = useState(userProfile?.displayName || '');
  const [role, setRole] = useState(userProfile?.role || 'user');
  
  const [errorMsg, setErrorMsg] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    setErrorMsg('');
    onSave(name, userProfile?.role === 'admin' ? 'admin' : 'user');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white max-w-md w-full rounded-2xl p-6 border border-[#E5E9F0] shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-extrabold text-[#202B38]">계정 및 권한 설정</h3>
          <button onClick={onClose}><X className="w-5 h-5 text-[#778391]" /></button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#202B38] mb-1">표시 닉네임</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E9F0] text-sm focus:outline-none focus:border-[#142B4A]"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[#F5F6F8] border border-[#E5E9F0]">
            <p className="text-xs font-bold text-[#202B38]">계정 권한</p>
            <p className="text-xs text-[#778391] mt-2">{userProfile?.role === 'admin' ? '관리자' : '일반 이용자'}</p>
            <p className="text-[11px] text-[#778391] mt-2">관리자 권한은 앱에서 직접 변경할 수 없으며 안전한 운영자 절차로만 부여됩니다.</p>
          </div>

          {userProfile?.role === 'admin' && (
            <button
              type="button"
              onClick={onSwitchAdmin}
              className="w-full py-2.5 rounded-xl bg-[#DCE6F0] text-[#142B4A] text-xs font-extrabold hover:bg-[#142B4A] hover:text-white transition-colors flex items-center justify-center gap-1.5"
            >
              <BarChart3 className="w-4 h-4" /> 관리자 분석 대시보드로 이동
            </button>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[#E5E9F0] text-xs font-semibold text-[#778391]"
            >
              닫기
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-[#142B4A] text-white text-xs font-bold hover:bg-[#263F60]"
            >
              저장하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// 9. CREATOR-ONLY SAAS ADMIN DASHBOARD (관리자 시스템)
// ============================================================================
function AdminDashboard({
  userProfile,
  allUsers,
  groupBuys,
  participants,
  reports,
  activityLogs,
  adminTab,
  setAdminTab,
  adminPeriod,
  setAdminPeriod,
  includeSample,
  setIncludeSample,
  onExitAdmin,
  showToast
}) {
  const [adminSearch, setAdminSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Period Cutoff Timestamp
  const periodCutoffMs = useMemo(() => {
    const now = Date.now();
    if (adminPeriod === 'today') {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      return startOfDay.getTime();
    }
    if (adminPeriod === '7d') return now - 7 * 86400000;
    if (adminPeriod === '30d') return now - 30 * 86400000;
    return 0; // 'all'
  }, [adminPeriod]);

  // Filtered Datasets (Strictly separating Sample Data vs Real Operational Data)
  const filteredGroupBuys = useMemo(() => {
    return groupBuys.filter(g => {
      if (!includeSample && g.isSample) return false;
      if (periodCutoffMs > 0 && (g.createdAtMs || 0) < periodCutoffMs) return false;
      return true;
    });
  }, [groupBuys, includeSample, periodCutoffMs]);

  const filteredParticipants = useMemo(() => {
    return participants.filter(p => {
      if (!includeSample && p.isSample) return false;
      if (periodCutoffMs > 0 && (p.joinedAtMs || 0) < periodCutoffMs) return false;
      return true;
    });
  }, [participants, includeSample, periodCutoffMs]);

  const filteredLogs = useMemo(() => {
    return activityLogs.filter(l => {
      if (!includeSample && l.isSample) return false;
      if (periodCutoffMs > 0 && (l.timestampMs || 0) < periodCutoffMs) return false;
      return true;
    });
  }, [activityLogs, includeSample, periodCutoffMs]);

  // Core KPI Calculations (Zero Fake Numbers!)
  const kpis = useMemo(() => {
    const now = Date.now();
    const oneDayAgo = now - 86400000;
    const thirtyDaysAgo = now - 30 * 86400000;

    const totalUsers = allUsers.length;
    const newUsers = allUsers.filter(u => (u.createdAtMs || 0) >= (periodCutoffMs || oneDayAgo)).length;
    
    const dauUsers = new Set(
      activityLogs.filter(l => (l.timestampMs || 0) >= oneDayAgo && l.userId).map(l => l.userId)
    );
    allUsers.forEach(u => {
      if ((u.lastActiveAtMs || 0) >= oneDayAgo) dauUsers.add(u.uid);
    });

    const mauUsers = new Set(
      activityLogs.filter(l => (l.timestampMs || 0) >= thirtyDaysAgo && l.userId).map(l => l.userId)
    );
    allUsers.forEach(u => {
      if ((u.lastActiveAtMs || 0) >= thirtyDaysAgo) mauUsers.add(u.uid);
    });

    const totalCreated = filteredGroupBuys.length;
    // Count participations: if includeSample is true, include sample items' baseline currentCount
    const realJoinCount = filteredParticipants.length;
    const sampleBaselineJoins = includeSample
      ? filteredGroupBuys.filter(g => g.isSample).reduce((sum, g) => sum + (g.currentCount || 0), 0)
      : 0;
    const totalJoins = realJoinCount + sampleBaselineJoins;

    const activeCount = filteredGroupBuys.filter(g => g.status === 'active').length;
    const completedCount = filteredGroupBuys.filter(g => g.status === 'completed' || g.currentCount >= g.targetCount).length;
    const successRate = totalCreated > 0 ? Math.round((completedCount / totalCreated) * 100) : null;

    // Estimated Savings
    const groupBuyMap = new Map(groupBuys.map(g => [g.id, g]));
    let totalSavings = filteredParticipants.reduce((sum, p) => {
      const gb = groupBuyMap.get(p.groupBuyId);
      if (!gb) return sum;
      const diff = (gb.originalPrice || 0) - (gb.groupPrice || 0);
      return sum + (diff > 0 ? diff : 0);
    }, 0);

    if (includeSample) {
      totalSavings += filteredGroupBuys
        .filter(g => g.isSample)
        .reduce((sum, g) => sum + Math.max(0, (g.originalPrice - g.groupPrice) * (g.currentCount || 0)), 0);
    }

    // User retention / re-participation rate
    const userJoinCounts = {};
    filteredParticipants.forEach(p => {
      userJoinCounts[p.userId] = (userJoinCounts[p.userId] || 0) + 1;
    });
    const uniqueJoiners = Object.keys(userJoinCounts).length;
    const repeatJoiners = Object.values(userJoinCounts).filter(c => c >= 2).length;
    const repeatRate = uniqueJoiners > 0 ? Math.round((repeatJoiners / uniqueJoiners) * 100) : null;
    const avgJoinsPerUser = uniqueJoiners > 0 ? (realJoinCount / uniqueJoiners).toFixed(1) : '0.0';

    return {
      totalUsers,
      newUsers,
      dau: dauUsers.size,
      mau: mauUsers.size,
      totalCreated,
      totalJoins,
      activeCount,
      completedCount,
      successRate,
      totalSavings,
      repeatRate,
      avgJoinsPerUser
    };
  }, [allUsers, activityLogs, filteredGroupBuys, filteredParticipants, groupBuys, includeSample, periodCutoffMs]);

  // Consumption Trend Analytics
  const categoryStats = useMemo(() => {
    const map = {};
    CATEGORIES.filter(c => c.id !== 'all').forEach(c => {
      map[c.label] = { category: c.label, created: 0, joins: 0, views: 0 };
    });

    filteredGroupBuys.forEach(g => {
      if (!map[g.category]) map[g.category] = { category: g.category, created: 0, joins: 0, views: 0 };
      map[g.category].created += 1;
      if (g.isSample && includeSample) {
        map[g.category].joins += (g.currentCount || 0);
        map[g.category].views += (g.viewsCount || 0);
      }
    });

    const gbMap = new Map(groupBuys.map(g => [g.id, g]));
    filteredParticipants.forEach(p => {
      const gb = gbMap.get(p.groupBuyId);
      if (gb && map[gb.category]) {
        map[gb.category].joins += 1;
      }
    });

    filteredLogs.filter(l => l.type === 'view').forEach(l => {
      if (l.category && map[l.category]) {
        map[l.category].views += 1;
      }
    });

    return Object.values(map).sort((a, b) => (b.joins + b.views) - (a.joins + a.views));
  }, [filteredGroupBuys, filteredParticipants, filteredLogs, groupBuys, includeSample]);

  // Price Tier Analytics
  const priceTierStats = useMemo(() => {
    const tiers = [
      { label: '1만원 미만', count: 0 },
      { label: '1만원 ~ 2만원', count: 0 },
      { label: '2만원 ~ 3만원', count: 0 },
      { label: '3만원 이상', count: 0 }
    ];
    const gbMap = new Map(groupBuys.map(g => [g.id, g]));

    const addPrice = (price, weight = 1) => {
      if (price < 10000) tiers[0].count += weight;
      else if (price < 20000) tiers[1].count += weight;
      else if (price < 30000) tiers[2].count += weight;
      else tiers[3].count += weight;
    };

    filteredParticipants.forEach(p => {
      const gb = gbMap.get(p.groupBuyId);
      if (gb) addPrice(gb.groupPrice, 1);
    });

    if (includeSample) {
      filteredGroupBuys.filter(g => g.isSample).forEach(g => addPrice(g.groupPrice, g.currentCount || 0));
    }

    return tiers;
  }, [filteredParticipants, filteredGroupBuys, groupBuys, includeSample]);

  // Top 10 Popular Products & Conversion Rate
  const topProducts = useMemo(() => {
    return [...filteredGroupBuys]
      .map(g => {
        const views = g.viewsCount || 0;
        const joins = g.currentCount || 0;
        const convRate = views > 0 ? Math.min(100, Math.round((joins / views) * 100)) : 0;
        return { ...g, convRate };
      })
      .sort((a, b) => b.currentCount - a.currentCount)
      .slice(0, 10);
  }, [filteredGroupBuys]);

  // Daily Trend Data (Last 7 Days)
  const dailyTrendSeries = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = `${d.getMonth() + 1}/${d.getDate()}`;
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const end = start + 86400000;

      const signups = allUsers.filter(u => (u.createdAtMs || 0) >= start && (u.createdAtMs || 0) < end).length;
      const joins = filteredParticipants.filter(p => (p.joinedAtMs || 0) >= start && (p.joinedAtMs || 0) < end).length;

      days.push({ label: key, signups, joins });
    }
    return days;
  }, [allUsers, filteredParticipants]);

  // Admin Moderation Handlers
  const handleAdminStatusChange = async (id, newStatus) => {
    try {
      await updateDoc(getPublicDoc('groupBuys', id), { status: newStatus });
      showToast(`공동구매 상태가 '${newStatus}'(으)로 변경되었습니다.`);
    } catch (e) {
      showToast('상태 변경 실패', 'error');
    }
  };

  const handleResolveReport = async (report, hidePost) => {
    try {
      await updateDoc(getPublicDoc('reports', report.id), { status: 'resolved' });
      if (hidePost && report.groupBuyId) {
        await updateDoc(getPublicDoc('groupBuys', report.groupBuyId), { status: 'hidden' });
      }
      showToast(hidePost ? '신고 처리 및 해당 게시물이 숨김 조치되었습니다.' : '신고가 검토 완료 처리되었습니다.');
    } catch (e) {
      showToast('신고 처리 오류', 'error');
    }
  };

  const navItems = [
    { id: 'overview', label: '대시보드 개요', icon: BarChart3 },
    { id: 'users', label: '이용자 분석', icon: Users },
    { id: 'trends', label: '소비 트렌드', icon: TrendingUp },
    { id: 'groupbuys', label: '공동구매·상품 관리', icon: Package },
    { id: 'reports', label: '신고 및 운영 관리', icon: Flag }
  ];

  return (
    <div className="min-h-screen bg-[#F5F6F8] text-[#202B38] flex flex-col lg:flex-row">
      {/* Admin Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#142B4A] text-white shrink-0">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 rounded-lg bg-white text-[#142B4A] font-black flex items-center justify-center">M</div>
            <span className="text-lg font-extrabold tracking-tight">MOA Admin</span>
          </div>
          <p className="text-[11px] text-[#DCE6F0]">제작자 전용 데이터 분석 시스템</p>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = adminTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setAdminTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  active ? 'bg-white text-[#142B4A]' : 'text-[#DCE6F0] hover:bg-white/10'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="px-3 py-2 rounded-xl bg-white/10 text-xs">
            <div className="text-[#DCE6F0] text-[10px]">인증된 운영자 계정</div>
            <div className="font-bold truncate">{userProfile?.displayName}</div>
          </div>
          <button
            onClick={onExitAdmin}
            className="w-full py-2.5 px-3 rounded-xl border border-white/20 text-xs font-bold text-white hover:bg-white/10 flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> 일반 이용자 앱으로 돌아가기
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Admin Top Header */}
        <header className="bg-white border-b border-[#E5E9F0] px-4 sm:px-8 py-4 sticky top-0 z-20">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg border border-[#E5E9F0]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold text-[#202B38]">
                  {navItems.find(n => n.id === adminTab)?.label}
                </h1>
                <p className="text-xs text-[#778391]">
                  실시간 데이터베이스 집계 · {includeSample ? '예시 데이터 포함 시뮬레이션 모드' : '실제 이용자 운영 데이터 기준 (예시 제외)'}
                </p>
              </div>
            </div>

            {/* Period Filter & Sample Data Toggle */}
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E5E9F0] bg-[#F5F6F8] cursor-pointer text-xs font-semibold text-[#202B38]">
                <input
                  type="checkbox"
                  checked={includeSample}
                  onChange={(e) => setIncludeSample(e.target.checked)}
                  className="accent-[#142B4A]"
                />
                <span>예시 데이터 포함 보기</span>
              </label>

              <div className="flex rounded-xl bg-[#F5F6F8] p-1 border border-[#E5E9F0]">
                {[
                  { id: 'today', label: '오늘' },
                  { id: '7d', label: '최근 7일' },
                  { id: '30d', label: '최근 30일' },
                  { id: 'all', label: '전체 기간' }
                ].map(p => (
                  <button
                    key={p.id}
                    onClick={() => setAdminPeriod(p.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      adminPeriod === p.id ? 'bg-[#142B4A] text-white' : 'text-[#778391] hover:text-[#202B38]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <button
                onClick={onExitAdmin}
                className="lg:hidden px-3 py-2 rounded-xl bg-[#142B4A] text-white text-xs font-bold"
              >
                앱 복귀
              </button>
            </div>
          </div>

          {/* Mobile Drawer Nav */}
          {mobileMenuOpen && (
            <div className="lg:hidden mt-3 pt-3 border-t border-[#E5E9F0] flex flex-wrap gap-2">
              {navItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => { setAdminTab(item.id); setMobileMenuOpen(false); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                    adminTab === item.id ? 'bg-[#142B4A] text-white' : 'bg-[#F5F6F8] text-[#202B38]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Admin Tab Body */}
        <div className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* ============================================================== */}
          {/* ADMIN TAB 1: OVERVIEW KPI & CHARTS                             */}
          {/* ============================================================== */}
          {adminTab === 'overview' && (
            <>
              {/* Strict Data Integrity Banner */}
              <div className="bg-white rounded-2xl border border-[#DCE6F0] p-4 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#142B4A] shrink-0 mt-0.5" />
                <div className="text-xs text-[#202B38] leading-relaxed">
                  <strong>데이터 무결성 원칙 적용 중:</strong> 실제 이용자 활동이 없는 초기 상태의 지표는 임의의 가짜 수치를 생성하지 않고 <code className="px-1 py-0.5 bg-[#F5F6F8] rounded">0</code> 또는 <code className="px-1 py-0.5 bg-[#F5F6F8] rounded">데이터 없음</code>으로 정확히 표기합니다. 우측 상단 <strong>'예시 데이터 포함 보기'</strong>를 켜면 초기 샘플 8종의 시뮬레이션 수치를 함께 비교할 수 있습니다.
                </div>
              </div>

              {/* 11 Required KPI Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard title="전체 가입자 수" value={`${kpis.totalUsers}명`} basis="누적 가입 계정 기준" />
                <KpiCard title="신규 가입자 수" value={`${kpis.newUsers}명`} basis={`선택 기간(${adminPeriod}) 신규 가입`} />
                <KpiCard title="일간 활성 이용자 (DAU)" value={`${kpis.dau}명`} basis="최근 24시간 고유 활동 이용자" />
                <KpiCard title="월간 활성 이용자 (MAU)" value={`${kpis.mau}명`} basis="최근 30일 고유 활동 이용자" />
                <KpiCard title="누적 공동구매 개설 수" value={`${kpis.totalCreated}건`} basis={includeSample ? '예시 데이터 포함' : '실제 이용자 개설 기준'} />
                <KpiCard title="누적 공동구매 참여 건수" value={`${kpis.totalJoins}건`} basis="실제 참여 확정 기록 합계" />
                <KpiCard title="현재 진행 중인 공동구매" value={`${kpis.activeCount}건`} basis="모집 중(active) 상태 공구" />
                <KpiCard title="목표 인원 달성 공구" value={`${kpis.completedCount}건`} basis="목표 인원 100% 도달 공구" />
                <KpiCard 
                  title="공동구매 성공률" 
                  value={kpis.successRate === null ? '데이터 없음' : `${kpis.successRate}%`} 
                  basis="달성 공구 / 전체 개설 공구" 
                />
                <KpiCard 
                  title="누적 절약 추정액" 
                  value={`${formatPrice(kpis.totalSavings)}원`} 
                  basis="(기존가 - 공구가) × 참여 건수" 
                />
                <KpiCard 
                  title="거래액 (GMV)" 
                  value="미집계 (MVP 정책)" 
                  basis="초기 MVP 실제 결제 미도입" 
                  muted 
                />
              </div>

              {/* Visualizations Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Daily Signups & Participations Line Chart */}
                <div className="bg-white rounded-2xl border border-[#E5E9F0] p-5">
                  <h3 className="text-sm font-extrabold text-[#202B38] mb-1">최근 7일 신규 가입 및 공구 참여 추이</h3>
                  <p className="text-xs text-[#778391] mb-4">일별 실제 데이터베이스 기록 기준</p>
                  <SimpleTrendChart data={dailyTrendSeries} />
                </div>

                {/* Category Share Bar Chart */}
                <div className="bg-white rounded-2xl border border-[#E5E9F0] p-5">
                  <h3 className="text-sm font-extrabold text-[#202B38] mb-1">카테고리별 참여 및 관심 비중</h3>
                  <p className="text-xs text-[#778391] mb-4">카테고리별 참여 건수 및 조회수 집계</p>
                  <div className="space-y-3">
                    {categoryStats.slice(0, 6).map(cat => {
                      const maxVal = Math.max(1, ...categoryStats.map(c => c.joins + c.views));
                      const pct = Math.round(((cat.joins + cat.views) / maxVal) * 100);
                      return (
                        <div key={cat.category}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-[#202B38]">{cat.category}</span>
                            <span className="text-[#778391]">참여 {cat.joins}건 · 조회 {cat.views}회</span>
                          </div>
                          <div className="w-full h-2.5 bg-[#F5F6F8] rounded-full overflow-hidden">
                            <div className="h-full bg-[#142B4A] rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ============================================================== */}
          {/* ADMIN TAB 2: USER ANALYTICS (이용자 분석)                      */}
          {/* ============================================================== */}
          {adminTab === 'users' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard title="전체 가입자 수" value={`${kpis.totalUsers}명`} basis="익명화된 고유 이용자 ID 기준" />
                <KpiCard title="일간 활성 이용자 (DAU)" value={`${kpis.dau}명`} basis="최근 24시간 활동" />
                <KpiCard 
                  title="재참여율" 
                  value={kpis.repeatRate === null ? '데이터 없음' : `${kpis.repeatRate}%`} 
                  basis="2회 이상 공구 참여 이용자 비율" 
                />
                <KpiCard 
                  title="이용자당 평균 참여 횟수" 
                  value={`${kpis.avgJoinsPerUser}회`} 
                  basis="총 참여 건수 / 고유 참여자 수" 
                />
              </div>

              <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6">
                <h3 className="text-base font-extrabold text-[#202B38] mb-1">이용자 활동 현황 (익명화 집계)</h3>
                <p className="text-xs text-[#778391] mb-4">개인정보 보호 정책에 따라 민감한 개인정보는 노출하지 않습니다.</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#E5E9F0] text-[#778391]">
                        <th className="py-3 px-3">익명 이용자 ID</th>
                        <th className="py-3 px-3">권한 구분</th>
                        <th className="py-3 px-3">개설 공구 수</th>
                        <th className="py-3 px-3">참여 공구 수</th>
                        <th className="py-3 px-3">최근 활동</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allUsers.map(u => {
                        const createdCnt = groupBuys.filter(g => g.creatorId === u.uid && !g.isSample).length;
                        const joinedCnt = participants.filter(p => p.userId === u.uid && !p.isSample).length;
                        return (
                          <tr key={u.uid} className="border-b border-[#F5F6F8]">
                            <td className="py-3 px-3 font-mono text-[#202B38]">USR-{u.uid.slice(0, 8)}</td>
                            <td className="py-3 px-3">
                              <span className={`px-2 py-0.5 rounded font-semibold ${u.role === 'admin' ? 'bg-[#142B4A] text-white' : 'bg-[#F5F6F8] text-[#778391]'}`}>
                                {u.role === 'admin' ? '관리자' : '일반 이용자'}
                              </span>
                            </td>
                            <td className="py-3 px-3 font-semibold">{createdCnt}건</td>
                            <td className="py-3 px-3 font-semibold">{joinedCnt}건</td>
                            <td className="py-3 px-3 text-[#778391]">{formatTimeAgo(u.lastActiveAtMs)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ADMIN TAB 3: CONSUMPTION TRENDS (소비 트렌드 분석)             */}
          {/* ============================================================== */}
          {adminTab === 'trends' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Price Tier Distribution */}
                <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6">
                  <h3 className="text-base font-extrabold text-[#202B38] mb-1">가격대별 공동구매 참여 현황</h3>
                  <p className="text-xs text-[#778391] mb-4">학생들이 가장 활발하게 참여하는 공동구매 가격 구간</p>
                  <div className="space-y-3.5">
                    {priceTierStats.map(tier => {
                      const maxC = Math.max(1, ...priceTierStats.map(t => t.count));
                      const pct = Math.round((tier.count / maxC) * 100);
                      return (
                        <div key={tier.label}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-bold text-[#202B38]">{tier.label}</span>
                            <span className="font-semibold text-[#142B4A]">{tier.count}건 참여</span>
                          </div>
                          <div className="w-full h-3 bg-[#F5F6F8] rounded-full overflow-hidden">
                            <div className="h-full bg-[#263F60] rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Category Demand Breakdown */}
                <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6">
                  <h3 className="text-base font-extrabold text-[#202B38] mb-1">카테고리별 수요 및 개설 현황</h3>
                  <p className="text-xs text-[#778391] mb-4">카테고리별 개설 수, 참여 건수, 조회수 비교</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E9F0] text-[#778391]">
                          <th className="py-2">카테고리</th>
                          <th className="py-2">개설 수</th>
                          <th className="py-2">참여 건수</th>
                          <th className="py-2">조회수</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categoryStats.map(c => (
                          <tr key={c.category} className="border-b border-[#F5F6F8]">
                            <td className="py-2.5 font-bold text-[#202B38]">{c.category}</td>
                            <td className="py-2.5">{c.created}건</td>
                            <td className="py-2.5 font-semibold text-[#142B4A]">{c.joins}건</td>
                            <td className="py-2.5 text-[#778391]">{c.views}회</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* TOP 10 Popular & Conversion Rate Table */}
              <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6">
                <h3 className="text-base font-extrabold text-[#202B38] mb-1">인기 공동구매 TOP 10 및 조회수 대비 참여 전환율</h3>
                <p className="text-xs text-[#778391] mb-4">전환율 계산 기준: (참여 인원 / 상품 조회수) × 100</p>
                {topProducts.length === 0 ? (
                  <p className="text-sm text-[#778391] py-8 text-center">집계할 공동구매 데이터가 없습니다.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E9F0] text-[#778391]">
                          <th className="py-3 px-2">순위</th>
                          <th className="py-3 px-2">상품명</th>
                          <th className="py-3 px-2">카테고리</th>
                          <th className="py-3 px-2">공구가</th>
                          <th className="py-3 px-2">조회수</th>
                          <th className="py-3 px-2">참여/목표</th>
                          <th className="py-3 px-2">참여 전환율</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topProducts.map((item, idx) => (
                          <tr key={item.id} className="border-b border-[#F5F6F8]">
                            <td className="py-3 px-2 font-extrabold text-[#142B4A]">#{idx + 1}</td>
                            <td className="py-3 px-2 font-bold text-[#202B38]">
                              {item.title}
                              {item.isSample && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#F5F6F8] text-[#778391]">예시</span>}
                            </td>
                            <td className="py-3 px-2 text-[#778391]">{item.category}</td>
                            <td className="py-3 px-2 font-semibold">{formatPrice(item.groupPrice)}원</td>
                            <td className="py-3 px-2">{item.viewsCount || 0}회</td>
                            <td className="py-3 px-2 font-semibold">{item.currentCount} / {item.targetCount}명</td>
                            <td className="py-3 px-2">
                              <span className="px-2 py-0.5 rounded bg-[#DCE6F0] text-[#142B4A] font-bold">
                                {item.convRate}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ADMIN TAB 4: GROUP BUY & PRODUCT MANAGEMENT (공동구매·상품 관리) */}
          {/* ============================================================== */}
          {adminTab === 'groupbuys' && (
            <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#202B38]">전체 공동구매 및 상품 통합 관리</h3>
                  <p className="text-xs text-[#778391]">진행 상태 변경, 부적절 게시물 숨김 처리 및 삭제</p>
                </div>
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="상품명 또는 개설자 검색..."
                  className="px-3.5 py-2 rounded-xl border border-[#E5E9F0] text-xs w-full sm:w-64 focus:outline-none focus:border-[#142B4A]"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E9F0] text-[#778391]">
                      <th className="py-3 px-2">상품명</th>
                      <th className="py-3 px-2">구분</th>
                      <th className="py-3 px-2">개설자</th>
                      <th className="py-3 px-2">공구가</th>
                      <th className="py-3 px-2">달성률</th>
                      <th className="py-3 px-2">마감일</th>
                      <th className="py-3 px-2">상태 제어</th>
                      <th className="py-3 px-2">삭제</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupBuys
                      .filter(g => !adminSearch || g.title.toLowerCase().includes(adminSearch.toLowerCase()) || (g.creatorName || '').toLowerCase().includes(adminSearch.toLowerCase()))
                      .map(item => (
                        <tr key={item.id} className="border-b border-[#F5F6F8]">
                          <td className="py-3 px-2 font-bold text-[#202B38] max-w-[220px] truncate">{item.title}</td>
                          <td className="py-3 px-2">
                            {item.isSample ? (
                              <span className="px-2 py-0.5 rounded bg-[#F5F6F8] text-[#778391]">예시</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-[#DCE6F0] text-[#142B4A] font-semibold">실제</span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-[#778391]">{item.creatorName}</td>
                          <td className="py-3 px-2 font-semibold">{formatPrice(item.groupPrice)}원</td>
                          <td className="py-3 px-2 font-bold text-[#142B4A]">
                            {item.currentCount}/{item.targetCount} ({Math.round((item.currentCount / Math.max(1, item.targetCount)) * 100)}%)
                          </td>
                          <td className="py-3 px-2 text-[#778391]">{item.deadline}</td>
                          <td className="py-3 px-2">
                            <select
                              value={item.status}
                              onChange={(e) => handleAdminStatusChange(item.id, e.target.value)}
                              className="px-2 py-1 rounded-lg border border-[#E5E9F0] bg-white text-xs font-semibold"
                            >
                              <option value="active">진행 중 (active)</option>
                              <option value="completed">모집 완료 (completed)</option>
                              <option value="closed">모집 마감 (closed)</option>
                              <option value="hidden">숨김 처리 (hidden)</option>
                            </select>
                          </td>
                          <td className="py-3 px-2">
                            <button
                              onClick={async () => {
                                await deleteDoc(getPublicDoc('groupBuys', item.id));
                                showToast('게시물이 영구 삭제되었습니다.');
                              }}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                              title="영구 삭제"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ADMIN TAB 5: REPORTS & MODERATION (신고 및 문의)               */}
          {/* ============================================================== */}
          {adminTab === 'reports' && (
            <div className="bg-white rounded-2xl border border-[#E5E9F0] p-6 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-[#202B38]">이용자 신고 접수 및 검토 관리</h3>
                <p className="text-xs text-[#778391]">부적절 게시물 신고 내역을 확인하고 즉시 숨김 조치할 수 있습니다.</p>
              </div>

              {reports.length === 0 ? (
                <div className="py-12 text-center text-sm text-[#778391]">
                  현재 접수된 신고 내역이 없습니다.
                </div>
              ) : (
                <div className="space-y-3">
                  {reports.map(r => (
                    <div key={r.id} className="p-4 rounded-xl border border-[#E5E9F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            r.status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {r.status === 'pending' ? '검토 대기' : '처리 완료'}
                          </span>
                          <span className="text-xs font-bold text-[#202B38]">{r.groupBuyTitle}</span>
                          <span className="text-[11px] text-[#778391]">· {formatTimeAgo(r.createdAtMs)}</span>
                        </div>
                        <p className="text-xs text-[#202B38] bg-[#F5F6F8] p-2.5 rounded-lg mt-1.5">
                          신고 사유: {r.reason}
                        </p>
                      </div>

                      {r.status === 'pending' && (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleResolveReport(r, false)}
                            className="px-3 py-2 rounded-xl border border-[#E5E9F0] text-xs font-semibold text-[#778391] hover:bg-[#F5F6F8]"
                          >
                            이상 없음 (종결)
                          </button>
                          <button
                            onClick={() => handleResolveReport(r, true)}
                            className="px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
                          >
                            게시물 숨김 처리
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. ADMIN KPI CARD & LIGHTWEIGHT SVG CHART COMPONENTS
// ============================================================================
function KpiCard({ title, value, basis, muted = false }) {
  return (
    <div className="bg-white rounded-2xl border border-[#E5E9F0] p-4 sm:p-5 flex flex-col justify-between">
      <div className="text-xs font-semibold text-[#778391] mb-2">{title}</div>
      <div className={`text-xl sm:text-2xl font-extrabold mb-2 ${muted ? 'text-[#778391] text-base' : 'text-[#142B4A]'}`}>
        {value}
      </div>
      <div className="text-[11px] text-[#778391] pt-2 border-t border-[#F5F6F8]">
        기준: {basis}
      </div>
    </div>
  );
}

function SimpleTrendChart({ data }) {
  const maxVal = Math.max(4, ...data.map(d => Math.max(d.signups, d.joins)));
  const width = 500;
  const height = 180;
  const padX = 35;
  const padY = 25;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  const getPoints = (key) => {
    return data.map((d, idx) => {
      const x = padX + (idx / Math.max(1, data.length - 1)) * chartW;
      const y = padY + chartH - (d[key] / maxVal) * chartH;
      return `${x},${y}`;
    }).join(' ');
  };

  return (
    <div>
      <div className="flex items-center gap-4 text-xs mb-2">
        <span className="flex items-center gap-1.5 font-semibold text-[#142B4A]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#142B4A]" /> 공구 참여 건수
        </span>
        <span className="flex items-center gap-1.5 font-semibold text-[#778391]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#778391]" /> 신규 가입자 수
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
        {/* Horizontal Grid Lines */}
        {[0, 0.5, 1].map((ratio, idx) => {
          const y = padY + chartH - ratio * chartH;
          return (
            <g key={idx}>
              <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#E5E9F0" strokeDasharray="3 3" />
              <text x={padX - 8} y={y + 3} fontSize="10" fill="#778391" textAnchor="end">
                {Math.round(maxVal * ratio)}
              </text>
            </g>
          );
        })}

        {/* Signups Line */}
        <polyline
          fill="none"
          stroke="#778391"
          strokeWidth="2"
          points={getPoints('signups')}
        />

        {/* Joins Line */}
        <polyline
          fill="none"
          stroke="#142B4A"
          strokeWidth="3"
          points={getPoints('joins')}
        />

        {/* Data Points & X-Axis Labels */}
        {data.map((d, idx) => {
          const x = padX + (idx / Math.max(1, data.length - 1)) * chartW;
          const yJoin = padY + chartH - (d.joins / maxVal) * chartH;
          return (
            <g key={d.label}>
              <circle cx={x} cy={yJoin} r="3.5" fill="#142B4A" />
              <text x={x} y={height - 4} fontSize="10" fill="#778391" textAnchor="middle">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}