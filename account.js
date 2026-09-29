import { messaging, getToken, auth, onAuthStateChanged, signOut, sendPasswordResetEmail, updateProfile, sendEmailVerification, applyActionCode, confirmPasswordReset } from './imports.js';
import { STATUS_META, SELECTABLE_STATUSES, normalizeStatus, postStatus, createIdleWatcher } from './statusutils.js';
const urlParams = new URLSearchParams(window.location.search);
const mode = urlParams.get('mode');
const oobCode = urlParams.get('oobCode');
const continueUrl = urlParams.get('continueUrl') || "/InfiniteAccounts.html";
const uid = urlParams.get("user");
const unsub = urlParams.get("unsub");
const settingsPage = document.getElementById('settingsPage');
const profileView = document.getElementById('profileView');
const authcontainer = document.getElementById('authContainer');
const enableNotifBtn = document.getElementById('enableNotifBtn');
const statusRow = document.getElementById('statusRow');
const statusIcon = document.getElementById('statusIcon');
const statusLabel = document.getElementById('statusLabel');
const statusDropdown = document.getElementById('statusDropdown');
const pfpDomain = `${a}/pfps`;
try {
    if (Notification) {
        if (Notification.permission === "granted") {
            enableNotifBtn.style.setProperty("display", "none", "important");
        }
    }   
} catch {
    console.error("Notification System Error")
}
let currentUser = null;
let authReady = false;
const authReadyPromise = new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
        currentUser = user;
        authReady = true;
        resolve(user);
    });
});
async function getAuthToken() {
    await authReadyPromise;
    if (currentUser) {
        return await currentUser.getIdToken();
    }
    return null;
}
async function fetchAPI(endpoint, body) {
    const token = await getAuthToken();
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    const res = await fetch(`${a}/${endpoint}`, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });
    const json = await res.json();
    if (!res.ok) {
        throw new Error(json?.error || "Request failed");
    }
    return json;
}
let betaStatusCache = null;
function renderBetaBanner() {
    const banner = document.getElementById("betaBanner");
    const text = document.getElementById("betaBannerText");
    if (!banner || !text) return;
    const s = betaStatusCache;
    banner.classList.remove("pending");
    if (!s || s.isBeta) {
        banner.style.display = "none";
        return;
    }
    if (s.status === "pending") {
        banner.style.display = "flex";
        banner.classList.add("pending");
        text.textContent = "Your Beta Application Is Pending Review";
        return;
    }
    if (s.status === "denied" && s.canReapplyAt && Date.now() < s.canReapplyAt) {
        banner.style.display = "none";
        return;
    }
    banner.style.display = "flex";
    text.textContent = "Beta Applications Are Now Open! Click Here To Apply";
}
async function initBetaBanner() {
    if (mode) return;
    const banner = document.getElementById("betaBanner");
    const modal = document.getElementById("betaModal");
    const input = document.getElementById("betaReasonInput");
    const count = document.getElementById("betaReasonCount");
    const submitBtn = document.getElementById("betaSubmitBtn");
    const cancelBtn = document.getElementById("betaCancelBtn");
    if (!banner || !modal) return;
    try {
        const token = await getAuthToken();
        if (!token) return;
        const res = await fetch(`${a}/beta/status`, { headers: { "Authorization": "Bearer " + token } });
        if (!res.ok) return;
        betaStatusCache = await res.json();
    } catch (e) {
        console.error("Beta Status Error:", e);
        return;
    }
    renderBetaBanner();
    const openModal = () => {
        if (betaStatusCache?.status === "pending") return;
        modal.style.display = "flex";
        input.focus();
    };
    const closeModal = () => { modal.style.display = "none"; };
    banner.onclick = openModal;
    banner.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openModal(); } };
    cancelBtn.onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };
    input.oninput = () => { count.textContent = `${input.value.length} / 1000`; };
    submitBtn.onclick = async () => {
        const reason = input.value.trim();
        if (reason.length < 10) return showError("Please Write At Least 10 Characters");
        submitBtn.disabled = true;
        try {
            await fetchAPI("beta/apply", { reason });
            betaStatusCache = { isBeta: false, status: "pending", submittedAt: Date.now() };
            input.value = "";
            count.textContent = "0 / 1000";
            closeModal();
            renderBetaBanner();
            showSuccess("Beta Application Submitted!");
        } catch (err) {
            showError("Failed To Submit: " + err.message);
        } finally {
            submitBtn.disabled = false;
        }
    };
}
async function applyBanStatusToAccountPage() {
    const editableIds = [
        "editDisplayBtn", "saveDisplayBtn", "cancelDisplayBtn",
        "editBioBtn", "saveBioBtn", "cancelBioBtn",
        "editDisBtn", "saveDisBtn", "cancelDisBtn",
        "saveNameColorBtn", "nameColorInput",
        "resetPasswordBtnAcc", "verifyEmailBtn", "enableNotifBtn"
    ];
    const noticeEl = document.getElementById("bannedAccountNotice");
    const reasonEl = document.getElementById("bannedAccountReason");
    const expiresEl = document.getElementById("bannedAccountExpires");
    try {
        const token = await getAuthToken();
        if (!token) return;
        const res = await fetch(`${a}/ban-status`, {
            headers: { "Authorization": "Bearer " + token }
        });
        const json = await res.json();
        if (!json?.banned) {
            if (noticeEl) noticeEl.style.display = "none";
            return;
        }
        for (const id of editableIds) {
            const el = document.getElementById(id);
            if (el) el.style.setProperty("display", "none", "important");
        }
        const extSection = document.getElementById("extCheckContainer");
        if (extSection) extSection.style.setProperty("display", "none", "important");
        if (noticeEl) {
            noticeEl.style.display = "block";
            if (reasonEl) reasonEl.textContent = json.reason ? `Reason: ${json.reason}` : "";
            if (expiresEl) {
                expiresEl.textContent = json.expiresAt
                    ? `Expires: ${new Date(json.expiresAt).toLocaleString()}`
                    : "This Ban Does Not Expire.";
            }
        }
    } catch (err) {
        console.warn("Failed To Load Ban Status:", err);
    }
}
function pathToArray(path) {
    return path.split("/").filter(Boolean);
}
async function dbGet(path) {
    const res = await fetchAPI("read", { path: pathToArray(path) });
    return res.data;
}
async function dbSet(path, value) {
    return await fetchAPI("write", {
        path: pathToArray(path),
        value
    });
}
async function dbUpdate(path, updates) {
    for (const key in updates) {
        await dbSet(path + "/" + key, updates[key]);
    }
}
function dbListen(path, callback) {
    const isIosSafari = /iphone|ipad|ipod/i.test(navigator.userAgent);
    let reconnectTimer = null;
    function connect() {
        return getAuthToken().then(token => {
            const pathArray = pathToArray(path);
            const wsUrl = `${h}/?token=${token}&path=${encodeURIComponent(JSON.stringify(pathArray))}`;
            const ws = new WebSocket(wsUrl);
            ws.onmessage = (event) => {
                if (!event.data) return;
                if (event.data instanceof Blob) {
                    event.data.text().then(text => {
                        if (!text || text.trim() === "" || text === "undefined") return;
                        try {
                            callback(JSON.parse(text));
                        } catch (e) {
                            console.warn("Invalid JSON from Blob:", text, e);
                        }
                    });
                    return;
                }
                const raw = String(event.data).trim();
                if (!raw || raw === "undefined") return;
                try {
                    callback(JSON.parse(raw));
                } catch (e) {
                    console.warn("Invalid JSON:", raw, e);
                }
            };
            ws.onerror = () => {
                ws.close();
            };
            ws.onclose = () => {
                clearTimeout(reconnectTimer);
                reconnectTimer = setTimeout(() => connect(), isIosSafari ? 3000 : 5000);
            };
            return ws;
        });
    }
    return connect();
}
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isInStandaloneMode = window.navigator.standalone === true;
const isPWA = isInStandaloneMode || window.matchMedia("(display-mode: standalone)").matches;
function getDeviceId() {
    try {
        let id = localStorage.getItem("icDeviceId");
        if (!id) {
            id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
            localStorage.setItem("icDeviceId", id);
        }
        return id;
    } catch {
        return null;
    }
}
let currentUserStatus = "online";
let statusIdleWatcher = null;
function renderStatusUI(status) {
    if (!statusIcon || !statusLabel || !statusDropdown) return;
    const meta = STATUS_META[normalizeStatus(status)];
    statusIcon.className = meta.icon;
    statusIcon.style.color = meta.color;
    statusLabel.textContent = meta.label;
    statusDropdown.querySelectorAll(".statusOption").forEach(opt => {
        const isSelected = opt.dataset.status === status;
        opt.classList.toggle("selected", isSelected);
        const check = opt.querySelector(".statusCheck");
        if (check) check.style.visibility = isSelected ? "visible" : "hidden";
    });
}
async function selectAccountStatus(status) {
    if (!currentUser || !SELECTABLE_STATUSES.includes(status)) return;
    currentUserStatus = status;
    renderStatusUI(status);
    if (statusDropdown) statusDropdown.style.display = "none";
    await postStatus(a, getAuthToken, status);
}
if (statusRow) {
    statusRow.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!statusDropdown) return;
        statusDropdown.style.display = statusDropdown.style.display === "block" ? "none" : "block";
    });
}
if (statusDropdown) {
    statusDropdown.querySelectorAll(".statusOption").forEach(opt => {
        opt.addEventListener("click", (e) => {
            e.stopPropagation();
            selectAccountStatus(opt.dataset.status);
        });
    });
}
document.addEventListener("click", (e) => {
    if (!statusDropdown || statusDropdown.style.display !== "block") return;
    if (!statusDropdown.contains(e.target) && !statusRow?.contains(e.target)) {
        statusDropdown.style.display = "none";
    }
});
async function initAccountStatusUI(user) {
    if (!statusRow) return;
    try {
        const status = await dbGet(`users/${user.uid}/profile/status`);
        currentUserStatus = SELECTABLE_STATUSES.includes(status) ? status : "online";
    } catch {
        currentUserStatus = "online";
    }
    renderStatusUI(currentUserStatus);
    statusRow.style.display = "";
    dbListen(`users/${user.uid}/profile/status`, (val) => {
        if (SELECTABLE_STATUSES.includes(val)) {
            currentUserStatus = val;
            renderStatusUI(val);
        }
    });
    if (statusIdleWatcher) statusIdleWatcher.stop();
    statusIdleWatcher = createIdleWatcher({
        getManualStatus: () => currentUserStatus,
        onAutoIdle: () => {
            renderStatusUI("idle");
            postStatus(a, getAuthToken, "idle");
        },
        onAutoResume: () => {
            renderStatusUI("online");
            postStatus(a, getAuthToken, "online");
        }
    });
}
async function enableNotifications() {
    if (!("Notification" in window)) {
        showError("Your Browser Does Not Support Notifications.");
        return;
    }
    if (!("serviceWorker" in navigator)) {
        showError("Your Browser Does Not Support Service Workers Required For Notifications.");
        return;
    }
    if (isIos && !isInStandaloneMode) {
        showError("To Enable Notifications On iPhone Or iPad, Please Add This App To Your Home Screen First, Then Try Again.");
        return;
    }
    try {
        await navigator.serviceWorker.register("/firebase-messaging-sw.js");
        const registration = await navigator.serviceWorker.ready;
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
            const token = await getToken(messaging, {
                vapidKey: "BFzJJQnddg7dRJlByA9q76_jhw5XHgSydywvChgLXI6a6jSUimHA3vhMLRS0VtBRMWl_EfZx6BSvNVtTdVbXhOg",
                serviceWorkerRegistration: registration
            });
            const user = auth.currentUser;
            if (user) {
                await dbSet("notifications/" + user.uid + "/tokens/" + token, {
                    ts: Date.now(),
                    deviceId: getDeviceId(),
                    isPWA
                });
                showSuccess("Notifications Have Been Enabled");
                document.dispatchEvent(new Event("notificationsEnabled"));
            } else {
                window.location.href = 'InfiniteLogins.html';
                return;
            }
            window.location.href = 'InfiniteAccounts.html';
        } else {
            showError("Notification Permission Was Denied.");
        }
    } catch (err) {
        showError("Failed To Enable Notifications: " + err.message);
    }
}
if (enableNotifBtn) {
    if (!("Notification" in window) || Notification.permission !== "granted") {
        enableNotifBtn.style.removeProperty("display");
    }
    enableNotifBtn.addEventListener("click", enableNotifications);
} else {
    if (!isIos) {
        enableNotifications();
    }
}
(function setupNotifSettings() {
    const notifSettingsBtn = document.createElement("a");
    notifSettingsBtn.id = "notifSettingsBtn";
    notifSettingsBtn.className = "button apbtn themed darkbuttons";
    notifSettingsBtn.textContent = "Notification Settings";
    notifSettingsBtn.style.display = "none";
    if (enableNotifBtn && enableNotifBtn.parentNode) {
        enableNotifBtn.parentNode.insertBefore(notifSettingsBtn, enableNotifBtn.nextSibling);
        const br = document.createElement("br");
        enableNotifBtn.parentNode.insertBefore(br, notifSettingsBtn.nextSibling);
    }
    const overlay = document.createElement("div");
    overlay.id = "notifSettingsOverlay";
    overlay.style.cssText = `
        display:none; position:fixed; inset:0; z-index:9999;
        background:rgba(0,0,0,0.6); align-items:center; justify-content:center;
    `;
    const modal = document.createElement("div");
    modal.style.cssText = `
        background:#1e1e1e; border:1px solid #444; border-radius:12px;
        padding:24px 28px; min-width:280px; max-width:360px; color:#fff; position:relative;
    `;
    modal.innerHTML = `
        <h3 style="margin:0 0 14px;font-size:1.1em;font-weight:700;color:#8cbe37;">Notification Settings</h3>
        <hr style="border-color:#333;margin-bottom:16px;">
        <div class="notif-toggle-row" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <span style="color:#ccc;">Direct Messages</span>
            <label class="switch" style="margin:0">
                <input type="checkbox" id="notifToggleDms" checked>
                <span class="slider"></span>
            </label>
        </div>
        <div class="notif-toggle-row" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <span style="color:#ccc;">Mentions</span>
            <label class="switch" style="margin:0">
                <input type="checkbox" id="notifToggleMentions" checked>
                <span class="slider"></span>
            </label>
        </div>
        <div class="notif-toggle-row" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
            <span style="color:#ccc;">Message Reactions</span>
            <label class="switch" style="margin:0">
                <input type="checkbox" id="notifToggleReactions" checked>
                <span class="slider"></span>
            </label>
        </div>
        <div class="notif-toggle-row" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
            <span style="color:#ccc;">Replies</span>
            <label class="switch" style="margin:0">
                <input type="checkbox" id="notifToggleReplies" checked>
                <span class="slider"></span>
            </label>
        </div>
        <small style="color:#666;display:block;margin-bottom:14px;">
            Note: Messages From Owners Will Always Notify You Regardless Of These Settings.
        </small>
        <button id="notifSettingsSaveBtn" class="button apbtn" style="width:100%;margin-top:4px;">Save</button>
    `;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    overlay.addEventListener("click", (e) => {
        if (e.target === overlay) overlay.style.display = "none";
    });
    async function openNotifSettings() {
        overlay.style.display = "flex";
        try {
            const user = auth.currentUser;
            if (!user) return;
            const settings = await dbGet(`notifications/${user.uid}/settings`) || {};
            document.getElementById("notifToggleDms").checked = settings.dms !== false;
            document.getElementById("notifToggleMentions").checked = settings.mentions !== false;
            document.getElementById("notifToggleReactions").checked = settings.reactions !== false;
            document.getElementById("notifToggleReplies").checked = settings.replies !== false;
        } catch (e) {
            console.error("Failed to load notif settings:", e);
        }
    }
    notifSettingsBtn.addEventListener("click", openNotifSettings);
    document.getElementById("notifSettingsSaveBtn").addEventListener("click", async () => {
        const user = auth.currentUser;
        if (!user) return;
        const dms = document.getElementById("notifToggleDms").checked;
        const mentions = document.getElementById("notifToggleMentions").checked;
        const reactions = document.getElementById("notifToggleReactions").checked;
        const replies = document.getElementById("notifToggleReplies").checked;
        try {
            await dbSet(`notifications/${user.uid}/settings`, { dms, mentions, reactions, replies });
            overlay.style.display = "none";
            showSuccess("Notification Settings Saved.");
        } catch (e) {
            showError("Failed To Save Notification Settings: " + e.message);
        }
    });
    function refreshNotifButtons() {
        if (!("Notification" in window)) return;
        if (Notification.permission === "granted") {
            if (enableNotifBtn) enableNotifBtn.style.setProperty("display", "none", "important");
            notifSettingsBtn.style.removeProperty("display");
        } else {
            if (enableNotifBtn) enableNotifBtn.style.removeProperty("display");
            notifSettingsBtn.style.setProperty("display", "none", "important");
        }
    }
    refreshNotifButtons();
    document.addEventListener("notificationsEnabled", refreshNotifButtons);
})();
if (unsub) {
    await authReadyPromise;
    await dbUpdate(`users/${currentUser.uid}/settings`, { subbed: false });
    showSuccess("Unsubscribed");
    window.location = "/InfiniteAccounts.html";
} else if (mode) {
    authcontainer.style.display = 'block';
    settingsPage.style.display = 'none';
    const resetPasswordContainer = document.getElementById('resetPasswordContainer');
    const verifyEmailContainer = document.getElementById('verifyEmailContainer');
    async function handleResetPassword(newPassword) {
        try {
            await confirmPasswordReset(auth, oobCode, newPassword);
            showSuccess("Password Has Been Reset!");
            window.location.href = continueUrl;
        } catch (error) {
            showError("Error: " + error.message);
        }
    }
    async function handleVerifyEmail() {
        try {
            await applyActionCode(auth, oobCode);
            showSuccess("Email Verification Successful!");
            window.location.href = continueUrl;
        } catch (error) {
            showError("Error: " + error.message);
        }
    }
    if (mode === "resetPassword") {
        resetPasswordContainer.style.display = "block";
        document.getElementById('resetPasswordBtn').addEventListener('click', () => {
            const newPassword = document.getElementById('newPasswordInput').value.trim();
            const confirmPassword = document.getElementById('confirmPasswordInput').value.trim();
            if (!newPassword) return showError("Password Is Required.");
            if (newPassword.length < 8) return showError("Password Must Be At Least 8 Characters.");
            if (!confirmPassword) return showError("Please Confirm Your Password.");
            if (newPassword !== confirmPassword) return showError("Passwords Do Not Match.");
            handleResetPassword(newPassword);
        });
    } else if (mode === "verifyEmail") {
        verifyEmailContainer.style.display = "block";
        document.getElementById('verifyEmailBtn2').addEventListener('click', handleVerifyEmail);
    } else {
        showError("Unknown Mode:", mode);
        verifyEmailContainer.style.display = "block";
        document.getElementById('verifyEmailBtn2').addEventListener('click', handleVerifyEmail);
    }
    document.addEventListener("click", (e) => {
        if (!e.target.classList.contains("revealBtn")) return;
        const input = document.getElementById(e.target.dataset.target);
        if (!input) return;
        if (input.type === "password") {
            input.type = "text";
            e.target.textContent = "Hide";
        } else {
            input.type = "password";
            e.target.textContent = "Show";
        }
    });
} else if (uid) {
    settingsPage.style.display = 'none';
    profileView.style.display = 'block';
    const style = document.createElement("style");
    style.innerHTML = `
        #profileCard {
            --acct-panel: #16120e;
            --acct-panel-2: #1e1712;
            --acct-border: color-mix(in srgb, var(--ic-accent) 28%, transparent);
            --acct-border-soft: rgba(255,255,255,0.08);
            --acct-accent: var(--ic-accent);
            --acct-accent-2: var(--ic-accent-bright);
            --acct-text: #f5f1e8;
            --acct-muted: #a89e90;
            --acct-green: #3ddc72;
            --acct-red: #ff5c5c;
            max-width: 1080px;
            margin: 10px auto 30px;
            padding: 0 16px;
            color: var(--acct-text);
            font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
            text-align: left;
        }
        body {
            font-family: sans-serif;
        }
        #profileView {
            display: flex;
            justify-content: center;
            width: 100%;
            padding: 28px 16px;
            box-sizing: border-box;
        }
        #profileCard {
            width: 100%;
            max-width: 540px;
            margin: 0 auto;
            background: linear-gradient(165deg, #1b1b1b, #141414);
            border: 1px solid #2a2a2a;
            border-radius: 18px;
            padding: 28px 30px;
            box-shadow: 0 20px 44px -26px rgba(0,0,0,0.7);
            box-sizing: border-box;
            text-align: left;
        }
        #loading {
            text-align: center;
            color: var(--ic-muted, #a79ea4);
        }
        #profileContent {
            display: flex;
            flex-direction: column;
            gap: 14px;
        }
        #profileContent br {
            display: none;
        }
        #profileContent hr {
            width: 100%;
            border: none;
            border-top: 1px solid #2a2a2a;
            margin: 0;
        }
        .profileTopCard {
            display:flex;
            align-items:center;
            gap:16px;
        }
        .profileAvatarWrap {
            position:relative;
            flex-shrink:0;
            height:fit-content;
            background:inherit;
        }
        .profileAvatarWrap img {
            display:block;
        }
        .profileNameCol {
            display:flex;
            flex-direction:column;
            gap:6px;
            min-width:0;
        }
        .profileNameWrap {
            position:relative;
            display:inline-flex;
            align-items:center;
            width:fit-content;
        }
        .statusBubble {
            position:absolute;
            right:-2px;
            bottom:-2px;
            width:40px;
            height:40px;
            border-radius:50%;
            background:#1b1b1b;
            display:flex;
            align-items:center;
            justify-content:center;
            box-sizing:border-box;
        }
        .statusBubble i {
            font-size:25px;
            line-height:1;
        }
        .displayName {
            font-size:1.6em;
            font-weight:bold;
            margin-bottom:8px;
        }
        img {
            transition:0.3s all;
        }
        .bio {
            margin-bottom:0;
            color:#ccc;
            white-space:pre-wrap;
        }
        .bio::before {
            content: "Bio: ";
            color: var(--ic-muted, #a79ea4);
        }
        .uid {
            font-size:0.9em;
            color:#888;
        }
        #profileStats .btxt {
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .profileActions {
            display: flex;
            align-items: center;
            gap: 12px;
            flex-wrap: wrap;
        }
        .profileBtn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            flex: 1;
            min-width: 140px;
            padding: 11px 20px;
            border-radius: 10px;
            font-weight: 700;
            font-size: 0.95em;
            cursor: pointer;
            text-decoration: none;
            border: 1px solid transparent;
            transition: 0.2s all;
            box-sizing: border-box;
        }
        .profileBtnPrimary {
            background: linear-gradient(135deg, var(--ic-accent, #8cbe37), var(--ic-accent-dim, #445c1c));
            color: #101410;
        }
        .profileBtnPrimary:hover {
            filter: brightness(1.1);
            box-shadow: 0 8px 20px -10px color-mix(in srgb, var(--ic-accent, #8cbe37) 60%, transparent);
        }
        .profileBtnGhost {
            background: transparent;
            border-color: #333;
            color: var(--ic-text, #f2eff0);
        }
        .profileBtnGhost:hover {
            border-color: var(--ic-accent, #8cbe37);
            color: var(--ic-accent-bright, #22c55e);
        }
        @media (max-width: 600px) {
            #profileCard {
                padding: 22px 18px;
                border-radius: 16px;
            }
            .profileTopCard {
                flex-direction: column;
                text-align: center;
            }
            .profileNameCol {
                align-items: center;
            }
            .profileNameWrap {
                justify-content: center;
            }
            .acctBadgeContainer, .acctBadgesList {
                justify-content: center;
            }
            #profileStats, .uid {
                text-align: center;
            }
            #profileStats .btxt {
                justify-content: center;
            }
            .profileActions {
                flex-direction: column;
            }
            .profileBtn {
                width: 100%;
            }
        }
        .error {
            color:red;
            font-weight:bold;
        }
        .acctStatusMsg {
            text-align: center;
        }
        #acctWrap #bannedAccountNotice {
            margin: 0 0 16px;
        }
        .acctHero {
            display: none;
            align-items: center;
            gap: 22px;
            background: linear-gradient(135deg, var(--acct-panel), var(--acct-panel-2));
            border: 1px solid var(--acct-border);
            border-radius: 18px;
            padding: 22px 26px;
            margin-bottom: 20px;
            box-shadow: 0 12px 30px -18px color-mix(in srgb, var(--ic-accent) 35%, transparent);
            flex-wrap: wrap;
        }
        .acctHero #pfp {
            flex-shrink: 0;
        }
        .acctHeroInfo {
            flex: 1;
            min-width: 220px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .acctEditRow {
            display: flex;
            align-items: center;
            gap: 6px;
            border: 1px solid var(--acct-border-soft);
            border-radius: 10px;
            padding: 6px 10px;
            background: rgba(255,255,255,0.02);
        }
        .acctNameEditRow {
            border-color: transparent;
            background: transparent;
            padding: 2px 0;
        }
        .acctDisplayNameInput {
            font-size: 1.7em !important;
            font-weight: 800;
            color: var(--acct-text);
        }
        .acctBioEditRow textarea {
            color: var(--acct-muted);
            font-size: 0.95em;
        }
        .acctTextareaWrap {
            position: relative;
            flex: 1;
            min-width: 0;
        }
        .acctTextareaWrap textarea {
            width: 100%;
            box-sizing: border-box;
            padding-right: 48px;
        }
        .acctTextareaWrap .acctCharCount {
            position: absolute;
            right: 8px;
            bottom: 4px;
            pointer-events: none;
        }
        .acctCharCount {
            color: var(--acct-muted);
            font-size: 0.75em;
        }
        .acctIconBtn {
            flex-shrink: 0;
            width: 32px;
            height: 32px;
            border-radius: 8px;
            border: 1px solid var(--acct-border-soft);
            background: transparent;
            color: var(--acct-muted);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: 0.2s all;
        }
        .acctIconBtn:hover {
            color: #111;
            background: var(--acct-accent);
            border-color: var(--acct-accent);
        }
        .acctGrid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 20px;
            align-items: start;
        }
        @media (max-width: 860px) {
            .acctGrid {
                grid-template-columns: 1fr;
            }
        }
        .acctCard {
            background: var(--acct-panel);
            border: 1px solid var(--acct-border);
            border-radius: 16px;
            padding: 22px;
            height:100%;
            display:flex;
            flex-direction:column;
        }
        .acctCardTitle {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 1.1em;
            font-weight: 700;
            color: var(--acct-text);
        }
        .acctCardTitle i {
            color: var(--acct-accent);
            font-size: 1.1em;
        }
        .acctUnderline {
            height: 2px;
            background: linear-gradient(90deg, var(--acct-accent), transparent);
            margin: 10px 0 18px;
        }
        .acctFieldLabel {
            display: block;
            color: var(--acct-muted);
            font-size: 0.85em;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            margin: 16px 0 6px;
        }
        .acctCard > .acctFieldLabel:first-of-type {
            margin-top: 0;
        }
        .acctColorRow {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }
        .acctSwatches {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
        }
        .acctSwatchBtn {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 2px solid rgba(255,255,255,0.35);
            cursor: pointer;
            padding: 0;
        }
        .acctSwatchBtn:hover {
            border-color: var(--acct-accent);
        }
        .acctColorInput {
            width: 40px;
            height: 32px;
            padding: 2px;
            background: #000;
        }
        .acctBadgeContainer {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .acctBadgesList {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .acctBadgeChip {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 12px;
            border-radius: 999px;
            font-size: 0.82em;
            font-weight: 700;
            white-space: nowrap;
            border: 1px solid color-mix(in srgb, var(--chip-color, var(--acct-accent)) 55%, transparent);
            background: color-mix(in srgb, var(--chip-color, var(--acct-accent)) 16%, transparent);
        }
        .acctMuted {
            color: var(--acct-muted);
            font-size: 0.85em;
        }
        .acctStatusWrap {
            position: relative;
            display:flex;
            justify-content:center;
            margin-bottom:5px;
        }
        .acctStatusRow {
            position: relative;
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 14px;
            border: 1px solid var(--acct-border-soft);
            border-radius: 10px;
            background: rgba(255,255,255,0.02);
            cursor: pointer;
            width: fit-content;
        }
        .acctChevron {
            font-size: 0.75em;
            color: var(--acct-muted);
            margin-left: 4px;
        }
        .acctStatusDropdown {
            display: none;
            position: absolute;
            top: calc(100% + 6px);
            left: 0;
            background: var(--acct-panel-2);
            border: 1px solid var(--acct-border);
            border-radius: 10px;
            padding: 6px;
            z-index: 20;
            min-width: 200px;
            box-shadow: 0 10px 24px -10px rgba(0,0,0,0.6);
        }
        .acctStatusDropdown .statusOption {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 10px;
            border-radius: 8px;
            cursor: pointer;
            color: var(--acct-text);
        }
        .acctStatusDropdown .statusOption:hover {
            background: rgba(255,255,255,0.06);
        }
        .acctStatusDropdown .statusOptionLabel {
            flex: 1;
        }
        .acctStatusDropdown .statusCheck {
            visibility: hidden;
            color: var(--acct-accent);
        }
        .acctAdminBtnWrap {
            margin-top: 18px;
            flex:1;
            align-items:end;
        }
        .acctBtn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            background: linear-gradient(135deg, var(--acct-accent), var(--ic-accent-dim));
            color: #1a1305;
            font-weight: 700;
            border: none;
            border-radius: 10px;
            padding: 10px 18px;
            cursor: pointer;
            text-decoration: none;
            transition: 0.2s all;
            font-size: 0.95em;
        }
        .acctBtn:hover {
            filter: brightness(1.08);
            color: #1a1305;
        }
        .acctBtnAdmin {
            width: 100%;
        }
        .acctBtnSmall {
            padding: 8px 14px;
            font-size: 0.88em;
        }
        .acctBtnTiny {
            padding: 4px 10px;
            font-size: 0.75em;
            margin-left: 8px;
        }
        .acctBtnGhost {
            background: transparent;
            border: 1px solid var(--acct-border-soft);
            color: var(--acct-text);
        }
        .acctBtnGhost:hover {
            border-color: var(--acct-accent);
            color: var(--acct-accent-2);
        }
        .acctBtnDanger {
            background: transparent;
            border: 1px solid rgba(255,92,92,0.5);
            color: var(--acct-red);
        }
        .acctBtnDanger:hover {
            background: rgba(255,92,92,0.12);
            color: var(--acct-red);
        }
        .acctPrefRow {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            padding: 14px 16px;
            border: 1px solid var(--acct-border-soft);
            border-radius: 12px;
            margin-bottom: 14px;
            background: rgba(255,255,255,0.02);
            flex-wrap: wrap;
        }
        .acctPrefRowColumn {
            flex-direction: column;
            align-items: stretch;
        }
        .acctPrefRowText {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .acctPrefIcon {
            font-size: 1.3em;
            color: var(--acct-accent);
        }
        .acctPrefTitle {
            font-weight: 700;
        }
        .acctPrefBtns {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }
        #mbBtns br {
            display: none;
        }
        .acctExtensionSection {
            margin-top: 10px;
        }
        #extCheckContainer .extCheckItem {
            background: rgba(255,255,255,0.02);
            border: 1px solid var(--acct-border-soft);
            border-radius: 10px;
            margin-bottom: 8px;
            padding: 8px 12px;
        }
        #extCheckContainer .extCheckItem:last-child {
            margin-bottom: 0;
        }
        .acctInfoCard {
            margin-bottom: 20px;
        }
        .acctInfoGrid {
            display: flex;
            justify-content: space-between;
            gap: 24px;
            flex-wrap: wrap;
        }
        .acctInfoList {
            flex: 1;
            min-width: 260px;
        }
        .acctInfoRow {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 11px 0;
            border-bottom: 1px dashed var(--acct-border-soft);
            flex-wrap: wrap;
        }
        .acctInfoRow:last-child {
            border-bottom: none;
        }
        .acctInfoRow > i {
            color: var(--acct-accent);
            width: 18px;
            text-align: center;
        }
        .acctInfoLabel {
            color: var(--acct-muted);
            font-weight: 600;
            min-width: 110px;
        }
        .acctInfoValue {
            color: var(--acct-text);
        }
        .acctInfoBtns {
            display: flex;
            flex-direction: column;
            gap: 10px;
            justify-content: center;
            min-width: 200px;
        }
        .acctInfoBtns .acctBtn {
            width: 100%;
        }
        #verifiedDisplay {
            font-size: 0.8em;
            margin-top: 2px !important;
        }
    `;
    document.head.appendChild(style);
    const displayNameEl = document.getElementById("displayName");
    const bioEl = document.getElementById("bio");
    const uidEl = document.getElementById("uid");
    const loadingEl = document.getElementById("loading");
    const profileContent = document.getElementById("profileContent");
    const errorEl = document.getElementById("error");
    const messageBtn = document.getElementById("messageUserBtn");
    const urlParams = new URLSearchParams(window.location.search);
    const uid = urlParams.get("user");
    const profileStats = document.getElementById('profileStats');
    function createBadge(profile, isVerified, dUsername, uploads) {
        const badgeContainer = document.createElement("div");
        badgeContainer.className = "acctBadgeContainer";
        const badgesList = document.createElement("div");
        badgesList.className = "acctBadgesList";
        badgeContainer.appendChild(badgesList);
        const noBadgesMsg = document.createElement("div");
        noBadgesMsg.className = "acctMuted";
        noBadgesMsg.textContent = "No Badges Yet.";
        noBadgesMsg.style.display = "none";
        badgeContainer.appendChild(noBadgesMsg);
        let hasAnyBadge = false;
        function addChip(name, color, icon, short) {
            hasAnyBadge = true;
            const chip = document.createElement("span");
            chip.className = "acctBadgeChip niceTitle";
            const chipColor = color || "var(--acct-text)";
            chip.style.color = chipColor;
            chip.style.setProperty("--chip-color", chipColor);
            chip.title = name;
            chip.innerHTML = `<i class="${icon}"></i><span>${short || name}</span>`;
            badgesList.appendChild(chip);
        }
        const roles = [
            { key: "isSus", icon: "ic ic-shield-exclamation", title: "This User Is Currently Under Investigation, Please Do Not Interact With This User", color: "red", short: "Flagged" },
            { key: "isOwner", icon: "ic ic-shield-plus", title: "Owner", color: "lime", short: "Owner" },
            { key: "isTester", icon: "ic ic-cogs", title: "Tester", color: "DarkGoldenRod", short: "Tester" },
            { key: "isCoOwner", icon: "ic ic-shield-fill", title: "Co-Owner", color: "lightblue", short: "Co-Owner" },
            { key: "isHAdmin", icon: "ic ic-shield-halved", title: "Head Admin", color: "#00cc99", short: "Head Admin" },
            { key: "isAdmin", icon: "ic ic-shield", title: "Admin", color: "dodgerblue", short: "Admin" },
            { key: "isPartner", icon: "ic ic-handshake", title: "This User Is A Partner Of Infinite Campus", color: "cornflowerblue", short: "Partner" },
            { key: "isDev", icon: "ic ic-code-square", title: "This User Is A Developer For Infinite Campus Games", color: "green", short: "Developer" },
            { key: "premium3", icon: "ic ic-hearts", title: "This User Has Infinite Campus Premium T3", color: "red", short: "Premium T3" },
            { key: "premium2", icon: "ic ic-heart-fill", title: "This User Has Infinite Campus Premium T2", color: "orange", short: "Premium T2" },
            { key: "premium1", icon: "ic ic-heart-half", title: "This User Has Infinite Campus Premium T1", color: "yellow", short: "Premium" },
            { key: "isBeta", icon: "ic ic-bug", title: "This User Is A Beta Tester", color: "#b388ff", short: "Beta Tester" },
            { key: "isDonater", icon: "ic ic-balloon-heart", title: "This User Has Donated To Infinite Campus", color: "#00E5FF", short: "Donator"},
            { key: "isUploader", icon: "ic ic-film", title: "This User Has Uploaded A Movie To Infinite Campus", color: "grey", short: "Uploader"},
            { key: "mileStone", icon: "ic ic-award", title: "This User Is The 100th Signed Up User", color: "yellow", short: "100th User" },
            { key: "isGuesser", icon: "ic ic-stopwatch", title: "This User Has A Lot Of Freetime", color: "#FF0000", short: "Guesser" },
            { key: "isLink", icon: "ic ic-link", title: "This Use Has Shared Lots Of Links In The Links Channel", color: "#4fa3ff", short: "Link Sharer"},
            { key: "secure", icon: "ib ic ic-securely", title: "This User Has Securely At School", color: "", short: "Securely"},
            { key: "guardian", icon: "ib ic ic-goguardian", title: "This User Has GoGuardian At School", color: "", short: "GoGuardian"},
            { key: "lanschool", icon: "ib ic ic-lanschool", title: "This User Has Lanschool At School", color: "", short: "Lanschool"},
            { key: "linewize", icon: "ib ic ic-linewize", title: "This User Has Linewize At School", color: "", short: "Linewize"},
            { key: "blocksi", icon: "ib ic ic-blocksi", title: "This User Has Blocksi At School", color: "", short: "Blocksi"},
            { key: "fortiguard", icon:"ib ic ic-fortiguard", title: "This User Has FortiGuard At School", color:"", short: "FortiGuard" },
            { key: "lightspeed", icon:"ib ic ic-lightspeed", title: "This User Has LightSpeed At School", color:"", short: "LightSpeed" },
            { key: "cisco", icon:"ib ic ic-cisco", title: "This User Has Cisco Umbrella At School", color:"", short: "Cisco Umbrella" },
            { key: "contentkeeper", icon:"ib ic ic-contentkeeper", title: "This User Has ContentKeeper At School", color:"", short: "ContentKeeper" },
            { key: "deledao", icon:"ib ic ic-deledao", title: "This User Has Deledao At School", color:"", short: "Deledao"},
            { key: "iboss", icon:"ib ic ic-iboss", title: "This User Has IBoss At School", color:"", short: "IBoss" },
            { key: "barracuda", icon:"ib ic ic-barracuda", title: "This User Has Barracuda At School", color:"", short: "Barracuda" },

        ];
        roles.forEach(r => {
            if (profile?.[r.key] === true) {
                addChip(r.title, r.color, r.icon, r.short);
            }
        });
        if (dUsername && dUsername.trim() !== "") {
            addChip(`Known As @${dUsername} On The Infinite Campus Discord Server`, "#5865F2", "ic ic-discord", `@${dUsername}`);
        }
        if (uploads && uploads !== "") {
            const stat = document.createElement("div");
            stat.classList = "btxt";
            stat.style.padding = "5px 3px";
            stat.innerHTML = `<span>Movies Uploaded:</span><span>${uploads}</span>`;
            profileStats.appendChild(stat);
        } else {
            const stat = document.createElement("div");
            stat.classList = "btxt";
            stat.style.padding = "5px 3px";
            stat.innerHTML = `<span>This User Hasn't Uploaded Any Movies Yet</span>`;
            profileStats.appendChild(stat);
        }
        if (isVerified === true) {
            addChip("Verified User", "white", "ic ic-shield-check", "Verified");
        }
        noBadgesMsg.style.display = hasAnyBadge ? "none" : "block";
        return badgeContainer;
    }
    if (!uid) {
      	showError("Invalid URL");
    } else {
      	loadUserProfile(uid);
    }
    async function loadUserProfile(uid) {
        await authReadyPromise;
        try {
            const userSnap = await fetchAPI("read", { path: ["users", uid] });
            if (!userSnap?.data) {
                showError(`User With ID "${uid}" Not Found.`);
                return;
            }
            const foundUser = userSnap.data;
            const user = currentUser;
            let viewerCanSeeEmail = false;
            try {
                if (currentUser) {
                    const me = await fetchAPI("read", {
                        path: ["users", currentUser.uid, "profile"]
                    });
                    const p = me?.data;
                    if (p?.isOwner || p?.isCoOwner || p?.isHAdmin || p?.isDev || p?.isAdmin) {
                        viewerCanSeeEmail = true;
                    }
                }
            } catch {}
            const color = foundUser.settings?.color || "#ffffff";
            const displayNameRaw = foundUser.profile?.displayName;
            const displayName = displayNameRaw?.trim() ? displayNameRaw : "Spam Account";
            const bio = foundUser.profile?.bio || "No Bio Set.";
            const email = foundUser.settings?.userEmail || "(Hidden)";
            const imgSrc = `${pfpDomain}/${uid}?t=${Date.now()}`;
            loadingEl.style.display = "none";
            errorEl.style.display = "none";
            profileContent.style.display = "flex";
            displayNameEl.innerHTML = "";
            displayNameEl.className = "profileTopCard";
            const avatarWrap = document.createElement("div");
            avatarWrap.className = "profileAvatarWrap";
            const img = document.createElement("img");
            img.src = imgSrc;
            img.alt = "Profile Icon";
            img.style.width = "100px";
            img.style.height = "100px";
            img.style.borderRadius = "50%";
            img.style.border = "1px solid white";
            img.style.objectFit = "cover";
            avatarWrap.appendChild(img);
            const statusBubble = document.createElement("span");
            statusBubble.className = "statusBubble";
            const statusIconEl = document.createElement("i");
            statusBubble.appendChild(statusIconEl);
            function renderViewedStatus(status) {
                const meta = STATUS_META[normalizeStatus(status)];
                if (!meta) return;
                statusIconEl.className = meta.icon;
                statusIconEl.style.color = meta.color;
                statusBubble.title = meta.label;
            }
            renderViewedStatus("offline");
            dbGet(`users/${uid}/profile/status`).then(renderViewedStatus).catch(() => {});
            dbListen(`users/${uid}/profile/status`, renderViewedStatus);
            avatarWrap.appendChild(statusBubble);
            const nameCol = document.createElement("div");
            nameCol.className = "profileNameCol";
            const nameWrap = document.createElement("div");
            nameWrap.className = "profileNameWrap";
            const nameSpan = document.createElement("span");
            nameSpan.textContent = `@${displayName}`;
            nameSpan.style.color = color;
            nameSpan.style.fontSize = "1.2em";
            nameSpan.style.fontWeight = "600";
            nameWrap.appendChild(nameSpan);
            nameCol.appendChild(nameWrap);
            nameCol.appendChild(bioEl);
            bioEl.textContent = bio;
            displayNameEl.appendChild(avatarWrap);
            displayNameEl.appendChild(nameCol);
            const isVerified = foundUser.profile?.verified === true;
            const dUsername = foundUser.profile?.dUsername || "";
            const uploads = foundUser.profile?.uploads || "";
            const badgesRow = createBadge(foundUser.profile, isVerified, dUsername, uploads);
            displayNameEl.after(badgesRow);
            uidEl.innerHTML = `User ID: ${uid}`;
            if (viewerCanSeeEmail && foundUser.settings?.userEmail) {
                const emailEl = document.createElement("div");
                emailEl.style.marginTop = "5px";
                emailEl.textContent = `Email: ${email}`;
                uidEl.appendChild(emailEl);
            }
            if (messageBtn) {
                messageBtn.style.display = "inline-flex";
                messageBtn.onclick = () => {
                    localStorage.setItem("openPrivateChatUid", uid);
                    window.location.href = "InfiniteChatters.html";
                };
            }
        } catch (err) {
            showError("Error Loading Profile: " + err.message);
        }
    }
} else {
    const style = document.createElement("style");
    style.innerHTML = `
        textarea {
            resize: none;
        }
        .card {
            background-color: #111 !important;
            border-color: #222;
        }
        .form-control, .form-control-color {
            background-color: #000;
            border: 1px solid transparent;
        }
        .form-control:disabled {
            background:transparent;
        }
        .form-control:focus {
            background-color: transparent;
            color: #fff;
            border-color: #0d6efd;
            box-shadow: none;
        }
        .list-group-item {
            background: rgba(255, 255, 255, 0.05);
            color: white;
            border: none;
        }
        .icon-btn {
            width: 36px;
            height: 36px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .text-center, label {
            color:#777;
            text-align:center;
        }
        .btn {
            border:none;
        }
        .btn:hover {
            color:#888 !important;
        }
        .btn:active {
            border:none;
        }
        #extCheckContainer {
            max-height: 220px;
            overflow-y: auto;
            padding: 4px 2px;
            display:flex;
            flex-direction:column;
        }
        .extCheckItem {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 6px 4px;
        }
        .extCheckItem img {
            height: 20px;
            flex-shrink: 0;
        }
        .extCheckItem label {
            color: #ccc;
            text-align: left;
            margin: 0;
            cursor: pointer;
            flex: 1;
        }
        .extCheckItem .switch {
            margin-left: auto;
            flex-shrink: 0;
            max-width:50px;
        }
        #acctWrap {
            --acct-panel: #16120e;
            --acct-panel-2: #1e1712;
            --acct-border: color-mix(in srgb, var(--ic-accent) 28%, transparent);
            --acct-border-soft: rgba(255,255,255,0.08);
            --acct-accent: var(--ic-accent);
            --acct-accent-2: var(--ic-accent-bright);
            --acct-text: #f5f1e8;
            --acct-muted: #a89e90;
            --acct-green: #3ddc72;
            --acct-red: #ff5c5c;
            max-width: 1080px;
            margin: 10px auto 30px;
            padding: 0 16px;
            color: var(--acct-text);
            font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
            text-align: left;
        }
        .acctStatusMsg {
            text-align: center;
        }
        #acctWrap #bannedAccountNotice {
            margin: 0 0 16px;
        }
        .acctHero {
            display: none;
            align-items: center;
            gap: 22px;
            background: linear-gradient(135deg, var(--acct-panel), var(--acct-panel-2));
            border: 1px solid var(--acct-border);
            border-radius: 18px;
            padding: 22px 26px;
            margin-bottom: 20px;
            box-shadow: 0 12px 30px -18px color-mix(in srgb, var(--ic-accent) 35%, transparent);
            flex-wrap: wrap;
        }
        .acctHero #pfp {
            flex-shrink: 0;
        }
        .acctHeroInfo {
            flex: 1;
            min-width: 220px;
            display: flex;
            flex-direction: column;
            gap: 6px;
        }
        .acctEditRow {
            display: flex;
            align-items: center;
            gap: 6px;
            border: 1px solid var(--acct-border-soft);
            border-radius: 10px;
            padding: 6px 10px;
            background: rgba(255,255,255,0.02);
        }
        .acctNameEditRow {
            border-color: transparent;
            background: transparent;
            padding: 2px 0;
        }
        .acctDisplayNameInput {
            font-size: 1.7em !important;
            font-weight: 800;
            color: var(--acct-text);
        }
        .acctBioEditRow textarea {
            color: var(--acct-muted);
            font-size: 0.95em;
        }
        .acctTextareaWrap {
            position: relative;
            flex: 1;
            min-width: 0;
        }
        .acctTextareaWrap textarea {
            width: 100%;
            box-sizing: border-box;
            padding-right: 48px;
        }
        .acctTextareaWrap .acctCharCount {
            position: absolute;
            right: 8px;
            bottom: 4px;
            pointer-events: none;
        }
        .acctCharCount {
            color: var(--acct-muted);
            font-size: 0.75em;
        }
        .acctIconBtn {
            flex-shrink: 0;
            width: 32px;
            height: 32px;
            border-radius: 8px;
            border: 1px solid var(--acct-border-soft);
            background: transparent;
            color: var(--acct-muted);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: 0.2s all;
        }
        .acctIconBtn:hover {
            color: #111;
            background: var(--acct-accent);
            border-color: var(--acct-accent);
        }
        .acctGrid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 20px;
            align-items: start;
        }
        @media (max-width: 860px) {
            .acctGrid {
                grid-template-columns: 1fr;
            }
        }
        .acctCard {
            background: var(--acct-panel);
            border: 1px solid var(--acct-border);
            border-radius: 16px;
            padding: 22px;
            height:100%;
            display:flex;
            flex-direction:column;
        }
        .acctCardTitle {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 1.1em;
            font-weight: 700;
            color: var(--acct-text);
        }
        .acctCardTitle i {
            color: var(--acct-accent);
            font-size: 1.1em;
        }
        .acctUnderline {
            height: 2px;
            background: linear-gradient(90deg, var(--acct-accent), transparent);
            margin: 10px 0 18px;
        }
        .acctFieldLabel {
            display: block;
            color: var(--acct-muted);
            font-size: 0.85em;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            margin: 16px 0 6px;
        }
        .acctCard > .acctFieldLabel:first-of-type {
            margin-top: 0;
        }
        .acctColorRow {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }
        .acctSwatches {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
        }
        .acctSwatchBtn {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 2px solid rgba(255,255,255,0.35);
            cursor: pointer;
            padding: 0;
        }
        .acctSwatchBtn:hover {
            border-color: var(--acct-accent);
        }
        .acctColorInput {
            width: 40px;
            height: 32px;
            padding: 2px;
            background: #000;
        }
        .acctBadgeContainer {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .acctBadgesList {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .acctBadgeChip {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 5px 12px;
            border-radius: 999px;
            font-size: 0.82em;
            font-weight: 700;
            white-space: nowrap;
            border: 1px solid color-mix(in srgb, var(--chip-color, var(--acct-accent)) 55%, transparent);
            background: color-mix(in srgb, var(--chip-color, var(--acct-accent)) 16%, transparent);
        }
        .acctMuted {
            color: var(--acct-muted);
            font-size: 0.85em;
        }
        .acctStatusWrap {
            position: relative;
            display:flex;
            justify-content:center;
            margin-bottom:5px;
        }
        .acctStatusRow {
            position: relative;
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 14px;
            border: 1px solid var(--acct-border-soft);
            border-radius: 10px;
            background: rgba(255,255,255,0.02);
            cursor: pointer;
            width: fit-content;
        }
        .acctChevron {
            font-size: 0.75em;
            color: var(--acct-muted);
            margin-left: 4px;
        }
        .acctStatusDropdown {
            display: none;
            position: absolute;
            top: calc(100% + 6px);
            left: 0;
            background: var(--acct-panel-2);
            border: 1px solid var(--acct-border);
            border-radius: 10px;
            padding: 6px;
            z-index: 20;
            min-width: 200px;
            box-shadow: 0 10px 24px -10px rgba(0,0,0,0.6);
        }
        .acctStatusDropdown .statusOption {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 10px;
            border-radius: 8px;
            cursor: pointer;
            color: var(--acct-text);
        }
        .acctStatusDropdown .statusOption:hover {
            background: rgba(255,255,255,0.06);
        }
        .acctStatusDropdown .statusOptionLabel {
            flex: 1;
        }
        .acctStatusDropdown .statusCheck {
            visibility: hidden;
            color: var(--acct-accent);
        }
        .acctAdminBtnWrap {
            margin-top: 18px;
            flex:1;
            align-items:end;
        }
        .acctBtn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            background: linear-gradient(135deg, var(--acct-accent), var(--ic-accent-dim));
            color: #1a1305;
            font-weight: 700;
            border: none;
            border-radius: 10px;
            padding: 10px 18px;
            cursor: pointer;
            text-decoration: none;
            transition: 0.2s all;
            font-size: 0.95em;
        }
        .acctBtn:hover {
            filter: brightness(1.08);
            color: #1a1305;
        }
        .acctBtnAdmin {
            width: 100%;
        }
        .acctBtnSmall {
            padding: 8px 14px;
            font-size: 0.88em;
        }
        .acctBtnTiny {
            padding: 4px 10px;
            font-size: 0.75em;
            margin-left: 8px;
        }
        .acctBtnGhost {
            background: transparent;
            border: 1px solid var(--acct-border-soft);
            color: var(--acct-text);
        }
        .acctBtnGhost:hover {
            border-color: var(--acct-accent);
            color: var(--acct-accent-2);
        }
        .acctBtnDanger {
            background: transparent;
            border: 1px solid rgba(255,92,92,0.5);
            color: var(--acct-red);
        }
        .acctBtnDanger:hover {
            background: rgba(255,92,92,0.12);
            color: var(--acct-red);
        }
        .acctPrefRow {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 14px;
            padding: 14px 16px;
            border: 1px solid var(--acct-border-soft);
            border-radius: 12px;
            margin-bottom: 14px;
            background: rgba(255,255,255,0.02);
            flex-wrap: wrap;
        }
        .acctPrefRowColumn {
            flex-direction: column;
            align-items: stretch;
        }
        .acctPrefRowText {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .acctPrefIcon {
            font-size: 1.3em;
            color: var(--acct-accent);
        }
        .acctPrefTitle {
            font-weight: 700;
        }
        .acctPrefBtns {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }
        #mbBtns br {
            display: none;
        }
        .acctExtensionSection {
            margin-top: 10px;
        }
        #extCheckContainer .extCheckItem {
            background: rgba(255,255,255,0.02);
            border: 1px solid var(--acct-border-soft);
            border-radius: 10px;
            margin-bottom: 8px;
            padding: 8px 12px;
        }
        #extCheckContainer .extCheckItem:last-child {
            margin-bottom: 0;
        }
        .acctInfoCard {
            margin-bottom: 20px;
        }
        .acctInfoGrid {
            display: flex;
            justify-content: space-between;
            gap: 24px;
            flex-wrap: wrap;
        }
        .acctInfoList {
            flex: 1;
            min-width: 260px;
        }
        .acctInfoRow {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 11px 0;
            border-bottom: 1px dashed var(--acct-border-soft);
            flex-wrap: wrap;
        }
        .acctInfoRow:last-child {
            border-bottom: none;
        }
        .acctInfoRow > i {
            color: var(--acct-accent);
            width: 18px;
            text-align: center;
        }
        .acctInfoLabel {
            color: var(--acct-muted);
            font-weight: 600;
            min-width: 110px;
        }
        .acctInfoValue {
            color: var(--acct-text);
        }
        .acctInfoBtns {
            display: flex;
            flex-direction: column;
            gap: 10px;
            justify-content: center;
            min-width: 200px;
        }
        .acctInfoBtns .acctBtn {
            width: 100%;
        }
        #verifiedDisplay {
            font-size: 0.8em;
            margin-top: 2px !important;
        }
    `;
    document.head.appendChild(style);
    profileView.style.display = 'none';
    const statusEl = document.getElementById('status');
    const updateDisplayNameBtn = document.getElementById('updateDisplayNameBtn');
    const userIdDisplay = document.getElementById('userIdDisplay');
    const userEmailDisplay = document.getElementById('userEmailDisplay');
    const adminBadge = document.getElementById('adminBadge');
    const localStorageList = document.getElementById('localStorageList');
    const nameColorInput = document.getElementById("nameColorInput");
    const saveNameColorBtn = document.getElementById("saveNameColorBtn");
    const resetPasswordBtnAcc = document.getElementById("resetPasswordBtnAcc");
    const logoutBtn = document.getElementById("logoutBtn");
    let currentUser = null;
    const displayNameInput = document.getElementById("displayNameInput");
    const editDisplayBtn = document.getElementById("editDisplayBtn");
    const saveDisplayBtn = document.getElementById("saveDisplayBtn");
    const cancelDisplayBtn = document.getElementById("cancelDisplayBtn");
    const displayCharCount = document.getElementById("displayCharCount");
    const panelPic = document.getElementById('pfp');
    panelPic.src = `${pfpDomain}/1.jpeg?t=${Date.now()}`;
    panelPic.style.height = '100px';
    panelPic.style.width = '100px';
    panelPic.style.border = '1px solid white';
    panelPic.style.borderRadius = '50%';
    let selectedFile = null;
    let removeRequested = false;
    let currentServerPicUrl = null;
    const pfpWrapper = document.createElement("div");
    pfpWrapper.style.position = "relative";
    pfpWrapper.style.height = "fit-content";
    pfpWrapper.style.display = "inline-block";
    pfpWrapper.style.alignSelf = "flex-start";
    panelPic.parentNode.insertBefore(pfpWrapper, panelPic);
    pfpWrapper.appendChild(panelPic);
    const hoverOverlay = document.createElement("div");
    hoverOverlay.style.position = "absolute";
    hoverOverlay.style.top = "0";
    hoverOverlay.style.left = "0";
    hoverOverlay.style.width = "100px";
    hoverOverlay.style.height = "100px";
    hoverOverlay.style.borderRadius = "50%";
    hoverOverlay.style.background = "rgba(111,111,111,0.6)";
    hoverOverlay.style.display = "flex";
    hoverOverlay.style.alignItems = "center";
    hoverOverlay.style.justifyContent = "center";
    hoverOverlay.style.opacity = "0";
    hoverOverlay.style.cursor = "pointer";
    hoverOverlay.style.transition = "0.2s";
    hoverOverlay.innerHTML = `<i class="ic ic-pencil-fill" style="color:white;font-size:24px;"></i>`;
    pfpWrapper.appendChild(hoverOverlay);
    pfpWrapper.addEventListener("mouseenter", () => {
        hoverOverlay.style.opacity = "1";
    });
    pfpWrapper.addEventListener("mouseleave", () => {
        hoverOverlay.style.opacity = "0";
    });
    const pfpModalBg = document.createElement("div");
    pfpModalBg.style.position = "fixed";
    pfpModalBg.style.top = "0";
    pfpModalBg.style.left = "0";
    pfpModalBg.style.width = "100%";
    pfpModalBg.style.height = "100%";
    pfpModalBg.style.background = "rgba(0,0,0,0.8)";
    pfpModalBg.style.display = "none";
    pfpModalBg.style.alignItems = "center";
    pfpModalBg.style.justifyContent = "center";
    pfpModalBg.style.zIndex = "9999";
    document.body.appendChild(pfpModalBg);
    const pfpModal = document.createElement("div");
    pfpModal.style.background = "#111";
    pfpModal.style.padding = "30px";
    pfpModal.style.borderRadius = "10px";
    pfpModal.style.textAlign = "center";
    pfpModal.style.width = "300px";
    pfpModalBg.appendChild(pfpModal);
    const previewImg = document.createElement("img");
    previewImg.style.width = "120px";
    previewImg.style.height = "120px";
    previewImg.style.borderRadius = "50%";
    previewImg.style.objectFit = "cover";
    previewImg.style.marginBottom = "20px";
    pfpModal.appendChild(previewImg);
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.style.display = "none";
    pfpModal.appendChild(fileInput);
    const uploadBtn = document.createElement("button");
    uploadBtn.className = "btn btn-primary";
    uploadBtn.textContent = "Upload";
    uploadBtn.style.display = "block";
    uploadBtn.style.margin = "10px auto";
    pfpModal.appendChild(uploadBtn);
    const removeBtn = document.createElement("button");
    removeBtn.className = "btn btn-danger";
    removeBtn.textContent = "Remove";
    removeBtn.style.display = "block";
    removeBtn.style.margin = "10px auto";
    pfpModal.appendChild(removeBtn);
    const saveBtn = document.createElement("button");
    saveBtn.className = "btn btn-success";
    saveBtn.textContent = "Save Changes";
    saveBtn.style.display = "block";
    saveBtn.style.margin = "20px auto 0";
    pfpModal.appendChild(saveBtn);
    const swatchColors = ["#f0b429", "#3ddc72", "#4fa3ff", "#c67bff", "#ff6ec7", "#ff5c5c", "#ffffff"];
    const swatchWrap = document.getElementById("acctSwatches");
    if (swatchWrap && nameColorInput && saveNameColorBtn) {
        swatchColors.forEach(color => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "acctSwatchBtn";
            btn.style.background = color;
            btn.title = color;
            btn.addEventListener("click", () => {
                nameColorInput.value = color;
                saveNameColorBtn.click();
            });
            swatchWrap.appendChild(btn);
        });
    }
    const displayNameInfoDisplay = document.getElementById("displayNameInfoDisplay");
    const memberSinceDisplay = document.getElementById("memberSinceDisplay");
    if (displayNameInfoDisplay) {
        setInterval(() => {
            const current = window.appSettings?.displayName;
            if (current != null) displayNameInfoDisplay.textContent = current;
        }, 1000);
    }
    if (memberSinceDisplay) {
        onAuthStateChanged(auth, (user) => {
            if (user?.metadata?.creationTime) {
                const d = new Date(user.metadata.creationTime);
                memberSinceDisplay.textContent = d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
            }
        });
    }
    hoverOverlay.addEventListener("click", () => {
        previewImg.src = panelPic.src;
        selectedFile = null;
        removeRequested = false;
        pfpModalBg.style.display = "flex";
    });
    pfpModalBg.addEventListener("click", (e) => {
        if (e.target === pfpModalBg) {
            pfpModalBg.style.display = "none";
        }
    });
    uploadBtn.onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        selectedFile = file;
        removeRequested = false;
        const reader = new FileReader();
        reader.onload = () => {
            previewImg.src = reader.result;
        };
        reader.readAsDataURL(file);
    };
    removeBtn.onclick = () => {
        selectedFile = null;
        removeRequested = true;
        previewImg.src = `${pfpDomain}/1.jpeg?t=${Date.now()}`;
    };
    saveBtn.onclick = async () => {
        if (!currentUser) return;
        try {
            if (selectedFile) {
                const formData = new FormData();
                formData.append("file", selectedFile);
                formData.append("uid", currentUser.uid);
                const token = await getAuthToken();
                pfpModalBg.style.display = "none";
                showSuccess("Uploading...");
                const res = await fetch(`${a}/upload-pfp`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                });
                const data = await res.json();
                if (!data.success) {
                    showError("Upload Failed");
                    return;
                }
                const newUrl = `${pfpDomain}/${currentUser.uid}`;
                panelPic.src = newUrl + "?t=" + Date.now();
                currentServerPicUrl = newUrl;
                showSuccess("Profile Picture Updated!");
            }
            if (removeRequested) {
                const token = await getAuthToken();
                await fetch(`${a}/remove-pfp`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ uid: currentUser.uid })
                });
                panelPic.src = `${pfpDomain}/${currentUser.uid}?t=${Date.now()}`;
                showSuccess("Profile Picture Removed!");
            }
            pfpModalBg.style.display = "none";
        } catch (err) {
            console.error(err);
            showError("Failed To Save Picture");
        }
    };
    const userpanel = document.getElementById('userpanel');
    const params = new URLSearchParams(window.location.search);
    const chaturl = params.get("chat");
    const donUrl = params.get("donate");
    const pollUrl = params.get("poll");
    const donBtn = document.getElementById('donBtn');
    const adminBtn = document.getElementById('adminBtn');
    const chatBtn = document.getElementById('chatBtn');
    const pollBtn = document.getElementById('pollBtn');
    if (donUrl) {
        donBtn.style.display = 'block';
    }
    if (chaturl) {
        chatBtn.style.display = 'block';
    }
    if (pollUrl) {
        pollBtn.style.display = 'block';
    }
    let currentDisplay = "";
    window.appSettings = {
        nameColor: "#ffffff",
        bio: "No Bio Set",
        displayName: "User",
        pic: `${pfpDomain}/1.jpeg?t=${Date.now()}`
    };
    function setSetting(key, value) {
        window.appSettings[key] = value;
        window[key] = value;
    }
    window.appReady = new Promise(resolve => {
        window.__appResolve = resolve;
    });
    function autoResizeDisplay() {
        displayNameInput.style.height = "auto";
        displayNameInput.style.height = displayNameInput.scrollHeight + "px";
    }
    async function loadDisplayName(uid) {
        const displayRef = `users/${uid}/profile/displayName`;
        const snap = await dbGet(displayRef);
        if (snap != null) {
            currentDisplay = snap || "";
            displayNameInput.value = currentDisplay;
            setSetting("displayName", currentDisplay);
        } else {
            displayNameInput.value = "";
            displayNameInput.placeholder = "Enter Display Name Here";
        }
        displayCharCount.textContent = `${displayNameInput.value.length} / 20`;
        autoResizeDisplay();
    }
    function enableDisplayEditing() {
        displayNameInput.disabled = false;
        editDisplayBtn.style.display = "none";
        saveDisplayBtn.style.display = "inline";
        cancelDisplayBtn.style.display = "inline";
        displayNameInput.focus();
    }
    function disableDisplayEditing(resetValue = false) {
        if (resetValue) displayNameInput.value = currentDisplay || "";
        displayNameInput.disabled = true;
        editDisplayBtn.style.display = "inline";
        saveDisplayBtn.style.display = "none";
        cancelDisplayBtn.style.display = "none";
        autoResizeDisplay();
    }
    async function saveDisplayName() {
        if (!currentUser) return;
        const newDisplay = displayNameInput.value.trim();
        if (!/^[a-zA-Z0-9 _-]*$/.test(newDisplay)) {
            return showError("Display Name Can Only Contain Letters, Numbers, Spaces, Underscores, And Dashes.");
        }
        const usersSnap = await dbGet('users');
        if (usersSnap) {
            let taken = false;
            for (const uid in usersSnap) {
                const p = usersSnap[uid]?.profile;
                if (p?.displayName === newDisplay) {
                    taken = true;
                    break;
                }
            }
            if (taken) return showError("Display Name Already Taken.");
        }
        if (newDisplay.length === 0) return showError("Display Name Cannot Be Empty.");
        if (newDisplay.length > 20) return showError("Display Name Cannot Exceed 20 Characters.");
        await dbSet(`users/${currentUser.uid}/profile/displayName`, newDisplay);
        setSetting("displayName", newDisplay);
        await updateProfile(currentUser, { displayName: newDisplay });
        currentDisplay = newDisplay;
        disableDisplayEditing();
        showSuccess("Display Name Saved!");
    }
    editDisplayBtn.addEventListener("click", enableDisplayEditing);
    saveDisplayBtn.addEventListener("click", saveDisplayName);
    cancelDisplayBtn.addEventListener("click", () => disableDisplayEditing(true));
    displayNameInput.addEventListener("input", () => {
        displayNameInput.value = displayNameInput.value.replace(/[^a-zA-Z0-9 _-]/g, "");
        autoResizeDisplay();
        if (displayNameInput.value.length > 20) {
            displayNameInput.value = displayNameInput.value.slice(0, 20);
        }
        displayCharCount.textContent = `${displayNameInput.value.length} / 20`;
    });
    displayNameInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            saveDisplayName();
        }
    });
    async function loadSettings(uid) {
        const userSettingsRef = `users/${uid}/settings`;
        const settings = (await dbGet(userSettingsRef)) || {};
        let storedColor = settings.color || localStorage.getItem("color") || "#ffffff";
        const rgb = hexToRgb(storedColor);
        if (colorDistance(rgb, darkGray) < darkThreshold) {
            storedColor = lightGray;
            await dbSet(`users/${uid}/settings/color`, storedColor);
        }
        nameColorInput.value = storedColor;
        localStorage.setItem("color", storedColor);
        setSetting("nameColor", storedColor);
        dbListen(`users/${uid}/settings/color`, (color) => {
            if (!color) return;
            nameColorInput.value = color;
            localStorage.setItem("color", color);
            setSetting("nameColor", color);
        });
        userpanel.style.display = 'flex';
        statusEl.textContent = ``;
    }
    async function setDisplayNameEverywhere(user, name) {
        await dbUpdate(`users/${user.uid}/profile`, { displayName: name });
        await updateProfile(user, { displayName: name });
    }
    async function updateDisplayName() {
        if (!currentUser) return;
        const newName = displayNameInput.value.trim();
        if (!newName) return showError("Display Name Cannot Be Empty.");
        if (newName.length > 20) return showError("Display Name Cannot Exceed 20 Characters.");
        if (!/^[a-zA-Z0-9 _-]+$/.test(newName)) return showError("Invalid Display Name.");
        const usersSnap = await dbGet('users');
        if (usersSnap) {
            let taken = false;
            for (const uid in usersSnap) {
                const p = usersSnap[uid]?.profile;
                if (p?.displayName === newName) {
                    taken = true;
                    break;
                }
            }
            if (taken) return showError("Display Name Already Taken.");
        }
        await setDisplayNameEverywhere(currentUser, newName);
        showSuccess("Display Name Updated!");
    }
    function hexToRgb(hex) {
        hex = hex.replace(/^#/, '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        const num = parseInt(hex, 16);
        return [num >> 16, (num >> 8) & 255, num & 255];
    }
    function colorDistance(c1, c2) {
        return Math.sqrt(
            Math.pow(c1[0] - c2[0], 2) +
            Math.pow(c1[1] - c2[1], 2) +
            Math.pow(c1[2] - c2[2], 2)
        );
    }
    const darkThreshold = 100;
    const darkGray = hexToRgb("#121212");
    const lightGray = "#555752";
    saveNameColorBtn.addEventListener("click", async () => {
        if (!currentUser) return;
        let color = nameColorInput.value || "#ffffff";
        const rgb = hexToRgb(color);
        if (colorDistance(rgb, darkGray) < darkThreshold) {
            color = lightGray;
            nameColorInput.value = lightGray;
            showError("Color Too Dark! Changed To Light Grey.");
        }
        await dbSet(`users/${currentUser.uid}/settings/color`, color);
        localStorage.setItem("color", color);
        setSetting("nameColor", color);
        showSuccess("Name Color Saved!");
    });
    const bioInput = document.getElementById("bioInput");
    const editBioBtn = document.getElementById("editBioBtn");
    const saveBioBtn = document.getElementById("saveBioBtn");
    const cancelBioBtn = document.getElementById("cancelBioBtn");
    const bioCharCount = document.getElementById("bioCharCount");
    let currentBio = "";
    function autoResizeBio() {
        bioInput.style.height = "auto";
        bioInput.style.height = "52px";
    }
    async function loadUserBio(uid) {
        const bioRef = `users/${uid}/profile/bio`;
        const snap = await dbGet(bioRef);
        if (snap != null) {
            currentBio = snap || "";
            setSetting("bio", currentBio);
            bioInput.value = currentBio;
            bioInput.style.color = "white";
            autoResizeBio();
        } else {
            bioInput.value = "";
            bioInput.placeholder = "Enter Bio Here";
        }
        bioCharCount.textContent = `${bioInput.value.length} / 50`;
    }
    function enableBioEditing() {
        bioInput.disabled = false;
        editBioBtn.style.display = "none";
        saveBioBtn.style.display = "inline";
        cancelBioBtn.style.display = "inline";
        bioInput.focus();
    }
    function disableBioEditing(resetValue = false) {
        if (resetValue) bioInput.value = currentBio || "";
        bioInput.disabled = true;
        bioInput.style.color = "white";
        editBioBtn.style.display = "inline";
        saveBioBtn.style.display = "none";
        cancelBioBtn.style.display = "none";
        autoResizeBio();
    }
    async function saveUserBio() {
        if (!currentUser) return;
        const newBio = bioInput.value.trim();
        if (newBio.length > 50) return showError("Bio Cannot Exceed 50 Characters.");
        await dbSet(`users/${currentUser.uid}/profile/bio`, newBio);
        currentBio = newBio;
        disableBioEditing();
        setSetting("bio", newBio);
        showSuccess("Bio Saved!");
    }
    editBioBtn.addEventListener("click", enableBioEditing);
    saveBioBtn.addEventListener("click", saveUserBio);
    cancelBioBtn.addEventListener("click", () => disableBioEditing(true));
    bioInput.addEventListener("input", () => {
        autoResizeBio();
        if (bioInput.value.length > 50) {
            bioInput.value = bioInput.value.slice(0, 50);
        }
        bioCharCount.textContent = `${bioInput.value.length} / 50`;
    });
    const disInput = document.getElementById("disInput");
    const editDisBtn = document.getElementById("editDisBtn");
    const saveDisBtn = document.getElementById("saveDisBtn");
    const cancelDisBtn = document.getElementById("cancelDisBtn");
    let currentDis = "";
    function autoResizeDis() {
        disInput.style.height = "auto";
        disInput.style.height = disInput.scrollHeight + "px";
    }
    async function loadUserDis(uid) {
        const disRef = `users/${uid}/profile/dUsername`;
        const snap = await dbGet(disRef);
        if (snap != null) {
            currentDis = snap || "";
            setSetting("dUsername", currentDis);
            disInput.value = currentDis;
            disInput.style.color = "white";
        } else {
            disInput.value = "";
            disInput.placeholder = "Enter Discord Username Here";
        }
        autoResizeDis();
    }
    function enableDisEditing() {
        disInput.disabled = false;
        editDisBtn.style.display = "none";
        saveDisBtn.style.display = "inline";
        cancelDisBtn.style.display = "inline";
        disInput.focus();
    }
    function disableDisEditing(resetValue = false) {
        if (resetValue) disInput.value = currentDis || "";
        disInput.disabled = true;
        disInput.style.color = "white";
        editDisBtn.style.display = "inline";
        saveDisBtn.style.display = "none";
        cancelDisBtn.style.display = "none";
        autoResizeDis();
    }
    async function saveUserDis() {
        if (!currentUser) return;
        const newDis = disInput.value.trim();
        if (!newDis) return showError("Discord Username Cannot Be Empty.");
        if (newDis.length > 50) return showError("Discord Username Cannot Exceed 50 Characters.");
        try {
            const data = await fetchAPI("discordVerify", {
                username: newDis,
                uid: currentUser.uid
            });
            if (!data.success) {
                if (data.message === "Not In Server") {
                    return showError("You Are Not In The Discord Server.");
                }
                return showError(data.error || "Verification Failed.");
            }
            showSuccess("A Verification Code Was Sent To Your Discord DMs.");
            const code = prompt("Enter The 6 Digit Code Sent To Your Discord:");
            if (!code) {
                await fetch(`${a}/discordVerifyCancel`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ uid: currentUser.uid })
                });
                return showError("Verification Cancelled.");
            }
            const confirmRes = await fetch(`${a}/discordVerifyConfirm`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    uid: currentUser.uid,
                    code: code.trim()
                })
            });
            const confirmData = await confirmRes.json();
            if (confirmData.success) {
                currentDis = newDis;
                disableDisEditing();
                setSetting("dUsername", newDis);
                showSuccess("Discord Account Verified!");
            } else {
                showError(confirmData.error || "Invalid Code.");
            }
        } catch (err) {
            console.error(err);
            showError("Failed To Verify Discord Username.");
        }
    }
    editDisBtn.addEventListener("click", enableDisEditing);
    saveDisBtn.addEventListener("click", saveUserDis);
    cancelDisBtn.addEventListener("click", () => disableDisEditing(true));
    disInput.addEventListener("input", () => {
        autoResizeDis();
        if (disInput.value.length > 50) {
            disInput.value = disInput.value.slice(0, 50);
        }
    });
    const BLOCKING_EXTENSIONS = [
        { key: "secure", label: "Securely", img: "/icons/securely.webp" },
        { key: "guardian", label: "GoGuardian", img: "/icons/goguardian.webp" },
        { key: "lanschool", label: "Lanschool", img: "/icons/lanschool.webp" },
        { key: "linewize", label: "Linewize", img: "/icons/linewize.webp" },
        { key: "blocksi", label: "Blocksi", img: "/icons/blocksi.webp" },
        { key: "fortiguard", label: "FortiGuard", img: "/icons/fortiguard.webp" },
        { key: "lightspeed", label: "LightSpeed", img: "/icons/lightspeed.webp" },
        { key: "cisco", label: "Cisco Umbrella", img: "/icons/cisco.webp" },
        { key: "contentkeeper", label: "ContentKeeper", img: "/icons/contentkeeper.webp" },
        { key: "deledao", label: "Deledao", img: "/icons/deledao.webp" },
        { key: "iboss", label: "IBoss", img: "/icons/iboss.webp" },
        { key: "barracuda", label: "Barracuda", img: "/icons/barracuda.webp" }
    ];
    const extCheckContainer = document.getElementById("extCheckContainer");
    let extCheckboxes = [];
    let extSliders = [];
    if (extCheckContainer) {
        extCheckContainer.innerHTML = "";
        BLOCKING_EXTENSIONS.forEach(ext => {
            const item = document.createElement("div");
            item.className = "extCheckItem";
            const img = document.createElement("img");
            img.src = ext.img;
            img.alt = ext.label;
            const label = document.createElement("label");
            label.htmlFor = `extCheck_${ext.key}`;
            label.textContent = ext.label;
            const switchLabel = document.createElement("label");
            switchLabel.className = "switch";
            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.className = "extCheck";
            cb.id = `extCheck_${ext.key}`;
            cb.dataset.key = ext.key;
            const slider = document.createElement("span");
            slider.className = "slider";
            switchLabel.appendChild(cb);
            switchLabel.appendChild(slider);
            item.appendChild(img);
            item.appendChild(label);
            item.appendChild(switchLabel);
            extCheckContainer.appendChild(item);
        });
        extCheckboxes = Array.from(
            extCheckContainer.querySelectorAll(".extCheck")
        );
        extSliders = Array.from(
            extCheckContainer.querySelectorAll(".switch")
        );
    } else {
        console.error("extCheckContainer Not Found In The Page.");
    }
    extCheckboxes.forEach(checkbox => {
        checkbox.addEventListener("change", async () => {
            if (!currentUser) return;
            const selectedKey = checkbox.dataset.key;
            const selectedSlider = checkbox
                .closest(".switch")
                ?.querySelector(".slider");
            extCheckboxes.forEach(otherCheckbox => {
                if (otherCheckbox !== checkbox) {
                    otherCheckbox.checked = false;
                }
                const otherSlider = otherCheckbox
                    .closest(".switch")
                    ?.querySelector(".slider");
                if (otherSlider) {
                    otherSlider.classList.toggle(
                        "themed",
                        otherCheckbox.checked
                    );
                }
            });
            if (selectedSlider) {
                selectedSlider.classList.toggle(
                    "themed",
                    checkbox.checked
                );
                selectedSlider.style.animation = "";
                selectedSlider.style.background = "";
            }
            const updates = {};
            updates[selectedKey] = checkbox.checked
                ? true
                : null;
            try {
                await dbUpdate(
                    `users/${currentUser.uid}/profile`,
                    updates
                );
                showSuccess("Extension Updated!");
            } catch (err) {
                console.error("Failed To Update Extension:", err);
                showError("Failed To Update Extension.");
            }
        });
    });
    resetPasswordBtnAcc.addEventListener("click", async () => {
        const email = currentUser?.email;
        if (!email) return showError("No Email Found. Please Log In Again.");
        try {
            const token = await getAuthToken();
            const res = await fetch(`${a}/auth/send-password-reset`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(token ? { "Authorization": "Bearer " + token } : {})
                },
                body: JSON.stringify({ email })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed To Send Reset Email");
            showSuccess("Password Reset Email Sent To " + email);
        } catch (e) {
            showError("Failed To Send Reset Email: " + e.message);
        }
    });
    logoutBtn.addEventListener("click", async () => {
        await signOut(auth);
        localStorage.clear();
        location.href = "InfiniteLogins.html";
    });
    const verifyEmailBtn = document.getElementById("verifyEmailBtn");
    verifyEmailBtn.addEventListener("click", async () => {
        if (!currentUser) return showError("No User Logged In.");
        try {
            const token = await getAuthToken();
            const res = await fetch(`${a}/auth/send-email-verify`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": "Bearer " + token
                }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Failed To Send Verification Email");
            showSuccess("Verification Email Sent To " + currentUser.email + ". Please Check Your Inbox.");
        } catch (err) {
            console.error(err);
            showError("Failed To Send Verification Email: " + err.message);
        }
    });
    async function loadUserProfilePic(uid) {
        try {
            const cleanBase = `${pfpDomain}/${uid}`;
            panelPic.src = cleanBase + "?t=" + Date.now();
            setSetting("pic", cleanBase);
        } catch (err) {
            console.error("Failed To Load Profile Picture:", err);
            panelPic.src = `${pfpDomain}/1.jpeg?t=${Date.now()}`;
        }
    }
    function loadExtensionCheckbox(profile) {
        extCheckboxes.forEach(checkbox => {
            const slider = checkbox
                .closest(".switch")
                ?.querySelector(".slider");
            const isChecked =
                profile?.[checkbox.dataset.key] === true;
            checkbox.checked = isChecked;
            if (slider) {
                slider.classList.toggle("themed", isChecked);
            }
        });
    }
    onAuthStateChanged(auth, async (user) => {
        if (user) {
            currentUser = user;
            userIdDisplay.textContent = user.uid;
            userEmailDisplay.textContent = user.email;
            let verifiedDisplay = document.getElementById("verifiedDisplay");
            if (!verifiedDisplay) {
                verifiedDisplay = document.createElement("div");
                verifiedDisplay.id = "verifiedDisplay";
                verifiedDisplay.style.marginTop = "5px";
                verifiedDisplay.style.fontWeight = "bold";
                userEmailDisplay.insertAdjacentElement("afterend", verifiedDisplay);
            }
            if (user.emailVerified) {
                userEmailDisplay.style.color = "limegreen";
                verifyEmailBtn.style.setProperty("display", "none", "important");
            } else {
                userEmailDisplay.style.color = "yellow";
                verifyEmailBtn.style.display = "inline";
                verifyEmailBtn.style.border = "1px solid white";
                verifyEmailBtn.style.borderRadius = "5px";
            }
            await loadSettings(user.uid);
            await loadDisplayName(user.uid);
            await loadUserBio(user.uid);
            await loadUserDis(user.uid);
            await loadUserProfilePic(user.uid);
            function applyProfile(profile) {
                if (!profile) return;
                loadExtensionCheckbox(profile);
                const badges = document.getElementById('badges');
                badges.innerHTML = "";
                adminBtn.style.display = 'none';
                function addBadge(name, color, icon, short) {
                    const badge = document.createElement("span");
                    const badgeContainer = document.getElementById('badgeContainer');
                    badgeContainer.style.display = 'flex';
                    badgeContainer.style.flexDirection = 'column';
                    badge.classList = "acctBadgeChip niceTitle";
                    const chipColor = color || "var(--acct-text)";
                    badge.style.color = chipColor;
                    badge.style.setProperty("--chip-color", chipColor);
                    badge.title = name;
                    badge.innerHTML = `
                        <i class="${icon}"></i><span>${short || name}</span>
                    `;
                    badges.appendChild(badge);
                }
                let hasAnyRole = false;
                if (profile.isSus) {
                    addBadge("This User Is Currently Under Investigation, Please Do Not Interact With This User", "red", "ic ic-shield-exclamation", "Flagged");
                    hasAnyRole = true;
                }
                if (profile.isOwner) {
                    addBadge("Owner", "lime", "ic ic-shield-plus");
                    adminBtn.style.display = 'flex';
                    hasAnyRole = true;
                }
                if (profile.isTester) {
                    addBadge("Tester", "DarkGoldenRod", "ic ic-cogs");
                    adminBtn.style.display = 'flex';
                    hasAnyRole = true;
                }
                if (profile.isBeta) {
                    addBadge("This User Is A Beta Tester", "#b388ff", "ic ic-bug", "Beta Tester");
                    hasAnyRole = true;
                }
                if (profile.isCoOwner) {
                    addBadge("Co-Owner", "lightblue", "ic ic-shield-fill");
                    adminBtn.style.display = 'flex';
                    hasAnyRole = true;
                }
                if (profile.isHAdmin) {
                    addBadge("Head Admin", "#00cc99", "ic ic-shield-halved");
                    adminBtn.style.display = 'flex';
                    hasAnyRole = true;
                }
                if (profile.isAdmin) {
                    addBadge("Admin", "dodgerblue", "ic ic-shield");
                    hasAnyRole = true;
                }
                if (profile.isPartner) {
                    addBadge("This User Is A Partner Of Infinite Campus", "cornflowerblue", "ic ic-handshake", "Partner");
                    hasAnyRole = true;
                }
                if (profile.isDev) {
                    addBadge("This User Is A Developer For Infinite Campus Games", "green", "ic ic-code-square", "Developer");
                    adminBtn.style.display = 'flex';
                    hasAnyRole = true;
                }
                if (profile.premium3) {
                    addBadge("This User Has Infinite Campus Premium T3", "red", "ic ic-hearts", "Premium T3");
                    hasAnyRole = true;
                }
                if (profile.premium2) {
                    addBadge("This User Has Infinite Campus Premium T2", "orange", "ic ic-heart-fill", "Premium T2");
                    hasAnyRole = true;
                }
                if (profile.premium1) {
                    addBadge("This User Has Infinite Campus Premium", "yellow", "ic ic-heart-half", "Premium");
                    hasAnyRole = true;
                }
                if (profile.isDonater) {
                    addBadge("This User Has Donated To Infinite Campus", "#00E5FF", "ic ic-balloon-heart", "Donator");
                    hasAnyRole = true;
                }
                if (profile.isUploader) {
                    addBadge("This User Has Uploaded A Movie To Infinite Campus", "grey", "ic ic-film", "Uploader");
                    hasAnyRole = true
                }
                if (profile.mileStone) {
                    addBadge("This User Is The 100th Signed Up User", "yellow", "ic ic-award", "100th User");
                    hasAnyRole = true;
                }
                if (profile.isGuesser) {
                    addBadge("This User Has A Lot Of Freetime", "#FF0000", "ic ic-stopwatch", "Guesser");
                    hasAnyRole = true;
                }
                if (profile.dUsername) {
                    const discordUser = profile.dUsername;
                    addBadge(`Known As @${discordUser} On Discord`, "#5865F2", "ic ic-discord", `@${discordUser}`);
                    hasAnyRole = true;
                }
                if (profile.isLink) {
                    addBadge("This User Has Shared A Lot Of Links In The Links Channel", "#4fa3ff", "ic ic-link", "Link Sharer");
                    hasAnyRole = true;
                }
                if (profile.secure) {
                    addBadge("This User Has Securely At School", "", "ib ic ic-securely", "Securely");
                    hasAnyRole = true;
                }
                if (profile.guardian) {
                     addBadge("This User Has GoGuardian At School", "", "ib ic ic-goguardian", "GoGuardian");
                    hasAnyRole = true;
                }
                if (profile.lanschool) {
                    addBadge("This User Has Lanschool At School", "", "ib ic ic-lanschool", "Lanschool");
                    hasAnyRole = true;
                }
                if (profile.linewize) {
                    addBadge("This User Has Linewize At School", "", "ib ic ic-linewize", "Linewize");
                    hasAnyRole = true;
                }
                if (profile.blocksi) {
                    addBadge("This User Has Blocksi At School", "", "ib ic ic-blocksi", "Blocksi");
                    hasAnyRole = true;
                }
                if (profile.fortiguard) {
                    addBadge("This User Has FortiGuard At School", "", "ib ic ic-fortiguard", "FortiGuard");
                    hasAnyRole = true;
                }
                if (profile.lightspeed) {
                    addBadge("This User Has LightSpeed At School", "", "ib ic ic-lightspeed", "LightSpeed");
                    hasAnyRole = true;
                }
                if (profile.cisco) {
                    addBadge("This User Has Cisco Umbrella At School", "", "ib ic ic-cisco", "Cisco Umbrella");
                    hasAnyRole = true;
                }
                if (profile.contentkeeper) {
                    addBadge("This User Has ContentKeeper At School", "", "ib ic ic-contentkeeper", "ContentKeeper");
                    hasAnyRole = true;
                }
                if (profile.deledao) {
                    addBadge("This User Has Deledao At School", "", "ib ic ic-deledao", "Deledao");
                    hasAnyRole = true;
                }
                if (profile.iboss) {
                    addBadge("This User Has IBoss At School", "", "ib ic ic-iboss", "IBoss");
                    hasAnyRole = true;
                }
                if (profile.barracuda) {
                    addBadge("This User Has Barracuda At School", "", "ib ic ic-barracuda", "Barracuda");
                    hasAnyRole = true;
                }
                if (profile.verified) {
                    addBadge("Verified User", "white", "ic ic-shield-check", "Verified");
                    hasAnyRole = true;
                }
                const noBadgesMsg = document.getElementById('noBadgesMsg');
                if (noBadgesMsg) noBadgesMsg.style.display = hasAnyRole ? 'none' : 'block';
            }
            dbGet(`users/${user.uid}/profile`).then(applyProfile).catch(() => {});
            setInterval(() => {
                dbGet(`users/${user.uid}/profile`).then(applyProfile).catch(() => {});
            }, 15000);
            statusEl.textContent = `Logged In As ${user.email}`;
            const userSettingsRef = `users/${user.uid}/settings`;
            const userSettingsSnap = await dbGet(userSettingsRef);
            let settings = userSettingsSnap || {};
            let storedEmail = settings.userEmail;
            if (!storedEmail) {
                await dbSet(`users/${user.uid}/settings/userEmail`, user.email);
            }
        } else {
            statusEl.textContent = "Not Logged In.";
            setTimeout(() => location.href = "InfiniteLogins.html", 1000);
        }
        if (user) {
            currentUser = user;
            await loadSettings(user.uid);
            await loadDisplayName(user.uid);
            await loadUserBio(user.uid);
            await loadUserDis(user.uid);
            await loadUserProfilePic(user.uid);
            await applyBanStatusToAccountPage();
            initBetaBanner();
            await initAccountStatusUI(user);
            window.__appResolve();
        }
    });
    setInterval(async () => {
        if (currentUser) {
            await currentUser.reload();
            const verifiedDisplay = document.getElementById("verifiedDisplay");
            if (currentUser.emailVerified) {
                verifyEmailBtn.style.display = "none";
                verifyEmailBtn.classList.remove('apbtn');
                if (verifiedDisplay) {
                    userEmailDisplay.style.color = "limegreen";
                    userEmailDisplay.classList.remove('text-info');
                }
            } else {
                verifyEmailBtn.style.display = "inline";
                verifyEmailBtn.style.border = "1px solid white";
                verifyEmailBtn.style.borderRadius = "5px";
                if (verifiedDisplay) {
                    verifiedDisplay.style.color = "white";
                }
            }
        }
    }, 10000);
    appReady.then(() => {
        panelPic.src = pic;
        panelPic.style.borderColor = nameColor;
        displayNameInput.style.color = nameColor;
        displayNameInput.style.fontSize = '2em';
    });
}