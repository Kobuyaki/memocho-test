// ==========================================
// 1. Firebaseのインポート (CDNから読み込み)
// ==========================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js";
import { getAuth, signInWithPopup, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

// Firebaseの設定（ご自身のプロジェクト情報）
const firebaseConfig = {
  apiKey: "AIzaSyBgjM1MxVKlA69pB6ktQhapce5stfELpCA",
  authDomain: "memocho-test.firebaseapp.com",
  projectId: "memocho-test",
  storageBucket: "memocho-test.firebasestorage.app",
  messagingSenderId: "202851971478",
  appId: "1:202851971478:web:465d1f0e9cc4ce62f92db7",
  measurementId: "G-H8JTPN329R"
};

// Firebaseの初期化
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const db = getFirestore(app);

// ==========================================
// 2. DOM要素の取得
// ==========================================
const textarea = document.querySelector("#memo");
const pushEffect = document.querySelector("#effect");
const news = document.querySelector(".news span");
const save = document.querySelector("#save");
const loginBtn = document.querySelector("#login-btn"); // ログインボタン

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let effect = 1;
let currentUser = null; // ログイン中のユーザー情報を入れる変数

// ==========================================
// 3. 演出・アニメーション関係の処理
// ==========================================
document.addEventListener("input", (e) => {
    keyInput();
    async function keyInput() {
        if(effect == 1){
            textarea.classList.add("push");
        }
        await sleep(50);
        textarea.classList.remove("push");
    }
});

pushEffect.addEventListener("click", () => {
    effect = 1 - effect;
    newsEffect("演出を変更しました");
});

async function newsEffect(text){
    news.textContent = text;
    news.classList.add("move");
    await sleep(1000);
    news.textContent = "";
    news.classList.remove("move");
}

// ==========================================
// 4. 保存・読み込み・ログインの処理
// ==========================================

// ページを開いたときの処理（ローカルストレージまたはログイン状態の管理）
window.addEventListener("DOMContentLoaded", () => {
    // まずはローカルのデータをバックアップとして読み込んでおく
    const savedText = localStorage.getItem('savedMemo');
    if(savedText != null){
        textarea.value = savedText;
        newsEffect("データを読み込みしました");
    }
});

// Googleログインボタンを押したときの処理
if (loginBtn) {
    loginBtn.addEventListener("click", () => {
        signInWithPopup(auth, provider)
            .then(async (result) => {
                currentUser = result.user; // ログインユーザーを保持
                newsEffect(`ようこそ、${currentUser.displayName}さん！`);

                // ログイン成功したら、クラウド（Firestore）からその人のメモを自動読み込みする
                try {
                    const docRef = doc(db, "memos", currentUser.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        textarea.value = docSnap.data().content;
                        // ついでにローカルストレージ側も最新に更新しておく
                        localStorage.setItem('savedMemo', docSnap.data().content);
                        newsEffect("クラウドからデータを読み込みました");
                    }
                } catch (e) {
                    console.error("クラウド読み込みエラー:", e);
                }
            })
            .catch((error) => {
                console.error("ログインエラー:", error);
                newsEffect("ログインに失敗しました");
            });
    });
}

// 保存ボタンを押したときの処理（ローカル ＆ クラウド保存）
save.addEventListener("click", async () => {
    const memoInput = textarea.value;

    // ① まず今まで通りローカルストレージに保存
    localStorage.setItem('savedMemo', memoInput);
    newsEffect("保存しました");

    // ② もしGoogleログインしていれば、ネット上のデータベース（クラウド）にも保存する！
    if (currentUser) {
        try {
            await setDoc(doc(db, "memos", currentUser.uid), {
                content: memoInput,
                updatedAt: new Date()
            });
            console.log("クラウドにも保存完了しました！");
        } catch (e) {
            console.error("クラウド保存エラー:", e);
        }
    }
});