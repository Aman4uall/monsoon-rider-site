// The rider's account: asking for early access now, the login of the game later.
// Google's code is only fetched once somebody opens this window, or has signed in here before.

const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
// These name the project; they are not secret. What may be done with it is decided on the server.
const PROJECT = {
  apiKey: "AIzaSyDt8xZdGQoV_1FC3OLuRinccWsPpebiABQ",
  authDomain: "monsoon-rider.firebaseapp.com",
  projectId: "monsoon-rider",
  appId: "1:496416780203:web:9e2dbcf371933232132cee",
};
const $ = (id) => document.getElementById(id);
const box = $("account");
let fresh = true;       // making an account, or signing in to one
let lib, auth;

let loading;
function load() {
  loading ??= Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js")]).then(([app, a]) => {
    lib = a;
    auth = a.getAuth(app.initializeApp(PROJECT));
    // On this computer, `firebase emulators:start` plays the server, so that trying it out makes no real accounts.
    if (location.hostname === "localhost") a.connectAuthEmulator(auth, "http://localhost:9099", { disableWarnings: true });
    auth.useDeviceLanguage();
    a.onAuthStateChanged(auth, draw);
    return auth.authStateReady();
  });
  loading.catch(() => { loading = null; });
  return loading;
}

function draw() {
  const user = auth && auth.currentUser;
  $("out").hidden = !!user;
  $("in").hidden = !user;
  $("sure").hidden = true;
  $("join").textContent = user ? "Your account" : "Get early access";
  if (user) {
    $("who").textContent = user.email;
    $("proof").hidden = user.emailVerified;
    $("hello").textContent = user.displayName ? `Namaste, ${user.displayName.split(" ")[0]}` : "Namaste, rider";
    localStorage.setItem("rider", "1");
  } else {
    $("hello").textContent = fresh ? "Early access" : "Welcome back";
    $("send").textContent = fresh ? "Create account" : "Sign in";
    $("swap").textContent = fresh ? "I already have an account" : "Make a new account";
    $("forgot").hidden = fresh;
    $("password").autocomplete = fresh ? "new-password" : "current-password";
    localStorage.removeItem("rider");
  }
}

const WORDS = {
  "auth/email-already-in-use": "There is already an account with this email. Sign in instead.",
  "auth/invalid-credential": "The email or the password is not right. If you joined with Google, use that button.",
  "auth/wrong-password": "The email or the password is not right. If you joined with Google, use that button.",
  "auth/user-not-found": "The email or the password is not right. If you joined with Google, use that button.",
  "auth/invalid-email": "This email address does not look right.",
  "auth/weak-password": "Choose a longer password, 8 characters or more.",
  "auth/password-does-not-meet-requirements": "Choose a longer password, 8 characters or more.",
  "auth/too-many-requests": "Too many tries. Wait a few minutes, then try again.",
  "auth/popup-blocked": "The browser blocked Google's window. Allow it for this page, then try again.",
  "auth/network-request-failed": "No connection. Check the internet and try again.",
  "auth/user-disabled": "This account has been closed.",
};
function say(text, bad = false) { $("say").textContent = text; $("say").classList.toggle("bad", bad); }

/** Runs one thing at a time, with the buttons off, and says what went wrong in plain words. */
async function run(job) {
  say("");
  const all = box.querySelectorAll("button:not(#shut)");
  all.forEach((b) => { b.disabled = true; });
  try { await job(); }
  catch (e) {
    if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(e.code)) say(WORDS[e.code] || "That did not work. Try again in a moment.", true);
  }
  all.forEach((b) => { b.disabled = false; });
}

function open() {
  if (!box.open) box.showModal();
  run(load); // before Google's button is pressed, or browsers block its window
}
$("join").onclick = open;
$("shut").onclick = () => box.close();
box.addEventListener("pointerdown", (e) => { if (e.target === box && (e.offsetX < 0 || e.offsetY < 0 || e.offsetX > box.clientWidth || e.offsetY > box.clientHeight)) box.close(); });
box.addEventListener("close", () => { say(""); $("password").value = ""; if (location.hash === "#join") history.replaceState(null, "", location.pathname); });

const google = () => { const g = new lib.GoogleAuthProvider(); g.setCustomParameters({ prompt: "select_account" }); return g; };
$("google").onclick = () => run(async () => { await load(); await lib.signInWithPopup(auth, google()); });

$("form").onsubmit = (e) => {
  e.preventDefault();
  const email = $("email").value.trim(), password = $("password").value;
  run(async () => {
    await load();
    if (fresh) {
      const { user } = await lib.createUserWithEmailAndPassword(auth, email, password);
      $("password").value = "";
      await lib.sendEmailVerification(user).catch(() => say("Your account is made, but the email could not be sent. Try sending it again in a while.", true));
    } else await lib.signInWithEmailAndPassword(auth, email, password);
    $("password").value = "";
  });
};
$("swap").onclick = () => { fresh = !fresh; say(""); draw(); };
$("forgot").onclick = () => {
  if (!$("email").reportValidity()) return;
  run(async () => { await load(); await lib.sendPasswordResetEmail(auth, $("email").value.trim()); say("If there is an account with this email, a link to choose a new password is on its way."); });
};
$("again").onclick = () => run(async () => { await lib.sendEmailVerification(auth.currentUser); say("Sent. Look in the spam folder too."); });
$("leave").onclick = () => run(async () => { fresh = false; await lib.signOut(auth); });
$("erase").onclick = () => { $("sure").hidden = false; $("no").focus(); };
$("no").onclick = () => { $("sure").hidden = true; };
$("yes").onclick = () => run(async () => {
  try { await lib.deleteUser(auth.currentUser); }
  catch (e) {
    if (e.code !== "auth/requires-recent-login") throw e;
    // Google asks who it is once more. With a password, signing in again does the same.
    if (auth.currentUser.providerData.some((p) => p.providerId === "google.com")) {
      await lib.reauthenticateWithPopup(auth.currentUser, google());
      await lib.deleteUser(auth.currentUser);
    } else {
      fresh = false;
      await lib.signOut(auth);
      say("Sign in once more, then delete it, so that nobody else can.");
      return;
    }
  }
  fresh = true;
  draw();
  say("Your account is gone.");
});

addEventListener("hashchange", () => { if (location.hash === "#join") open(); });
if (location.hash === "#join") open();
else if (localStorage.getItem("rider")) load().catch(() => {});
