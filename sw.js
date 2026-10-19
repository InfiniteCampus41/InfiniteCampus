let messaging = null;
try {
	importScripts("https://www.gstatic.com/firebasejs/12.3.0/firebase-app-compat.js");
	importScripts("https://www.gstatic.com/firebasejs/12.3.0/firebase-messaging-compat.js");
	firebase.initializeApp({
	  	apiKey: "AIzaSyBvbTQcsL1DoipWlO0ckApzkwCZgxBYbzY",
	  	authDomain: "notes-27f22.firebaseapp.com",
	  	projectId: "notes-27f22",
	  	messagingSenderId: "424229778181",
	  	appId: "1:424229778181:web:fa531219ed165346fa7d6c"
	});
	messaging = firebase.messaging();
} catch (err) {
	console.error("[sw] firebase messaging unavailable, continuing without push:", err);
}
const VERIFY_ICON = "/icons/shield-check.svg";
if (messaging) messaging.onBackgroundMessage((payload) => {
  	const isVerify = payload.data?.type === "verifyUser";
  	const tag = payload.data?.tag || (payload.data?.uid ? `${payload.data.type || "notif"}-${payload.data.uid}` : undefined);
  	const options = {
  		body: payload.notification.body,
  		icon: isVerify ? VERIFY_ICON : "/res/192icon.png",
  		data: {
            url: payload.data?.url || "/"
        }
	};
  	if (tag) {
  		options.tag = tag;
  		options.renotify = true;
  	}
  	if (isVerify) {
  		options.actions = [
   	 		{
      			action: "verify",
      			title: "Verify User"
    		}
  		];
  	}
  	self.registration.showNotification(payload.notification.title, options);
});
self.addEventListener("push", function(event) {
  	if (!event.data) return;
  	const data = event.data.json();
  	const isVerify = data.type === "verifyUser" || data.data?.type === "verifyUser";
  	const tag = data.tag || data.data?.tag;
  	const options = {
		title: data.title,
    	body: data.body,
    	icon: isVerify ? VERIFY_ICON : data.icon,
		image: data.image,
    	data: {
      		url: data.data?.url || "/"
    	}
  	};
  	if (tag) {
  		options.tag = tag;
  		options.renotify = true;
  	}
  	event.waitUntil(
    	self.registration.showNotification(data.title, options)
  	);
});
self.addEventListener("notificationclick", function(event) {
    event.notification.close();
    const url = event.notification.data?.url || "/";
    event.waitUntil(
        clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
            for (const client of clientList) {
                if ("focus" in client) {
                    client.focus();
                    if ("navigate" in client) return client.navigate(url);
                    return;
                }
            }
            if (clients.openWindow) return clients.openWindow(url);
        })
    );
});
importScripts("/urls.js");
importScripts(`${y}`);
const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();
self.addEventListener("install", (event) => {
  	self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  	event.waitUntil(self.clients.claim());
});
const PROXY_PREFIX = "/scramjet/";
function isProxyRequest(request) {
  	try {
    	return new URL(request.url).pathname.startsWith(PROXY_PREFIX);
  	} catch {
    	return false;
  	}
}
async function ensureConfig() {
  	try {
    	await scramjet.loadConfig();
    	return true;
  	} catch (err) {
    	console.warn("[sw] loadConfig failed, retrying:", err);
  	}
  	try {
    	await new Promise((r) => setTimeout(r, 150));
    	await scramjet.loadConfig();
    	return true;
  	} catch (err) {
    	console.error("[sw] loadConfig failed again:", err);
    	return false;
  	}
}
function proxyUnavailable(detail) {
  	return new Response(
    	"<!doctype html><meta charset=utf-8><title>Proxy not ready</title>" +
    	"<body style=\"font-family:sans-serif;padding:2rem\"><h2>Proxy not ready</h2>" +
    	"<p>The proxy could not load its settings or reach its transport. Go back to the home page and try again; " +
    	"it will reset itself automatically.</p><pre>" + String(detail).replace(/</g, "&lt;") + "</pre>",
    	{ status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  	);
}
async function handleRequest(event) {
  	const configOk = await ensureConfig();
  	if (configOk) {
    	let routed = false;
    	try {
      		routed = scramjet.route(event);
    	} catch (err) {
      		console.error("[sw] scramjet.route threw:", err);
    	}
    	if (routed) {
      		try {
        		return await scramjet.fetch(event);
      		} catch (err) {
        		console.error("[sw] scramjet.fetch failed:", err);
        		return proxyUnavailable(err);
      		}
    	}
  	} else if (isProxyRequest(event.request)) {
    	return proxyUnavailable("config unavailable");
  	}
  	return fetch(event.request);
}
self.addEventListener("fetch", (event) => {
  	event.respondWith(handleRequest(event));
});