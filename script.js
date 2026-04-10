import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, doc, deleteDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// 1. إعدادات Firebase
const firebaseConfig = {
    apiKey: "AIzaSyCW4TMbbcwnpz1CwQ2h9VFiykqnjGbpnvQ",
    authDomain: "jori-site.firebaseapp.com",
    projectId: "jori-site",
    storageBucket: "jori-site.appspot.com",
    messagingSenderId: "344188950393",
    appId: "1:344188950393:web:c923134435778c62f541a8"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// تهيئة EmailJS
(function() {
    if (typeof emailjs !== 'undefined') {
        emailjs.init("NIn8p0O8yZ0062-8w");
    }
})();

// --- 🔐 نظام الحسابات (إصلاح الربط المباشر مع HTML) ---
window.openAuthModal = () => {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.classList.remove('hidden');
        modal.style.display = 'flex'; // تأكيد الإظهار
    }
};

window.closeAuthModal = () => {
    const modal = document.getElementById('auth-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none'; // تأكيد الإخفاء
    }
};

window.toggleAuthMode = () => {
    const title = document.getElementById('auth-title');
    const btn = document.getElementById('auth-submit-btn');
    if (title && btn) {
        if (title.innerText === "تسجيل الدخول") {
            title.innerText = "إنشاء حساب جديد";
            btn.innerText = "إنشاء الحساب";
        } else {
            title.innerText = "تسجيل الدخول";
            btn.innerText = "دخول";
        }
    }
};

// --- 🔄 مراقبة حالة المستخدم ---
onAuthStateChanged(auth, (user) => {
    const adminBtn = document.getElementById('admin-icon-btn');
    const authBtn = document.getElementById('auth-header-btn');

    if (user) {
        if (authBtn) {
            authBtn.innerText = "تسجيل الخروج";
            authBtn.onclick = async () => { 
                await signOut(auth); 
                window.location.reload(); 
            };
        }
        if (user.email === "nllio1721@gmail.com") {
            if (adminBtn) {
                adminBtn.classList.remove('hidden');
                adminBtn.style.display = 'flex';
                adminBtn.onclick = () => document.getElementById('admin-dashboard')?.classList.remove('hidden');
            }
        }
    } else {
        if (authBtn) {
            authBtn.innerText = "تسجيل الدخول";
            authBtn.onclick = () => window.openAuthModal();
        }
        if (adminBtn) adminBtn.style.display = "none";
    }

    // استدعاء الدوال دائماً
    listenToQuizzes();
    listenToVideos();
    listenToResults();
    listenToAnnouncements();
    listenToHonorsAndStars();
});

// --- 🖱️ معالجة الدخول (تحسين الأداء) ---
document.addEventListener('click', async (e) => {
    if (e.target && e.target.id === 'auth-submit-btn') {
        const email = document.getElementById('auth-email').value.trim();
        const password = document.getElementById('auth-password').value;
        const mode = document.getElementById('auth-title').innerText;

        if (!email || !password) return alert("لطفاً جودي، املئي جميع الحقول ✨");

        const originalText = e.target.innerText;
        e.target.innerText = "جاري التحقق... ⏳";
        e.target.disabled = true;

        try {
            if (mode === "تسجيل الدخول") {
                await signInWithEmailAndPassword(auth, email, password);
                alert("مرحباً بكِ من جديد! 🌸");
            } else {
                await createUserWithEmailAndPassword(auth, email, password);
                alert("تم إنشاء حسابك بنجاح! ✨");
            }
            window.closeAuthModal();
        } catch (error) {
            if (error.code === 'auth/invalid-credential') {
                alert("البيانات خاطئة، تأكدي من البريد أو كلمة المرور.");
            } else {
                alert("حدث خطأ: " + error.message);
            }
        } finally {
            e.target.innerText = originalText;
            e.target.disabled = false;
        }
    }
});

// --- 💾 معالجة الحجز ---
document.getElementById('booking-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!auth.currentUser) {
        alert("لطفاً جودي.. الحجز متاح فقط لعضواتنا. يرجى تسجيل الدخول أولاً ✨");
        window.openAuthModal();
        return;
    }

    const btn = e.target.querySelector('button');
    btn.innerText = "جاري الإرسال... ✨";
    btn.disabled = true;

    const bookingData = {
        name: document.getElementById('book_name').value,
        email: document.getElementById('book_email').value,
        phone: document.getElementById('country_code').value + document.getElementById('book_phone').value,
        time: document.getElementById('book_time').value,
        message: document.getElementById('book_msg').value,
        reschedule: document.getElementById('reschedule_accept').checked ? "نعم" : "لا"
    };

    try {
        await emailjs.send('service_j7m5e38', 'template_q27v9sq', {
            from_name: bookingData.name,
            from_email: bookingData.email,
            phone: bookingData.phone,
            booking_time: bookingData.time,
            notes: bookingData.message,
            reschedule_status: bookingData.reschedule
        });
        await addDoc(collection(db, "consultations"), { ...bookingData, userId: auth.currentUser.uid, createdAt: new Date() });
        alert("تم الحجز بنجاح! سأتواصل معكِ قريباً ✨");
        e.target.reset();
    } catch (err) { 
        alert("حدث خطأ أثناء الحجز، حاولي مرة أخرى"); 
    } finally { 
        btn.innerText = "تأكيد حجز الموعد"; 
        btn.disabled = false; 
    }
});

// --- الدوال المساعدة (دائماً في الأسفل) ---
window.deleteEntry = async (col, id) => {
    if (confirm("حذف نهائي؟")) { await deleteDoc(doc(db, col, id)); alert("تم ✅"); }
};

// ... (تكملة بقية دوال الـ listenTo بنفس طريقتك الأصلية)
function listenToQuizzes() {
    const container = document.getElementById('quizzes-display');
    if(!container) return;
    onSnapshot(query(collection(db, "quizzes"), orderBy("createdAt", "desc")), (snap) => {
        container.innerHTML = "";
        snap.forEach(docSnap => {
            const d = docSnap.data();
            const id = docSnap.id;
            const delBtn = auth.currentUser?.email === "nllio1721@gmail.com" ? `<button onclick="window.deleteEntry('quizzes', '${id}')" class="text-red-500 text-[10px] mb-2">حذف 🗑️</button>` : "";
            let btns = d.options.map((opt, i) => `<button onclick="window.checkMyAnswer('${id}', ${i}, ${d.correctIndex}, this)" class="quiz-option-btn w-full text-right p-4 mb-2 bg-gray-50 rounded-2xl border border-gray-100 shadow-sm text-sm">${opt}</button>`).join("");
            container.innerHTML += `<div class="bg-white p-6 rounded-[2.5rem] shadow-md mb-6 border border-purple-50">${delBtn}<p class="font-bold text-[#18202B] mb-4">❓ ${d.question}</p><div id="box-${id}">${btns}</div><div id="feedback-${id}" class="mt-4 text-center font-bold hidden p-3 rounded-xl"></div></div>`;
        });
    });
}
// (بقية الدوال تبقى كما هي في ملفك)