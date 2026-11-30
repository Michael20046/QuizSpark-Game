import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail, signOut, onAuthStateChanged, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { createConnectClient } from "./connect-client.mjs";

const firebaseConfig = {
  apiKey: "AIzaSyBrrmbHAlWHholQbaxzDfVMBP8c42tmnaw",
  authDomain: "quizspark-65dbd.firebaseapp.com",
  projectId: "quizspark-65dbd",
  storageBucket: "quizspark-65dbd.firebasestorage.app",
  messagingSenderId: "328231530287",
  appId: "1:328231530287:web:9a2f4bb9b92b5faa267bda"
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const connect = createConnectClient(app, auth);
const $ = id => document.getElementById(id);
let selectedFriendUid = null;
let selectedGroupId = null;
let busy = false;

function status(message, kind = "") {
  const node = $("status");
  node.textContent = message;
  node.className = "status" + (kind ? " " + kind : "");
}
function setBackendStatus(message, kind = "") {
  const node = $("backendStatus");
  if (!node) return;
  node.textContent = "Connect services: " + message;
  node.className = "muted" + (kind ? " " + kind : "");
}
function showError(error, context) {
  const code = String(error?.code || "");
  const missingBackend = code.includes("not-found") || code.includes("unavailable") || code.includes("internal");
  if (missingBackend) {
    setBackendStatus("not available yet. The Connect callable backend has not been deployed to Firebase, so social data cannot load yet.", "err");
  } else {
    setBackendStatus("the request failed. Your sign-in is valid, but Connect data is not available until the secure backend is deployed and verified.", "err");
  }
  const detail = missingBackend
    ? "Your account sign-in succeeded. The Connect backend is not deployed yet, so friends, groups and notifications cannot load. This does not mean your account is broken."
    : "Your account sign-in succeeded, but the Connect service could not complete its request. The backend is still awaiting deployment and verification.";
  status(context + ": " + detail, "err");
}
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function actionButton(label, callback) {
  const button = element("button", label);
  button.type = "button";
  button.addEventListener("click", callback);
  return button;
}
function showTab(name) {
  document.querySelectorAll("[data-tab]").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
  ["friends", "groups", "messagesTab", "alerts"].forEach(id => $(id).classList.toggle("hidden", id !== name));
}
document.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));

async function loadFriends() {
  const [friends, requests] = await Promise.all([connect.listFriends(), connect.listFriendRequests()]);
  $("friendList").replaceChildren();
  if (!friends.friends.length) $("friendList").append(element("p", "No accepted friends yet.", "muted"));
  for (const friend of friends.friends) {
    const row = element("div", friend.displayName + " · " + friend.uid, "item");
    row.append(actionButton("Message", () => {
      selectedFriendUid = friend.uid;
      $("chatUid").value = friend.uid;
      $("chatTitle").textContent = "Conversation with " + friend.displayName;
      showTab("messagesTab");
      loadDirectMessages().catch(e => showError(e, "Could not load messages"));
    }));
    $("friendList").append(row);
  }
  $("requestList").replaceChildren();
  if (!requests.incoming.length) $("requestList").append(element("p", "No incoming requests.", "muted"));
  for (const request of requests.incoming) {
    const row = element("div", request.displayName + " · " + request.uid, "item");
    row.append(actionButton("Accept", async () => {
      try {
        await connect.respondToFriendRequest({ fromUid: request.uid, decision: "accept" });
        await loadFriends();
        status("Friend request accepted.", "ok");
      } catch (e) { showError(e, "Could not accept request"); }
    }));
    row.append(actionButton("Decline", async () => {
      try {
        await connect.respondToFriendRequest({ fromUid: request.uid, decision: "decline" });
        await loadFriends();
        status("Friend request declined.", "ok");
      } catch (e) { showError(e, "Could not decline request"); }
    }));
    $("requestList").append(row);
  }
  $("outgoingRequestList").replaceChildren();
  if (!requests.outgoing.length) $("outgoingRequestList").append(element("p", "No sent requests waiting.", "muted"));
  for (const request of requests.outgoing) {
    $("outgoingRequestList").append(element("div", request.displayName + " · " + request.uid + " · Pending", "item"));
  }
}
async function loadGroups() {
  const result = await connect.listPublicGroups({ limit: 30 });
  $("groupList").replaceChildren();
  if (!result.groups.length) $("groupList").append(element("p", "No public groups are available yet.", "muted"));
  for (const group of result.groups) {
    const card = element("article", undefined, "item");
    card.append(element("strong", group.name));
    card.append(element("p", group.description || "No description"));
    card.append(element("small", group.memberCount + " members · ID " + group.groupId));
    card.append(actionButton(group.isMember ? "Open group chat" : "Join group", async () => {
      try {
        if (!group.isMember) await connect.joinGroup({ groupId: group.groupId });
        selectedGroupId = group.groupId;
        $("chatGroupId").value = group.groupId;
        showTab("messagesTab");
        await loadGroupMessages();
        status(group.isMember ? "Group chat opened." : "You joined the group.", "ok");
      } catch (e) { showError(e, "Could not open group"); }
    }));
    $("groupList").append(card);
  }
}
function renderMessages(target, messages, ownUid) {
  target.replaceChildren();
  if (!messages.length) target.append(element("p", "No messages yet.", "muted"));
  for (const message of messages) {
    const bubble = element("div", message.text || "", "bubble" + (message.senderUid === ownUid ? " mine" : ""));
    target.append(bubble);
  }
  target.scrollTop = target.scrollHeight;
}
async function loadDirectMessages() {
  const uid = $("chatUid").value.trim();
  if (!uid) throw new Error("Enter a friend's UID.");
  selectedFriendUid = uid;
  const result = await connect.listDirectMessages({ otherUid: uid });
  renderMessages($("messages"), result.messages, auth.currentUser.uid);
}
async function loadGroupMessages() {
  const id = $("chatGroupId").value.trim();
  if (!id) throw new Error("Enter a group ID.");
  selectedGroupId = id;
  const result = await connect.listGroupMessages({ groupId: id });
  renderMessages($("groupMessages"), result.messages, auth.currentUser.uid);
}
async function loadNotifications() {
  const result = await connect.listNotifications({ limit: 30 });
  $("notificationList").replaceChildren();
  const unreadCount = result.notifications.filter(notice => !notice.read).length;
  $("notificationUnreadCount").textContent = String(unreadCount);
  $("notificationUnreadCount").setAttribute("title", unreadCount + " unread notification" + (unreadCount === 1 ? "" : "s"));
  if (!result.notifications.length) $("notificationList").append(element("p", "You're all caught up.", "muted"));
  for (const notice of result.notifications) {
    const row = element("div", undefined, "item");
    row.append(element("strong", String(notice.title || notice.type || "QuizSpark notification")));
    row.append(element("p", String(notice.message || notice.body || "You have a new update.")));
    row.append(element("small", notice.read ? "Read" : "Unread"));
    if (!notice.read) row.append(actionButton("Mark read", async () => {
      try {
        await connect.markNotificationRead({ notificationId: notice.id });
        await loadNotifications();
      } catch (e) { showError(e, "Could not update notification"); }
    }));
    $("notificationList").append(row);
  }
}

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value);
    $("password").value = "";
  } catch (e) {
    status("Sign-in failed: " + (e.message || "Check your details."), "err");
  }
});
$("passwordReset").addEventListener("click", async () => {
  const email = $("email").value.trim();
  if (!email) {
    status("Enter your account email above, then choose Forgot password.", "err");
    $("email").focus();
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    status("If an account exists for that email, Firebase has sent a password-reset link.", "ok");
  } catch (e) {
    status("Could not send a reset email: " + (e.message || "Please try again."), "err");
  }
});
$("signOut").addEventListener("click", () => signOut(auth).catch(e => showError(e, "Sign out failed")));
$("googleSignIn").addEventListener("click", async () => {
  try { await signInWithPopup(auth, new GoogleAuthProvider()); }
  catch (e) {
    if (e?.code === "auth/unauthorized-domain") {
      status("Google sign-in is blocked because this website address is not authorized in Firebase. Add the exact website hostname under Firebase Console → Authentication → Settings → Authorized domains, then try again.", "err");
    } else {
      status("Google sign-in failed: " + (e.message || "Please try again."), "err");
    }
  }
});
$("friendForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await connect.sendFriendRequest({ toUid: $("friendUid").value.trim() });
    $("friendUid").value = "";
    await loadFriends();
    status("Friend request sent. It now appears under Sent requests.", "ok");
  } catch (e) { showError(e, "Could not send request"); }
});
$("groupForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    await connect.createGroup({ name: $("groupName").value.trim(), description: $("groupDescription").value.trim() });
    $("groupName").value = "";
    $("groupDescription").value = "";
    await loadGroups();
    status("Group created.", "ok");
  } catch (e) { showError(e, "Could not create group"); }
});
$("refreshFriends").addEventListener("click", () => loadFriends().catch(e => showError(e, "Could not refresh friends")));
$("refreshGroups").addEventListener("click", () => loadGroups().catch(e => showError(e, "Could not load groups")));
$("refreshMessages").addEventListener("click", () => loadDirectMessages().catch(e => showError(e, "Could not refresh messages")));
$("refreshGroupMessages").addEventListener("click", () => loadGroupMessages().catch(e => showError(e, "Could not refresh group messages")));
$("openChatForm").addEventListener("submit", async event => {
  event.preventDefault();
  try { await loadDirectMessages(); $("chatTitle").textContent = "Conversation · " + selectedFriendUid; }
  catch (e) { showError(e, "Could not open conversation"); }
});
$("messageForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    if (!selectedFriendUid) throw new Error("Open a friend's conversation first.");
    const text = $("messageText").value.trim();
    if (!text) return;
    await connect.sendDirectMessage({ toUid: selectedFriendUid, text });
    $("messageText").value = "";
    await loadDirectMessages();
  } catch (e) { showError(e, "Message not sent"); }
});
$("openGroupChatForm").addEventListener("submit", async event => {
  event.preventDefault();
  try { await loadGroupMessages(); } catch (e) { showError(e, "Could not open group chat"); }
});
$("groupMessageForm").addEventListener("submit", async event => {
  event.preventDefault();
  try {
    if (!selectedGroupId) throw new Error("Open a group chat first.");
    const text = $("groupMessageText").value.trim();
    if (!text) return;
    await connect.sendGroupMessage({ groupId: selectedGroupId, text });
    $("groupMessageText").value = "";
    await loadGroupMessages();
  } catch (e) { showError(e, "Group message not sent"); }
});
$("refreshAlerts").addEventListener("click", () => loadNotifications().catch(e => showError(e, "Could not load notifications")));

onAuthStateChanged(auth, async user => {
  $("workspace").classList.toggle("hidden", !user);
  $("signOut").classList.toggle("hidden", !user);
  $("accountState").textContent = user ? "Signed in as " + (user.email || user.uid) : "Not signed in";
  if (!user) {
    status("Sign in first. This preview uses your Firebase account; it does not create sample messages.", "");
    return;
  }
  setBackendStatus("checking availability…");
  status("Signed in. Checking whether Connect services are available…");
  const results = await Promise.allSettled([loadFriends(), loadGroups(), loadNotifications()]);
  const failed = results.filter(r => r.status === "rejected");
  if (failed.length) {
    const unavailable = "Connect backend is not deployed or is not responding yet.";
    if (results[0].status === "rejected") {
      $("friendList").textContent = unavailable;
      $("requestList").textContent = unavailable;
      $("outgoingRequestList").textContent = unavailable;
    }
    if (results[1].status === "rejected") $("groupList").textContent = unavailable;
    if (results[2].status === "rejected") $("notificationList").textContent = unavailable;
    const first = failed[0].reason;
    showError(first, "Your account is signed in, but Connect data could not load");
  } else {
    setBackendStatus("connected. Friends, groups and notifications loaded.", "ok");
    status("Connected. Your friends, groups and notifications are loaded.", "ok");
  }
});
