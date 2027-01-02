"use strict";
/* Zangora — application réelle.
   Données et comptes : Supabase (voir README.md et supabase/schema.sql).
   Aucune donnée inventée : sans restaurant inscrit, l'accueil le dit. */

const CFG = window.ZANGORA_CONFIG || {};
const CONFIGURED = Boolean(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
const sb = (CONFIGURED && window.supabase)
  ? window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY)
  : null;

const FREE_UNTIL = "31 mars 2027";
/* Décision d'Aziz : tous les restaurants reçoivent des commandes
   directement dans Zangora, y compris Essentiel gratuit. Les offres
   payantes ajoutent autre chose (plats illimités, offres flash, avis,
   statistiques, équipe, mise en avant), jamais le droit de commander. */
const PLANS = {
  essentiel: { name: "Essentiel", price: 2000, maxDishes: 20, orders: true },
  choice:    { name: "Choice",    price: 4000, maxDishes: Infinity, orders: true },
  premium:   { name: "Premium",   price: 7000, maxDishes: Infinity, orders: true }
};
const CATEGORIES = ["Tout", "Plats", "Grillades", "Fast-food", "Pizzas",
  "Boissons", "Desserts", "Petit-déjeuner", "Soupe", "Salades"];
const CATEGORY_ICONS = { "Tout": "🍽️", "Plats": "🍛", "Grillades": "🍗", "Fast-food": "🍔",
  "Pizzas": "🍕", "Boissons": "🥤", "Desserts": "🍰", "Petit-déjeuner": "☕",
  "Soupe": "🍲", "Salades": "🥗" };
/* Catégories de l'accueil : elles retrouvent aussi les anciennes catégories
   des plats déjà publiés, sans changer le formulaire restaurant. */
const HOME_CATEGORIES = [
  ["Tous", "🍽️", "#ffe7e0"], ["Grillades", "🍢", "#fff0e0"],
  ["Poulet", "🍗", "#fff7db"], ["Riz", "🍚", "#eef2ff"],
  ["Poisson", "🐟", "#e0f2fe"], ["Burgers", "🍔", "#ffe7e0"],
  ["Pizza", "🍕", "#fff0e0"], ["Pâtes", "🍝", "#fff7db"],
  ["Boissons", "🥤", "#e2f5ec"], ["Desserts", "🍰", "#fce7f3"],
  ["Salades", "🥗", "#e2f5ec"], ["Viandes", "🥩", "#ffe7e0"]
];
const HOME_CATEGORY_WORDS = {
  "Grillades": ["grillade", "grille", "braise", "brochette", "barbecue"],
  "Poulet": ["poulet", "chicken"],
  "Riz": ["riz", "rice", "tieb", "jollof"],
  "Poisson": ["poisson", "fish", "tilapia", "carpe", "thon"],
  "Burgers": ["burger", "fast-food", "fast food"],
  "Pizza": ["pizza", "pizzas"],
  "Pâtes": ["pate", "pates", "spaghetti", "macaroni", "nouille"],
  "Boissons": ["boisson", "jus", "bissap", "soda", "eau", "cafe", "the"],
  "Desserts": ["dessert", "gateau", "glace", "fruit"],
  "Salades": ["salade", "salades"],
  "Viandes": ["viande", "boeuf", "mouton", "agneau", "porc", "grillade"]
};
/* Quartiers fréquentés de Ouagadougou, dans l'ordre utile pour Zangora :
   Benogo d'abord (lancement d'Aziz), puis les quartiers les plus fréquentés.
   Liste nettoyée sans doublons ; Saaba, périphérie très fréquentée, est gardée. */
const OUAGA_QUARTIERS = [
  "Benogo", "Ouaga 2000", "Patte d'Oie", "Koulouba", "Zone du Bois", "Zogona", "Wemtenga", "Dagnoën", "Kalgondin", "1200 Logements", "Gounghin", "Hamdalaye", "Larlé", "Paspanga", "Dapoya", "Ouidi", "Kologh-Naba", "Sankariaré", "Samandin", "Kamsonghin", "Zangouettin", "Bilbalogo", "Saint-Léon", "Cissin", "Pissy", "Paglayiri", "Kouritenga", "Song-Naaba", "Nagrin", "Bonheur-Ville", "Belle-Ville", "Sandogo", "Zagtouli", "Tampouy", "Kilwin", "Rimkièta", "Nonsin", "Zongo", "Tanghin", "Somgandé", "Kossodo", "Bendogo", "Nioko 1", "Nioko 2", "Wayalghin", "Dassasgo", "Katr-Yaar", "Rayongo", "Yamtenga", "Karpala", "Sanyiri", "Balkuy", "Zone 1", "Taabtenga", "Djikof", "Quatorze-Yaar", "Goundrin", "Toudweogo", "Yagma", "Kamboincé", "Bissighin", "Bassinko", "Marcoussis", "Darsalam", "Boassa", "Saaba", "Zone industrielle Kossodo", "SIAO", "Silmissin", "Toeyibin", "Azimo", "Socogib"
];
const OUAGA_FREQUENT_COUNT = 40;
const COUNTRIES = [
  { name: "Burkina Faso", code: "+226", tz: "Africa/Ouagadougou" },
  { name: "Côte d'Ivoire", code: "+225", tz: "Africa/Abidjan" },
  { name: "Togo", code: "+228", tz: "Africa/Lome" }
];

const I18N = {
  fr: {
    slogan: "Tous les goûts, les meilleurs prix.", city: "Ville", pickup: "Retrait",
    delivery: "Livraison", heroTitle: "Trouve ton repas",
    heroSub: "Cherche quoi manger chez les restaurants près de toi, commande sans compte.",
    heroFree: "Restaurants : gratuit jusqu'au " + FREE_UNTIL,
    restaurants: "Restaurants", dishes: "Plats", refresh: "Actualiser",
    coupons: "Coupons et bonus", couponsSoon: "Les coupons arrivent bientôt sur Zangora.",
    soon: "Bientôt", terms: "Conditions d'utilisation", privacy: "Confidentialité",
    help: "Aide", back: "Retour", cart: "Panier", myOrders: "Mes commandes",
    scanTitle: "Scanner le QR code du restaurant",
    scanSub: "Petit raccourci : vise le QR code sur la table ou au comptoir, sa boutique s'ouvre. Sinon, cherche ton plat dans le magasin.",
    startCamera: "Ouvrir la caméra", stopCamera: "Arrêter",
    scanManual: "Ou cherche le restaurant par son nom", openShop: "Ouvrir la boutique",
    scanSearchPh: "Nom du restaurant, quartier, ville...",
    scanStarting: "Ouverture de la caméra…",
    scanAim: "Vise le QR code du restaurant",
    scanDenied: "Caméra refusée. Autorise-la dans ton navigateur, ou cherche le restaurant par son nom ci-dessous.",
    scanUnavailable: "Caméra indisponible sur cet appareil ou ce navigateur. Cherche le restaurant par son nom ci-dessous.",
    scanUnknown: "Ce QR code n'est pas un QR code de restaurant Zangora. Continue de viser le bon QR code.",
    scanRetry: "Réessayer la caméra",
    scanNoResults: "Aucun restaurant trouvé avec cette recherche.",
    scanClose: "Fermer", scanClear: "Effacer",
    home: "Accueil", boutique: "Boutique", scan: "Scanner", orders: "Commandes", account: "Compte",
    searchPh: "Chercher un plat, un restaurant…",
    configBanner: "Configuration en cours : les comptes et les commandes seront actifs dès que le patron de Zangora aura fini le branchement. L'accueil reste visible.",
    emptyRestaurants: "Les premiers restaurants arrivent bientôt.",
    emptyRestaurantsSub: "Tu as un restaurant ? Crée ton compte, c'est gratuit jusqu'au " + FREE_UNTIL + ".",
    emptyDishes: "Aucun plat pour le moment.",
    open: "Ouvert", closed: "Fermé", until: "jusqu'à", opensAt: "ouvre à",
    opensTomorrow: "ouvre demain à", add: "Ajouter", added: "Ajouté au panier",
    orderNow: "Commander", seeShop: "Voir la boutique", call: "Appeler",
    whatsapp: "WhatsApp", directions: "Itinéraire", reviews: "Avis",
    noReviews: "Pas encore d'avis.", writeReview: "Écrire un avis",
    yourName: "Ton nom", yourPhone: "Ton numéro WhatsApp", comment: "Ton avis",
    send: "Envoyer", thanks: "Merci !", emptyCart: "Ton panier est vide.",
    subtotal: "Sous-total", deliveryFee: "Livraison", total: "Total",
    payAtRestaurant: "Tu paies directement au restaurant.",
    checkout: "Valider la commande", address: "Adresse de livraison",
    note: "Note pour le restaurant (optionnel)",
    orderPlaced: "Commande envoyée ! Garde ton code :",
    trackHint: "Suis ta commande dans « Mes commandes » avec ton code et ton numéro.",
    findOrder: "Retrouver une commande", orderCode: "Code de commande",
    search: "Chercher", noOrderFound: "Aucune commande trouvée avec ce code et ce numéro.",
    status_nouvelle: "Commande reçue", status_acceptee: "Confirmée",
    status_en_preparation: "En préparation", status_prete: "Prête / En livraison",
    status_terminee: "Récupérée / Livrée", status_annulee: "Annulée",
    welcome: "Bienvenue", login: "Se connecter", signup: "S'inscrire",
    logout: "Se déconnecter", myRestaurant: "Mon restaurant",
    createRestaurant: "Je suis un restaurant", clientSpace: "Espace client",
    configSoon: "Configuration en cours. Reviens bientôt.",
    closedNoOrder: "Ce restaurant est fermé pour le moment, il ne peut pas recevoir de commande. Tu peux toujours voir son menu.",
    cameraError: "La caméra n'a pas pu s'ouvrir. Cherche le restaurant par son nom.",
    shopNotFound: "Restaurant introuvable. Vérifie le code.",
    error: "Quelque chose n'a pas marché. Réessaie.",
    free: "Gratuit", perMonth: "FCFA/mois",
    flash: "Offres flash", featured: "Restaurants à la une",
    restaurantCta: "Je suis un restaurant — S'inscrire gratuitement",
    restaurantCtaSub: "Ta boutique en ligne, tes plats et tes commandes directes, gratuit jusqu'au " + FREE_UNTIL + ".",
    sortDefault: "Pour toi", sortPriceAsc: "Prix croissant", sortPriceDesc: "Prix décroissant",
    sortRating: "Meilleures notes", onlyPromo: "Promos", onlyOpen: "Ouverts",
    endsIn: "Se termine dans", settings: "Paramètres", language: "Langue",
    myShop: "Voir ma boutique", statistics: "Statistiques", team: "Équipe",
    addToCart: "Ajouter au panier", noteDish: "Note pour le restaurant (ex. sans piment)",
    soldBy: "chez"
  },
  en: {
    slogan: "All tastes, the best prices.", city: "City", pickup: "Pickup",
    delivery: "Delivery", heroTitle: "Find your meal",
    heroSub: "Search what to eat at restaurants near you, order with no account.",
    heroFree: "Restaurants: free until March 31, 2027",
    restaurants: "Restaurants", dishes: "Dishes", refresh: "Refresh",
    coupons: "Coupons and bonuses", couponsSoon: "Coupons are coming soon on Zangora.",
    soon: "Soon", terms: "Terms of use", privacy: "Privacy",
    help: "Help", back: "Back", cart: "Cart", myOrders: "My orders",
    scanTitle: "Scan the restaurant QR code",
    scanSub: "Small shortcut: point at the QR code on the table or counter, its shop opens. Otherwise, search your dish in the shop.",
    startCamera: "Open camera", stopCamera: "Stop",
    scanManual: "Or search for the restaurant by name", openShop: "Open the shop",
    scanSearchPh: "Restaurant name, neighbourhood, city...",
    scanStarting: "Opening the camera…",
    scanAim: "Point at the restaurant QR code",
    scanDenied: "Camera permission denied. Allow it in your browser, or search for the restaurant by name below.",
    scanUnavailable: "Camera unavailable on this device or browser. Search for the restaurant by name below.",
    scanUnknown: "This is not a Zangora restaurant QR code. Keep pointing at the right QR code.",
    scanRetry: "Try the camera again",
    scanNoResults: "No restaurant found for this search.",
    scanClose: "Close", scanClear: "Clear",
    home: "Home", boutique: "Shop", scan: "Scan", orders: "Orders", account: "Account",
    searchPh: "Search a dish, a restaurant…",
    configBanner: "Setup in progress: accounts and orders will go live once the Zangora owner finishes connecting the service. The home page stays visible.",
    emptyRestaurants: "The first restaurants are coming soon.",
    emptyRestaurantsSub: "Do you run a restaurant? Create your account, it is free until March 31, 2027.",
    emptyDishes: "No dishes yet.",
    open: "Open", closed: "Closed", until: "until", opensAt: "opens at",
    opensTomorrow: "opens tomorrow at", add: "Add", added: "Added to cart",
    orderNow: "Order", seeShop: "See the shop", call: "Call",
    whatsapp: "WhatsApp", directions: "Directions", reviews: "Reviews",
    noReviews: "No reviews yet.", writeReview: "Write a review",
    yourName: "Your name", yourPhone: "Your WhatsApp number", comment: "Your review",
    send: "Send", thanks: "Thank you!", emptyCart: "Your cart is empty.",
    subtotal: "Subtotal", deliveryFee: "Delivery", total: "Total",
    payAtRestaurant: "You pay the restaurant directly.",
    checkout: "Place the order", address: "Delivery address",
    note: "Note for the restaurant (optional)",
    orderPlaced: "Order sent! Keep your code:",
    trackHint: "Track your order in “My orders” with your code and phone number.",
    findOrder: "Find an order", orderCode: "Order code",
    search: "Search", noOrderFound: "No order found with this code and number.",
    status_nouvelle: "Order received", status_acceptee: "Confirmed",
    status_en_preparation: "Being prepared", status_prete: "Ready / Out for delivery",
    status_terminee: "Picked up / Delivered", status_annulee: "Cancelled",
    welcome: "Welcome", login: "Log in", signup: "Sign up",
    logout: "Log out", myRestaurant: "My restaurant",
    createRestaurant: "I run a restaurant", clientSpace: "Customer space",
    configSoon: "Setup in progress. Please come back soon.",
    closedNoOrder: "This restaurant is closed right now and cannot take orders. You can still see its menu.",
    cameraError: "The camera could not open. Search for the restaurant by name.",
    shopNotFound: "Restaurant not found. Check the code.",
    error: "Something went wrong. Please try again.",
    free: "Free", perMonth: "FCFA/month",
    flash: "Flash deals", featured: "Featured restaurants",
    restaurantCta: "I run a restaurant — Sign up for free",
    restaurantCtaSub: "Your online shop, your dishes and direct orders, free until March 31, 2027.",
    sortDefault: "For you", sortPriceAsc: "Price: low to high", sortPriceDesc: "Price: high to low",
    sortRating: "Top rated", onlyPromo: "Deals", onlyOpen: "Open now",
    endsIn: "Ends in", settings: "Settings", language: "Language",
    myShop: "See my shop", statistics: "Statistics", team: "Team",
    addToCart: "Add to cart", noteDish: "Note for the restaurant (e.g. no chilli)",
    soldBy: "at"
  }
};

const state = {
  lang: localStorage.getItem("zangora_lang") || "fr",
  mode: "retrait",
  category: "Tous",
  sort: "default", onlyPromo: false, onlyOpen: false, onlyFreeDelivery: false,
  homeTab: "forYou", recommendTab: "forYou", boutiqueFilter: "all", boutiqueCategory: "Tous",
  currentShopId: null, shopCategory: "Tous",
  query: "",
  city: "", quartier: "",
  restaurants: [],
  dishes: [],
  reviews: [],
  user: null,
  myRestaurant: null,
  cart: JSON.parse(localStorage.getItem("zangora_cart") || "[]"),
  cartModes: (() => { try { return JSON.parse(localStorage.getItem("zangora_cart_modes") || "{}"); }
    catch (e) { return {}; } })(),
  lastRemovedCart: null,
  myOrders: JSON.parse(localStorage.getItem("zangora_my_orders") || "[]"),
  favorites: loadJSON("zangora_favorites", []),
  followedRestaurants: loadJSON("zangora_followed_restaurants", []),
  addresses: loadJSON("zangora_addresses", []),
  orderFilter: "all",
  orderStatuses: {},
  assistantMessages: [],
  seenOrderIds: new Set(JSON.parse(localStorage.getItem("zangora_seen_orders") || "[]")),
  newOrdersCount: 0,
  ordersToTreatCount: 0,
  latestNewOrder: null,
  highlightOrderId: null,
  focusRestaurantOrders: false,
  soundOn: localStorage.getItem("zangora_sound") !== "off",
  audioCtx: null,
  pollTimer: null,
  clientOrderTimer: null,
  alertTimer: null,
  scanStream: null,
  scanTimer: null,
  scanOpen: false,
  scanStarting: false,
  scanDetecting: false,
  scanHandled: false,
  scanQuery: "",
  scanLastUnknown: "",
  scanLastUnknownAt: 0
};
const t = (k) => (I18N[state.lang] && I18N[state.lang][k]) || I18N.fr[k] || k;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g,
  (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fcfa = (n) => Number(n || 0).toLocaleString("fr-FR").replace(/ /g, " ") + " FCFA";
const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* ---------- Vidéo courte des plats ----------
   Courte seulement (30 s, 8 Mo) pour protéger l'espace gratuit.
   Le fichier vit dans Supabase Storage (bucket « dish-videos »),
   jamais en data URL dans la base : seul le lien public est gardé
   dans dishes.video_url. Voir supabase/video.sql. */
const VIDEO_BUCKET = "dish-videos";
const VIDEO_MAX_SECONDS = 30;
const VIDEO_MAX_BYTES = 8 * 1024 * 1024;
const hasDishVideo = (d) => Boolean(d && d.video_url);
function videoBadgeHTML(d) {
  if (!hasDishVideo(d)) return "";
  const label = state.lang === "en" ? "Video" : "Vidéo";
  return `<span class="video-badge" aria-label="${label}">▶ ${label}</span>`;
}
function formatVideoBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + " Ko";
  return (n / (1024 * 1024)).toFixed(1).replace(".", ",") + " Mo";
}
function formatVideoDuration(seconds) {
  const n = Math.round(Number(seconds) || 0);
  return n + " s";
}
/* Chemin Storage depuis l'URL publique, pour supprimer l'ancien fichier. */
function dishVideoPathFromUrl(url) {
  const marker = "/storage/v1/object/public/" + VIDEO_BUCKET + "/";
  const i = String(url || "").indexOf(marker);
  if (i < 0) return "";
  try { return decodeURIComponent(String(url).slice(i + marker.length).split("?")[0]); }
  catch (e) { return String(url).slice(i + marker.length).split("?")[0]; }
}
async function deleteDishVideoFile(url) {
  const path = dishVideoPathFromUrl(url);
  if (!path || !sb) return;
  try { await sb.storage.from(VIDEO_BUCKET).remove([path]); } catch (e) { /* sans bloquer */ }
}
/* SQL vidéo pas encore exécuté par Aziz : colonne ou bucket absents. */
function isVideoSetupError(error) {
  const msg = norm(error && (error.message || error.error || error));
  return msg.includes("video_url") || msg.includes("dish-videos") ||
    msg.includes("bucket not found") || msg.includes("schema cache");
}
function readVideoDuration(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let done = false;
    const finish = (value, isError) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      if (isError) reject(value); else resolve(value);
    };
    const timer = setTimeout(() => finish(new Error("duration-timeout"), true), 15000);
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        clearTimeout(timer);
        finish(video.duration);
      } else {
        /* Certains webm annoncent une durée infinie : on avance loin
           pour forcer le navigateur à calculer la vraie durée. */
        video.ondurationchange = () => {
          if (Number.isFinite(video.duration) && video.duration > 0) {
            clearTimeout(timer);
            finish(video.duration);
          }
        };
        try { video.currentTime = Number.MAX_SAFE_INTEGER; } catch (e) { /* ignoré */ }
      }
    };
    video.onerror = () => { clearTimeout(timer); finish(new Error("video-unreadable"), true); };
    video.src = url;
  });
}
/* Refus doux et clair : format, poids, puis durée détectée. */
async function validateDishVideo(file, fr) {
  const type = String(file.type || "");
  const name = String(file.name || "").toLowerCase();
  const okType = type.startsWith("video/") ||
    /\.(mp4|webm|mov|m4v|3gp)$/.test(name);
  if (!okType) {
    return { ok: false, message: fr
      ? "Ce fichier n'est pas une vidéo. Choisis une vidéo de ton téléphone (mp4, webm ou mov)."
      : "This file is not a video. Pick a video from your phone (mp4, webm or mov)." };
  }
  if (file.size > VIDEO_MAX_BYTES) {
    return { ok: false, message: fr
      ? `Cette vidéo est trop lourde (${formatVideoBytes(file.size)}). Maximum 8 Mo, pour protéger l'espace. Filme plus court ou en qualité plus légère.`
      : `This video is too heavy (${formatVideoBytes(file.size)}). Maximum 8 MB, to protect storage. Film shorter or in lighter quality.` };
  }
  let duration;
  try { duration = await readVideoDuration(file); }
  catch (e) {
    return { ok: false, message: fr
      ? "Cette vidéo n'a pas pu être lue par le téléphone. Essaie une autre vidéo, en mp4 si possible."
      : "This video could not be read by the phone. Try another video, mp4 if possible." };
  }
  if (duration > VIDEO_MAX_SECONDS + 0.5) {
    return { ok: false, duration, message: fr
      ? `Cette vidéo dure ${formatVideoDuration(duration)}, c'est trop long. Maximum 30 secondes, sinon il n'y aura plus d'espace. Coupe-la ou filme un petit moment du plat.`
      : `This video is ${formatVideoDuration(duration)} long, that is too long. Maximum 30 seconds, otherwise storage will run out. Trim it or film a short moment of the dish.` };
  }
  return { ok: true, duration };
}
function dishVideoExtension(file) {
  const fromName = String(file.name || "").toLowerCase().match(/\.(mp4|webm|mov|m4v|3gp)$/);
  if (fromName) return fromName[1];
  const type = String(file.type || "");
  if (type.includes("webm")) return "webm";
  if (type.includes("quicktime")) return "mov";
  if (type.includes("3gpp")) return "3gp";
  return "mp4";
}
/* Envoi vers Storage avec progression (XHR), repli sur le client Supabase. */
async function uploadDishVideo(file, restaurantId, onProgress) {
  const path = restaurantId + "/" + Date.now().toString(36) + "-" +
    Math.random().toString(36).slice(2, 9) + "." + dishVideoExtension(file);
  const { data: sessionData } = sb ? await sb.auth.getSession() : { data: null };
  const token = sessionData && sessionData.session
    ? sessionData.session.access_token : CFG.SUPABASE_ANON_KEY;
  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", CFG.SUPABASE_URL.replace(/\/$/, "") +
      "/storage/v1/object/" + VIDEO_BUCKET + "/" +
      path.split("/").map(encodeURIComponent).join("/"));
    xhr.setRequestHeader("apikey", CFG.SUPABASE_ANON_KEY);
    xhr.setRequestHeader("Authorization", "Bearer " + token);
    xhr.setRequestHeader("x-upsert", "false");
    if (file.type) xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) { resolve(); return; }
      let message = "upload " + xhr.status;
      try {
        const body = JSON.parse(xhr.responseText || "{}");
        message = body.message || body.error || message;
      } catch (e) { /* réponse non JSON */ }
      reject(new Error(message));
    };
    xhr.onerror = () => reject(new Error("network"));
    xhr.send(file);
  });
  const { data } = sb.storage.from(VIDEO_BUCKET).getPublicUrl(path);
  return { path, url: data.publicUrl };
}


/* ---------- Quartiers : liste Ouagadougou + quartiers réels ---------- */
function isOuagaCity(city) { return norm(city) === "ouagadougou"; }
function realQuartiers(city) {
  const seen = new Map();
  (state.restaurants || []).forEach((r) => {
    const q = String(r.quartier || "").trim();
    if (!q) return;
    if (city && norm(r.city) !== norm(city)) return;
    if (!seen.has(norm(q))) seen.set(norm(q), q);
  });
  return [...seen.values()];
}
/* Options dans le bon ordre : fréquentés de Ouaga d'abord, puis le reste
   de la liste, puis les anciens quartiers déjà en base hors liste. */
function quartierOptions(city) {
  const real = realQuartiers(city);
  if (city && !isOuagaCity(city)) {
    return real.sort((a, b) => a.localeCompare(b, "fr"));
  }
  const known = new Set(OUAGA_QUARTIERS.map(norm));
  const extra = real.filter((q) => !known.has(norm(q)))
    .sort((a, b) => a.localeCompare(b, "fr"));
  return [...OUAGA_QUARTIERS, ...extra];
}
function quartierCount(q) {
  return (state.restaurants || []).filter((r) =>
    norm(r.quartier) === norm(q) && (!state.city || norm(r.city) === norm(state.city))).length;
}
function sameQuartier(a, b) { return norm(a) === norm(b); }

/* Feuille blanche défilante de choix de quartier, avec recherche
   insensible aux accents. Réutilisée par le filtre, l'inscription
   restaurant, le profil restaurant et les adresses client. */
let quartierPickerState = null;
function openQuartierPicker(opts) {
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  quartierPickerState = opts;
  const modal = $("#quartierModal");
  if (!modal) return;
  $("#quartierTitle").textContent = opts.title ||
    L("Choisir un quartier", "Choose a neighbourhood");
  const search = $("#quartierSearch");
  search.value = "";
  search.placeholder = L("Chercher un quartier…", "Search a neighbourhood…");
  const otherBox = $("#quartierOtherBox");
  otherBox.hidden = true;
  $("#quartierOtherInput").value = "";
  modal.hidden = false;
  document.body.classList.add("quartier-locked");
  renderQuartierList("");
  setTimeout(() => search.focus(), 200);
}
function closeQuartierPicker() {
  const modal = $("#quartierModal");
  if (modal) modal.hidden = true;
  document.body.classList.remove("quartier-locked");
  quartierPickerState = null;
}
function renderQuartierList(query) {
  const opts = quartierPickerState;
  if (!opts) return;
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  const q = norm(query).trim();
  const all = quartierOptions(opts.city || "");
  const matches = all.filter((name) => !q || norm(name).includes(q));
  const row = (value, label, sub) => {
    const selected = sameQuartier(opts.current || "", value) ||
      (!value && !opts.current);
    const count = value ? quartierCount(value) : 0;
    return `<button type="button" class="quartier-row ${selected ? "selected" : ""}"
      data-quartier-pick="${esc(value)}">
      <span class="quartier-row-main"><strong>${esc(label)}</strong>${sub ? `<small>${esc(sub)}</small>` : ""}</span>
      ${count ? `<span class="quartier-count">${count} ${count > 1 ? L("restaurants", "restaurants") : "restaurant"}</span>` : ""}
      <span class="quartier-check" aria-hidden="true">${selected ? "✓" : ""}</span>
    </button>`;
  };
  let html = "";
  if (opts.allowAll && !q) {
    html += row("", L("Tous les quartiers", "All neighbourhoods"),
      opts.city ? opts.city : L("Toutes les villes", "All cities"));
  }
  if (!opts.city || isOuagaCity(opts.city)) {
    const frequent = matches.filter((name) =>
      OUAGA_QUARTIERS.slice(0, OUAGA_FREQUENT_COUNT).some((x) => sameQuartier(x, name)));
    const rest = matches.filter((name) => !frequent.some((x) => sameQuartier(x, name)));
    if (frequent.length) {
      html += `<div class="quartier-section">${L("Quartiers les plus fréquentés à Ouagadougou", "Busiest neighbourhoods in Ouagadougou")}</div>`;
      html += frequent.map((name) => row(name, name)).join("");
    }
    if (rest.length) {
      html += `<div class="quartier-section">${L("Autres quartiers de Ouagadougou", "More Ouagadougou neighbourhoods")}</div>`;
      html += rest.map((name) => row(name, name)).join("");
    }
  } else {
    html += matches.map((name) => row(name, name)).join("");
  }
  if (!matches.length) {
    html += `<p class="quartier-empty">${L("Aucun quartier trouvé avec cette recherche.", "No neighbourhood found for this search.")}</p>`;
  }
  if (opts.allowOther) {
    const typed = String(query || "").trim();
    if (typed && !all.some((name) => sameQuartier(name, typed))) {
      html += row(typed, L("Autre quartier : ", "Other neighbourhood: ") + typed,
        L("Utiliser ce nom", "Use this name"));
    }
    html += `<button type="button" class="quartier-row quartier-other-row" id="quartierOtherBtn">
      <span class="quartier-row-main"><strong>${L("Autre quartier", "Other neighbourhood")}</strong>
      <small>${L("Écrire le nom à la main", "Type the name yourself")}</small></span>
      <span class="quartier-check" aria-hidden="true">›</span></button>`;
  }
  $("#quartierList").innerHTML = html;
  $$("#quartierList [data-quartier-pick]").forEach((b) => {
    b.onclick = () => {
      const value = b.dataset.quartierPick;
      const done = opts.onPick;
      closeQuartierPicker();
      if (done) done(value);
    };
  });
  const otherBtn = $("#quartierOtherBtn");
  if (otherBtn) otherBtn.onclick = () => {
    $("#quartierOtherBox").hidden = false;
    $("#quartierOtherInput").focus();
  };
}
function initQuartierPicker() {
  const modal = $("#quartierModal");
  if (!modal) return;
  $("#quartierClose").onclick = closeQuartierPicker;
  modal.addEventListener("click", (e) => { if (e.target === modal) closeQuartierPicker(); });
  $("#quartierSearch").addEventListener("input", (e) => renderQuartierList(e.target.value));
  $("#quartierOtherOk").onclick = () => {
    const value = $("#quartierOtherInput").value.trim();
    if (!value || !quartierPickerState) return;
    const done = quartierPickerState.onPick;
    closeQuartierPicker();
    if (done) done(value);
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) closeQuartierPicker();
  });
}
/* Champ quartier de formulaire : bouton qui ouvre la liste + valeur cachée. */
function quartierFieldHTML(current, fr) {
  return `<label>${fr ? "Quartier" : "Neighbourhood"}
    <button type="button" class="quartier-field-btn" data-quartier-field>
      <span data-quartier-field-label>${esc(current || (fr ? "Choisir un quartier" : "Choose a neighbourhood"))}</span>
      <span aria-hidden="true">⌄</span></button>
    <input type="hidden" name="quartier" value="${esc(current || "")}"></label>`;
}
function bindQuartierField(root, getCity) {
  const btn = root && root.querySelector("[data-quartier-field]");
  if (!btn) return;
  btn.onclick = () => {
    const hidden = root.querySelector('input[name="quartier"]');
    const label = root.querySelector("[data-quartier-field-label]");
    openQuartierPicker({
      city: getCity ? getCity() : "",
      current: hidden ? hidden.value : "",
      allowOther: true,
      onPick: (value) => {
        if (hidden) hidden.value = value;
        if (label) label.textContent = value ||
          (state.lang === "en" ? "Choose a neighbourhood" : "Choisir un quartier");
      }
    });
  };
}

function logoSVG(size) {
  return `<svg width="${size || 40}" height="${size || 40}" viewBox="0 0 100 100" aria-label="Zangora">
    <defs><linearGradient id="zg${size || 40}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#E62E04"/><stop offset="1" stop-color="#FF7A00"/>
    </linearGradient></defs>
    <path fill="url(#zg${size || 40})" d="M50 10a9 9 0 0 1 9 9c15 4 25 17 25 36v13l9 13H7l9-13V55c0-19 10-32 25-36a9 9 0 0 1 9-9z"/>
    <text x="50" y="67" font-size="40" font-family="Arial" font-weight="bold" fill="#fff" text-anchor="middle">Z</text>
    <circle cx="84" cy="18" r="8" fill="#0E9F6E"/></svg>`;
}
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.hidden = false;
  requestAnimationFrame(() => el.classList.add("show"));
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.hidden = true, 300); }, 2600);
}
function avatarHTML(r, plus) {
  const inner = r && r.photo_url
    ? `${esc((r.name || "Z").trim()[0].toUpperCase())}<img src="${esc(r.photo_url)}" alt="" onerror="this.remove()">`
    : esc((r && r.name ? r.name.trim()[0] : "Z").toUpperCase());
  return `<span class="avatar-wrap"><span class="avatar">${inner}</span>${
    plus ? `<button class="avatar-plus" data-action="profile-photo" aria-label="Photo">+</button>` : ""}</span>`;
}

/* Photo avec repli visible : si la photo est absente, lente ou cassée,
   le dégradé + icône/initiale derrière reste visible, jamais un trou blanc. */
function photoWithFallbackHTML(src, alt, cls, fallback) {
  const fb = `<span class="${cls} photo-fallback" aria-hidden="true">${fallback}</span>`;
  if (!src) return fb;
  return `<span class="photo-fallback-wrap">${fb}<img class="${cls} photo-over-fallback" src="${esc(src)}" alt="${esc(alt || "")}" loading="lazy" onerror="this.remove()"></span>`;
}
function dishPhotoHTML(d, cls) {
  const initial = esc(((d && d.name) || "Z").trim()[0].toUpperCase());
  return photoWithFallbackHTML(d && d.photo_url, d && d.name, cls || "dish-photo",
    `<span class="photo-fallback-icon">${CATEGORY_ICONS[d && d.category] || "🍛"}</span><span class="photo-fallback-initial">${initial}</span>`);
}

/* ---------- Horaires ---------- */
function tzFor(country) {
  const c = COUNTRIES.find((x) => x.name === country);
  return c ? c.tz : "Africa/Ouagadougou";
}
function nowIn(tz) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit",
    hour12: false, year: "numeric", month: "2-digit", day: "2-digit"
  }).formatToParts(new Date());
  const get = (k) => parts.find((p) => p.type === k).value;
  const days = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return {
    day: days[get("weekday")],
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
    date: `${get("year")}-${get("month")}-${get("day")}`
  };
}
function openStatus(r) {
  const now = nowIn(tzFor(r.country));
  if (r.force_open !== null && r.force_open !== undefined && r.force_date === now.date) {
    return { open: Boolean(r.force_open), label: r.force_open ? t("open") : t("closed") };
  }
  const hours = r.hours || {};
  const toMin = (s) => { const [h, m] = String(s || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
  const today = hours[String(now.day)];
  if (today && !today.closed) {
    const o = toMin(today.open), c = toMin(today.close);
    const overnight = c <= o;
    const isOpen = overnight ? (now.minutes >= o || now.minutes < c)
                             : (now.minutes >= o && now.minutes < c);
    if (isOpen) return { open: true, label: `${t("open")} · ${t("until")} ${today.close}` };
    if (now.minutes < o) return { open: false, label: `${t("closed")} · ${t("opensAt")} ${today.open}` };
  }
  for (let i = 1; i <= 7; i++) {
    const d = ((now.day - 1 + i) % 7) + 1;
    const h = hours[String(d)];
    if (h && !h.closed) {
      return { open: false, label: `${t("closed")} · ${i === 1 ? t("opensTomorrow") : t("opensAt")} ${h.open}` };
    }
  }
  return { open: true, label: t("open") }; // horaires non réglés : on ne bloque pas
}
function openBadge(r) {
  const s = openStatus(r);
  return `<span class="open-badge ${s.open ? "open" : "closed"}">● ${esc(s.label)}</span>`;
}

/* ---------- Données ---------- */
async function loadData() {
  if (!sb) { state.restaurants = []; state.dishes = []; renderHome(); return; }
  const [rRes, dRes, revRes] = await Promise.all([
    sb.from("restaurants").select("*").eq("is_active", true).order("created_at"),
    sb.from("dishes").select("*").eq("is_published", true).order("created_at", { ascending: false }),
    sb.from("reviews").select("*").order("created_at", { ascending: false }).limit(300)
  ]);
  if (!rRes.error) state.restaurants = rRes.data || [];
  if (!dRes.error) state.dishes = dRes.data || [];
  if (!revRes.error) state.reviews = revRes.data || [];
  renderHome();
  if (!$("#view-boutique").hidden) renderBoutique();
  if (!$("#view-shop").hidden && state.currentShopId) openShop(state.currentShopId, { keepScroll: true });
  if (!$("#view-cart").hidden) renderCart();
  if (state.scanOpen) renderScannerList();
}
const restaurantById = (id) => state.restaurants.find((r) => r.id === id);
const dishById = (id) => state.dishes.find((d) => d.id === id);
function ratingOf(restaurantId) {
  const list = state.reviews.filter((x) => x.restaurant_id === restaurantId);
  if (!list.length) return null;
  return { avg: (list.reduce((a, x) => a + x.rating, 0) / list.length).toFixed(1), count: list.length };
}
function promoPct(d) {
  return d.old_price && d.old_price > d.price
    ? Math.round((1 - d.price / d.old_price) * 100) : 0;
}
function dishRating(d) {
  const list = state.reviews.filter((x) => x.dish_id === d.id);
  if (list.length) return { avg: (list.reduce((a, x) => a + x.rating, 0) / list.length).toFixed(1), count: list.length };
  return ratingOf(d.restaurant_id);
}
function matchesQuery(text) {
  if (!state.query) return true;
  return norm(text).includes(norm(state.query));
}

/* ---------- Accueil ---------- */
function homeText(frText, enText) { return state.lang === "en" ? enText : frText; }
function dishMatchesHomeCategory(d, category) {
  const cat = category || state.category;
  if (cat === "Tous" || cat === "Tout") return true;
  const words = HOME_CATEGORY_WORDS[cat] || [norm(cat)];
  const haystack = norm(`${d.category || ""} ${d.name || ""} ${d.description || ""}`);
  return words.some((w) => haystack.includes(norm(w)));
}
function deliveryFeeOf(r) {
  return Math.max(0, Number(r && r.delivery_fee) || 0);
}
function deliveryLabel(r) {
  if (!r || !r.delivery_enabled) return "";
  return deliveryFeeOf(r) > 0
    ? `🛵 ${t("delivery")} +${fcfa(deliveryFeeOf(r))}`
    : `🛵 ${homeText("Livraison gratuite", "Free delivery")}`;
}
/* Quartiers desservis : texte libre du restaurant, rangé dans la
   description existante avec un marqueur, sans nouvelle colonne ni SQL.
   On le retire de la description affichée et on le montre dans la
   carte Livraison de la boutique. */
const DELIVERY_ZONES_MARKER = "🛵 Quartiers livrés :";
/* Paiement Mobile Money : les numéros de réception du restaurant sont
   rangés dans la description existante avec un marqueur, comme les
   quartiers livrés. Aucune colonne nouvelle, aucun SQL à exécuter.
   L'argent va directement du client au restaurant : Zangora ne garde
   jamais l'argent et ne demande jamais de code secret. */
const PAYMENT_MARKER = "📱 Paiement Mobile Money :";
const PAYMENT_OPERATORS = [
  { key: "orange", label: "Orange Money" },
  { key: "moov", label: "Moov Money" },
  { key: "wave", label: "Wave" }
];
function descriptionLine(desc, marker) {
  const line = String(desc || "").split("\n")
    .find((x) => x.trim().startsWith(marker));
  return line ? line.trim().slice(marker.length).trim() : "";
}
function deliveryZonesOf(r) {
  return descriptionLine(r && r.description, DELIVERY_ZONES_MARKER);
}
function cleanPaymentNumber(raw) {
  const text = String(raw || "").trim().replace(/[^+\d]/g, "");
  const digits = text.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return "";
  return (text.startsWith("+") ? "+" : "") + digits;
}
function paymentInfoOf(r) {
  const raw = descriptionLine(r && r.description, PAYMENT_MARKER);
  const info = { orange: "", moov: "", wave: "", holder: "" };
  raw.split("|").map((x) => x.trim()).filter(Boolean).forEach((part) => {
    const op = PAYMENT_OPERATORS.find((o) =>
      part.toLowerCase().startsWith(o.label.toLowerCase()));
    if (op) info[op.key] = cleanPaymentNumber(part.slice(op.label.length));
    else if (/^titulaire\s*:/i.test(part))
      info.holder = part.replace(/^titulaire\s*:\s*/i, "").trim().slice(0, 80);
  });
  info.methods = PAYMENT_OPERATORS
    .map((o) => ({ ...o, number: info[o.key] }))
    .filter((o) => o.number);
  info.has = info.methods.length > 0;
  return info;
}
function paymentLine(info) {
  if (!info) return "";
  const parts = PAYMENT_OPERATORS
    .map((o) => ({ ...o, number: cleanPaymentNumber(info[o.key]) }))
    .filter((o) => o.number)
    .map((o) => o.label + " " + o.number);
  const holder = String(info.holder || "").trim().replace(/[|\n]/g, " ").slice(0, 80);
  if (parts.length && holder) parts.push("Titulaire : " + holder);
  return parts.length ? PAYMENT_MARKER + " " + parts.join(" | ") : "";
}
function cleanRestaurantDescription(desc) {
  return String(desc || "").split("\n")
    .filter((x) => !x.trim().startsWith(DELIVERY_ZONES_MARKER) &&
                   !x.trim().startsWith(PAYMENT_MARKER))
    .join("\n").trim();
}
function buildRestaurantDescription(desc, zones, payment) {
  const clean = cleanRestaurantDescription(desc);
  const z = String(zones || "").trim().replace(/\s*\n\s*/g, ", ").slice(0, 300);
  return [clean,
    z ? DELIVERY_ZONES_MARKER + " " + z : "",
    paymentLine(payment)].filter(Boolean).join("\n") || null;
}
function withDeliveryZones(desc, zones) {
  return buildRestaurantDescription(desc, zones,
    paymentInfoOf({ description: desc }));
}
function withPaymentInfo(desc, payment) {
  return buildRestaurantDescription(desc,
    deliveryZonesOf({ description: desc }), payment);
}
function paymentInfoHTML(r, fr) {
  const info = paymentInfoOf(r);
  if (!info.has) return `<div class="delivery-info is-pickup-only">
    <strong>💵 ${fr ? "Payer à la réception" : "Pay on receipt"}</strong>
    <span>${fr
      ? "Tu paies en espèces au comptoir en retrait, ou au livreur quand il arrive. Le livreur remet l'argent au restaurant."
      : "You pay in cash at the counter on pickup, or to the rider when they arrive. The rider gives the money to the restaurant."}</span></div>`;
  return `<div class="delivery-info payment-info">
    <strong>💵 ${fr ? "Payer à la réception" : "Pay on receipt"} · 📱 Mobile Money</strong>
    <span>${fr
      ? "Deux façons de payer : en espèces à la réception, ou maintenant par " +
        info.methods.map((m) => m.label).join(", ") +
        ", directement au restaurant. Zangora ne garde jamais l'argent."
      : "Two ways to pay: in cash on receipt, or now by " +
        info.methods.map((m) => m.label).join(", ") +
        ", directly to the restaurant. Zangora never holds the money."}</span>
  </div>`;
}
/* Mode de paiement d'une commande : rangé dans la note existante avec
   un marqueur, sans colonne nouvelle ni SQL. Anciennes commandes sans
   marqueur = payer à la réception, comme avant. */
const ORDER_PAYMENT_PREFIX = "💳 Paiement :";
const ORDER_PAYMENT_CONFIRMED = "✓ Paiement reçu confirmé";
function orderPaymentOf(o) {
  const note = String((o && o.note) || "");
  const segment = note.split("|").map((x) => x.trim())
    .find((x) => x.startsWith(ORDER_PAYMENT_PREFIX)) || "";
  const confirmed = note.includes(ORDER_PAYMENT_CONFIRMED);
  if (!/mobile money/i.test(segment))
    return { method: "reception", operator: "", number: "",
             reference: "", confirmed: true };
  const op = PAYMENT_OPERATORS.find((x) =>
    segment.toLowerCase().includes(x.label.toLowerCase()));
  const numberMatch = segment.match(/\+?\d[\d ]{7,}\d/);
  const refMatch = segment.match(/Réf\/expéditeur\s*:\s*([^·|]+)/i);
  return { method: "mobile",
    operator: op ? op.label : "Mobile Money",
    number: numberMatch ? numberMatch[0].trim() : "",
    reference: refMatch ? refMatch[1].trim() : "",
    confirmed };
}
function cleanOrderNote(note) {
  return String(note || "").split("|").map((x) => x.trim())
    .filter((x) => x && !x.startsWith(ORDER_PAYMENT_PREFIX) &&
                   x !== ORDER_PAYMENT_CONFIRMED)
    .join(" | ");
}
function orderPaymentNoteSegment(payment, operator, reference) {
  if (payment !== "mobile" || !operator)
    return ORDER_PAYMENT_PREFIX + " à la réception";
  return ORDER_PAYMENT_PREFIX + " Mobile Money " + operator.label + " " +
    operator.number + " · Réf/expéditeur : " +
    String(reference || "").trim().replace(/[|·\n]/g, " ").slice(0, 60) +
    " · à vérifier";
}
function deliveryInfoHTML(r, fr) {
  if (!r) return "";
  if (!r.delivery_enabled) return `<div class="delivery-info is-pickup-only">
    <strong>🏃 ${fr ? "Retrait seulement" : "Pickup only"}</strong>
    <span>${fr ? "Ce restaurant ne propose pas la livraison : tu viens récupérer ta commande, sans frais."
               : "This restaurant does not offer delivery: you pick up your order, with no fee."}</span></div>`;
  const fee = deliveryFeeOf(r);
  const zones = deliveryZonesOf(r);
  return `<div class="delivery-info">
    <strong>🛵 ${fr ? "Livraison" : "Delivery"} ${fee > 0 ? "+" + fcfa(fee) : (fr ? "gratuite" : "free")}</strong>
    <span>${fr
      ? "Prix fixé par le restaurant, ajouté au total seulement si tu choisis Livraison. Retrait : 0 FCFA."
      : "Price set by the restaurant, added to the total only if you choose Delivery. Pickup: 0 FCFA."}</span>
    ${zones ? `<span>📍 ${fr ? "Quartiers livrés" : "Areas delivered"} : ${esc(zones)}</span>` : ""}
  </div>`;
}
/* Position partagée par le client : lien Google Maps rangé dans
   l'adresse de la commande, sans nouvelle colonne. */
function mapsUrlFromText(text) {
  const m = String(text || "").match(/https:\/\/(?:www\.)?google\.com\/maps\?q=[^\s|]+/);
  return m ? m[0] : "";
}
function addressWithoutMapsUrl(text) {
  return String(text || "")
    .replace(/\|?\s*📍\s*Position\s*:\s*https:\/\/(?:www\.)?google\.com\/maps\?q=[^\s|]+/g, "")
    .replace(/https:\/\/(?:www\.)?google\.com\/maps\?q=[^\s|]+/g, "")
    .replace(/\s*\|\s*$/g, "").trim();
}
function itineraryUrlForOrder(o, r) {
  const shared = mapsUrlFromText((o && o.address) + " " + (o && o.note));
  if (shared) return shared.replace("google.com/maps?q=", "google.com/maps/dir/?api=1&destination=");
  const dest = [addressWithoutMapsUrl(o && o.address), r && r.city, r && r.country]
    .filter(Boolean).join(", ");
  return "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(dest);
}
function restaurantCardHTML(r, featured) {
  const rating = ratingOf(r.id);
  const photo = photoWithFallbackHTML(r.photo_url, r.name, "restaurant-cover",
    `<span class="photo-fallback-icon">🍽️</span><span class="photo-fallback-initial">${esc((r.name || "Z").trim()[0].toUpperCase())}</span>`);
  if (featured) {
    return `<button class="featured-card reveal-card" data-shop="${r.id}">
      <span class="featured-photo-wrap">${photo}<span class="featured-badge">⭐ ${t("featured")}</span></span>
      <span class="featured-body">
        <span class="r-name">${esc(r.name)}</span>
        <span class="muted small">📍 ${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)}</span>
        <span>${openBadge(r)}</span>
        ${rating ? `<span class="small"><span class="star">★ ${rating.avg}</span> (${rating.count} ${homeText("avis", "reviews")})</span>` : ""}
        ${r.delivery_enabled ? `<span class="muted small">${deliveryLabel(r)}</span>` : ""}
      </span></button>`;
  }
  return `<button class="restaurant-card reveal-card" data-shop="${r.id}">
    ${avatarHTML(r)}
    <span>
      <span class="r-name">${esc(r.name)}${r.plan === "premium" ? `<span class="featured-badge">⭐ ${t("featured")}</span>` : ""}</span><br>
      <span class="muted small">📍 ${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)}</span><br>
      ${openBadge(r)}
      ${rating ? `<br><span class="small"><span class="star">★ ${rating.avg}</span> (${rating.count})</span>` : ""}
      ${r.delivery_enabled ? `<br><span class="muted small">${deliveryLabel(r)}</span>` : ""}
    </span></button>`;
}
function dishCardHTML(d, compact) {
  const r = restaurantById(d.restaurant_id);
  const pct = promoPct(d);
  const rating = dishRating(d);
  const popular = Boolean(rating && rating.count >= 3 && Number(rating.avg) >= 4.5);
  const photo = dishPhotoHTML(d);
  const stock = Number(d.stock ?? d.stock_quantity ?? d.quantity_available);
  const sold = Number(d.sold_count ?? d.quantity_sold);
  const progress = Number.isFinite(stock) && stock > 0 && Number.isFinite(sold) && sold >= 0
    ? Math.min(100, Math.round((sold / stock) * 100)) : null;
  return `<div class="dish-card reveal-card${compact ? " dish-card-compact" : ""}" data-dish="${d.id}" role="button" tabindex="0">
    ${pct ? `<span class="promo-badge">-${pct}%</span>` : ""}
    <button class="fav-btn ${isFavDish(d.id) ? "is-fav" : ""}" data-fav-dish="${d.id}"
      aria-pressed="${isFavDish(d.id)}" aria-label="${homeText("Favori", "Favourite")}">${isFavDish(d.id) ? "♥" : "♡"}</button>
    <span class="dish-photo-wrap">${photo}${videoBadgeHTML(d)}</span>
    <div class="dish-body">
      ${pct ? `<span class="dish-flag flash-flag">⚡ ${t("flash")}</span>` : popular ? `<span class="dish-flag popular-flag">★ ${homeText("Populaire", "Popular")}</span>` : ""}
      <div class="dish-name">${esc(d.name)}</div>
      <div class="dish-rest">${esc(r ? r.name : "")}</div>
      ${rating ? `<div class="dish-meta"><span class="star">★ ${rating.avg}</span> (${rating.count})</div>` : ""}
      ${r ? `<div class="dish-meta">${openBadge(r)}</div>` : ""}
      ${r && r.delivery_enabled ? `<div class="dish-meta delivery-meta">${deliveryLabel(r)}</div>` : ""}
      ${progress !== null ? `<div class="stock-progress" aria-hidden="true"><i style="width:${progress}%"></i></div>` : ""}
      <div class="dish-foot">
        <span class="dish-price-wrap"><span class="price">${fcfa(d.price)}</span>${
          pct ? `<span class="old-price">${fcfa(d.old_price)}</span>` : ""}</span>
        <button class="plus-btn" data-add="${d.id}" aria-label="${t("add")} ${esc(d.name)}">+</button>
      </div>
    </div></div>`;
}
function homeEmptyHTML(icon, title, sub, button) {
  return `<div class="home-empty-card">
    <span class="home-empty-art" aria-hidden="true">${icon}</span>
    <span class="home-empty-copy"><strong>${title}</strong><small>${sub}</small></span>
    ${button || ""}</div>`;
}
function restaurantCtaButton(label) {
  if (state.myRestaurant) return "";
  return `<button class="btn primary small-btn" data-action="restaurant-cta">${label || t("restaurantCta")}</button>`;
}
let homeStaticSignature = "";
function renderHomeStatic() {
  const signature = `${state.lang}|${state.myRestaurant ? state.myRestaurant.id : ""}`;
  if (signature === homeStaticSignature && $("#bannerTrack").children.length) return;
  homeStaticSignature = signature;
  const fr = state.lang !== "en";
  const trustTitle = $("#trustTitle"), trustSub = $("#trustSub");
  if (trustTitle) trustTitle.textContent = homeText("Le magasin de repas près de chez toi", "The meal shop near you");
  if (trustSub) trustSub.textContent = homeText(
    "Cherche un plat, commande sans compte, paie au restaurant", "Search a dish, order with no account, pay the restaurant");
  const groupedTitle = $("#groupedTitle");
  if (groupedTitle) groupedTitle.textContent = homeText("Offres groupées", "Bundle offers");
  const categoriesTitle = $("#categoriesTitle");
  if (categoriesTitle) categoriesTitle.textContent = homeText("Chercher par envie", "Search by craving");
  const flashTitle = $("#flashTitle"), flashEnd = $("#flashEnd");
  if (flashTitle) flashTitle.textContent = t("flash");
  if (flashEnd) flashEnd.textContent = homeText("— Fin du service", "— End of service");
  const recommendationsTitle = $("#recommendationsTitle");
  if (recommendationsTitle) recommendationsTitle.textContent = homeText("Plats à commander", "Dishes to order");
  const filterToggle = $("#filterToggle");
  if (filterToggle) filterToggle.textContent = `⚙ ${homeText("Filtres", "Filters")}`;
  const sortLabel = $("#sortLabel");
  if (sortLabel) sortLabel.textContent = homeText("Trier par", "Sort by");
  const sortSelect = $("#sortSelect");
  if (sortSelect) {
    const labels = fr
      ? ["Pertinence", "Prix croissant", "Prix décroissant", "Meilleures notes"]
      : ["Relevance", "Price: low to high", "Price: high to low", "Top rated"];
    Array.from(sortSelect.options).forEach((o, i) => { o.textContent = labels[i]; });
    sortSelect.value = state.sort;
  }
  const citySelect = $("#citySelect");
  if (citySelect && citySelect.options[0])
    citySelect.options[0].textContent = homeText("Toutes les villes", "All cities");

  const track = $("#bannerTrack");
  if (track) {
    const slides = fr ? [
      { cls: "banner-one", icon: "🍗", kicker: "Le magasin de repas",
        title: "Trouve ton repas, commande près de chez toi",
        sub: "Tous les goûts, les meilleurs prix. Cherche un plat, un quartier, une envie.",
        actions: `<button class="banner-btn light" data-home-scroll="recommendations">Voir les plats</button>
                  <button class="banner-btn outline" data-home-scroll="categories">Chercher par envie</button>` },
      { cls: "banner-two", icon: "🟢", kicker: "Ouverts maintenant",
        title: "Restaurants ouverts près de chez toi",
        sub: "Choisis ton quartier, retrait ou livraison, et commande directement.",
        actions: `<button class="banner-btn light" data-home-scroll="restaurants">Voir les restaurants</button>` },
      { cls: "banner-three", icon: "🛵", kicker: "Sans compte",
        title: "Commande en ligne, paie au restaurant",
        sub: "À la réception ou par Mobile Money direct au restaurant.",
        actions: `<button class="banner-btn light" data-home-scroll="flash">Voir les promos</button>` },
      { cls: "banner-one", icon: "🏪", kicker: "Pour les restaurants",
        title: "Ta boutique en ligne, gratuit jusqu'au 31 mars 2027",
        sub: "Tes plats, tes commandes directes, et un QR code en plus pour tes tables.",
        actions: `${state.myRestaurant ? `<button class="banner-btn light" data-nav-go="restaurant">Ouvrir mon restaurant</button>` : `<button class="banner-btn light" data-action="restaurant-cta">Je suis un restaurant</button>`}` }
    ] : [
      { cls: "banner-one", icon: "🍗", kicker: "The meal shop",
        title: "Find your meal, order near you",
        sub: "All tastes, the best prices. Search a dish, an area, a craving.",
        actions: `<button class="banner-btn light" data-home-scroll="recommendations">See dishes</button>
                  <button class="banner-btn outline" data-home-scroll="categories">Search by craving</button>` },
      { cls: "banner-two", icon: "🟢", kicker: "Open now",
        title: "Restaurants open near you",
        sub: "Pick your area, pickup or delivery, and order directly.",
        actions: `<button class="banner-btn light" data-home-scroll="restaurants">See restaurants</button>` },
      { cls: "banner-three", icon: "🛵", kicker: "No account",
        title: "Order online, pay the restaurant",
        sub: "On receipt or by Mobile Money straight to the restaurant.",
        actions: `<button class="banner-btn light" data-home-scroll="flash">See deals</button>` },
      { cls: "banner-one", icon: "🏪", kicker: "For restaurants",
        title: "Your online shop, free until March 31, 2027",
        sub: "Your dishes, direct orders, and a QR code as an extra for your tables.",
        actions: `${state.myRestaurant ? `<button class="banner-btn light" data-nav-go="restaurant">Open my restaurant</button>` : `<button class="banner-btn light" data-action="restaurant-cta">I run a restaurant</button>`}` }
    ];
    track.innerHTML = slides.map((slide) => `
      <article class="home-banner ${slide.cls}">
        <span class="banner-pattern" aria-hidden="true"></span>
        <span class="banner-icon" aria-hidden="true">${slide.icon}</span>
        <span class="banner-copy"><small>${slide.kicker}</small><strong>${slide.title}</strong><span>${slide.sub}</span></span>
        <span class="banner-actions">${slide.actions}</span>
      </article>`).join("");
    $("#bannerDots").innerHTML = slides.map((_, i) =>
      `<i class="${i === 0 ? "active" : ""}"></i>`).join("");
    setupBannerCarousel();
  }

  const steps = $("#restaurantSteps");
  if (steps) {
    steps.innerHTML = fr ? `
      <div class="steps-head"><span aria-hidden="true">🏪</span><div>
        <h2>Tu as un restaurant ?</h2><p>Gratuit jusqu'au 31 mars 2027</p></div></div>
      <div class="steps-grid">
        <article><b>1</b><span>📝</span><strong>Crée ton restaurant gratuitement</strong></article>
        <article><b>2</b><span>🍛</span><strong>Publie tes plats, les clients les trouvent dans le magasin</strong></article>
        <article><b>3</b><span>🛵</span><strong>Reçois tes commandes directes, QR code en plus pour tes tables</strong></article>
      </div>
      ${state.myRestaurant
        ? `<button class="btn primary full" data-nav-go="restaurant">Ouvrir mon restaurant</button>`
        : `<button class="btn primary full" data-action="restaurant-cta">Créer mon restaurant gratuitement</button>`}`
    : `
      <div class="steps-head"><span aria-hidden="true">🏪</span><div>
        <h2>Do you run a restaurant?</h2><p>Free until March 31, 2027</p></div></div>
      <div class="steps-grid">
        <article><b>1</b><span>📝</span><strong>Create your restaurant for free</strong></article>
        <article><b>2</b><span>🍛</span><strong>Publish dishes, customers find them in the shop</strong></article>
        <article><b>3</b><span>🛵</span><strong>Get direct orders, QR code as an extra for tables</strong></article>
      </div>
      ${state.myRestaurant
        ? `<button class="btn primary full" data-nav-go="restaurant">Open my restaurant</button>`
        : `<button class="btn primary full" data-action="restaurant-cta">Create my restaurant for free</button>`}`;
  }

  const footer = $("#homeFooter");
  if (footer) {
    footer.innerHTML = `
      <div class="footer-main">
        <div class="footer-brand-block"><div class="footer-brand" id="footerBrand">${logoSVG(42)}</div>
          <strong>Zang<span>ora</span></strong><p>${t("slogan")}</p></div>
        <div><h3>${homeText("Pays", "Countries")}</h3><p>Burkina Faso</p><p>Côte d'Ivoire</p><p>Togo</p></div>
        <div><h3>${homeText("Pour les restaurants", "For restaurants")}</h3>
          ${state.myRestaurant ? `<button data-nav-go="restaurant">${homeText("Mon restaurant", "My restaurant")}</button>`
            : `<button data-action="restaurant-cta">${homeText("Créer mon restaurant", "Create my restaurant")}</button>`}
          <button data-home-scroll="steps">${homeText("Comment ça marche", "How it works")}</button></div>
        <div><h3>${homeText("Pour les clients", "For customers")}</h3>
          <button data-nav-go="boutique">${t("boutique")}</button>
          <button data-nav-go="orders">${t("myOrders")}</button>
          <button data-nav-go="cart">${t("cart")}</button>
          <button data-nav-go="scan">${t("scan")}</button></div>
        <div><h3>${homeText("Aide et informations", "Help and information")}</h3>
          <button data-legal="help">${t("help")}</button>
          <button data-legal="terms">${t("terms")}</button>
          <button data-legal="privacy">${t("privacy")}</button></div>
      </div>
      <div class="footer-bottom">
        <button class="footer-lang" data-home-lang>🌐 ${homeText("Langue", "Language")} : ${state.lang.toUpperCase()}</button>
        <span>© 2027 Zangora</span>
      </div>`;
  }
}
let bannerTimer = null, bannerResumeTimer = null, bannerIndex = 0;
function setupBannerCarousel() {
  const track = $("#bannerTrack");
  if (!track) return;
  clearInterval(bannerTimer); clearTimeout(bannerResumeTimer);
  bannerIndex = 0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const go = (index, smooth) => {
    const slides = $$(".home-banner", track);
    if (!slides.length) return;
    bannerIndex = (index + slides.length) % slides.length;
    track.scrollTo({ left: slides[bannerIndex].offsetLeft - track.offsetLeft, behavior: smooth && !reduced ? "smooth" : "auto" });
    $$("#bannerDots i").forEach((dot, i) => dot.classList.toggle("active", i === bannerIndex));
  };
  const start = () => {
    clearInterval(bannerTimer);
    if (reduced || document.hidden) return;
    bannerTimer = setInterval(() => {
      if (!$("#view-home").hidden) go(bannerIndex + 1, true);
    }, 4500);
  };
  const pause = () => {
    clearInterval(bannerTimer); clearTimeout(bannerResumeTimer);
    bannerResumeTimer = setTimeout(start, 5000);
  };
  track.onscroll = () => {
    const slides = $$(".home-banner", track);
    if (!slides.length) return;
    const nearest = slides.reduce((best, slide, i) =>
      Math.abs((slide.offsetLeft - track.offsetLeft) - track.scrollLeft) < Math.abs((slides[best].offsetLeft - track.offsetLeft) - track.scrollLeft) ? i : best, 0);
    bannerIndex = nearest;
    $$("#bannerDots i").forEach((dot, i) => dot.classList.toggle("active", i === nearest));
  };
  ["pointerdown", "touchstart", "wheel", "focusin"].forEach((event) =>
    track.addEventListener(event, pause, { passive: true }));
  start();
}
function setupHomeReveal() { setupReveal("#view-home"); }
function scrollHomeTo(name) {
  const targets = {
    top: $("#homeTabs"), flash: $("#flashSection"), featured: $("#featuredSection"),
    recommendations: $("#recommendationsSection"), restaurants: $("#restaurantsSection"),
    steps: $("#restaurantSteps"), categories: $("#categoriesSection")
  };
  const el = targets[name];
  if (el) el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}
function renderHome() {
  const fr = state.lang !== "en";
  renderHomeStatic();

  const promoDishesAll = state.dishes.filter((d) => promoPct(d) > 0 && restaurantById(d.restaurant_id));
  const maxPromo = promoDishesAll.reduce((max, d) => Math.max(max, promoPct(d)), 0);
  const homeTabs = $("#homeTabs");
  if (homeTabs) {
    homeTabs.innerHTML = `
      <button class="${state.homeTab === "forYou" ? "active" : ""}" data-home-tab="forYou">${homeText("Pour vous", "For you")}</button>
      <button class="${state.homeTab === "flash" ? "active" : ""}" data-home-tab="flash">⚡ ${t("flash")}${maxPromo ? ` -${maxPromo}%` : ""}</button>
      <button class="${state.homeTab === "restaurants" ? "active" : ""}" data-home-tab="restaurants">${t("restaurants")}</button>`;
  }

  const quartierLabel = $("#quartierBtnLabel");
  if (quartierLabel) {
    quartierLabel.textContent = state.quartier ||
      homeText("Tous les quartiers", "All neighbourhoods");
    $("#quartierBtn").classList.toggle("active", Boolean(state.quartier));
  }

  const grouped = $("#groupedContent");
  if (grouped) {
    grouped.innerHTML = promoDishesAll.length
      ? `<div class="grouped-row">${promoDishesAll.slice(0, 8).map((d) => dishCardHTML(d, true)).join("")}</div>
         <p class="grouped-note">🎟️ ${t("couponsSoon")}</p>`
      : homeEmptyHTML("🎁",
          homeText("Les offres groupées arrivent avec les premiers restaurants.",
                   "Bundle offers will arrive with the first restaurants."),
          homeText("Les coupons arrivent bientôt. Aucun faux prix, aucune fausse remise.",
                   "Coupons are coming soon. No fake prices, no fake discounts."),
          restaurantCtaButton(homeText("Je suis un restaurant", "I run a restaurant")));
  }

  $("#catRow").innerHTML = HOME_CATEGORIES.map(([name, icon, color]) =>
    `<button class="cat-tile ${state.category === name ? "active" : ""}" data-cat="${esc(name)}">
       <span class="cat-circle" style="background:${color}">${icon}</span>
       <span>${fr ? name : ({ "Tous": "All", "Grillades": "Grills", "Poulet": "Chicken", "Riz": "Rice",
         "Poisson": "Fish", "Burgers": "Burgers", "Pizza": "Pizza", "Pâtes": "Pasta",
         "Boissons": "Drinks", "Desserts": "Desserts", "Salades": "Salads", "Viandes": "Meats" }[name] || name)}</span>
     </button>`).join("");

  const locationMatches = (r) =>
    (!state.city || norm(r.city) === norm(state.city)) &&
    (!state.quartier || sameQuartier(r.quartier, state.quartier));
  const rests = state.restaurants.filter((r) =>
    locationMatches(r) &&
    (!state.onlyOpen || openStatus(r).open) &&
    (!state.onlyFreeDelivery || (r.delivery_enabled && !r.delivery_fee)) &&
    matchesQuery(`${r.name} ${r.quartier || ""} ${r.city} ${r.description || ""}`));
  $("#restaurantGrid").innerHTML = rests.map((r) => restaurantCardHTML(r, false)).join("");
  const rEmpty = $("#restaurantEmpty");
  rEmpty.hidden = rests.length > 0;
  if (!rests.length) {
    const searching = Boolean(state.query || state.city || state.quartier || state.onlyOpen || state.onlyFreeDelivery);
    rEmpty.innerHTML = homeEmptyHTML("🍽️",
      searching ? homeText("Aucun restaurant trouvé.", "No restaurant found.") : t("emptyRestaurants"),
      searching ? homeText("Essaie un autre mot ou enlève les filtres.", "Try another word or clear the filters.")
                : t("emptyRestaurantsSub"),
      restaurantCtaButton());
  }

  const flash = promoDishesAll.filter((d) => locationMatches(restaurantById(d.restaurant_id)));
  $("#flashRow").innerHTML = flash.slice(0, 12).map((d) => dishCardHTML(d, true)).join("");
  $("#flashEmpty").innerHTML = flash.length ? "" : homeEmptyHTML("⚡",
    homeText("Les offres flash arrivent bientôt.", "Flash deals are coming soon."),
    homeText("Dès qu'un restaurant baisse vraiment un prix, son plat apparaîtra ici avec le compte à rebours.",
             "As soon as a restaurant really lowers a price, its dish will appear here with the countdown."),
    restaurantCtaButton(homeText("Publier mes plats", "Publish my dishes")));
  updateFlashCountdown();

  const featured = state.restaurants.filter((r) => r.plan === "premium" && locationMatches(r));
  $("#featuredRow").innerHTML = featured.map((r) => restaurantCardHTML(r, true)).join("");
  $("#featuredEmpty").innerHTML = featured.length ? "" : homeEmptyHTML("⭐",
    homeText("Les restaurants à la une arrivent bientôt.", "Featured restaurants are coming soon."),
    homeText("Les restaurants Premium apparaîtront ici, avec leur vrai statut ouvert ou fermé.",
             "Premium restaurants will appear here, with their real open or closed status."),
    restaurantCtaButton(homeText("Créer mon restaurant", "Create my restaurant")));

  const recommendTabs = $("#recommendTabs");
  if (recommendTabs) {
    recommendTabs.innerHTML = `
      <button class="${state.recommendTab === "forYou" ? "active" : ""}" data-recommend-tab="forYou">${homeText("Pour vous", "For you")}</button>
      <button class="${state.recommendTab === "top" ? "active" : ""}" data-recommend-tab="top">${homeText("Premiers choix", "Top picks")}</button>
      <span class="relevance-label">${homeText("Tri : Pertinence", "Sort: Relevance")}</span>`;
  }
  const sortBar = $("#sortBar");
  if (sortBar) {
    const chip = (key, label) =>
      `<button class="sort-chip ${state.sort === key ? "active" : ""}" data-sort="${key}">${label}</button>`;
    sortBar.innerHTML =
      chip("default", homeText("Pertinence", "Relevance")) +
      chip("priceAsc", t("sortPriceAsc")) + chip("priceDesc", t("sortPriceDesc")) +
      chip("rating", t("sortRating")) +
      `<button class="sort-chip ${state.onlyPromo ? "active" : ""}" data-filter="promo">⚡ ${t("onlyPromo")}</button>`;
    const sortSelect = $("#sortSelect");
    if (sortSelect) sortSelect.value = state.sort;
  }
  const recommendChips = $("#recommendChips");
  if (recommendChips) {
    const allActive = !state.onlyFreeDelivery && !state.onlyOpen;
    recommendChips.innerHTML = `
      <button class="sort-chip ${allActive ? "active" : ""}" data-filter="all">${homeText("Tous", "All")}</button>
      <button class="sort-chip ${state.onlyFreeDelivery ? "active" : ""}" data-filter="freeDelivery">🛵 ${homeText("Livraison gratuite", "Free delivery")}</button>
      <button class="sort-chip ${state.onlyOpen ? "active" : ""}" data-filter="open">● ${homeText("Ouverts maintenant", "Open now")}</button>`;
  }

  let dishes = state.dishes.filter((d) => {
    const r = restaurantById(d.restaurant_id);
    if (!r || !locationMatches(r)) return false;
    if (!dishMatchesHomeCategory(d)) return false;
    if (state.onlyPromo && promoPct(d) === 0) return false;
    if (state.onlyOpen && !openStatus(r).open) return false;
    if (state.onlyFreeDelivery && !(r.delivery_enabled && !r.delivery_fee)) return false;
    if (state.mode === "livraison" && !r.delivery_enabled) return false;
    return matchesQuery(`${d.name} ${d.description || ""} ${r.name} ${d.category || ""}`);
  });
  if (state.recommendTab === "top" && state.sort === "default") {
    dishes = dishes.slice().sort((a, b) => {
      const score = (d) => {
        const rating = dishRating(d), r = restaurantById(d.restaurant_id);
        return (rating ? Number(rating.avg) * 10 + Math.min(rating.count, 20) : 0) +
          promoPct(d) + (r && openStatus(r).open ? 5 : 0);
      };
      return score(b) - score(a);
    });
  }
  if (state.sort === "priceAsc") dishes = dishes.slice().sort((a, b) => a.price - b.price);
  if (state.sort === "priceDesc") dishes = dishes.slice().sort((a, b) => b.price - a.price);
  if (state.sort === "rating") dishes = dishes.slice().sort((a, b) => {
    const ra = dishRating(a), rb = dishRating(b);
    return (rb ? Number(rb.avg) : -1) - (ra ? Number(ra.avg) : -1);
  });
  $("#dishGrid").innerHTML = dishes.map((d) => dishCardHTML(d)).join("");
  const dEmpty = $("#dishEmpty");
  dEmpty.hidden = dishes.length > 0;
  if (!dishes.length) {
    const searching = Boolean(state.query || state.category !== "Tous" || state.onlyPromo ||
      state.onlyOpen || state.onlyFreeDelivery || state.city || state.quartier);
    dEmpty.innerHTML = homeEmptyHTML("🥘",
      searching ? homeText("Aucun plat ne correspond.", "No dish matches.") : t("emptyDishes"),
      searching ? homeText("Essaie un autre mot ou enlève les filtres.", "Try another word or clear the filters.")
                : homeText("Les premiers plats publiés par les restaurants apparaîtront ici, avec leurs vrais prix.",
                           "The first dishes published by restaurants will appear here, with their real prices."),
      restaurantCtaButton());
  }
  updateCartBadge();
  setupHomeReveal();
  if (!$("#view-boutique").hidden) renderBoutique();
}
function updateFlashCountdown() {
  const el = $("#flashCountdown");
  if (!el) return;
  const now = new Date();
  const midnight = new Date(now); midnight.setHours(24, 0, 0, 0);
  const diff = Math.max(0, midnight - now);
  const h = String(Math.floor(diff / 3600000)).padStart(2, "0");
  const m = String(Math.floor(diff % 3600000 / 60000)).padStart(2, "0");
  const sec = String(Math.floor(diff % 60000 / 1000)).padStart(2, "0");
  el.innerHTML = `<span>${h}</span>:<span>${m}</span>:<span>${sec}</span>`;
}
setInterval(() => { if (!$("#view-home").hidden) updateFlashCountdown(); }, 1000);


let revealObserver = null;
/* ---------- Écran Boutique : catégories + tous les restaurants ---------- */
function boutiqueCategoryLabel(name) {
  if (state.lang !== "en") return name;
  return ({ "Tous": "All", "Grillades": "Grills", "Poulet": "Chicken", "Riz": "Rice",
    "Poisson": "Fish", "Burgers": "Burgers", "Pizza": "Pizza", "Pâtes": "Pasta",
    "Boissons": "Drinks", "Desserts": "Desserts", "Salades": "Salads", "Viandes": "Meats" }[name] || name);
}
function boutiqueRestaurantCardHTML(r) {
  const fr = state.lang !== "en";
  const rating = ratingOf(r.id);
  const status = openStatus(r);
  const ownDish = state.dishes.find((d) => d.restaurant_id === r.id && d.photo_url);
  const photoUrl = r.photo_url || (ownDish ? ownDish.photo_url : "");
  const initial = esc((r.name || "Z").trim()[0].toUpperCase());
  const photo = photoWithFallbackHTML(photoUrl, r.name, "boutique-cover",
    `<span class="boutique-initial">${initial}</span>`);
  const prep = Number(r.prep_minutes ?? r.preparation_minutes ?? r.prep_time_minutes);
  const planBadge = r.plan === "premium" || r.plan === "choice"
    ? `<span class="boutique-plan plan-${esc(r.plan)}">👑 ${PLANS[r.plan].name}</span>` : "";
  const delivery = r.delivery_enabled
    ? (r.delivery_fee > 0
        ? `🛵 ${t("delivery")} ${fcfa(r.delivery_fee)}`
        : `🛵 ${fr ? "Livraison gratuite" : "Free delivery"}`)
    : (fr ? "Retrait seulement" : "Pickup only");
  return `<button class="boutique-card reveal-card" data-shop="${r.id}">
    <span class="boutique-photo-wrap">${photo}
      <span class="boutique-status ${status.open ? "is-open" : "is-closed"}">${status.open ? t("open") : t("closed")}</span>
      ${r.plan === "premium" ? `<span class="boutique-featured">👑 ${fr ? "À la une" : "Featured"}</span>` : ""}
    </span>
    <span class="boutique-body">
      <span class="boutique-name-row"><span class="boutique-name">${esc(r.name)}</span>${planBadge}</span>
      <span class="boutique-place">${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)}${cleanRestaurantDescription(r.description) ? ` · ${esc(cleanRestaurantDescription(r.description))}` : ""}</span>
      ${(rating || (Number.isFinite(prep) && prep > 0)) ? `<span class="boutique-meta">
        ${rating ? `<span><span class="star">★ ${rating.avg}</span> <span class="muted">(${rating.count})</span></span>` : ""}
        ${Number.isFinite(prep) && prep > 0 ? `<span>◷ ${fr ? "Prêt en" : "Ready in"} ~${prep} min</span>` : ""}
      </span>` : ""}
      <span class="boutique-open-line ${status.open ? "is-open" : "is-closed"}">${esc(status.label)}
        <span class="boutique-delivery">${delivery}</span></span>
    </span></button>`;
}
function renderBoutique() {
  const box = $("#boutiqueContent");
  if (!box) return;
  const fr = state.lang !== "en";
  const countFor = (name) => state.dishes.filter((d) =>
    restaurantById(d.restaurant_id) && dishMatchesHomeCategory(d, name)).length;
  const banner = state.myRestaurant
    ? `<button class="boutique-banner is-restaurant reveal" data-action="my-dishes">
         <span class="boutique-banner-icon" aria-hidden="true">🍴</span>
         <span class="boutique-banner-copy"><strong>${fr ? "Mes plats publiés" : "My published dishes"}</strong>
         <small>${fr ? "Retrouve, modifie ou masque tes plats dans ton compte restaurant."
                      : "Find, edit or hide your dishes in your restaurant account."}</small></span>
         <span class="boutique-banner-arrow" aria-hidden="true">›</span></button>`
    : `<button class="boutique-banner reveal" data-action="restaurant-cta">
         <span class="boutique-banner-icon" aria-hidden="true">🏪</span>
         <span class="boutique-banner-copy"><strong>${t("restaurantCta")}</strong>
         <small>${t("restaurantCtaSub")}</small></span>
         <span class="boutique-banner-arrow" aria-hidden="true">›</span></button>`;
  const categories = HOME_CATEGORIES.map(([name, icon, color]) => {
    const n = countFor(name);
    return `<button class="boutique-cat ${state.boutiqueCategory === name ? "active" : ""}" data-boutique-cat="${esc(name)}">
      <span class="boutique-cat-circle" style="background:${color}">${icon}</span>
      <span class="boutique-cat-name">${boutiqueCategoryLabel(name)}</span>
      <small>${n} ${fr ? (n > 1 ? "plats" : "plat") : (n === 1 ? "dish" : "dishes")}</small></button>`;
  }).join("");
  const locationMatches = (r) =>
    (!state.city || norm(r.city) === norm(state.city)) &&
    (!state.quartier || sameQuartier(r.quartier, state.quartier));
  const categoryDishIds = new Set(state.dishes
    .filter((d) => dishMatchesHomeCategory(d, state.boutiqueCategory))
    .map((d) => d.restaurant_id));
  let rests = state.restaurants.filter((r) => {
    if (!locationMatches(r)) return false;
    if (state.boutiqueCategory !== "Tous" && !categoryDishIds.has(r.id)) return false;
    if (state.boutiqueFilter === "open" && !openStatus(r).open) return false;
    if (state.boutiqueFilter === "delivery" && !r.delivery_enabled) return false;
    if (state.boutiqueFilter === "featured" && r.plan !== "premium") return false;
    if (state.boutiqueFilter === "promo" &&
        !state.dishes.some((d) => d.restaurant_id === r.id && promoPct(d) > 0)) return false;
    if (state.boutiqueFilter === "cheap" &&
        !state.dishes.some((d) => d.restaurant_id === r.id && d.price <= 1500)) return false;
    if (state.mode === "livraison" && !r.delivery_enabled) return false;
    if (!state.query) return true;
    const ownDishes = state.dishes.filter((d) => d.restaurant_id === r.id)
      .map((d) => `${d.name} ${d.category || ""}`).join(" ");
    return matchesQuery(`${r.name} ${r.quartier || ""} ${r.city} ${r.description || ""} ${ownDishes}`);
  });
  /* Tri Pertinence : à la une, ouverts, note réelle, puis ordre d'arrivée. */
  rests = rests.slice().sort((a, b) => {
    const score = (r) => {
      const rating = ratingOf(r.id);
      return (r.plan === "premium" ? 40 : r.plan === "choice" ? 15 : 0) +
        (openStatus(r).open ? 25 : 0) +
        (rating ? Number(rating.avg) * 4 + Math.min(rating.count, 20) : 0);
    };
    return score(b) - score(a);
  });
  const filters = [
    ["all", fr ? "Tous" : "All"],
    ["open", fr ? "Ouverts" : "Open"],
    ["delivery", t("delivery")],
    ["promo", fr ? "⚡ Promos" : "⚡ Deals"],
    ["cheap", fr ? "Petit prix" : "Low price"],
    ["featured", fr ? "À la une" : "Featured"]
  ].map(([key, label]) =>
    `<button class="sort-chip ${state.boutiqueFilter === key ? "active" : ""}" data-boutique-filter="${key}">${label}</button>`).join("");
  const searching = Boolean(state.query || state.city || state.quartier ||
    state.boutiqueCategory !== "Tous" || state.boutiqueFilter !== "all" || state.mode === "livraison");
  const list = rests.length
    ? `<div class="boutique-list">${rests.map(boutiqueRestaurantCardHTML).join("")}</div>`
    : `<div class="boutique-empty reveal">${homeEmptyHTML("🍽️",
        searching ? (fr ? "Aucun restaurant trouvé." : "No restaurant found.") : t("emptyRestaurants"),
        searching ? (fr ? "Essaie un autre mot, une autre catégorie ou enlève les filtres."
                        : "Try another word or category, or clear the filters.")
                  : t("emptyRestaurantsSub"),
        restaurantCtaButton())}</div>`;
  const categoryDishes = state.boutiqueCategory === "Tous" ? [] : state.dishes.filter((d) => {
    const r = restaurantById(d.restaurant_id);
    return r && locationMatches(r) && dishMatchesHomeCategory(d, state.boutiqueCategory) &&
      matchesQuery(`${d.name} ${d.description || ""} ${r.name} ${d.category || ""}`);
  });
  box.innerHTML = `
    <section class="boutique-section reveal">
      <div class="section-head compact-head"><h2>${fr ? "🏪 Le magasin de repas" : "🏪 The meal shop"}</h2></div>
      <p class="muted small">${fr
        ? "Cherche par envie, catégorie, quartier ou prix. Restaurants ouverts, retrait ou livraison, commande sans compte."
        : "Search by craving, category, area or price. Open restaurants, pickup or delivery, order with no account."}</p>
    </section>
    ${banner}
    <section class="boutique-section reveal">
      <div class="section-head compact-head"><h2>${fr ? "Chercher par envie" : "Search by craving"}</h2></div>
      <nav class="boutique-cat-grid" aria-label="${fr ? "Catégories" : "Categories"}">${categories}</nav>
    </section>
    ${state.boutiqueCategory !== "Tous" ? `<section class="boutique-section reveal" id="boutiqueCategoryDishes">
      <div class="section-head compact-head"><h2>${boutiqueCategoryLabel(state.boutiqueCategory)}</h2>
      <span class="muted small">${categoryDishes.length} ${fr ? (categoryDishes.length > 1 ? "plats" : "plat") : "dishes"}</span></div>
      ${categoryDishes.length ? `<div class="dish-grid">${categoryDishes.map((d) => dishCardHTML(d)).join("")}</div>`
        : homeEmptyHTML("🥘", fr ? "Aucun plat dans cette catégorie pour le moment." : "No dish in this category yet.",
            fr ? "Les restaurants publieront leurs plats ici, avec leurs vrais prix."
               : "Restaurants will publish their dishes here, with their real prices.",
            restaurantCtaButton())}
    </section>` : ""}
    <section class="boutique-section reveal" id="boutiqueRestaurants">
      <div class="section-head compact-head"><h2>${fr ? "Tous les restaurants" : "All restaurants"}</h2>
      <span class="muted small">${fr ? "Tri : Pertinence" : "Sort: Relevance"}</span></div>
      <div class="boutique-filters">${filters}</div>
      ${list}
    </section>`;
  setupReveal("#view-boutique");
}
function setupReveal(scope) {
  /* Fail-safe : les cartes sont visibles immédiatement (CSS opacity:1).
     L'observateur ne sert plus qu'à marquer l'entrée, il ne peut jamais
     laisser un plat invisible si l'écran n'a pas appelé cette fonction. */
  const items = $$((scope || "#view-home") + " .reveal, " + (scope || "#view-home") + " .reveal-card");
  items.forEach((el) => el.classList.add("in"));
}

/* ---------- Boutique d'un restaurant ---------- */
function shopHoursRowsHTML(r) {
  const fr = state.lang !== "en";
  const dayNames = fr
    ? ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"]
    : ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  const today = nowIn(tzFor(r.country)).day;
  return dayNames.map((name, i) => {
    const h = (r.hours || {})[String(i + 1)];
    const val = !h ? (fr ? "Horaire non réglé" : "Hours not set")
      : h.closed ? (fr ? "Fermé" : "Closed") : `${h.open} – ${h.close}`;
    const isToday = i + 1 === today;
    return `<div class="kv shop-hours-row${isToday ? " is-today" : ""}"><span>${name}${isToday ? ` · ${fr ? "aujourd'hui" : "today"}` : ""}</span><span>${esc(val)}</span></div>`;
  }).join("");
}
function openShopHours(id) {
  const r = restaurantById(id);
  if (!r) return;
  const fr = state.lang !== "en";
  const status = openStatus(r);
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>🕐 ${fr ? "Horaires d'ouverture" : "Opening hours"}</h2>
    <p class="muted">${esc(r.name)} · ${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)}</p>
    <p>${openBadge(r)}</p>
    <div class="shop-hours-list">${shopHoursRowsHTML(r)}</div>
    <p class="muted small">${status.open
      ? (fr ? "Le restaurant est ouvert maintenant, tu peux commander directement dans Zangora."
            : "The restaurant is open now, you can order directly in Zangora.")
      : (fr ? "Le restaurant est fermé pour le moment, tu peux regarder son menu et revenir à l'ouverture."
            : "The restaurant is closed for now, you can browse the menu and come back when it opens.")}</p>
    <button class="btn primary full" data-close>${fr ? "Voir les plats" : "See the dishes"}</button>`;
  $("#formModal").hidden = false;
}
function openShopGallery(id) {
  const r = restaurantById(id);
  if (!r) return;
  const fr = state.lang !== "en";
  const dishes = state.dishes.filter((d) => d.restaurant_id === id);
  const photos = [];
  if (r.photo_url) photos.push({ src: r.photo_url, label: r.name, dishId: null });
  dishes.forEach((d) => { if (d.photo_url && d.photo_url !== r.photo_url)
    photos.push({ src: d.photo_url, label: d.name, dishId: d.id }); });
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>🖼️ ${fr ? "Photos" : "Photos"} · ${esc(r.name)}</h2>
    ${photos.length ? `<div class="shop-gallery-grid">${photos.map((ph) => `
      <button class="shop-gallery-item" ${ph.dishId ? `data-gallery-dish="${ph.dishId}"` : `data-gallery-photo="${esc(ph.label)}"`}>
        ${photoWithFallbackHTML(ph.src, ph.label, "shop-gallery-photo",
          `<span class="photo-fallback-icon">🍽️</span>`)}
        <span class="shop-gallery-label">${esc(ph.label)}</span>
      </button>`).join("")}</div>
      <p class="muted small">${fr ? "Appuie sur la photo d'un plat pour l'ouvrir." : "Tap a dish photo to open it."}</p>`
    : `<div class="empty"><span class="empty-icon">🍽️</span>${fr ? "Aucune photo pour le moment." : "No photos yet."}</div>`}
    <button class="btn primary full" data-close>${fr ? "Retour à la boutique" : "Back to the shop"}</button>`;
  $("#formModal").hidden = false;
  $$("#formSheet [data-gallery-dish]").forEach((b) => b.onclick = () => {
    $("#formModal").hidden = true; openDish(b.dataset.galleryDish);
  });
  $$("#formSheet [data-gallery-photo]").forEach((b) => b.onclick = () => {
    const img = b.querySelector("img");
    if (img) b.classList.toggle("is-large");
  });
}
function openShopReviews(id) {
  const r = restaurantById(id);
  if (!r) return;
  const fr = state.lang !== "en";
  const revs = state.reviews.filter((x) => x.restaurant_id === id);
  const rating = ratingOf(id);
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>★ ${t("reviews")} · ${esc(r.name)}</h2>
    ${rating ? `<p class="small">★ ${rating.avg} (${rating.count} ${t("reviews").toLowerCase()})</p>` : ""}
    ${revs.length ? revs.map((x) => `<div class="review">
        <span class="stars">${"★".repeat(x.rating)}${"☆".repeat(5 - x.rating)}</span>
        <strong>${esc(x.author_name)}</strong>
        ${x.comment ? `<p>${esc(x.comment)}</p>` : ""}</div>`).join("")
      : `<p class="muted">${t("noReviews")}</p>`}
    <button class="btn primary full" data-review="${r.id}">${t("writeReview")}</button>`;
  $("#formModal").hidden = false;
}
function openShop(id, opts) {
  const r = restaurantById(id);
  if (!r) { toast(t("shopNotFound")); return; }
  const fr = state.lang !== "en";
  if (state.currentShopId !== id) state.shopCategory = "Tous";
  state.currentShopId = id;
  const dishes = state.dishes.filter((d) => d.restaurant_id === id);
  const categories = ["Tous", ...new Set(dishes.map((d) => d.category || "Plats"))];
  if (!categories.includes(state.shopCategory)) state.shopCategory = "Tous";
  const shown = state.shopCategory === "Tous" ? dishes
    : dishes.filter((d) => (d.category || "Plats") === state.shopCategory);
  const rating = ratingOf(id);
  const revs = state.reviews.filter((x) => x.restaurant_id === id);
  const phone = (r.whatsapp || "").replace(/[^\d+]/g, "");
  const status = openStatus(r);
  const coverDish = dishes.find((d) => d.photo_url);
  const coverSrc = r.photo_url || (coverDish ? coverDish.photo_url : "");
  const cover = photoWithFallbackHTML(coverSrc, r.name, "shop-cover-photo",
    `<span class="photo-fallback-icon">🍽️</span><span class="photo-fallback-initial">${esc((r.name || "Z").trim()[0].toUpperCase())}</span>`);
  $("#shopContent").innerHTML = `
    <button class="shop-cover" data-shop-gallery="${r.id}"
      aria-label="${fr ? "Voir les photos de" : "See photos of"} ${esc(r.name)}">
      ${cover}
      <span class="shop-cover-hint">🖼️ ${fr ? "Photos" : "Photos"}</span>
      <span class="shop-cover-status ${status.open ? "is-open" : "is-closed"}">${esc(status.label)}</span>
    </button>
    <div class="profile-head shop-profile">
      <button class="shop-avatar-btn" data-shop-gallery="${r.id}"
        aria-label="${fr ? "Voir les photos de" : "See photos of"} ${esc(r.name)}">${avatarHTML(r)}</button>
      <div>
        <h2>${esc(r.name)}</h2>
        <p class="muted">${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)}, ${esc(r.country)}</p>
        <button class="shop-hours-btn" data-shop-hours="${r.id}">🕐 ${esc(status.label)} · ${fr ? "Horaires" : "Hours"} ›</button>
        ${rating ? `<p class="small"><button class="shop-rating-btn" data-shop-reviews="${r.id}">★ ${rating.avg} (${rating.count} ${t("reviews").toLowerCase()}) ›</button></p>` : ""}
        ${cleanRestaurantDescription(r.description) ? `<p>${esc(cleanRestaurantDescription(r.description))}</p>` : ""}
      </div>
    </div>
    <div class="row-gap shop-actions">
      ${phone ? `<a class="btn" href="tel:${esc(phone)}">📞 ${t("call")}</a>
      <a class="btn green" target="_blank" rel="noopener" href="https://wa.me/${esc(phone.replace("+", ""))}">${t("whatsapp")}</a>` : ""}
      <a class="btn" target="_blank" rel="noopener"
         href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(r.name + " " + (r.quartier || "") + " " + r.city)}">📍 ${t("directions")}</a>
      <button class="btn ${isFollowedRestaurant(r.id) ? "green" : ""}" data-follow-rest="${r.id}">
        ${isFollowedRestaurant(r.id) ? "♥ " + homeText("Suivi", "Following") : "♡ " + homeText("Suivre", "Follow")}</button>
      <button class="btn" data-shop-share="${r.id}">↗ ${fr ? "Partager" : "Share"}</button>
      <button class="btn" data-shop-hours="${r.id}">🕐 ${fr ? "Horaires" : "Hours"}</button>
    </div>
    ${deliveryInfoHTML(r, fr)}
    ${paymentInfoHTML(r, fr)}
    <h3>${t("dishes")}${dishes.length ? ` · ${dishes.length}` : ""}</h3>
    ${categories.length > 2 ? `<div class="shop-cat-row" role="tablist">${categories.map((c) =>
      `<button class="sort-chip ${state.shopCategory === c ? "active" : ""}" data-shop-cat="${esc(c)}">${esc(c === "Tous" ? (fr ? "Tous" : "All") : c)}</button>`).join("")}</div>` : ""}
    ${shown.length ? `<div class="dish-grid">${shown.map(dishCardHTML).join("")}</div>`
      : `<div class="empty"><span class="empty-icon">🥘</span>${t("emptyDishes")}</div>`}
    <button class="card shop-hours-card" data-shop-hours="${r.id}">
      <span class="shop-card-head"><strong>🕐 ${fr ? "Horaires d'ouverture" : "Opening hours"}</strong><span>›</span></span>
      <span class="muted small">${esc(status.label)} · ${fr ? "Appuie pour voir tous les jours" : "Tap to see every day"}</span>
    </button>
    <div class="card">
      <button class="shop-card-head shop-reviews-head" data-shop-reviews="${r.id}">
        <strong>★ ${t("reviews")}${revs.length ? ` · ${revs.length}` : ""}</strong><span>›</span></button>
      ${revs.length ? revs.slice(0, 3).map((x) => `<div class="review">
          <span class="stars">${"★".repeat(x.rating)}${"☆".repeat(5 - x.rating)}</span>
          <strong>${esc(x.author_name)}</strong>
          ${x.comment ? `<p>${esc(x.comment)}</p>` : ""}</div>`).join("")
        : `<p class="muted">${t("noReviews")}</p>`}
      <button class="btn" data-review="${r.id}">${t("writeReview")}</button>
    </div>`;
  showView("shop");
  setupReveal("#view-shop");
  if (opts && opts.keepScroll) return;
}

/* ---------- Fiche plat ---------- */
function openDish(id) {
  const d = dishById(id) || (state.myDishes || []).find((x) => x.id === id);
  if (!d) return;
  const fr = state.lang !== "en";
  const r = restaurantById(d.restaurant_id) || state.myRestaurant;
  const revs = state.reviews.filter((x) => x.dish_id === id);
  const restRevs = revs.length ? revs : state.reviews.filter((x) => x.restaurant_id === d.restaurant_id);
  const rating = dishRating(d);
  const pct = promoPct(d);
  // Galerie du plat : vidéo courte du plat en premier si elle existe,
  // puis seulement la ou les photos du plat lui-même. Jamais la photo
  // de profil ni la couverture du restaurant : elles restent dans le
  // profil et la boutique, pas classées dans les produits postés.
  // preload="metadata" seulement : on ne consomme pas les données des
  // clients tant qu'ils n'appuient pas sur lecture.
  const gallery = [];
  const dishPhotos = [d.photo_url,
    ...(Array.isArray(d.photos) ? d.photos : []),
    ...(Array.isArray(d.photo_urls) ? d.photo_urls : [])];
  dishPhotos.forEach((src) => {
    if (src && src !== (r && r.photo_url) && !gallery.includes(src)) gallery.push(src);
  });
  const galleryCount = gallery.length + (hasDishVideo(d) ? 1 : 0);
  const videoHTML = hasDishVideo(d)
    ? `<span class="dish-video-wrap"><video class="dish-hero dish-video" src="${esc(d.video_url)}"
        ${d.photo_url ? `poster="${esc(d.photo_url)}"` : ""} controls muted loop playsinline
        preload="metadata" aria-label="${fr ? "Vidéo du plat" : "Dish video"}"></video>
        ${videoBadgeHTML(d)}</span>`
    : "";
  // Variantes / suppléments seulement si présents dans les données
  const variants = Array.isArray(d.variants) ? d.variants : [];
  const extras = Array.isArray(d.supplements) ? d.supplements
    : Array.isArray(d.extras) ? d.extras : Array.isArray(d.options) ? d.options : [];
  $("#dishSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <div class="dish-gallery${galleryCount <= 1 ? " dish-gallery-single" : ""}">${videoHTML}${gallery.length
      ? gallery.map((src) => `<img class="dish-hero" src="${esc(src)}" alt="${esc(d.name)}">`).join("")
      : videoHTML ? "" : `<div class="dish-hero">${CATEGORY_ICONS[d.category] || "🍛"}</div>`}</div>
    <p style="margin-top:12px"><span class="price" style="font-size:19px">${fcfa(d.price)}</span>${
      pct ? `<span class="old-price">${fcfa(d.old_price)}</span> <span class="promo-badge" style="position:static">-${pct}%</span>` : ""}</p>
    <h2>${esc(d.name)}</h2>
    <p class="muted">${esc(r ? r.name : "")} · ${esc(d.category || "")}</p>
    ${rating ? `<p class="small"><span class="stars">★ ${rating.avg}</span> (${rating.count} ${t("reviews").toLowerCase()})</p>` : ""}
    ${r ? openBadge(r) : ""}
    ${r ? deliveryInfoHTML(r, fr) + paymentInfoHTML(r, fr) : ""}
    ${d.description ? `<p style="margin-top:8px">${esc(d.description)}</p>` : ""}
    ${variants.length ? `<h3>${fr ? "Choisis" : "Choose"}</h3>
      <div class="variant-row">${variants.map((v, i) =>
        `<button class="variant-chip ${i === 0 ? "selected" : ""}" data-variant="${esc(v.name || v)}">${esc(v.name || v)}${v.price ? " · +" + fcfa(v.price) : ""}</button>`).join("")}</div>` : ""}
    ${extras.length ? `<h3>${fr ? "Suppléments" : "Extras"}</h3>
      <div class="variant-row">${extras.map((v) =>
        `<button class="variant-chip" data-extra="${esc(v.name || v)}">${esc(v.name || v)}${v.price ? " · +" + fcfa(v.price) : ""}</button>`).join("")}</div>` : ""}
    <label>${t("noteDish")}<input id="dishNote" type="text" autocomplete="off"
      placeholder="${fr ? "Ex. : bien pimenté, sans oignon…" : "E.g. spicy, no onion…"}"></label>
    <div class="row-gap" style="align-items:center">
      <span class="muted small">${fr ? "Quantité" : "Quantity"}</span>
      <span class="qty-ctrl">
        <button id="dishMinus">−</button><strong id="dishQty">1</strong><button id="dishPlus">+</button>
      </span>
    </div>
    ${r ? `<button class="btn full" data-shop="${r.id}">${t("seeShop")} : ${esc(r.name)}</button>` : ""}
    <h3>${t("reviews")}</h3>
    ${restRevs.length ? restRevs.map((x) => `<div class="review">
        <span class="stars">${"★".repeat(x.rating)}${"☆".repeat(5 - x.rating)}</span>
        <strong>${esc(x.author_name)}</strong>${x.comment ? `<p>${esc(x.comment)}</p>` : ""}</div>`).join("")
      : `<p class="muted">${t("noReviews")}</p>`}
    <div class="dish-bottom-bar">
      <button class="btn" id="dishAdd">${t("addToCart")}</button>
      <button class="btn primary" id="dishOrder">${t("orderNow")} · <span id="dishTotal">${fcfa(d.price)}</span></button>
    </div>`;
  $("#dishModal").hidden = false;
  let qty = 1;
  const upd = () => { $("#dishQty").textContent = qty; $("#dishTotal").textContent = fcfa(d.price * qty); };
  $("#dishMinus").onclick = () => { qty = Math.max(1, qty - 1); upd(); };
  $("#dishPlus").onclick = () => { qty = Math.min(50, qty + 1); upd(); };
  $$("#dishSheet [data-variant]").forEach((b) => b.onclick = () => {
    $$("#dishSheet [data-variant]").forEach((x) => x.classList.remove("selected"));
    b.classList.add("selected");
  });
  $$("#dishSheet [data-extra]").forEach((b) => b.onclick = () => b.classList.toggle("selected"));
  const collectNote = () => {
    const parts = [];
    const v = $("#dishSheet [data-variant].selected");
    if (v) parts.push(v.dataset.variant);
    $$("#dishSheet [data-extra].selected").forEach((b) => parts.push("+ " + b.dataset.extra));
    const note = $("#dishNote").value.trim();
    if (note) parts.push(note);
    return parts.join(" · ");
  };
  const pauseVideo = () => $$("#dishSheet video").forEach((v) => { try { v.pause(); } catch (e) {} });
  $("#dishAdd").onclick = () => { pauseVideo(); addToCart(d.id, qty, collectNote()); $("#dishModal").hidden = true; };
  $("#dishOrder").onclick = () => {
    pauseVideo();
    addToCart(d.id, qty, collectNote());
    $("#dishModal").hidden = true;
    showView("cart");
  };
}

/* ---------- Panier ---------- */
function saveCart() { localStorage.setItem("zangora_cart", JSON.stringify(state.cart)); }
function saveCartModes() {
  localStorage.setItem("zangora_cart_modes", JSON.stringify(state.cartModes || {}));
}
function newCartLineId() {
  return "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function ensureCartLineIds() {
  let changed = false;
  state.cart = (Array.isArray(state.cart) ? state.cart : []).filter((line) =>
    line && line.dishId && Number(line.qty) > 0).map((line) => {
      const clean = {
        id: line.id || newCartLineId(),
        dishId: line.dishId,
        qty: Math.min(50, Math.max(1, Math.floor(Number(line.qty) || 1))),
        note: String(line.note || "").slice(0, 240)
      };
      if (!line.id || clean.qty !== line.qty || clean.note !== (line.note || "")) changed = true;
      return clean;
    });
  if (changed) saveCart();
  return state.cart;
}
function addToCart(dishId, qty, note) {
  ensureCartLineIds();
  const cleanNote = String(note || "").trim().slice(0, 240);
  const line = state.cart.find((x) => x.dishId === dishId && (x.note || "") === cleanNote);
  if (line) line.qty = Math.min(50, line.qty + qty);
  else state.cart.push({ id: newCartLineId(), dishId, qty: Math.min(50, qty), note: cleanNote });
  saveCart(); updateCartBadge(); toast(t("added"));
}
function cartCount() {
  return ensureCartLineIds().reduce((a, x) => a + x.qty, 0);
}
function updateCartBadge() {
  const n = cartCount();
  ["#cartBadge", "#homeCartBadge"].forEach((selector) => {
    const b = $(selector);
    if (b) { b.hidden = n === 0; b.textContent = n; }
  });
}
function cartGroups() {
  ensureCartLineIds();
  const groups = {};
  for (const line of state.cart) {
    const d = dishById(line.dishId);
    if (!d) continue;
    (groups[d.restaurant_id] = groups[d.restaurant_id] || []).push({
      id: line.id, dish: d, qty: line.qty, note: line.note || ""
    });
  }
  return groups;
}
function cartModeFor(r) {
  if (!r || !r.delivery_enabled) return "retrait";
  const saved = state.cartModes && state.cartModes[r.id];
  if (saved === "livraison" || saved === "retrait") return saved;
  return state.mode === "livraison" ? "livraison" : "retrait";
}
function cartGroupTotals(lines, r, mode) {
  const subtotal = (lines || []).reduce((sum, x) =>
    sum + (Number(x.dish && x.dish.price) || 0) * (Number(x.qty) || 0), 0);
  const deliveryFee = mode === "livraison" && r && r.delivery_enabled
    ? Math.max(0, Number(r.delivery_fee) || 0) : 0;
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}
function cartRecommendations(limit) {
  const inCart = new Set(ensureCartLineIds().map((x) => x.dishId));
  return state.dishes
    .filter((d) => restaurantById(d.restaurant_id) && !inCart.has(d.id))
    .map((d) => ({ dish: d, pct: promoPct(d), rating: dishRating(d),
      open: openStatus(restaurantById(d.restaurant_id)).open }))
    .sort((a, b) =>
      (b.pct > 0) - (a.pct > 0) ||
      b.pct - a.pct ||
      ((b.rating && b.rating.count) || 0) - ((a.rating && a.rating.count) || 0) ||
      Number((b.rating && b.rating.avg) || 0) - Number((a.rating && a.rating.avg) || 0) ||
      b.open - a.open)
    .slice(0, limit || 6)
    .map((x) => x.dish);
}
function cartRecoCardHTML(d) {
  const pct = promoPct(d);
  const photo = dishPhotoHTML(d, "cart-reco-photo");
  return `<article class="cart-reco-card" data-dish="${d.id}" role="button" tabindex="0"
      aria-label="${esc(d.name)}">
    ${pct ? `<span class="promo-badge">-${pct} %</span>` : ""}
    <span class="dish-photo-wrap">${photo}${videoBadgeHTML(d)}</span>
    <div class="cart-reco-body">
      <div class="cart-reco-name">${esc(d.name)}</div>
      <div class="cart-reco-foot">
        <span class="cart-reco-prices"><span class="price">${fcfa(d.price)}</span>${pct
          ? `<span class="old-price">${fcfa(d.old_price)}</span>` : ""}</span>
        <button class="plus-btn" data-add="${d.id}"
          aria-label="${t("add")} ${esc(d.name)}">+</button>
      </div>
    </div>
  </article>`;
}
function cartUndoHTML() {
  const removed = state.lastRemovedCart;
  if (!removed) return "";
  const dish = dishById(removed.line.dishId);
  const fr = state.lang !== "en";
  return `<div class="cart-undo" role="status">
    <span>${fr ? "Plat retiré" : "Dish removed"}${dish ? ` : ${esc(dish.name)}` : ""}</span>
    <button data-cart-undo>${fr ? "Annuler" : "Undo"}</button>
    <button class="cart-undo-close" data-cart-undo-close
      aria-label="${fr ? "Fermer" : "Close"}">×</button>
  </div>`;
}
function removeCartLine(lineId) {
  ensureCartLineIds();
  const index = state.cart.findIndex((x) => x.id === lineId);
  if (index < 0) return;
  const [line] = state.cart.splice(index, 1);
  state.lastRemovedCart = { line, index };
  saveCart(); updateCartBadge(); renderCart();
}
function renderCart() {
  const fr = state.lang !== "en";
  const groups = cartGroups();
  const ids = Object.keys(groups).filter((rid) => restaurantById(rid));
  const title = $("#view-cart .view-title");
  const section = $("#view-cart");
  if (title) title.hidden = !ids.length;
  if (section) section.classList.toggle("cart-has-items", Boolean(ids.length));

  if (!ids.length) {
    const recommendations = cartRecommendations(6);
    $("#cartContent").innerHTML = `
      ${cartUndoHTML()}
      <div class="cart-empty-card">
        <span class="cart-empty-circle" aria-hidden="true">
          <svg viewBox="0 0 24 24" focusable="false"><path d="M3 4h2l2.2 11.2a1.8 1.8 0 0 0 1.8 1.4h7.9a1.8 1.8 0 0 0 1.8-1.4L20.5 8H6"/><circle cx="9.5" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/></svg>
        </span>
        <h2>${fr ? "Ton panier est vide" : "Your cart is empty"}</h2>
        <p>${fr
          ? "Ajoute des plats depuis l'accueil, ils apparaîtront ici, groupés par restaurant."
          : "Add dishes from the home page and they will appear here, grouped by restaurant."}</p>
        <button class="cart-discover-btn" data-nav-go="boutique">
          ${fr ? "Découvrir les restaurants" : "Discover restaurants"}
        </button>
      </div>
      ${recommendations.length ? `
        <section class="cart-recommendations" aria-labelledby="cartRecoTitle">
          <h2 id="cartRecoTitle">${fr ? "Tu aimeras peut-être" : "You may also like"}</h2>
          <div class="cart-reco-grid">${recommendations.map(cartRecoCardHTML).join("")}</div>
        </section>` : ""}`;
    return;
  }

  const groupData = ids.map((rid) => {
    const r = restaurantById(rid);
    const lines = groups[rid];
    const mode = cartModeFor(r);
    const totals = cartGroupTotals(lines, r, mode);
    const status = openStatus(r);
    return { rid, r, lines, mode, totals, status,
      canOrder: status.open };
  });
  const stickyGroup = groupData.find((g) => g.canOrder) || groupData[0];

  $("#cartContent").innerHTML = `
    ${cartUndoHTML()}
    ${groupData.map(({ rid, r, lines, mode, totals, status, canOrder }, groupIndex) => `
    <article class="cart-group-card" style="animation-delay:${Math.min(groupIndex, 4) * 55}ms">
      <header class="cart-restaurant-head">
        ${avatarHTML(r)}
        <div class="cart-restaurant-copy">
          <h3>${esc(r.name)}</h3>
          <p>${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city || "")}</p>
          ${openBadge(r)}
        </div>
        <div class="cart-restaurant-actions">
          <button class="cart-text-btn" data-shop="${rid}">${t("seeShop")}</button>
          <button class="cart-clear-btn" data-cart-clear="${rid}"
            aria-label="${fr ? "Vider ce restaurant" : "Clear this restaurant"}">🗑</button>
        </div>
      </header>

      <div class="cart-lines">
      ${lines.map(({ id, dish, qty, note }) => `
        <div class="cart-line">
          ${dish.photo_url
            ? `<img class="cart-line-photo" src="${esc(dish.photo_url)}" alt="${esc(dish.name)}" loading="lazy">`
            : `<div class="cart-line-photo cart-line-photo-empty" aria-hidden="true">${CATEGORY_ICONS[dish.category] || "🍛"}</div>`}
          <div class="cart-line-main">
            <div class="cart-line-top">
              <strong>${esc(dish.name)}</strong>
              <button class="cart-remove-btn" data-cart-remove="${id}"
                aria-label="${fr ? "Retirer" : "Remove"} ${esc(dish.name)}">🗑</button>
            </div>
            <p class="cart-unit-price">${fcfa(dish.price)}${promoPct(dish)
              ? `<span class="old-price">${fcfa(dish.old_price)}</span>
                 <span class="cart-promo-mini">-${promoPct(dish)} %</span>` : ""}</p>
            <label class="cart-note-label">
              <span>${fr ? "Note pour le restaurant" : "Note for the restaurant"}</span>
              <input type="text" value="${esc(note)}" data-cart-note="${id}"
                maxlength="240" autocomplete="off"
                placeholder="${fr ? "Ex. sans piment" : "E.g. no chilli"}">
            </label>
            <div class="cart-line-foot">
              <span class="qty-ctrl cart-qty" aria-label="${fr ? "Quantité" : "Quantity"}">
                <button data-cart-minus="${id}" aria-label="−">−</button>
                <strong>${qty}</strong>
                <button data-cart-plus="${id}" aria-label="+" ${qty >= 50 ? "disabled" : ""}>+</button>
              </span>
              <span class="cart-line-total">${fcfa(dish.price * qty)}</span>
            </div>
          </div>
        </div>`).join("")}
      </div>

      <p class="cart-mode-title">${fr ? "Comment tu reçois ta commande ?" : "How do you get your order?"}</p>
      <div class="cart-mode" role="group" aria-label="${fr ? "Retrait ou livraison" : "Pickup or delivery"}">
        <button class="${mode === "retrait" ? "active" : ""}" aria-pressed="${mode === "retrait"}"
          data-cart-mode="${rid}:retrait">🏃 ${fr ? "Récupérer moi-même" : "Pick it up myself"}<small>${fr ? "Retrait · 0 FCFA" : "Pickup · 0 FCFA"}</small></button>
        <button class="${mode === "livraison" ? "active" : ""}" aria-pressed="${mode === "livraison"}"
          data-cart-mode="${rid}:livraison" ${r.delivery_enabled ? "" : "disabled"}>
          🛵 ${t("delivery")}<small>${r.delivery_enabled
            ? (deliveryFeeOf(r) > 0 ? `+${fcfa(deliveryFeeOf(r))}` : t("free"))
            : (fr ? "non proposée" : "not offered")}</small>
        </button>
      </div>
      ${r.delivery_enabled
        ? `<p class="muted small cart-mode-note">${fr
            ? "Le prix de livraison est fixé par le restaurant. Si tu appuies sur Récupérer moi-même, il disparaît du total."
            : "The delivery price is set by the restaurant. Tap Pick it up myself and it leaves the total."}</p>`
        : `<p class="cart-mode-note is-pickup-only">🏃 ${fr
            ? "Ce restaurant ne propose pas la livraison : retrait seulement, 0 FCFA."
            : "This restaurant does not offer delivery: pickup only, 0 FCFA."}</p>`}

      <div class="coupon-card cart-coupon">
        <div><strong>🎟️ ${t("coupons")}</strong><p>${t("couponsSoon")}</p></div>
        <span class="soon-badge">${t("soon")}</span>
      </div>

      <div class="cart-summary">
        <div class="kv"><span>${t("subtotal")}</span><span>${fcfa(totals.subtotal)}</span></div>
        <div class="kv"><span>${mode === "livraison" ? "🛵 " + t("deliveryFee") : "🏃 " + t("pickup")}</span><span>${mode === "livraison"
          ? (totals.deliveryFee > 0 ? "+" + fcfa(totals.deliveryFee) : t("free")) : "0 FCFA"}</span></div>
        <div class="kv total"><span>${t("total")} ${fr ? "à payer à la réception" : "to pay on receipt"}</span><span>${fcfa(totals.total)}</span></div>
        <p class="cart-pay-note">🛡️ ${fr
          ? "Deux façons de payer, directement au restaurant : 💵 espèces à la réception" +
            (mode === "livraison" ? ", le livreur remet l'argent au restaurant" : ", au comptoir") +
            (paymentInfoOf(r).has
              ? ", ou 📱 maintenant par Mobile Money (" +
                paymentInfoOf(r).methods.map((m) => m.label).join(", ") + ")."
              : ". Ce restaurant n'a pas encore réglé de numéro Mobile Money.") +
            " Zangora ne garde jamais l'argent."
          : "Two ways to pay, directly to the restaurant: 💵 cash on receipt" +
            (mode === "livraison" ? ", the rider gives the money to the restaurant" : ", at the counter") +
            (paymentInfoOf(r).has
              ? ", or 📱 now by Mobile Money (" +
                paymentInfoOf(r).methods.map((m) => m.label).join(", ") + ")."
              : ". This restaurant has not set a Mobile Money number yet.") +
            " Zangora never holds the money."}</p>
      </div>

      ${!status.open ? `<p class="cart-blocked-note">🔒 ${t("closedNoOrder")}
        ${fr ? "Ton panier reste gardé ici." : "Your cart stays saved here."}</p>` : ""}
      ${r.whatsapp ? `<div class="row-gap cart-contact-row">
          <a class="btn" href="tel:${esc(String(r.whatsapp).replace(/[^+\d]/g, ""))}">📞 ${t("call")}</a>
          <a class="btn green" target="_blank" rel="noopener"
            href="https://wa.me/${esc(String(r.whatsapp).replace(/\D/g, ""))}">${t("whatsapp")}</a>
        </div>
        <p class="muted small">${fr
          ? "Ou commande directement ici, dans Zangora : le restaurant reçoit ta commande tout de suite."
          : "Or order directly here in Zangora: the restaurant receives your order right away."}</p>` : ""}
      <button class="btn primary full cart-order-btn" data-checkout="${rid}"
        ${canOrder ? "" : "disabled"}>
        ✓ ${fr ? "Confirmer la commande" : "Confirm order"} · ${fcfa(totals.total)}
      </button>
    </article>`).join("")}

    <div class="cart-sticky-bar">
      <div class="cart-sticky-copy">
        <small>${groupData.length > 1
          ? `${fr ? "D'abord chez" : "First at"} ${esc(stickyGroup.r.name)}`
          : t("total")}</small>
        <strong>${fcfa(stickyGroup.totals.total)}</strong>
      </div>
      <button class="cart-sticky-order" data-checkout="${stickyGroup.rid}"
        ${stickyGroup.canOrder ? "" : "disabled"}>
        ${stickyGroup.canOrder ? t("orderNow")
          : (!stickyGroup.status.open ? t("closed") : t("orderNow"))}
      </button>
    </div>`;
}
function normalizeCheckoutPhone(countryCode, rawPhone) {
  let digits = String(rawPhone || "").replace(/\D/g, "");
  const codeDigits = String(countryCode || "").replace(/\D/g, "");
  // Longueurs nationales : Burkina Faso 8, Côte d'Ivoire 10 (le 0 initial
  // fait partie du numéro), Togo 8.
  const expected = { "+226": 8, "+225": 10, "+228": 8 }[countryCode] || 8;
  if (codeDigits && digits.startsWith(codeDigits) &&
      digits.length === codeDigits.length + expected)
    digits = digits.slice(codeDigits.length);
  if (countryCode !== "+225" && digits.length === expected + 1 && digits.startsWith("0"))
    digits = digits.slice(1);
  return { digits, full: countryCode + digits, valid: digits.length === expected };
}
async function copyTextToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    throw new Error("clipboard unavailable");
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.readOnly = true;
    ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select(); ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (err) {}
    ta.remove();
    return ok;
  }
}
function checkoutErrorMessage(error, fr) {
  const code = String((error && error.code) || "");
  const msg = String((error && error.message) || "").toLowerCase();
  if (!navigator.onLine || msg.includes("failed to fetch") || msg.includes("network"))
    return fr ? "Pas de connexion pour envoyer la commande. Vérifie ton internet, ton panier est toujours là, puis réessaie."
              : "No connection to send the order. Check your internet, your cart is still here, then try again.";
  if (code === "23503")
    return fr ? "Un plat du panier n'est plus disponible chez ce restaurant. Retourne au panier, retire-le, puis réessaie."
              : "A dish in your cart is no longer available at this restaurant. Go back to the cart, remove it, then try again.";
  if (code === "23514" || code === "22P02")
    return fr ? "Une information de la commande n'est pas acceptée. Vérifie ton nom, ton numéro et ton adresse, puis réessaie."
              : "Some order information was not accepted. Check your name, number and address, then try again.";
  if (code === "42501" || msg.includes("row-level security") || msg.includes("permission denied"))
    return fr ? "Le restaurant ne peut pas recevoir de commande pour le moment. Ton panier est gardé, réessaie dans quelques minutes ou appelle le restaurant."
              : "The restaurant cannot receive orders right now. Your cart is saved, try again in a few minutes or call the restaurant.";
  return fr ? "La commande n'a pas pu partir pour le moment. Ton panier est toujours là, vérifie ta connexion puis réessaie."
            : "The order could not be sent right now. Your cart is still here, check your connection then try again.";
}
function openCheckout(restaurantId) {
  const fr = state.lang !== "en";
  const r = restaurantById(restaurantId);
  const lines = cartGroups()[restaurantId] || [];
  if (!r || !lines.length) { renderCart(); return; }
  let mode = cartModeFor(r);
  let totals = cartGroupTotals(lines, r, mode);
  let sharedPositionUrl = "";
  const payInfo = paymentInfoOf(r);
  let payment = "reception";
  let payOperator = payInfo.methods[0] || null;
  const status = openStatus(r);
  if (!status.open) { toast(t("closedNoOrder")); renderCart(); return; }
  const defaultCountry = COUNTRIES.find((c) => c.name === r.country) || COUNTRIES[0];
  const savedCustomer = loadJSON("zangora_customer", {});
  const savedPhone = normalizeCheckoutPhone(defaultCountry.code, savedCustomer.phone || "");

  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>${t("checkout")} — ${esc(r.name)}</h2>
    <p class="muted"><span id="checkoutModeLabel">${mode === "livraison" ? "🛵 " + t("delivery") : "🏃 " + t("pickup")}</span>
      · <span id="checkoutHeadTotal">${fcfa(totals.total)}</span> · ${t("payAtRestaurant")}</p>
    <p class="checkout-simple">${fr
      ? "Choisis d'abord : récupérer toi-même gratuitement, ou te faire livrer. Puis ton nom, ton WhatsApp" + (r.delivery_enabled ? " et ton adresse si c'est une livraison" : "") + ". Puis appuie sur Confirmer."
      : "First choose: pick it up yourself for free, or get it delivered. Then your name, your WhatsApp" + (r.delivery_enabled ? " and your address for delivery" : "") + ". Then tap Confirm."}</p>
    <div class="cart-mode checkout-mode" role="group" aria-label="${fr ? "Retrait ou livraison" : "Pickup or delivery"}">
      <button type="button" class="${mode === "retrait" ? "active" : ""}" data-checkout-mode="retrait"
        aria-pressed="${mode === "retrait"}">🏃 ${fr ? "Récupérer moi-même" : "Pick it up myself"}<small>${fr ? "Retrait · 0 FCFA" : "Pickup · 0 FCFA"}</small></button>
      <button type="button" class="${mode === "livraison" ? "active" : ""}" data-checkout-mode="livraison"
        aria-pressed="${mode === "livraison"}" ${r.delivery_enabled ? "" : "disabled"}>
        🛵 ${t("delivery")}<small>${r.delivery_enabled
          ? (deliveryFeeOf(r) > 0 ? "+" + fcfa(deliveryFeeOf(r)) : t("free"))
          : (fr ? "non proposée" : "not offered")}</small></button>
    </div>
    ${r.delivery_enabled
      ? `<p class="muted small cart-mode-note">${fr
          ? "Le prix de livraison est fixé par le restaurant et ajouté au total seulement en livraison. Pas d'accord ? Appuie sur Récupérer moi-même, il disparaît du prix."
          : "The delivery price is set by the restaurant and added only for delivery. Not happy with it? Tap Pick it up myself and it leaves the price."}</p>`
      : `<p class="cart-mode-note is-pickup-only">🏃 ${fr
          ? "Ce restaurant ne propose pas la livraison : retrait seulement, 0 FCFA."
          : "This restaurant does not offer delivery: pickup only, 0 FCFA."}</p>`}
    <div class="cart-checkout-lines">
      ${lines.map(({ dish, qty, note }) => `<div class="kv">
        <span>${qty} × ${esc(dish.name)}${note ? `<br><small class="muted">📝 ${esc(note)}</small>` : ""}</span>
        <span>${fcfa(dish.price * qty)}</span></div>`).join("")}
      <div class="kv"><span>${fr ? "Produits" : "Items"}</span><span>${fcfa(totals.subtotal)}</span></div>
      <div class="kv"><span id="checkoutFeeLabel">${mode === "livraison" ? "🛵 " + t("deliveryFee") : "🏃 " + t("pickup")}</span>
        <span id="checkoutFeeValue">${mode === "livraison"
          ? (totals.deliveryFee > 0 ? "+" + fcfa(totals.deliveryFee) : t("free")) : "0 FCFA"}</span></div>
      <div class="kv total"><span>${t("total")} ${fr ? "à payer à la réception" : "to pay on receipt"}</span>
        <span id="checkoutTotalValue">${fcfa(totals.total)}</span></div>
    </div>
    <form id="checkoutForm" novalidate>
      <label>${t("yourName")} *
        <input name="name" required autocomplete="name" value="${esc(savedCustomer.name || "")}"
          placeholder="${fr ? "Ex. Aziz" : "E.g. Aziz"}">
      </label>
      <label>${t("yourPhone")} *
        <span class="phone-row">
          <select name="countryCode" class="phone-code" aria-label="${fr ? "Indicatif" : "Country code"}">
            ${COUNTRIES.map((c) => `<option value="${c.code}"
              ${c.code === defaultCountry.code ? "selected" : ""}>${c.code} · ${esc(c.name)}</option>`).join("")}
          </select>
          <input name="phone" required inputmode="tel" autocomplete="tel-national"
            value="${esc(savedPhone.valid ? savedPhone.digits : "")}" placeholder="70 00 00 00">
        </span>
      </label>
      <div id="checkoutAddressBlock" ${mode === "livraison" ? "" : "hidden"}>
        <label>${t("address")} *
          <input name="address" autocomplete="street-address" value="${esc(addressWithoutMapsUrl(savedCustomer.address || ""))}"
            placeholder="${fr ? "Ex. Benogo, près de la pharmacie, maison bleue" : "E.g. Benogo, near the pharmacy, blue house"}">
        </label>
        <p class="muted small">${fr
          ? "Écris ton quartier et un repère facile. Le livreur suivra l'itinéraire sur la carte et t'appellera en arrivant."
          : "Write your neighbourhood and an easy landmark. The rider will follow the map route and call you on arrival."}</p>
        <button class="btn full" type="button" id="sharePositionBtn">📍 ${fr ? "Partager ma position" : "Share my location"}</button>
        <p class="muted small" id="sharePositionStatus" aria-live="polite">${fr
          ? "Optionnel, mais ça aide beaucoup le livreur à te trouver."
          : "Optional, but it really helps the rider find you."}</p>
      </div>
      <p class="cart-mode-title">${fr ? "Comment tu paies ?" : "How do you pay?"}</p>
      <div class="cart-mode checkout-pay-mode" role="group" aria-label="${fr ? "Payer à la réception ou par Mobile Money" : "Pay on receipt or by Mobile Money"}">
        <button type="button" class="active" data-checkout-payment="reception" aria-pressed="true">
          💵 ${fr ? "Payer à la réception" : "Pay on receipt"}
          <small>${fr ? "Espèces au comptoir ou au livreur" : "Cash at the counter or to the rider"}</small></button>
        <button type="button" data-checkout-payment="mobile" aria-pressed="false" ${payInfo.has ? "" : "disabled"}>
          📱 ${fr ? "Payer maintenant par Mobile Money" : "Pay now by Mobile Money"}
          <small>${payInfo.has
            ? payInfo.methods.map((m) => m.label).join(" · ")
            : (fr ? "non proposé par ce restaurant" : "not offered by this restaurant")}</small></button>
      </div>
      ${payInfo.has ? "" : `<p class="muted small cart-mode-note">${fr
        ? "Ce restaurant n'a pas encore réglé de numéro Mobile Money : tu paieras en espèces à la réception."
        : "This restaurant has not set a Mobile Money number yet: you will pay in cash on receipt."}</p>`}
      <div id="checkoutMobileBlock" class="checkout-mobile" hidden>
        <p class="muted small">${fr
          ? "1. Envoie le montant exact au numéro du restaurant. 2. Écris ensuite le code de l'envoi ou ton numéro d'expéditeur. 3. Confirme la commande : le restaurant vérifie ton paiement avant de préparer ou d'envoyer en livraison. L'argent va directement au restaurant, Zangora ne le garde jamais."
          : "1. Send the exact amount to the restaurant's number. 2. Then write the transfer code or your sender number. 3. Confirm the order: the restaurant checks your payment before preparing or sending it out. The money goes directly to the restaurant, Zangora never holds it."}</p>
        ${payInfo.methods.length > 1 ? `<div class="delivery-fee-chips" role="group" aria-label="Mobile Money">
          ${payInfo.methods.map((m, i) => `<button type="button" class="sort-chip ${i === 0 ? "active" : ""}"
            data-pay-operator="${m.key}">${esc(m.label)}</button>`).join("")}
        </div>` : ""}
        <div class="checkout-pay-number">
          <span><strong id="payOperatorLabel">${payOperator ? esc(payOperator.label) : ""}</strong><br>
          <strong class="pay-number" id="payNumberValue">${payOperator ? esc(payOperator.number) : ""}</strong>
          ${payInfo.holder ? `<br><span class="muted small">${fr ? "Titulaire" : "Account name"} : ${esc(payInfo.holder)}</span>` : ""}</span>
          <button class="btn small-btn" type="button" id="copyPayNumber">📋 ${fr ? "Copier le numéro" : "Copy number"}</button>
        </div>
        <div class="kv total"><span>${fr ? "Montant exact à envoyer" : "Exact amount to send"}</span>
          <span id="payAmountValue">${fcfa(totals.total)}</span></div>
        <label>${fr ? "Code de l'envoi ou numéro d'expéditeur *" : "Transfer code or sender number *"}
          <input name="payment_reference" autocomplete="off" maxlength="60"
            placeholder="${fr ? "Ex. code reçu par SMS, ou 70 00 00 00" : "E.g. code received by SMS, or 70 00 00 00"}">
        </label>
        <p class="muted small">🛡️ ${fr
          ? "Ne donne jamais ton code secret Mobile Money à quelqu'un. Le restaurant voit seulement que tu as envoyé l'argent."
          : "Never give your Mobile Money secret code to anyone. The restaurant only sees that you sent the money."}</p>
      </div>
      <details class="checkout-note-details"><summary>${t("note")}</summary>
        <textarea name="note" rows="2" maxlength="300" aria-label="${t("note")}"
          placeholder="${fr ? "Ex. appelle-moi quand c'est prêt" : "E.g. call me when it is ready"}"></textarea>
      </details>
      <p class="form-error" id="checkoutError" role="alert" aria-live="polite" hidden></p>
      <button class="btn primary full cart-order-btn" type="submit" id="checkoutSubmitBtn">
        ✓ ${fr ? "Confirmer la commande" : "Confirm order"} · ${fcfa(totals.total)}
      </button>
      <p class="muted small cart-no-account">${fr
        ? "Sans compte. Garde le code ZG-XXXX après la commande pour suivre ton plat."
        : "No account needed. Keep the ZG-XXXX code after ordering to track your food."}</p>
    </form>`;
  $("#formModal").hidden = false;

  const refreshCheckoutTotals = () => {
    totals = cartGroupTotals(lines, r, mode);
    $("#checkoutModeLabel").textContent = mode === "livraison" ? "🛵 " + t("delivery") : "🏃 " + t("pickup");
    $("#checkoutHeadTotal").textContent = fcfa(totals.total);
    $("#checkoutFeeLabel").textContent = mode === "livraison" ? "🛵 " + t("deliveryFee") : "🏃 " + t("pickup");
    $("#checkoutFeeValue").textContent = mode === "livraison"
      ? (totals.deliveryFee > 0 ? "+" + fcfa(totals.deliveryFee) : t("free")) : "0 FCFA";
    $("#checkoutTotalValue").textContent = fcfa(totals.total);
    $("#checkoutSubmitBtn").textContent =
      "✓ " + (fr ? "Confirmer la commande" : "Confirm order") + " · " + fcfa(totals.total);
    $("#checkoutAddressBlock").hidden = mode !== "livraison";
    const payAmount = $("#payAmountValue");
    if (payAmount) payAmount.textContent = fcfa(totals.total);
    $$("#formSheet [data-checkout-mode]").forEach((b) => {
      const active = b.dataset.checkoutMode === mode;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  };
  $$("#formSheet [data-checkout-mode]").forEach((b) => b.onclick = () => {
    if (b.disabled) return;
    mode = b.dataset.checkoutMode === "livraison" && r.delivery_enabled ? "livraison" : "retrait";
    state.cartModes[r.id] = mode; saveCartModes();
    refreshCheckoutTotals();
    renderCart();
  });
  $$("#formSheet [data-checkout-payment]").forEach((b) => b.onclick = () => {
    if (b.disabled) return;
    payment = b.dataset.checkoutPayment === "mobile" && payInfo.has
      ? "mobile" : "reception";
    $$("#formSheet [data-checkout-payment]").forEach((x) => {
      const active = x.dataset.checkoutPayment === payment;
      x.classList.toggle("active", active);
      x.setAttribute("aria-pressed", String(active));
    });
    const block = $("#checkoutMobileBlock");
    if (block) block.hidden = payment !== "mobile";
    if (payment === "mobile") {
      const ref = formRef();
      if (ref) ref.focus();
    }
  });
  function formRef() {
    return document.querySelector('#checkoutForm [name="payment_reference"]');
  }
  $$("#formSheet [data-pay-operator]").forEach((b) => b.onclick = () => {
    payOperator = payInfo.methods.find((m) => m.key === b.dataset.payOperator) || payOperator;
    $$("#formSheet [data-pay-operator]").forEach((x) =>
      x.classList.toggle("active", x === b));
    if (payOperator) {
      $("#payOperatorLabel").textContent = payOperator.label;
      $("#payNumberValue").textContent = payOperator.number;
    }
  });
  const copyPayBtn = $("#copyPayNumber");
  if (copyPayBtn) copyPayBtn.onclick = async () => {
    if (!payOperator) return;
    const ok = await copyTextToClipboard(payOperator.number);
    copyPayBtn.textContent = ok
      ? "✓ " + (fr ? "Numéro copié" : "Number copied")
      : payOperator.number;
    toast(ok ? (fr ? "Numéro copié : " : "Number copied: ") + payOperator.number
             : (fr ? "Copie ce numéro : " : "Copy this number: ") + payOperator.number);
  };
  const shareBtn = $("#sharePositionBtn");
  if (shareBtn) shareBtn.onclick = () => {
    const statusEl = $("#sharePositionStatus");
    if (!navigator.geolocation) {
      statusEl.textContent = fr
        ? "La position n'est pas disponible sur ce téléphone. Ton adresse écrite suffit, le livreur t'appellera."
        : "Location is not available on this phone. Your written address is enough, the rider will call you.";
      return;
    }
    shareBtn.disabled = true;
    statusEl.textContent = fr ? "Recherche de ta position…" : "Finding your location…";
    navigator.geolocation.getCurrentPosition((pos) => {
      sharedPositionUrl = "https://www.google.com/maps?q=" +
        pos.coords.latitude.toFixed(6) + "," + pos.coords.longitude.toFixed(6);
      shareBtn.disabled = false;
      shareBtn.textContent = "✓ " + (fr ? "Position partagée" : "Location shared");
      statusEl.textContent = fr
        ? "Position ajoutée à ta commande : le livreur ouvrira l'itinéraire directement vers toi."
        : "Location added to your order: the rider will open directions straight to you.";
    }, () => {
      sharedPositionUrl = "";
      shareBtn.disabled = false;
      statusEl.textContent = fr
        ? "Position refusée ou introuvable, ce n'est pas grave : ton adresse écrite suffit, le livreur t'appellera."
        : "Location refused or not found, no problem: your written address is enough, the rider will call you.";
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  };

  $("#checkoutForm").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const f = new FormData(form);
    const name = String(f.get("name") || "").trim();
    const phone = normalizeCheckoutPhone(f.get("countryCode"), f.get("phone"));
    const address = String(f.get("address") || "").trim();
    const fullAddress = mode === "livraison"
      ? [address, sharedPositionUrl ? "📍 Position : " + sharedPositionUrl : ""].filter(Boolean).join(" | ")
      : "";
    const errorBox = $("#checkoutError");
    const showError = (message, selector) => {
      errorBox.textContent = message;
      errorBox.hidden = false;
      const field = selector && form.querySelector(selector);
      if (field) { field.focus(); field.setAttribute("aria-invalid", "true"); }
    };
    $$("input,textarea,select", form).forEach((field) => field.removeAttribute("aria-invalid"));
    errorBox.hidden = true;
    if (name.length < 2)
      return showError(fr ? "Écris ton nom pour que le restaurant te reconnaisse."
        : "Write your name so the restaurant knows you.", "[name=name]");
    if (!phone.valid)
      return showError(fr ? "Vérifie ton numéro WhatsApp : il semble incomplet."
        : "Check your WhatsApp number: it looks incomplete.", "[name=phone]");
    const payReference = String(f.get("payment_reference") || "").trim();
    if (payment === "mobile" && payReference.length < 4)
      return showError(fr
        ? "Envoie d'abord le montant exact au numéro du restaurant, puis écris le code de l'envoi ou ton numéro d'expéditeur. Sinon, choisis Payer à la réception."
        : "First send the exact amount to the restaurant's number, then write the transfer code or your sender number. Otherwise, choose Pay on receipt.",
        "[name=payment_reference]");
    if (mode === "livraison" && address.length < 5)
      return showError(fr ? "Écris ton adresse de livraison : quartier + repère, par exemple « Benogo, près de la pharmacie ». Tu peux aussi partager ta position."
        : "Write your delivery address: neighbourhood + landmark, e.g. “Benogo, near the pharmacy”. You can also share your location.", "[name=address]");
    if (!sb) { toast(t("configSoon")); return; }
    if (!openStatus(r).open) {
      showError(t("closedNoOrder"));
      renderCart();
      return;
    }

    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = fr ? "Envoi de la commande…" : "Sending your order…";
    /* IMPORTANT RLS : un client sans compte peut INSÉRER une commande,
       mais il n'a pas le droit de la RELIRE (seuls le restaurant et
       l'admin lisent orders). Donc aucun .select() après l'insert,
       sinon Supabase refuse le retour et la commande semble échouer.
       On génère l'id ici, et le suivi passe par get_order_by_code. */
    const newCode = () => "ZG-" + Array.from(crypto.getRandomValues(new Uint8Array(4)))
      .map((n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("");
    let code = newCode();
    let orderId = null;
    let lastError = null;
    for (let attempt = 0; attempt < 4 && !orderId; attempt++) {
      const candidateId = crypto.randomUUID();
      const { error } = await sb.from("orders").insert({
        id: candidateId,
        restaurant_id: restaurantId, order_code: code,
        customer_name: name, customer_phone: phone.full,
        mode, address: mode === "livraison" ? fullAddress : null,
        note: [orderPaymentNoteSegment(payment, payOperator, payReference),
          String(f.get("note") || "").trim(),
          ...lines.filter((l) => l.note).map((l) => l.dish.name + " : " + l.note)]
          .filter(Boolean).join(" | ") || null,
        subtotal: totals.subtotal, delivery_fee: totals.deliveryFee, total: totals.total
      });
      if (!error) { orderId = candidateId; break; }
      lastError = error;
      console.error("Zangora commande:", error.code || "", error.message || error);
      /* Collision du code ZG-XXXX : nouveau code et on réessaie. */
      if (error.code === "23505") { code = newCode(); continue; }
      break;
    }
    if (!orderId) {
      btn.disabled = false;
      btn.textContent = `✓ ${fr ? "Confirmer la commande" : "Confirm order"} · ${fcfa(totals.total)}`;
      showError(checkoutErrorMessage(lastError, fr));
      return;
    }
    const itemsByKey = new Map();
    lines.forEach(({ dish, qty, note }) => {
      const key = dish.id + "|" + dish.price + "|" + String(note || "").trim();
      const existing = itemsByKey.get(key);
      if (existing) existing.quantity += qty;
      else itemsByKey.set(key, { order_id: orderId, dish_id: dish.id,
        dish_name: dish.name, unit_price: dish.price, quantity: qty });
    });
    const items = [...itemsByKey.values()];
    const { error: itemsError } = await sb.from("order_items").insert(items);
    if (itemsError) {
      console.error("Zangora lignes commande:", itemsError.code || "", itemsError.message || itemsError);
      btn.disabled = false;
      btn.textContent = `✓ ${fr ? "Confirmer la commande" : "Confirm order"} · ${fcfa(totals.total)}`;
      showError(checkoutErrorMessage(itemsError, fr));
      return;
    }

    const orderedLineIds = new Set(lines.map((l) => l.id));
    state.cart = state.cart.filter((x) => !orderedLineIds.has(x.id));
    if (state.cartModes) delete state.cartModes[restaurantId];
    state.lastRemovedCart = null;
    saveCart(); saveCartModes(); updateCartBadge();
    saveJSON("zangora_customer", { name, phone: phone.full, address: mode === "livraison" ? address : (savedCustomer.address || "") });
    state.myOrders = state.myOrders.filter((o) => o.code !== code);
    state.myOrders.unshift({ code, phone: phone.full, restaurant: r.name, restaurantId: r.id, restaurantPhone: r.whatsapp || "", mode, address: mode === "livraison" ? fullAddress : "", total: totals.total, status: "nouvelle", createdAt: new Date().toISOString(),
      payment: payment === "mobile" && payOperator
        ? "mobile:" + payOperator.label : "reception" });
    state.orderStatuses[code] = "nouvelle";
    localStorage.setItem("zangora_my_orders", JSON.stringify(state.myOrders.slice(0, 30)));
    toast(fr ? "Commande envoyée au restaurant" : "Order sent to the restaurant");
    $("#formSheet").innerHTML = `
      <div class="cart-success">
        <div class="cart-success-icon">✅</div>
        <h2>${t("orderPlaced")}</h2>
        <p class="cart-success-code">${code}</p>
        <p class="muted">${fr
          ? "C'est envoyé au restaurant. Garde ce code pour suivre ton plat, tu peux le copier directement :"
          : "Sent to the restaurant. Keep this code to track your food, you can copy it directly:"}</p>
        <div class="order-steps order-steps-client" aria-label="${fr ? "Étapes de la commande" : "Order steps"}">
          ${orderStepsHTML("nouvelle", fr, mode)}
        </div>
        <div class="cart-success-actions">
          <button class="btn primary" id="copyOrderCode">📋 ${fr ? "Copier le code" : "Copy the code"}</button>
          <button class="btn" id="shareOrderCode">↗ ${fr ? "Partager" : "Share"}</button>
        </div>
        <p class="muted small">${payment === "mobile" && payOperator
          ? (fr
            ? "📱 Paiement Mobile Money " + esc(payOperator.label) + " de " + fcfa(totals.total) +
              " à vérifier par le restaurant avant la préparation ou l'envoi en livraison. Garde ton SMS de confirmation."
            : "📱 Mobile Money payment by " + esc(payOperator.label) + " of " + fcfa(totals.total) +
              ", to be checked by the restaurant before preparation or delivery. Keep your confirmation SMS.")
          : (fr
            ? "💵 Tu paieras " + fcfa(totals.total) + " en espèces à la réception" +
              (mode === "livraison" ? ", au livreur, qui remettra l'argent au restaurant." : ", au comptoir du restaurant.") +
              " Appuie sur le gros bouton pour voir l'avancement."
            : "💵 You will pay " + fcfa(totals.total) + " in cash on receipt" +
              (mode === "livraison" ? ", to the rider, who will give the money to the restaurant." : ", at the restaurant counter.") +
              " Tap the big button to see progress.")}</p>
        <button class="btn primary full order-track-big" id="goTrack">👀 ${fr ? "Suivre ma commande" : "Track my order"}</button>
        <button class="btn full" id="stayCart">${fr ? "Retour à l'accueil" : "Back to home"}</button>
      </div>`;
    $("#copyOrderCode").onclick = async (ev) => {
      const ok = await copyTextToClipboard(code);
      ev.currentTarget.textContent = ok
        ? "✓ " + (fr ? "Code copié" : "Code copied")
        : code;
      toast(ok ? (fr ? "Code copié : " : "Code copied: ") + code
               : (fr ? "Copie ce code : " : "Copy this code: ") + code);
    };
    $("#shareOrderCode").onclick = () => shareText(
      (fr ? "Ma commande Zangora " : "My Zangora order ") + code,
      location.origin + location.pathname);
    $("#goTrack").onclick = () => {
      $("#formModal").hidden = true;
      state.orderFilter = "all";
      showView("orders");
    };
    $("#stayCart").onclick = () => { $("#formModal").hidden = true; showView("home"); };
    renderCart();
  };
}


/* ---------- Suivi des commandes ---------- */
const STATUS_STEPS = ["nouvelle", "acceptee", "en_preparation", "prete", "terminee"];
/* Suivi tolérant : le client tape souvent son numéro local (8 chiffres
   au Burkina Faso) alors que la commande est enregistrée avec
   l'indicatif (+226...). On essaie toutes les variantes utiles, donc
   le suivi marche même avant l'exécution de supabase/suivi.sql. */
function normalizeOrderCodeInput(raw) {
  let code = String(raw || "").trim().toUpperCase().replace(/[\s_]+/g, "");
  if (/^[A-Z0-9]{4}$/.test(code)) code = "ZG-" + code;
  else if (/^ZG[A-Z0-9]{4}$/.test(code)) code = "ZG-" + code.slice(2);
  return code;
}
function phoneVariantsForTracking(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  const variants = [];
  const add = (v) => { if (v && !variants.includes(v)) variants.push(v); };
  if (!digits) return variants;
  const localFrom = (code, len) =>
    digits.startsWith(code) && digits.length === code.length + len
      ? digits.slice(code.length) : "";
  const local226 = localFrom("226", 8);
  const local228 = localFrom("228", 8);
  const local225 = localFrom("225", 10);
  if (local226) { add("+226" + local226); add("226" + local226); add(local226); }
  else if (local228) { add("+228" + local228); add("228" + local228); add(local228); }
  else if (local225) { add("+225" + local225); add("225" + local225); add(local225); }
  else if (digits.length === 8) {
    /* Numéro local : Burkina Faso d'abord (lancement), puis Togo. */
    add("+226" + digits); add("226" + digits);
    add("+228" + digits); add("228" + digits);
    add(digits);
  } else if (digits.length === 9 && digits.startsWith("0")) {
    const local = digits.slice(1);
    add("+226" + local); add("226" + local);
    add("+228" + local); add("228" + local);
    add(local); add(digits);
  } else if (digits.length === 10) {
    /* Côte d'Ivoire : 10 chiffres, le 0 initial fait partie du numéro. */
    add("+225" + digits); add("225" + digits); add(digits);
  } else {
    add("+" + digits); add(digits);
  }
  add(String(raw || "").trim());
  return variants;
}
async function fetchOrderByCode(code, phone) {
  if (!sb) return { row: null, error: null };
  const cleanCode = normalizeOrderCodeInput(code);
  let lastError = null;
  for (const variant of phoneVariantsForTracking(phone)) {
    try {
      const { data, error } = await sb.rpc("get_order_by_code",
        { p_code: cleanCode, p_phone: variant });
      if (error) { lastError = error; continue; }
      const row = data && data[0];
      if (row) return { row, error: null };
    } catch (e) { lastError = e; }
  }
  return { row: null, error: lastError };
}
/* Parcours façon AliExpress, adapté aux restaurants et au mode choisi.
   Statuts en base inchangés (nouvelle, acceptee, en_preparation,
   prete, terminee, annulee) : seuls les libellés changent selon le
   mode, donc aucun SQL à exécuter et les anciennes commandes
   s'affichent correctement.
   RETRAIT   : Reçue -> Confirmée -> Prête à récupérer -> Récupérée
   LIVRAISON : Reçue -> Confirmée -> En livraison -> Livrée
   La préparation est OPTIONNELLE (bouton secondaire côté restaurant,
   pour les plats à cuisiner) : une boisson passe directement de
   Confirmée à Prête / En livraison. L'étape Préparation ne
   s'affiche que si le restaurant l'a choisie. */
function orderModeOf(orderOrMode) {
  const mode = typeof orderOrMode === "string"
    ? orderOrMode : (orderOrMode && orderOrMode.mode);
  return mode === "livraison" ? "livraison" : "retrait";
}
function statusLabel(status, mode, fr) {
  const livraison = orderModeOf(mode) === "livraison";
  const labels = fr ? {
    nouvelle: "Commande reçue",
    acceptee: "Confirmée par le restaurant",
    en_preparation: "En préparation",
    prete: livraison ? "En livraison" : "Prête à récupérer",
    terminee: livraison ? "Livrée" : "Récupérée",
    annulee: "Annulée"
  } : {
    nouvelle: "Order received",
    acceptee: "Confirmed by the restaurant",
    en_preparation: "Being prepared",
    prete: livraison ? "Out for delivery" : "Ready for pickup",
    terminee: livraison ? "Delivered" : "Picked up",
    annulee: "Cancelled"
  };
  return labels[status] || status;
}
function orderStepsFor(status, mode, fr) {
  const livraison = orderModeOf(mode) === "livraison";
  const steps = [
    ["nouvelle", fr ? "Reçue" : "Received"],
    ["acceptee", fr ? "Confirmée" : "Confirmed"]
  ];
  /* Préparation seulement si le restaurant l'a choisie. */
  if (status === "en_preparation")
    steps.push(["en_preparation", fr ? "Préparation" : "Preparing"]);
  steps.push(["prete", livraison
    ? (fr ? "En livraison" : "On its way")
    : (fr ? "Prête à récupérer" : "Ready for pickup")]);
  steps.push(["terminee", livraison
    ? (fr ? "Livrée" : "Delivered")
    : (fr ? "Récupérée" : "Picked up")]);
  return steps;
}
function orderNextHint(status, fr, mode) {
  const livraison = orderModeOf(mode) === "livraison";
  const hints = fr ? {
    nouvelle: "Le restaurant a reçu ta commande. Il doit la confirmer.",
    acceptee: livraison
      ? "Commande confirmée par le restaurant. Elle partira bientôt en livraison."
      : "Commande confirmée par le restaurant. On te préviendra quand elle sera prête à récupérer.",
    en_preparation: "Le restaurant prépare ta commande.",
    prete: livraison
      ? "Ton livreur est en route. Garde ton téléphone près de toi."
      : "C'est prêt ! Tu peux venir récupérer ta commande au restaurant.",
    terminee: livraison
      ? "Commande livrée. Merci et bon appétit !"
      : "Commande récupérée. Merci et bon appétit !"
  } : {
    nouvelle: "The restaurant received your order. It still needs to confirm it.",
    acceptee: livraison
      ? "Confirmed by the restaurant. It will go out for delivery soon."
      : "Confirmed by the restaurant. We will tell you when it is ready for pickup.",
    en_preparation: "The restaurant is preparing your order.",
    prete: livraison
      ? "Your rider is on the way. Keep your phone nearby."
      : "It is ready! You can come and pick up your order at the restaurant.",
    terminee: livraison
      ? "Order delivered. Thank you, enjoy your meal!"
      : "Order picked up. Thank you, enjoy your meal!"
  };
  return hints[status] || "";
}
function orderStepsHTML(status, fr, mode) {
  if (status === "annulee")
    return `<p class="order-cancelled">${fr ? "Commande annulée" : "Order cancelled"}</p>`;
  const steps = orderStepsFor(status, mode, fr);
  const idx = Math.max(0, steps.findIndex(([key]) => key === status));
  return steps.map(([, label], i) =>
    `<span class="order-step ${i < idx ? "done" : i === idx ? "current" : ""}">
       <i>${i < idx ? "✓" : i + 1}</i><small>${label}</small></span>`).join("");
}
/* Lignes identiques fusionnées à l'affichage : même plat et même
   prix, quantités additionnées. Les notes restent sur la commande. */
function mergedOrderItems(items) {
  const byKey = new Map();
  (items || []).forEach((i) => {
    const key = String(i.dish_name || "") + "|" + Number(i.unit_price || 0);
    const existing = byKey.get(key);
    if (existing) existing.quantity += Number(i.quantity || 0);
    else byKey.set(key, { dish_name: i.dish_name,
      unit_price: i.unit_price, quantity: Number(i.quantity || 0) });
  });
  return [...byKey.values()];
}
function orderItemsHTML(items) {
  return mergedOrderItems(items).map((i) =>
    `<div class="kv"><span>${i.quantity} × ${esc(i.dish_name)}</span><span>${fcfa(i.unit_price * i.quantity)}</span></div>`).join("");
}
/* Confirmation de réception façon AliExpress. Sans compte, le client
   ne peut pas écrire le statut en base : on garde sa confirmation sur
   son téléphone, sans faux succès, et le restaurant peut toujours
   terminer la commande de son côté. */
function receptionConfirmed(code) {
  const all = loadJSON("zangora_reception_confirmed", {});
  return Boolean(all[normalizeOrderCodeInput(code)]);
}
function confirmReception(code) {
  const all = loadJSON("zangora_reception_confirmed", {});
  all[normalizeOrderCodeInput(code)] = new Date().toISOString();
  saveJSON("zangora_reception_confirmed", all);
}

async function renderOrders() {
  const fr = state.lang !== "en";
  const wanted = ORDER_FILTERS[state.orderFilter || "all"];
  const mine = wanted
    ? state.myOrders.filter((o) => wanted.includes(state.orderStatuses[o.code]))
    : state.myOrders;
  const chip = (key, label) => `<button class="sort-chip ${state.orderFilter === key ? "active" : ""}"
    data-order-filter="${key}">${label}</button>`;
  const filterChips = `<div class="order-filter-chips">
    ${chip("all", fr ? "Toutes" : "All")}${chip("topay", fr ? "À payer" : "To pay")}
    ${chip("preparing", fr ? "En cours" : "In progress")}
    ${chip("ready", fr ? "Prêtes / en livraison" : "Ready / on its way")}
    ${chip("review", fr ? "Ajouter un avis" : "Add a review")}
    ${chip("history", fr ? "Historique" : "History")}</div>`;
  $("#ordersContent").innerHTML = `<p class="orders-intro">${fr
      ? "Ici, tu vois l'avancement de tes commandes. Pas besoin de compte."
      : "Here you can see how your orders are progressing. No account needed."}</p>` + filterChips + `
    ${mine.length ? mine.map((o, i) => `<div class="card" id="myOrder-${i}">
        <div class="kv"><span><strong>${esc(o.restaurant || "")}</strong><br>
          <span class="muted small">${esc(o.code)} · ${fcfa(o.total)}</span>
          <button class="btn copy-code-btn" data-copy-code="${esc(o.code)}">📋 ${fr ? "Copier le code" : "Copy code"}</button></span>
          <span class="status-pill" data-status>…</span></div>
        <div data-track></div>
      </div>`).join("")
      : `<div class="empty"><span class="empty-icon">🧾</span>${state.myOrders.length
          ? (fr ? "Aucune commande dans cette partie pour le moment." : "No order in this section yet.")
          : t("trackHint")}</div>`}
    <div class="card find-order-card">
      <h3 style="margin-top:0">${fr ? "Retrouver une commande" : "Find an order"}</h3>
      <p class="muted small">${fr
        ? "Sur un autre téléphone ? Écris le code reçu après la commande et le numéro WhatsApp utilisé pour commander. Le numéro local suffit, par exemple 70 00 00 00, sans +226."
        : "On another phone? Enter the code you received after ordering and the WhatsApp number used to order. The local number is enough, for example 70 00 00 00, without +226."}</p>
      <form id="findOrderForm" novalidate>
        <label>${fr ? "Code de la commande" : "Order code"}
          <input name="code" required autocomplete="off" autocapitalize="characters"
            placeholder="ZG-AB12"></label>
        <label>${fr ? "Numéro WhatsApp utilisé pour commander" : "WhatsApp number used to order"}
          <input name="phone" required inputmode="tel" autocomplete="tel"
            placeholder="70 00 00 00"></label>
        <button class="btn primary full order-search-big" type="submit">🔎 ${fr ? "Voir ma commande" : "See my order"}</button>
      </form>
      <div id="foundOrder" aria-live="polite"></div>
    </div>`;
  mine.forEach(async (o, i) => {
    const box = $("#myOrder-" + i);
    if (!box || !sb) return;
    const { row } = await fetchOrderByCode(o.code, o.phone);
    if (!row) {
      box.querySelector("[data-status]").textContent = fr ? "À vérifier" : "To check";
      box.querySelector("[data-track]").innerHTML = `<p class="muted small">${fr
        ? "On n'a pas retrouvé cette commande pour le moment. Vérifie ta connexion, puis rouvre Mes commandes."
        : "We could not find this order yet. Check your connection, then reopen My orders."}</p>`;
      return;
    }
    state.orderStatuses[o.code] = row.status;
    box.querySelector("[data-status]").textContent = statusLabel(row.status, row.mode || o.mode, fr);
    box.querySelector("[data-status]").className =
      "status-pill" + (row.status === "terminee" || row.status === "prete" ? " done"
        : row.status === "annulee" ? " cancel" : "");
    /* On garde mode et adresse à jour sur ce téléphone. */
    o.mode = row.mode || o.mode;
    box.querySelector("[data-track]").innerHTML = trackHTML(row, o);
  });
  $("#findOrderForm").onsubmit = async (e) => {
    e.preventDefault();
    if (!sb) { toast(t("configSoon")); return; }
    const f = new FormData(e.target);
    const code = normalizeOrderCodeInput(f.get("code"));
    const phone = String(f.get("phone") || "").trim();
    const box = $("#foundOrder");
    if (!/^ZG-[A-Z0-9]{4}$/.test(code)) {
      box.innerHTML = `<p class="form-error">${fr
        ? "Vérifie le code : il ressemble à ZG-AB12. Tu peux l'écrire en petites lettres, par exemple zg-ab12."
        : "Check the code: it looks like ZG-AB12. Lowercase is fine, for example zg-ab12."}</p>`;
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      box.innerHTML = `<p class="form-error">${fr
        ? "Vérifie le numéro : écris le numéro WhatsApp utilisé pour commander, par exemple 70 00 00 00."
        : "Check the number: enter the WhatsApp number used to order, for example 70 00 00 00."}</p>`;
      return;
    }
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = fr ? "Recherche…" : "Searching…";
    const { row } = await fetchOrderByCode(code, phone);
    btn.disabled = false;
    btn.textContent = "🔎 " + (fr ? "Voir ma commande" : "See my order");
    if (row) {
      /* On garde la commande sur ce téléphone aussi, pour la retrouver
         ensuite sans retaper le code ni le numéro. */
      if (!state.myOrders.some((o) => normalizeOrderCodeInput(o.code) === row.order_code)) {
        const foundRest = state.restaurants.find((x) => x.name === row.restaurant_name);
        state.myOrders.unshift({ code: row.order_code, phone,
          restaurant: row.restaurant_name,
          restaurantId: foundRest ? foundRest.id : "",
          restaurantPhone: foundRest ? (foundRest.whatsapp || "") : "",
          mode: row.mode, total: row.total, status: row.status });
        localStorage.setItem("zangora_my_orders", JSON.stringify(state.myOrders.slice(0, 30)));
      }
      state.orderStatuses[row.order_code] = row.status;
      box.innerHTML = `<div class="found-order-ok">
        <h3>${esc(row.restaurant_name)} — ${esc(row.order_code)}</h3>
        <span class="status-pill">${statusLabel(row.status, row.mode, fr)}</span>${trackHTML(row,
          state.myOrders.find((o) => normalizeOrderCodeInput(o.code) === row.order_code))}</div>`;
    } else {
      box.innerHTML = `<p class="form-error">${fr
        ? "Commande pas retrouvée. Vérifie bien : 1) le code, par exemple ZG-AB12 ; 2) le numéro WhatsApp utilisé pour commander, par exemple 70 00 00 00, avec ou sans +226. Si tu as commandé avec un autre numéro, écris celui-là."
        : "Order not found. Please check: 1) the code, for example ZG-AB12; 2) the WhatsApp number used to order, for example 70 00 00 00, with or without +226. If you ordered with another number, enter that one."}</p>`;
    }
  };
}
function trackHTML(row, localOrder) {
  const fr = state.lang !== "en";
  if (row.status === "annulee")
    return `<p class="muted">${statusLabel("annulee", row.mode, fr)}</p>`;
  const mode = orderModeOf(row.mode || (localOrder && localOrder.mode));
  const livraison = mode === "livraison";
  const rest = (localOrder && localOrder.restaurantId)
    ? restaurantById(localOrder.restaurantId)
    : state.restaurants.find((x) => x.name === row.restaurant_name);
  const restPhone = (localOrder && localOrder.restaurantPhone) ||
    (rest && rest.whatsapp) || "";
  const address = (localOrder && localOrder.address) || row.address || "";
  const confirmed = receptionConfirmed(row.order_code);
  const canConfirm = (row.status === "prete" || row.status === "terminee") && !confirmed;
  return `<div class="order-steps">${orderStepsHTML(row.status, fr, mode)}</div>
    <p class="order-next-hint">${orderNextHint(row.status, fr, mode)}</p>
    <p class="muted small order-mode-line">${livraison
      ? "🛵 " + (fr ? "Livraison" : "Delivery") +
        (addressWithoutMapsUrl(address) ? " · 📍 " + esc(addressWithoutMapsUrl(address)) : "") +
        (mapsUrlFromText(address) ? (fr ? " · position partagée ✓" : " · location shared ✓") : "")
      : "🏃 " + (fr ? "Retrait au restaurant : tu viens récupérer toi-même."
                    : "Pickup at the restaurant: you come and collect it yourself.")}</p>
    ${orderItemsHTML(row.items)}
    <div class="kv"><span>${livraison ? "🛵 " + t("deliveryFee") : "🏃 " + t("pickup")}</span>
      <span>${livraison
        ? (Number(row.delivery_fee) > 0 ? "+" + fcfa(row.delivery_fee) : t("free"))
        : "0 FCFA"}</span></div>
    <div class="kv total"><span>${t("total")} ${localOrder && String(localOrder.payment || "").startsWith("mobile:")
      ? (fr ? "payé par Mobile Money " + esc(String(localOrder.payment).slice(7)) + ", à vérifier par le restaurant"
            : "paid by Mobile Money " + esc(String(localOrder.payment).slice(7)) + ", to be checked by the restaurant")
      : (fr ? "à payer à la réception, en espèces" : "to pay on receipt, in cash")}</span><span>${fcfa(row.total)}</span></div>
    ${localOrder && String(localOrder.payment || "").startsWith("mobile:")
      ? `<p class="muted small">📱 ${fr
          ? "Garde ton SMS de confirmation Mobile Money. Le restaurant vérifie ton paiement avant de préparer ou d'envoyer en livraison."
          : "Keep your Mobile Money confirmation SMS. The restaurant checks your payment before preparing or sending it out."}</p>`
      : `<p class="muted small">💵 ${fr
          ? (livraison ? "Prépare les espèces pour le livreur, il remettra l'argent au restaurant."
                       : "Prépare les espèces pour le comptoir quand tu récupères.")
          : (livraison ? "Have cash ready for the rider, who will give the money to the restaurant."
                       : "Have cash ready for the counter when you pick up.")}</p>`}
    ${confirmed ? `<p class="reception-thanks">✅ ${fr
      ? "Réception confirmée sur ce téléphone. Merci, bon appétit !"
      : "Receipt confirmed on this phone. Thank you, enjoy your meal!"}</p>` : ""}
    ${canConfirm ? `<button class="btn primary full confirm-reception-btn"
      data-confirm-reception="${esc(row.order_code)}">✅ ${fr
      ? "Confirmer la réception" : "Confirm receipt"}</button>
      <p class="muted small">${fr
        ? (livraison ? "Appuie seulement quand le livreur t'a remis ta commande."
                     : "Appuie seulement quand tu as récupéré ta commande.")
        : (livraison ? "Tap only when the rider has handed you your order."
                     : "Tap only when you have picked up your order.")}</p>` : ""}
    <div class="row-gap">
      ${restPhone ? `<a class="btn small-btn" href="tel:${esc(String(restPhone).replace(/[^\d+]/g, ""))}">📞 ${fr ? "Appeler le restaurant" : "Call the restaurant"}</a>` : ""}
      ${(confirmed || row.status === "terminee") && rest
        ? `<button class="btn small-btn" data-review="${rest.id}">✏️ ${t("writeReview")}</button>` : ""}
    </div>`;
}

/* ---------- Scanner QR : feuille du bas, comme la capture d'Aziz ---------- */
function setScanStatus(message, kind) {
  const el = $("#scanStatus");
  if (!el) return;
  el.textContent = message || "";
  el.hidden = !message;
  el.className = "scan-status" + (kind ? " " + kind : "");
}
function renderScannerText() {
  const search = $("#scanSearch");
  if (search) {
    search.placeholder = t("scanSearchPh");
    search.setAttribute("aria-label", t("scanSearchPh"));
  }
  const close = $("#scanClose");
  if (close) close.setAttribute("aria-label", t("scanClose"));
  const clear = $("#scanSearchClear");
  if (clear) clear.setAttribute("aria-label", t("scanClear"));
  const retry = $("#scanRetry");
  if (retry) retry.textContent = t("scanRetry");
}
function renderScannerList() {
  const list = $("#scanList");
  if (!list) return;
  renderScannerText();
  const q = norm(state.scanQuery.trim());
  const rows = state.restaurants.filter((r) => !q ||
    norm(`${r.name || ""} ${r.quartier || ""} ${r.city || ""} ${r.country || ""}`).includes(q));
  if (!state.restaurants.length) {
    list.innerHTML = `<div class="scan-empty">
      <span aria-hidden="true">🍽️</span>
      <strong>${t("emptyRestaurants")}</strong>
      <small>${t("emptyRestaurantsSub")}</small></div>`;
    return;
  }
  if (!rows.length) {
    list.innerHTML = `<div class="scan-empty">
      <span aria-hidden="true">⌕</span><strong>${t("scanNoResults")}</strong></div>`;
    return;
  }
  list.innerHTML = rows.map((r) => {
    const status = openStatus(r);
    const place = [r.quartier, r.city].filter(Boolean).join(", ");
    const initial = esc((r.name || "Z").trim().charAt(0).toUpperCase() || "Z");
    return `<button class="scan-restaurant" type="button" data-scan-shop="${esc(r.id)}">
      <span class="scan-restaurant-initial" aria-hidden="true">${initial}</span>
      <span class="scan-restaurant-copy">
        <strong>${esc(r.name)}</strong>
        <small>${esc(place)}${place ? " · " : ""}<span class="scan-open-line ${status.open ? "is-open" : "is-closed"}">${esc(status.label)}</span></small>
      </span>
      <span class="scan-restaurant-arrow" aria-hidden="true">›</span>
    </button>`;
  }).join("");
}
function openScanner() {
  const modal = $("#scanModal"), sheet = $("#scanSheet");
  if (!modal || !sheet) return;
  state.scanOpen = true;
  state.scanHandled = false;
  state.scanLastUnknown = "";
  state.scanLastUnknownAt = 0;
  sheet.style.transform = "";
  sheet.classList.remove("closing", "dragging");
  modal.hidden = false;
  document.body.classList.add("scan-locked");
  renderScannerList();
  requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add("open")));
  startScan();
}
function closeScanner() {
  const modal = $("#scanModal"), sheet = $("#scanSheet");
  if (!modal || modal.hidden) { stopScan(); return; }
  state.scanOpen = false;
  stopScan();
  sheet.classList.remove("dragging");
  sheet.style.transform = ""; // laisse la classe closing faire redescendre la feuille
  sheet.classList.add("closing");
  modal.classList.remove("open");
  document.body.classList.remove("scan-locked");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  setTimeout(() => {
    if (!state.scanOpen) {
      modal.hidden = true;
      sheet.classList.remove("closing", "dragging");
      sheet.style.transform = "";
    }
  }, reduced ? 0 : 280);
}
async function startScan() {
  if (state.scanStream || state.scanStarting) return;
  const video = $("#scanVideo"), box = $("#scanCameraBox"), retry = $("#scanRetry");
  if (!video || !box) return;
  retry.hidden = true;
  box.classList.remove("camera-ready", "camera-error");
  if (!window.isSecureContext || !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function") {
    box.classList.add("camera-error");
    setScanStatus(t("scanUnavailable"), "error");
    return;
  }
  state.scanStarting = true;
  setScanStatus(t("scanStarting"));
  try {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" },
                 width: { ideal: 1280 }, height: { ideal: 960 } }
      });
    } catch (e) {
      if (e && (e.name === "OverconstrainedError" || e.name === "NotFoundError"))
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      else throw e;
    }
    if (!state.scanOpen) { // fermé pendant la demande de permission
      stream.getTracks().forEach((tr) => tr.stop());
      return;
    }
    state.scanStream = stream;
    video.srcObject = stream;
    await video.play();
    box.classList.add("camera-ready");
    setScanStatus(t("scanAim"));
    scheduleScanDetection(250);
  } catch (e) {
    if (state.scanOpen) {
      box.classList.add("camera-error");
      const denied = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setScanStatus(t(denied ? "scanDenied" : "scanUnavailable"), "error");
      retry.hidden = false;
    }
  } finally {
    state.scanStarting = false;
  }
}
function stopScan() {
  clearTimeout(state.scanTimer);
  state.scanTimer = null;
  state.scanDetecting = false;
  if (state.scanStream) state.scanStream.getTracks().forEach((tr) => tr.stop());
  state.scanStream = null;
  const video = $("#scanVideo"), box = $("#scanCameraBox");
  if (video) { try { video.pause(); } catch (e) {} video.srcObject = null; }
  if (box) box.classList.remove("camera-ready");
}
function scheduleScanDetection(delay) {
  clearTimeout(state.scanTimer);
  if (!state.scanOpen || !state.scanStream || state.scanHandled) return;
  state.scanTimer = setTimeout(detectScanFrame, delay == null ? 140 : delay);
}
async function detectScanFrame() {
  const video = $("#scanVideo");
  if (!state.scanOpen || !state.scanStream || state.scanHandled || !video) return;
  if (state.scanDetecting || video.readyState < 2 || !video.videoWidth) {
    scheduleScanDetection(160); return;
  }
  state.scanDetecting = true;
  let value = "";
  try {
    if ("BarcodeDetector" in window) {
      if (!detectScanFrame.detector) {
        try { detectScanFrame.detector = new BarcodeDetector({ formats: ["qr_code"] }); }
        catch (e) { detectScanFrame.detector = null; detectScanFrame.noNative = true; }
      }
      if (detectScanFrame.detector && !detectScanFrame.noNative) {
        try {
          const codes = await detectScanFrame.detector.detect(video);
          if (codes && codes.length) value = codes[0].rawValue || "";
        } catch (e) { detectScanFrame.noNative = true; } // repli jsQR ci-dessous
      }
    }
    if (!value && typeof window.jsQR === "function") {
      const canvas = $("#scanCanvas");
      const scale = Math.min(1, 720 / video.videoWidth);
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = window.jsQR(image.data, image.width, image.height,
        { inversionAttempts: "attemptBoth" });
      if (code && code.data) value = code.data;
    }
  } catch (e) { /* image pas encore prête : on réessaie */ }
  state.scanDetecting = false;
  if (!state.scanOpen || state.scanHandled) return;
  if (value) handleScannedValue(value);
  else scheduleScanDetection(140);
}
function restaurantFromScanValue(value) {
  const v = String(value || "").trim();
  if (!v) return null;
  let id = v;
  try {
    const url = new URL(v, window.location.href);
    id = url.searchParams.get("r") || url.searchParams.get("restaurant") ||
         url.searchParams.get("restaurant_id") || "";
    if (!id) {
      const parts = url.pathname.split("/").filter(Boolean);
      const known = parts.find((part) => state.restaurants.some((r) => r.id === part));
      id = known || "";
    }
  } catch (e) { /* code brut ci-dessous */ }
  return state.restaurants.find((r) => r.id === id) ||
         state.restaurants.find((r) => r.id === v) ||
         state.restaurants.find((r) => norm(r.name) === norm(v)) || null;
}
function handleScannedValue(value) {
  const r = restaurantFromScanValue(value);
  if (r) {
    state.scanHandled = true;
    if (navigator.vibrate) navigator.vibrate(60);
    closeScanner();
    openShop(r.id);
    return true;
  }
  const now = Date.now();
  if (value !== state.scanLastUnknown || now - state.scanLastUnknownAt > 3000) {
    state.scanLastUnknown = value;
    state.scanLastUnknownAt = now;
    setScanStatus(t("scanUnknown"), "warning");
  }
  scheduleScanDetection(650); // on continue de scanner
  return false;
}
function handleScanValue(value) { // compatibilité anciens appels
  const r = restaurantFromScanValue(value);
  if (r) { closeScanner(); openShop(r.id); return true; }
  toast(t("shopNotFound"));
  return false;
}
function initScanner() {
  const modal = $("#scanModal"), sheet = $("#scanSheet");
  if (!modal || !sheet) return;
  $("#scanClose").onclick = closeScanner;
  $("#scanRetry").onclick = startScan;
  modal.addEventListener("click", (e) => { if (e.target === modal) closeScanner(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && state.scanOpen) closeScanner();
  });
  const search = $("#scanSearch"), clear = $("#scanSearchClear");
  search.addEventListener("input", () => {
    state.scanQuery = search.value;
    clear.hidden = !search.value;
    renderScannerList();
  });
  clear.onclick = () => {
    search.value = ""; state.scanQuery = ""; clear.hidden = true;
    renderScannerList(); search.focus();
  };
  $("#scanList").addEventListener("click", (e) => {
    const row = e.target.closest("[data-scan-shop]");
    if (!row) return;
    closeScanner();
    openShop(row.dataset.scanShop);
  });
  // Glisser la feuille vers le bas pour fermer (zone du haut seulement,
  // pour ne pas gêner le défilement de la liste).
  const dragZone = $("#scanDragZone");
  let dragStartY = null, dragY = 0;
  dragZone.addEventListener("pointerdown", (e) => {
    dragStartY = e.clientY; dragY = 0;
    sheet.classList.add("dragging");
    dragZone.setPointerCapture(e.pointerId);
  });
  dragZone.addEventListener("pointermove", (e) => {
    if (dragStartY === null) return;
    dragY = Math.max(0, e.clientY - dragStartY);
    sheet.style.transform = `translateY(${dragY}px)`;
  });
  const endDrag = () => {
    if (dragStartY === null) return;
    const shouldClose = dragY > 90;
    dragStartY = null; dragY = 0;
    sheet.classList.remove("dragging");
    if (shouldClose) closeScanner();
    else sheet.style.transform = "";
  };
  dragZone.addEventListener("pointerup", endDrag);
  dragZone.addEventListener("pointercancel", endDrag);
}

/* ---------- Comptes (Supabase Auth : Google réel + email) ---------- */
async function refreshSession() {
  if (!sb) { state.user = null; state.myRestaurant = null; return; }
  const { data } = await sb.auth.getSession();
  state.user = data.session ? data.session.user : null;
  state.myRestaurant = null;
  state.myDishes = [];
  if (state.user) {
    const { data: rests } = await sb.from("restaurants")
      .select("*").eq("owner_id", state.user.id).limit(1);
    if (rests && rests.length) {
      state.myRestaurant = rests[0];
      /* Après confirmation d'un changement d'email, l'adresse du
         restaurant suit automatiquement la nouvelle adresse du compte. */
      if (state.user.email && state.myRestaurant.owner_email !== state.user.email) {
        const { error: syncError } = await sb.from("restaurants")
          .update({ owner_email: state.user.email }).eq("id", state.myRestaurant.id);
        if (!syncError) state.myRestaurant.owner_email = state.user.email;
      }
      const { data: dishes } = await sb.from("dishes")
        .select("*").eq("restaurant_id", state.myRestaurant.id)
        .order("created_at", { ascending: false });
      state.myDishes = dishes || [];
      startOrderPolling();
    }
  }
}
const isAdmin = () => Boolean(state.user && CFG.ADMIN_EMAIL &&
  state.user.email && state.user.email.toLowerCase() === CFG.ADMIN_EMAIL.toLowerCase());


/* Entrée restaurant unique : aucun bouton mort, dans les 3 cas.
   Visiteur -> inscription Google/email ; connecté sans restaurant
   (y compris Aziz l'administrateur) -> suite d'inscription ;
   avec restaurant -> son compte restaurant en accordéon. */
function openRestaurantFlow() {
  if (state.myRestaurant) { showView("restaurant"); return; }
  if (state.user) {
    $("#authModal").hidden = false;
    renderRestaurantForm(`<button class="sheet-close" data-close aria-label="×">×</button>
      <div style="text-align:center">${logoSVG(58)}<h2>${t("welcome")}</h2></div>`,
      state.lang !== "en");
    return;
  }
  openAuth("signup");
}

/* Première visite : feuille de bienvenue douce, une seule fois. */
const WELCOME_KEY = "zangora_welcome_seen_at";
function maybeShowWelcome() {
  if (state.user || state.myRestaurant) return;
  if (new URLSearchParams(window.location.search).get("r")) return;
  let seenAt = 0;
  try { seenAt = Number(localStorage.getItem(WELCOME_KEY) || 0); } catch (e) {}
  if (seenAt && Date.now() - seenAt < 7 * 24 * 3600 * 1000) return;
  let shown = false;
  const show = () => {
    if (shown || state.user) return;
    shown = true;
    window.removeEventListener("scroll", onScroll);
    openWelcomeSheet();
  };
  const onScroll = () => { if (window.scrollY > 240) show(); };
  window.addEventListener("scroll", onScroll, { passive: true });
  setTimeout(show, 3500);
}
function closeWelcome() {
  try { localStorage.setItem(WELCOME_KEY, String(Date.now())); } catch (e) {}
  const m = $("#welcomeModal"); if (m) m.hidden = true;
}
function openWelcomeSheet() {
  const fr = state.lang !== "en";
  let modal = $("#welcomeModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "welcomeModal"; modal.className = "modal welcome-modal";
    modal.innerHTML = `<div class="modal-sheet welcome-sheet" role="dialog" aria-modal="true"></div>`;
    document.body.appendChild(modal);
    modal.addEventListener("click", (e) => { if (e.target === modal) closeWelcome(); });
  }
  modal.querySelector(".welcome-sheet").innerHTML = `
    <button class="sheet-close" id="welcomeClose" aria-label="×">×</button>
    <div class="welcome-logo">${logoSVG(64)}</div>
    <h2>${fr ? "Bienvenue sur Zangora" : "Welcome to Zangora"}</h2>
    <p class="muted">${fr
      ? "Tous les goûts, les meilleurs prix. Cherche quoi manger chez les restaurants près de toi et commande sans compte. Restaurant ? Ta boutique en ligne est gratuite jusqu'au " + FREE_UNTIL + "."
      : "All tastes, the best prices. Search what to eat at restaurants near you and order with no account. Run a restaurant? Your online shop is free until March 31, 2027."}</p>
    <button class="btn primary full" id="welcomeSignup">${fr ? "S'inscrire gratuitement" : "Sign up for free"}</button>
    <button class="btn full" id="welcomeLogin">${fr ? "Se connecter" : "Log in"}</button>
    <button class="btn green full" id="welcomeRestaurant">🏪 ${fr ? "Je suis un restaurant" : "I run a restaurant"}</button>
    <button class="link-btn welcome-later" id="welcomeLater">${fr ? "Plus tard" : "Later"}</button>`;
  modal.hidden = false;
  $("#welcomeClose").onclick = closeWelcome;
  $("#welcomeLater").onclick = closeWelcome;
  $("#welcomeSignup").onclick = () => { closeWelcome(); openAuth("signup"); };
  $("#welcomeLogin").onclick = () => { closeWelcome(); openAuth("login"); };
  $("#welcomeRestaurant").onclick = () => { closeWelcome(); openRestaurantFlow(); };
}

function openAuth(mode) {
  if (!sb) { toast(t("configSoon")); return; }
  const fr = state.lang !== "en";
  let step = 1;
  const totalSteps = mode === "signup" ? 3 : 2;
  const render = () => {
    const head = `
      <button class="sheet-close" data-close aria-label="×">×</button>
      <div style="text-align:center">${logoSVG(58)}
        <h2>${mode === "signup" ? t("signup") : t("login")}</h2>
        <p class="muted small">${fr ? "Étape" : "Step"} ${step} / ${totalSteps}</p></div>
      <div class="step-progress"><i style="width:${(step / totalSteps) * 100}%"></i></div>`;
    if (step === 1) {
      $("#authSheet").innerHTML = head + `
        <button class="google-btn" id="googleBtn"><span class="google-g">G</span>
          ${fr ? "Continuer avec Google" : "Continue with Google"}</button>
        <p class="muted small" style="text-align:center;margin:12px 0">${fr ? "ou" : "or"}</p>
        <button class="choice-card" id="emailChoice">✉️ ${fr ? "Continuer avec mon email" : "Continue with my email"}</button>
        <p class="muted small">${fr
          ? "Ton numéro WhatsApp servira de contact pour ton restaurant. Aucun code ne t'est envoyé par Zangora."
          : "Your WhatsApp number will be your restaurant contact. Zangora sends you no code."}</p>`;
      $("#googleBtn").onclick = async () => {
        const { error } = await sb.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: window.location.origin + window.location.pathname }
        });
        if (error) toast(t("error"));
      };
      $("#emailChoice").onclick = () => { step = 2; render(); };
    } else if (step === 2) {
      $("#authSheet").innerHTML = head + `
        <form id="authForm">
          ${mode === "signup" ? `<label>${fr ? "Nom du responsable" : "Owner name"} *
            <input name="owner_name" required autocomplete="name"></label>` : ""}
          <label>Email *<input name="email" type="email" required autocomplete="email"></label>
          <label>${fr ? "Mot de passe" : "Password"} *
            <input name="password" type="password" required minlength="6"
              autocomplete="${mode === "signup" ? "new-password" : "current-password"}"></label>
          <button class="btn primary full" type="submit">
            ${mode === "signup" ? t("signup") : t("login")}</button>
        </form>
        <button class="link-btn" id="authBack">← ${t("back")}</button>`;
      $("#authBack").onclick = () => { step = 1; render(); };
      $("#authForm").onsubmit = async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
        if (mode === "signup") {
          localStorage.setItem("zangora_pending_owner", f.get("owner_name") || "");
          const { data, error } = await sb.auth.signUp({
            email: f.get("email"), password: f.get("password") });
          if (error) { btn.disabled = false; toast(error.message); return; }
          if (!data.session) {
            $("#authSheet").innerHTML = head + `<div style="text-align:center;padding:14px 0">
              <div style="font-size:46px">📩</div>
              <h3>${fr ? "Vérifie ton email" : "Check your email"}</h3>
              <p class="muted">${fr
                ? "Supabase t'a envoyé un lien de confirmation. Clique dessus, puis reviens te connecter."
                : "Supabase sent you a confirmation link. Click it, then come back and log in."}</p>
              <button class="btn primary full" data-close>OK</button></div>`;
            return;
          }
          step = 3; render();
        } else {
          const { error } = await sb.auth.signInWithPassword({
            email: f.get("email"), password: f.get("password") });
          if (error) { btn.disabled = false; toast(error.message); return; }
          await afterAuth();
        }
      };
    } else {
      renderRestaurantForm(head, fr);
    }
  };
  $("#authModal").hidden = false;
  render();
}
function renderRestaurantForm(head, fr) {
  $("#authSheet").innerHTML = head + `
    <h3>${fr ? "Ton restaurant" : "Your restaurant"}</h3>
    <form id="restForm">
      <label>${fr ? "Nom du restaurant" : "Restaurant name"} *<input name="name" required></label>
      <label>${fr ? "Numéro WhatsApp du restaurant" : "Restaurant WhatsApp number"} *
        <input name="whatsapp" required inputmode="tel" placeholder="+226 70 00 00 00"></label>
      <label>${fr ? "Pays" : "Country"}
        <select name="country">${COUNTRIES.map((c) => `<option>${c.name}</option>`).join("")}</select></label>
      <label>${t("city")} *<input name="city" required value="Ouagadougou"></label>
      ${quartierFieldHTML("Benogo", fr)}
      <label>${fr ? "Offre" : "Plan"}
        <select name="plan">
          <option value="essentiel">Essentiel — ${t("free")} ${fr ? "jusqu'au" : "until"} ${FREE_UNTIL}</option>
          <option value="choice">Choice — 4 000 ${t("perMonth")}</option>
          <option value="premium">Premium — 7 000 ${t("perMonth")}</option>
        </select></label>
      <p class="muted small">${fr
        ? "Toutes les offres reçoivent les commandes directement dans Zangora, en retrait et en livraison si tu l'actives. Essentiel (gratuit jusqu'au " + FREE_UNTIL + ", puis 2 000 FCFA/mois) : 1 restaurant, boutique en ligne, 20 plats, commandes directes, QR code en plus pour les tables, boutons Appeler / WhatsApp / Itinéraire. Choice (4 000 FCFA/mois) : plats illimités, offres flash, avis, statistiques de base, équipe de 2. Premium (7 000 FCFA/mois) : tout Choice, équipe de 5, statistiques avancées, mise en avant À la une, support prioritaire, plusieurs établissements. Le patron de Zangora valide les offres payantes."
        : "Every plan receives orders directly in Zangora, for pickup and delivery if you enable it. Essentiel (free until March 31, 2027, then 2,000 FCFA/month): 1 restaurant, online shop, 20 dishes, direct orders, QR code as an extra for tables, Call / WhatsApp / Directions buttons. Choice (4,000 FCFA/month): unlimited dishes, flash deals, reviews, basic statistics, team of 2. Premium (7,000 FCFA/month): all of Choice, team of 5, advanced statistics, featured listing, priority support, several locations. Paid plans are approved by the Zangora owner."}</p>
      <label style="display:flex;gap:8px;align-items:flex-start">
        <input type="checkbox" required style="width:auto;margin-top:3px">
        <span>${fr ? "J'accepte les conditions d'utilisation de Zangora."
                    : "I accept the Zangora terms of use."}</span></label>
      <button class="btn primary full" type="submit">${fr ? "Créer mon restaurant" : "Create my restaurant"}</button>
    </form>`;
  bindQuartierField($("#restForm"), () => {
    const cityInput = $('#restForm input[name="city"]');
    return cityInput ? cityInput.value.trim() : "";
  });
  $("#restForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    await refreshSession();
    if (!state.user) { toast(t("error")); btn.disabled = false; return; }
    const plan = f.get("plan");
    const { error } = await sb.from("restaurants").insert({
      owner_id: state.user.id, owner_email: state.user.email,
      owner_name: localStorage.getItem("zangora_pending_owner") || null,
      name: f.get("name"), whatsapp: f.get("whatsapp"),
      country: f.get("country"), city: f.get("city"),
      quartier: f.get("quartier") || null, plan,
      plan_status: plan === "essentiel" ? "actif" : "en_attente",
      hours: defaultHours()
    });
    if (error) { btn.disabled = false; toast(error.message); return; }
    $("#authModal").hidden = true;
    toast(fr ? "Bienvenue sur Zangora !" : "Welcome to Zangora!");
    await loadData(); await refreshSession(); showView("restaurant");
  };
}
function defaultHours() {
  const h = {};
  for (let d = 1; d <= 7; d++) h[String(d)] = { open: "08:00", close: "22:00", closed: false };
  return h;
}
async function afterAuth() {
  await refreshSession();
  $("#authModal").hidden = true;
  if (state.user && !state.myRestaurant) {
    // Connecté (Google ou email) sans restaurant, administrateur compris :
    // on finit l'inscription restaurant au lieu de ne rien faire.
    openRestaurantFlow();
    return;
  }
  showView(state.myRestaurant ? "restaurant" : "account");
}

/* ---------- Compte client (comme les captures d'Aziz, façon AliExpress) ---------- */
function loadJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; }
  catch (e) { return fallback; }
}
function saveJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} }
function isFavDish(id) { return (state.favorites || []).includes(id); }
function isFollowedRestaurant(id) { return (state.followedRestaurants || []).includes(id); }
function toggleFavDish(id) {
  state.favorites = state.favorites || [];
  const i = state.favorites.indexOf(id);
  if (i >= 0) state.favorites.splice(i, 1); else state.favorites.push(id);
  saveJSON("zangora_favorites", state.favorites);
  toast(i >= 0
    ? homeText("Retiré des favoris", "Removed from favourites")
    : homeText("Ajouté aux favoris ♡", "Added to favourites ♡"));
  renderHome();
  if (!$("#view-account").hidden) renderAccount();
  if (!$("#legalModal").hidden && $("#legalSheet").dataset.kind === "favorites") openInfoSheet("favorites");
}
function toggleFollowRestaurant(id) {
  state.followedRestaurants = state.followedRestaurants || [];
  const i = state.followedRestaurants.indexOf(id);
  if (i >= 0) state.followedRestaurants.splice(i, 1); else state.followedRestaurants.push(id);
  saveJSON("zangora_followed_restaurants", state.followedRestaurants);
  toast(i >= 0
    ? homeText("Restaurant retiré des suivis", "Restaurant unfollowed")
    : homeText("Restaurant suivi ♡", "Restaurant followed ♡"));
  if (!$("#view-shop").hidden) openShop(id);
  if (!$("#view-account").hidden) renderAccount();
  if (!$("#legalModal").hidden && $("#legalSheet").dataset.kind === "followed") openInfoSheet("followed");
}
/* Statuts réels des commandes suivies sur ce téléphone (code + numéro). */
let orderStatusFetchAt = 0;
async function refreshMyOrderStatuses() {
  if (!sb || !state.myOrders.length) return;
  if (Date.now() - orderStatusFetchAt < 20000) return;
  orderStatusFetchAt = Date.now();
  let changed = false;
  await Promise.all(state.myOrders.slice(0, 20).map(async (o) => {
    try {
      const { row } = await fetchOrderByCode(o.code, o.phone);
      if (row && state.orderStatuses[o.code] !== row.status) {
        state.orderStatuses[o.code] = row.status; changed = true;
      }
    } catch (e) { /* on garde l'ancien statut connu */ }
  }));
  if (changed && !$("#view-account").hidden) renderAccount();
  return changed;
}
const ORDER_FILTERS = {
  all: null,
  topay: ["prete"],
  preparing: ["nouvelle", "acceptee", "en_preparation"],
  ready: ["prete"],
  review: ["terminee"],
  history: ["terminee", "annulee"]
};
function orderCountFor(filter) {
  const wanted = ORDER_FILTERS[filter];
  if (!wanted) return state.myOrders.length;
  return state.myOrders.filter((o) => wanted.includes(state.orderStatuses[o.code])).length;
}
function openOrdersFiltered(filter) {
  state.orderFilter = filter || "all";
  showView("orders");
}


/* ---------- Email du compte : visible et modifiable ---------- */
function accountEmail() {
  return state.user && state.user.email ? state.user.email : "";
}
function authProviders() {
  const user = state.user || {};
  const fromMeta = (user.app_metadata && (user.app_metadata.providers ||
    (user.app_metadata.provider ? [user.app_metadata.provider] : []))) || [];
  const fromIdentities = (user.identities || []).map((i) => i && i.provider).filter(Boolean);
  return [...new Set([...fromMeta, ...fromIdentities].map((x) => String(x).toLowerCase()))];
}
function isGoogleAccount() { return authProviders().includes("google"); }
function hasPasswordAccount() { return authProviders().includes("email"); }
function accountEmailLineHTML(fr) {
  if (state.user) {
    return `<button type="button" class="acc-email-line" data-change-email
      aria-label="${fr ? "Email du compte, appuyer pour le changer" : "Account email, tap to change it"}">
      <span aria-hidden="true">✉️</span><span class="acc-email-text">${esc(accountEmail() || (fr ? "Email non renseigné" : "No email on file"))}</span>
      <span class="acc-email-change">${fr ? "Changer" : "Change"}</span></button>`;
  }
  return `<button type="button" class="acc-email-line" data-email-login>
    <span aria-hidden="true">✉️</span><span class="acc-email-text">${fr
      ? "Connecte-toi pour voir l'email de ton compte"
      : "Log in to see your account email"}</span>
    <span class="acc-email-change">${fr ? "Se connecter" : "Log in"}</span></button>`;
}
function friendlyEmailError(error, fr) {
  const raw = String((error && (error.message || error.code)) || "").toLowerCase();
  if (/already|exists|registered|in use|taken|duplicate/.test(raw)) {
    return fr ? "Cet email est déjà utilisé par un autre compte. Essaie une autre adresse."
              : "This email is already used by another account. Try another address.";
  }
  if (/invalid|format|valid email/.test(raw)) {
    return fr ? "Cette adresse email n'est pas valide. Vérifie-la doucement, par exemple nom@exemple.com."
              : "This email address is not valid. Check it carefully, for example name@example.com.";
  }
  if (/session|jwt|token|not authenticated|unauthorized|auth session missing|refresh/.test(raw)) {
    return fr ? "Ta session a expiré. Déconnecte-toi, reconnecte-toi, puis réessaie de changer l'email."
              : "Your session has expired. Log out, log back in, then try changing your email again.";
  }
  if (/password|credentials|login/.test(raw)) {
    return fr ? "Le mot de passe actuel n'est pas correct. Réessaie doucement."
              : "The current password is not correct. Try again carefully.";
  }
  if (/rate|too many|limit/.test(raw)) {
    return fr ? "Trop de demandes en peu de temps. Attends quelques minutes, puis réessaie."
              : "Too many requests in a short time. Wait a few minutes, then try again.";
  }
  if (/same|different/.test(raw)) {
    return fr ? "C'est déjà l'email de ton compte. Écris une nouvelle adresse différente."
              : "That is already your account email. Enter a different new address.";
  }
  return fr ? "Le changement d'email n'a pas pu se faire. Vérifie ta connexion et réessaie."
            : "The email change could not be completed. Check your connection and try again.";
}
function openChangeEmailSheet() {
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  if (!sb) { toast(t("configSoon")); return; }
  if (!state.user) {
    $("#legalModal").hidden = true;
    openAuth("login");
    toast(L("Connecte-toi d'abord pour voir et changer l'email de ton compte.",
            "Log in first to see and change your account email."));
    return;
  }
  const current = accountEmail();
  const google = isGoogleAccount();
  const passwordAccount = hasPasswordAccount();
  $("#legalModal").hidden = true;
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>✉️ ${L("Changer mon email", "Change my email")}</h2>
    <div class="email-current-card">
      <span>${L("Email actuel de ton compte", "Current account email")}</span>
      <strong>${esc(current || L("Email non renseigné", "No email on file"))}</strong>
      ${google ? `<small>${L("Cet email vient de ton compte Google.",
                              "This email comes from your Google account.")}</small>` : ""}
    </div>
    <p class="muted">${google
      ? L("Ton email vient de Google. Si tu demandes une nouvelle adresse ici, un email de confirmation partira à la nouvelle adresse. L'adresse actuelle reste valable jusqu'à la confirmation. Zangora ne peut pas changer l'adresse dans ton compte Google lui-même.",
          "Your email comes from Google. If you request a new address here, a confirmation email will be sent to the new address. The current address stays valid until confirmation. Zangora cannot change the address inside your Google account itself.")
      : L("Écris ta nouvelle adresse. Un email de confirmation partira à la nouvelle adresse, et l'ancien email reste valable jusqu'à la confirmation.",
          "Enter your new address. A confirmation email will be sent to the new address, and the old email stays valid until confirmation.")}</p>
    <form id="changeEmailForm" novalidate>
      <label>${L("Nouvel email", "New email")} *
        <input name="new_email" type="email" required autocomplete="email"
          inputmode="email" autocapitalize="none" spellcheck="false"
          placeholder="nom@exemple.com"></label>
      <label>${L("Confirme le nouvel email", "Confirm the new email")} *
        <input name="confirm_email" type="email" required autocomplete="email"
          inputmode="email" autocapitalize="none" spellcheck="false"
          placeholder="nom@exemple.com"></label>
      ${passwordAccount ? `<label>${L("Mot de passe actuel", "Current password")} *
        <input name="current_password" type="password" required
          autocomplete="current-password"
          placeholder="${L("Ton mot de passe Zangora actuel", "Your current Zangora password")}"></label>
        <p class="muted small">${L("On te le demande seulement pour vérifier que c'est bien toi. Il n'est jamais affiché ni gardé par Zangora.",
                                   "We ask for it only to check it is really you. It is never shown or kept by Zangora.")}</p>` : ""}
      <p class="form-error" id="changeEmailError" hidden></p>
      <button class="btn primary full" type="submit">${L("Envoyer l'email de confirmation",
                                                          "Send the confirmation email")}</button>
      <button class="btn full" type="button" data-close>${L("Annuler", "Cancel")}</button>
    </form>`;
  $("#formModal").hidden = false;
  const form = $("#changeEmailForm");
  const errorBox = $("#changeEmailError");
  const showError = (message) => {
    errorBox.textContent = message;
    errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    errorBox.hidden = true;
    const f = new FormData(form);
    const newEmail = String(f.get("new_email") || "").trim().toLowerCase();
    const confirmEmail = String(f.get("confirm_email") || "").trim().toLowerCase();
    const password = String(f.get("current_password") || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(newEmail)) {
      showError(L("Cette adresse email n'est pas valide. Vérifie-la doucement, par exemple nom@exemple.com.",
                  "This email address is not valid. Check it carefully, for example name@example.com."));
      return;
    }
    if (newEmail !== confirmEmail) {
      showError(L("Les deux nouvelles adresses ne sont pas les mêmes. Vérifie-les doucement.",
                  "The two new addresses are not the same. Check them carefully."));
      return;
    }
    if (current && newEmail === current.toLowerCase()) {
      showError(L("C'est déjà l'email de ton compte. Écris une nouvelle adresse différente.",
                  "That is already your account email. Enter a different new address."));
      return;
    }
    if (passwordAccount && !password) {
      showError(L("Écris ton mot de passe actuel pour continuer.",
                  "Enter your current password to continue."));
      return;
    }
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = L("Envoi en cours…", "Sending…");
    try {
      if (passwordAccount) {
        const { error: passwordError } = await sb.auth.signInWithPassword({
          email: current, password
        });
        if (passwordError) throw passwordError;
      }
      const { data, error } = await sb.auth.updateUser(
        { email: newEmail },
        { emailRedirectTo: window.location.origin + window.location.pathname }
      );
      if (error) throw error;
      if (data && data.user) state.user = data.user;
      $("#formSheet").innerHTML = `
        <button class="sheet-close" data-close aria-label="×">×</button>
        <div class="email-success">
          <div class="email-success-icon" aria-hidden="true">📩</div>
          <h2>${L("Vérifie ta nouvelle adresse", "Check your new address")}</h2>
          <p>${L("Un email de confirmation partira à :", "A confirmation email will be sent to:")}</p>
          <p class="email-success-address">${esc(newEmail)}</p>
          <p class="muted">${L("Ouvre cet email et appuie sur le lien de confirmation. Ton ancien email reste valable jusqu'à la confirmation. Pense aussi à regarder dans les courriers indésirables.",
                                "Open that email and tap the confirmation link. Your old email stays valid until confirmation. Also check your spam folder.")}</p>
          <button class="btn primary full" type="button" data-close>OK</button>
        </div>`;
      toast(L("Email de confirmation envoyé", "Confirmation email sent"));
      await refreshSession();
      if (!$("#view-account").hidden) renderAccount();
      if (!$("#view-restaurant").hidden && state.myRestaurant) {
        renderRestaurant();
        openAccSection("parametres");
      }
    } catch (error) {
      btn.disabled = false;
      btn.textContent = L("Envoyer l'email de confirmation", "Send the confirmation email");
      showError(friendlyEmailError(error, fr));
    }
  };
  setTimeout(() => {
    const input = form.querySelector("input[name=new_email]");
    if (input) input.focus();
  }, 80);
}

function renderAccount() {
  const fr = state.lang !== "en";
  const fullName = state.user && state.user.user_metadata &&
    (state.user.user_metadata.full_name || state.user.user_metadata.name);
  const displayName = fullName || t("welcome");
  const avatarSource = state.myRestaurant ||
    { name: fullName || (state.user ? state.user.email : "B") };
  const sub = state.myRestaurant
    ? `${state.myRestaurant.name} · ${state.myRestaurant.city}`
    : state.user ? (fr ? "Ton compte Zangora" : "Your Zangora account")
    : fr ? "Commande sans compte, ou crée ton restaurant."
         : "Order with no account, or create your restaurant.";
  const publishedCount = state.myRestaurant
    ? ((state.myDishes && state.myDishes.length)
        ? state.myDishes.filter((d) => d.is_published).length
        : state.dishes.filter((d) => d.restaurant_id === state.myRestaurant.id).length)
    : 0;
  const iconItem = (icon, label, attrs, badge) => `
    <button class="acc-icon-item" ${attrs}>
      <span class="acc-icon-glyph" aria-hidden="true">${icon}${badge ? `<em class="acc-icon-badge">${badge}</em>` : ""}</span>
      <span>${label}</span></button>`;
  const orderItem = (icon, label, filter) =>
    iconItem(icon, label, `data-order-filter="${filter}"`, orderCountFor(filter) || "");
  const scrollRow = (items) => `
    <div class="acc-scroll-row">${items}</div>
    <div class="acc-scroll-dots" aria-hidden="true"><i class="active"></i><i></i></div>`;
  const helpRow = (icon, label, attrs) => `
    <button class="acc-help-row" ${attrs}><span class="acc-help-icon" aria-hidden="true">${icon}</span>
      <span>${label}</span><span class="m-arrow">›</span></button>`;

  const ordersToTreatCard = state.myRestaurant && state.ordersToTreatCount > 0 ? `
    <button class="orders-treat-card" data-open-restaurant-orders>
      <span class="orders-treat-icon" aria-hidden="true">🔔</span>
      <span><strong>${fr ? "Commandes à traiter" : "Orders to handle"} · ${state.ordersToTreatCount}</strong>
      <small>${state.newOrdersCount > 0
        ? (fr ? state.newOrdersCount + " nouvelle(s) à confirmer. Appuie ici, tu arrives directement sur la commande."
              : state.newOrdersCount + " new to confirm. Tap here to go straight to the order.")
        : (fr ? "Appuie ici pour continuer : prête à récupérer ou en livraison, puis récupérée ou livrée."
              : "Tap here to continue: ready for pickup or out for delivery, then picked up or delivered.")}</small></span>
      ${state.newOrdersCount > 0 ? `<em class="orders-treat-badge">${state.newOrdersCount}</em>` : ""}
      <span class="acc-card-arrow" aria-hidden="true">›</span>
    </button>` : "";
  const restaurantCard = state.myRestaurant ? `
    <button class="acc-my-restaurant-card" data-nav-go="restaurant">
      <span class="acc-restaurant-icon" aria-hidden="true">🏪</span>
      <span><strong>${fr ? "Mon restaurant" : "My restaurant"}</strong>
      <small>${esc(state.myRestaurant.name)} · ${fr ? "boutique, plats, commandes, horaires" : "shop, dishes, orders, hours"}</small></span>
      ${state.newOrdersCount > 0 ? `<em class="orders-treat-badge" data-new-orders-badge>${state.newOrdersCount}</em>` : ""}
      <span class="acc-card-arrow" aria-hidden="true">›</span>
    </button>
    <div class="acc-dishes-row">
      <button class="acc-dishes-card" data-action="my-dishes">
        <span class="acc-dishes-icon" aria-hidden="true">🍴</span>
        <span class="acc-dishes-copy"><strong>${fr ? "Mes plats publiés" : "My published dishes"} · ${publishedCount}</strong>
        <small>${fr ? "Entrer voir, modifier ou masquer tes plats" : "View, edit or hide your dishes"}</small></span>
        <span class="acc-card-arrow" aria-hidden="true">›</span>
      </button>
      <button class="acc-shop-card" data-shop="${state.myRestaurant.id}">
        <span aria-hidden="true">🏪</span><strong>${t("myShop")}</strong>
      </button>
    </div>` : `
    <button class="acc-restaurant-card" data-action="restaurant-cta">
      <span class="acc-restaurant-icon" aria-hidden="true">🏪</span>
      <span><strong>${fr ? "Je suis un restaurant" : "I run a restaurant"}</strong>
      <small>${fr ? `Se connecter ou s'inscrire · Gratuit jusqu'au ${FREE_UNTIL}`
                  : "Log in or sign up · Free until March 31, 2027"}</small></span>
      <span class="acc-card-arrow" aria-hidden="true">›</span>
    </button>`;

  const recommended = state.dishes.slice()
    .sort((a, b) => promoPct(b) - promoPct(a)).slice(0, 6);

  $("#accountContent").innerHTML = `
  <div class="account-page">
    <div class="acc-profile">
      ${avatarHTML(avatarSource, true)}
      <div class="acc-profile-copy">
        <h2>${esc(displayName)}</h2>
        <p>${esc(sub)}</p>
        ${accountEmailLineHTML(fr)}
        ${state.myRestaurant ? `<span class="plan-badge">${(PLANS[state.myRestaurant.plan] || PLANS.essentiel).name}</span> ${openBadge(state.myRestaurant)}` : ""}
      </div>
      <div class="acc-profile-actions">
        <button type="button" id="accLangBtn" aria-label="${t("language")}">🌐<small>${state.lang.toUpperCase()}</small></button>
        <button type="button" data-info="settings" aria-label="${t("settings")}">⚙️</button>
        <button type="button" data-info="notifications" aria-label="Notifications">🔔</button>
      </div>
    </div>

    ${!CONFIGURED ? `<div class="card"><strong>${fr ? "Configuration en cours" : "Setup in progress"}</strong>
      <p class="muted">${fr
        ? "Les comptes seront actifs dès que le patron de Zangora aura fini le branchement."
        : "Accounts will go live once the Zangora owner finishes the setup."}</p></div>` : ""}

    ${isAdmin() ? `
    <button class="acc-admin-card" data-nav-go="admin">
      <span class="acc-admin-icon" aria-hidden="true">▦</span>
      <span><strong>${fr ? "Mon tableau administrateur" : "My admin dashboard"}</strong>
      <small>${fr ? "L'écran du patron de Zangora, à part des restaurants · visible par toi seul"
                  : "The Zangora owner's screen, separate from restaurants · only you can see it"}</small></span>
      <span class="acc-card-arrow" aria-hidden="true">›</span>
    </button>` : ""}

    ${ordersToTreatCard}
    ${restaurantCard}

    <button class="acc-trust" data-info="receipt">
      <span aria-hidden="true">🛡️</span>
      <span><strong>${fr ? "Payer à la réception ou par Mobile Money" : "Pay on receipt or by Mobile Money"}</strong>
      ${fr ? "sur toutes les commandes Zangora" : "on every Zangora order"}</span>
      <span class="m-arrow">›</span>
    </button>

    <section class="acc-section">
      <div class="acc-section-head"><h3>${t("myOrders")}</h3>
        <button class="acc-see-all" data-order-filter="all">${fr ? "Voir tout" : "See all"} ›</button></div>
      <div class="acc-icon-row acc-orders-row">
        ${orderItem("🧾", fr ? "À payer" : "To pay", "topay")}
        ${orderItem("🧾", fr ? "En cours" : "In progress", "preparing")}
        ${orderItem("🛵", fr ? "Prêtes / en livraison" : "Ready / on its way", "ready")}
        ${orderItem("✏️", fr ? "Ajouter un avis" : "Add a review", "review")}
        ${orderItem("🕘", fr ? "Historique" : "History", "history")}
      </div>
    </section>

    <section class="acc-section">
      <div class="acc-icon-row">
        ${iconItem("🕘", fr ? "Historique" : "History", 'data-order-filter="history"')}
        ${iconItem("♡", fr ? "Liste de favoris" : "Favourites", 'data-info="favorites"', (state.favorites || []).length || "")}
        ${iconItem("🎟️", fr ? "Coupons" : "Coupons", 'data-info="coupons"')}
        ${iconItem("🏪", fr ? "Restaurants suivis" : "Followed", 'data-info="followed"', (state.followedRestaurants || []).length || "")}
      </div>
    </section>

    <div class="acc-promo-row">
      <div class="acc-promo-card is-grouped">
        <strong>${fr ? "Offres groupées" : "Bundle offers"}</strong>
        <small>${fr ? "Bientôt disponibles" : "Coming soon"}</small>
        <button type="button" data-info="grouped">${fr ? "Découvrir" : "Discover"}</button>
        <span class="acc-promo-bubble" aria-hidden="true">🛒</span>
      </div>
      <div class="acc-promo-card is-coupons">
        <strong>${fr ? "Coupons" : "Coupons"} <em>${t("soon")}</em></strong>
        <small>${fr ? "À gagner, pas pour tout le monde" : "To be earned, not for everyone"}</small>
        <button type="button" data-info="coupons">${fr ? "Voir les coupons" : "See coupons"}</button>
        <span class="acc-promo-bubble" aria-hidden="true">🎁</span>
      </div>
    </div>

    ${state.myRestaurant ? `
    <button class="acc-restaurant-card" data-nav-go="restaurant">
      <span class="acc-restaurant-icon" aria-hidden="true">🏪</span>
      <span><strong>${t("myRestaurant")}</strong>
      <small>${esc(state.myRestaurant.name)} · ${fr ? "commandes, plats, horaires, statistiques"
                                                     : "orders, dishes, hours, statistics"}</small></span>
      <span class="acc-card-arrow" aria-hidden="true">›</span>
    </button>` : ""}

    <button class="acc-assistant-card" data-open-assistant>
      <span class="acc-assistant-icon" aria-hidden="true">💬</span>
      <span><strong>${fr ? "Questions et réponses" : "Questions and answers"}</strong>
      <small>${fr ? "Demande un plat, une promo, un restaurant ouvert…" : "Ask for a dish, a deal, an open restaurant…"}</small></span>
      <span class="acc-card-arrow" aria-hidden="true">›</span>
    </button>

    <section class="acc-section acc-scroll-section">
      ${scrollRow(
        iconItem("🎧", fr ? "Service client" : "Customer service", 'data-info="service"') +
        iconItem("👛", fr ? "Paiement" : "Payment", 'data-info="payment"') +
        iconItem("🎁", "Bonus", 'data-info="bonus"') +
        iconItem("🤲", fr ? "Payer à la réception" : "Pay on receipt", 'data-info="receipt"') +
        iconItem("📍", fr ? "Mes adresses" : "My addresses", 'data-info="addresses"'))}
    </section>
    <section class="acc-section acc-scroll-section">
      ${scrollRow(
        iconItem("🏅", fr ? "Avantages" : "Benefits", 'data-info="benefits"') +
        iconItem("✏️", "Suggestion", 'data-info="suggestion"') +
        iconItem("❓", fr ? "Questions et réponses" : "Questions and answers", "data-open-assistant") +
        iconItem("🛡️", fr ? "Avertissement de sécurité" : "Safety warning", 'data-info="security"') +
        iconItem("ℹ️", "Informations", 'data-info="info"'))}
    </section>

    <section class="acc-section">
      <div class="acc-section-head"><h3>${fr ? "Aide et informations" : "Help and information"}</h3></div>
      <div class="acc-help-list">
        ${helpRow("🧭", fr ? "Aide et contact" : "Help and contact", 'data-info="service"')}
        ${helpRow("📄", t("terms"), 'data-legal="terms"')}
        ${helpRow("🔒", t("privacy"), 'data-legal="privacy"')}
      </div>
    </section>

    ${recommended.length ? `
    <section class="acc-section">
      <div class="acc-section-head"><h3>${fr ? "Vous aimerez aussi" : "You may also like"}</h3></div>
      <div class="dish-grid">${recommended.map((d) => dishCardHTML(d)).join("")}</div>
    </section>` : ""}

    ${CONFIGURED && !state.user ? `
    <button class="btn primary full acc-login-btn" id="accLogin">${t("login")} / ${t("signup")}</button>` : ""}
    ${state.user ? `<button class="btn danger full acc-login-btn" id="accLogout">${t("logout")}</button>` : ""}
    <p class="muted small acc-foot">Zangora · ${t("slogan")}<br>
      ${fr ? "Support bientôt disponible." : "Support coming soon."}</p>
  </div>`;
  const on = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
  on("#accLangBtn", () => { toggleLang(); updateRotatingText(true); updateSearchPlaceholder(true); });
  on("#accLogin", () => openAuth("login"));
  on("#accLogout", async () => {
    if (sb) await sb.auth.signOut();
    state.user = null; state.myRestaurant = null; state.myDishes = [];
    clearInterval(state.pollTimer);
    state.newOrdersCount = 0; state.ordersToTreatCount = 0; state.latestNewOrder = null;
    updateOrderBadges(); hideOrderAlert();
    renderAccount(); renderHome(); toast(t("logout"));
  });
  refreshMyOrderStatuses();
  setupReveal("#view-account");
}
function openAccSection(id) {
  setTimeout(() => {
    $$("#restaurantContent .acc").forEach((a) =>
      a.classList.toggle("open", a.dataset.acc === id));
    const el = $(`#restaurantContent [data-acc="${id}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, 60);
}

/* ---------- Feuilles d'information du compte (honnêtes, sans faux solde) ---------- */
function openInfoSheet(kind) {
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  let body = "";
  const soon = `<span class="soon-badge">${t("soon")}</span>`;
  if (kind === "favorites") {
    const dishes = (state.favorites || []).map(dishById).filter(Boolean);
    body = `<h2>♡ ${L("Liste de favoris", "Favourites")}</h2>` + (dishes.length
      ? `<div class="dish-grid">${dishes.map((d) => dishCardHTML(d)).join("")}</div>`
      : `<div class="empty"><span class="empty-icon">♡</span>
         ${L("Aucun plat favori pour le moment. Appuie sur le cœur d'un plat pour le garder ici.",
             "No favourite dish yet. Tap the heart on a dish to keep it here.")}
         <br><br><button class="btn primary" data-info-go="boutique">${L("Découvrir les restaurants", "Discover restaurants")}</button></div>`);
  } else if (kind === "followed") {
    const rests = (state.followedRestaurants || []).map(restaurantById).filter(Boolean);
    body = `<h2>🏪 ${L("Restaurants suivis", "Followed restaurants")}</h2>` + (rests.length
      ? rests.map((r) => `<div class="acc-follow-row">
          <button class="acc-follow-main" data-shop="${r.id}">${avatarHTML(r)}
            <span><strong>${esc(r.name)}</strong><small>${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)} · ${esc(openStatus(r).label)}</small></span>
            <span class="m-arrow">›</span></button>
          <button class="btn small-btn" data-follow-rest="${r.id}">${L("Ne plus suivre", "Unfollow")}</button>
        </div>`).join("")
      : `<div class="empty"><span class="empty-icon">🏪</span>
         ${L("Tu ne suis aucun restaurant pour le moment. Ouvre une boutique et appuie sur « Suivre ».",
             "You follow no restaurant yet. Open a shop and tap “Follow”.")}
         <br><br><button class="btn primary" data-info-go="boutique">${L("Découvrir les restaurants", "Discover restaurants")}</button></div>`);
  } else if (kind === "addresses") {
    const addresses = state.addresses || [];
    body = `<h2>📍 ${L("Mes adresses", "My addresses")}</h2>
      <p class="muted">${L("Gardées sur ce téléphone, pour aller plus vite à la commande.",
                           "Kept on this phone, to order faster.")}</p>
      ${addresses.length ? addresses.map((a, i) => `<div class="acc-address-row">
          <span><strong>${esc(a.label || L("Adresse", "Address"))}</strong><small>${esc([a.quartier, a.text].filter(Boolean).join(" · "))}</small></span>
          <button class="btn small-btn danger" data-address-delete="${i}">${L("Supprimer", "Delete")}</button>
        </div>`).join("")
        : `<p class="muted">${L("Aucune adresse enregistrée.", "No saved address.")}</p>`}
      <form id="addressForm">
        <label>${L("Nom (ex. Maison, Bureau)", "Name (e.g. Home, Office)")}<input name="label" maxlength="40"></label>
        ${quartierFieldHTML("", fr)}
        <label>${L("Adresse complète", "Full address")} *<input name="text" required maxlength="200"
          placeholder="${L("Rue, repère…", "Street, landmark…")}"></label>
        <button class="btn primary full" type="submit">${L("Enregistrer l'adresse", "Save address")}</button>
      </form>`;
  } else if (kind === "suggestion") {
    body = `<h2>✏️ Suggestion</h2>
      <p class="muted">${L("Une idée pour Zangora ? Écris-la ici. Elle reste gardée sur ce téléphone pour le moment : le support WhatsApp arrive bientôt, rien n'est envoyé sans toi.",
                           "An idea for Zangora? Write it here. It stays on this phone for now: WhatsApp support is coming soon, nothing is sent without you.")}</p>
      <form id="suggestionForm">
        <label>${L("Ta suggestion", "Your suggestion")} *
          <textarea name="text" rows="4" required maxlength="600"></textarea></label>
        <button class="btn primary full" type="submit">${L("Garder ma suggestion", "Save my suggestion")}</button>
      </form>
      <p class="muted small" style="margin-top:10px">${L("Support bientôt disponible.", "Support coming soon.")}</p>`;
  } else if (kind === "settings") {
    body = `<h2>⚙️ ${t("settings")}</h2>
      <h3 class="settings-section-title">${L("Mon compte", "My account")}</h3>
      <div class="menu-list settings-account-list">
        <button class="menu-row" ${state.user ? "data-change-email" : "data-email-login"}>
          <span class="m-icon">✉️</span>
          <span class="m-label">Email<small class="settings-email-value">${state.user
            ? esc(accountEmail() || L("Email non renseigné", "No email on file"))
            : L("Connecte-toi pour voir l'email de ton compte", "Log in to see your account email")}</small></span>
          <span class="m-arrow">›</span></button>
        ${state.user ? `<button class="menu-row" data-change-email>
          <span class="m-icon">↔️</span>
          <span class="m-label">${L("Changer mon email", "Change my email")}
          <small>${isGoogleAccount()
            ? L("Ton email vient de Google · confirmation par email", "Your email comes from Google · confirmation by email")
            : L("Confirmation envoyée à la nouvelle adresse", "Confirmation sent to the new address")}</small></span>
          <span class="m-arrow">›</span></button>` : ""}
      </div>
      <h3 class="settings-section-title">${L("Application", "App")}</h3>
      <div class="menu-list" style="margin-top:0">
        <button class="menu-row" id="settingsLang"><span class="m-icon">🌐</span>
          <span class="m-label">${t("language")}<small>${state.lang === "fr" ? "Français · English" : "English · Français"}</small></span>
          <span class="m-arrow">›</span></button>
        ${state.myRestaurant ? `<button class="menu-row" data-info-go="restaurant"><span class="m-icon">🔔</span>
          <span class="m-label">${L("Son des nouvelles commandes", "New order sound")}
          <small>${state.soundOn ? L("Activé", "On") : L("Coupé", "Off")} · ${L("dans Mon restaurant", "in My restaurant")}</small></span>
          <span class="m-arrow">›</span></button>` : ""}
        <button class="menu-row" data-open-assistant><span class="m-icon">💬</span>
          <span class="m-label">${L("Questions et réponses", "Questions and answers")}</span>
          <span class="m-arrow">›</span></button>
      </div>
      ${state.user
        ? `<button class="btn danger full" id="settingsLogout" style="margin-top:14px">${t("logout")}</button>`
        : `<button class="btn primary full" id="settingsLogin" style="margin-top:14px">${t("login")} / ${t("signup")}</button>`}`;
  } else if (kind === "notifications") {
    body = `<h2>🔔 Notifications</h2>` + (state.myRestaurant
      ? `<p>${L("Les nouvelles commandes de ton restaurant sonnent tant que Zangora est ouvert, et s'affichent dans « Commandes du jour ».",
                "New orders for your restaurant ring while Zangora is open, and appear in “Today's orders”.")}</p>
         <p>${state.ordersToTreatCount
           ? L(state.ordersToTreatCount + " commande(s) à traiter. Appuie sur le bouton, tu arrives directement dessus.",
               state.ordersToTreatCount + " order(s) to handle. Tap the button to go straight to them.")
           : L("Aucune commande à traiter pour le moment.", "No order to handle right now.")}</p>
         <button class="btn primary full" data-open-restaurant-orders>${L("Voir mes commandes", "See my orders")}</button>`
      : state.myOrders.length
        ? `<p>${L("Suis l'avancement de tes commandes dans « Mes commandes ».",
                  "Track your orders in “My orders”.")}</p>
           <button class="btn primary full" data-info-go="orders">${t("myOrders")}</button>`
        : `<div class="empty"><span class="empty-icon">🔔</span>
           ${L("Aucune notification pour le moment.", "No notifications yet.")}</div>`);
  } else {
    const pages = {
      service: ["🎧", L("Service client", "Customer service"),
        L("Le support WhatsApp de Zangora arrive bientôt. En attendant, l'assistant « Questions et réponses » répond tout de suite sur les plats, les restaurants et les commandes, et chaque restaurant peut être appelé ou joint sur WhatsApp depuis sa boutique.",
          "Zangora WhatsApp support is coming soon. Meanwhile, the “Questions and answers” assistant replies right away about dishes, restaurants and orders, and every restaurant can be called or messaged on WhatsApp from its shop."),
        `<button class="btn primary full" data-open-assistant>${L("Ouvrir Questions et réponses", "Open Questions and answers")}</button>`],
      payment: ["👛", L("Paiement", "Payment"),
        L("Deux façons de payer, directement au restaurant : 💵 espèces à la réception, au comptoir ou au livreur qui remet l'argent au restaurant ; ou 📱 maintenant par Mobile Money (Orange Money, Moov Money, Wave) si le restaurant a réglé son numéro : tu envoies le montant exact à son numéro, tu écris le code de l'envoi, le restaurant vérifie et appuie sur Paiement reçu avant de préparer ou d'envoyer. Zangora ne garde jamais l'argent et ne demande jamais ta carte bancaire ni ton code secret.",
          "Two ways to pay, directly to the restaurant: 💵 cash on receipt, at the counter or to the rider who gives the money to the restaurant; or 📱 now by Mobile Money (Orange Money, Moov Money, Wave) if the restaurant has set its number: you send the exact amount to its number, write the transfer code, and the restaurant checks it and taps Payment received before preparing or sending it out. Zangora never holds the money and never asks for your bank card or secret code."), ""],
      receipt: ["🤲", L("Payer à la réception", "Pay on receipt"),
        L("Commande sans compte, puis paie en espèces quand tu récupères ton plat ou quand le livreur arrive : le livreur remet l'argent au restaurant. Vérifie ton plat avant de payer, et garde ton code ZG-XXXX. Si le restaurant propose Mobile Money, tu peux aussi payer maintenant à son numéro, directement à lui.",
          "Order with no account, then pay in cash when you pick up your dish or when the rider arrives: the rider gives the money to the restaurant. Check your dish before paying, and keep your ZG-XXXX code. If the restaurant offers Mobile Money, you can also pay now to its number, directly to the restaurant."), ""],
      bonus: ["🎁", "Bonus",
        L("Les bonus arrivent bientôt. Ils se gagneront, ils ne seront pas donnés à tout le monde. Aucun solde n'existe pour le moment, donc aucun faux bonus n'est affiché.",
          "Bonuses are coming soon. They will be earned, not given to everyone. No balance exists yet, so no fake bonus is shown."), soon],
      coupons: ["🎟️", L("Coupons", "Coupons"),
        L("Les coupons arrivent bientôt sur Zangora. Un code devra se gagner, il ne sera pas donné à tout le monde. Pour le moment, seules les vraies baisses de prix décidées par chaque restaurant sont des promotions.",
          "Coupons are coming soon on Zangora. A code will have to be earned, it will not be given to everyone. For now, only real price drops set by each restaurant are promotions."), soon],
      grouped: ["🛒", L("Offres groupées", "Bundle offers"),
        L("Les offres groupées arrivent bientôt, avec les premiers restaurants. Elles montreront de vrais plats en promotion, sans fausse remise.",
          "Bundle offers are coming soon, with the first restaurants. They will show real discounted dishes, with no fake discount."),
        `<button class="btn primary full" data-info-go="home">${L("Voir les plats", "See dishes")}</button>`],
      benefits: ["🏅", L("Avantages", "Benefits"),
        L("Aujourd'hui, tes avantages réels : commander sans compte, payer à la réception, suivre ta commande avec ton code, et pour les restaurants, l'offre Essentiel gratuite jusqu'au " + FREE_UNTIL + ". Les coupons et bonus arrivent bientôt.",
          "Your real benefits today: order with no account, pay on receipt, track your order with your code, and for restaurants, the free Essentiel plan until March 31, 2027. Coupons and bonuses are coming soon."), ""],
      security: ["🛡️", L("Avertissement de sécurité", "Safety warning"),
        L("Zangora ne te demandera jamais ton mot de passe Google, ton code de vérification, ta carte bancaire ni ton code secret Mobile Money. Le paiement Mobile Money va seulement au numéro affiché dans la confirmation de commande du restaurant. Méfie-toi de toute personne qui te demande de payer un autre numéro.",
          "Zangora will never ask for your Google password, verification code, bank card or Mobile Money secret code. Mobile Money payment goes only to the number shown in the restaurant's order confirmation. Beware of anyone asking you to pay a different number."), ""],
      info: ["ℹ️", "Informations",
        L("Zangora — Tous les goûts, les meilleurs prix. Le magasin de repas en ligne : cherche quoi manger et commande chez les restaurants du Burkina Faso, de Côte d'Ivoire et du Togo. Prix en FCFA, retrait ou livraison, aucune application à installer. Restaurants : gratuit jusqu'au " + FREE_UNTIL + ", puis Essentiel 2 000, Choice 4 000, Premium 7 000 FCFA/mois.",
          "Zangora — All tastes, the best prices. The online meal shop: search what to eat and order from restaurants in Burkina Faso, Côte d'Ivoire and Togo. Prices in FCFA, pickup or delivery, no app to install. Restaurants: free until March 31, 2027, then Essentiel 2,000, Choice 4,000, Premium 7,000 FCFA/month."),
        `<div class="row-gap"><button class="btn" data-legal="terms">${t("terms")}</button>
         <button class="btn" data-legal="privacy">${t("privacy")}</button></div>`]
    };
    const page = pages[kind] || pages.info;
    body = `<h2>${page[0]} ${page[1]}</h2><p class="acc-info-text">${page[2]}</p>${page[3] || ""}`;
  }
  $("#legalSheet").dataset.kind = kind;
  $("#legalSheet").innerHTML = `<button class="sheet-close" data-close aria-label="×">×</button>` + body;
  $("#legalModal").hidden = false;
  const addressForm = $("#addressForm");
  if (addressForm) bindQuartierField(addressForm, () => state.city || "Ouagadougou");
  if (addressForm) addressForm.onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(addressForm);
    state.addresses = state.addresses || [];
    state.addresses.unshift({ label: String(f.get("label") || "").trim(),
      quartier: String(f.get("quartier") || "").trim(),
      text: String(f.get("text") || "").trim() });
    saveJSON("zangora_addresses", state.addresses.slice(0, 10));
    toast(L("Adresse enregistrée", "Address saved"));
    openInfoSheet("addresses");
  };
  const suggestionForm = $("#suggestionForm");
  if (suggestionForm) suggestionForm.onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(suggestionForm);
    const list = loadJSON("zangora_suggestions", []);
    list.unshift({ text: String(f.get("text") || "").trim(), at: new Date().toISOString() });
    saveJSON("zangora_suggestions", list.slice(0, 20));
    $("#legalModal").hidden = true;
    toast(L("Suggestion gardée, merci !", "Suggestion saved, thank you!"));
  };
  const settingsLang = $("#settingsLang");
  if (settingsLang) settingsLang.onclick = () => {
    toggleLang(); updateRotatingText(true); updateSearchPlaceholder(true);
    openInfoSheet("settings");
  };
  const settingsLogin = $("#settingsLogin");
  if (settingsLogin) settingsLogin.onclick = () => { $("#legalModal").hidden = true; openAuth("login"); };
  const settingsLogout = $("#settingsLogout");
  if (settingsLogout) settingsLogout.onclick = async () => {
    if (sb) await sb.auth.signOut();
    state.user = null; state.myRestaurant = null; state.myDishes = [];
    $("#legalModal").hidden = true;
    renderAccount(); renderHome(); toast(t("logout"));
  };
}

/* ---------- Assistant « Questions et réponses » ----------
   Muse ne peut pas être appelé gratuitement depuis le site public :
   il faudrait une clé API payante, gardée côté serveur. En attendant,
   cet assistant local et gratuit répond avec les vraies données du site.
   Branchement futur : remplacer le corps de askAssistant() par un appel
   à une fonction serveur (ex. Supabase Edge Function) qui garde la clé.
   Jamais de clé API dans le navigateur. */
const ASSISTANT_QUESTIONS = {
  fr: ["Je cherche quoi manger", "Quels restaurants sont ouverts près de moi ?",
       "Quels plats sont en promo ?", "Comment commander ?",
       "Comment créer mon restaurant ?", "C'est gratuit jusqu'à quand ?",
       "Livraison ou retrait ?", "Les coupons, ça marche ?",
       "Quels quartiers à Ouagadougou ?",
       "Comment ajouter une vidéo à mon plat ?",
       "Comment publier mes plats avec Muse ?",
       "Comment voir ou changer mon email ?",
       "Comment payer ma commande ?"],
  en: ["I am looking for something to eat", "Which restaurants are open near me?",
       "Which dishes are on offer?", "How do I order?",
       "How do I create my restaurant?", "Free until when?",
       "Delivery or pickup?", "Do coupons work?",
       "Which neighbourhoods in Ouagadougou?",
       "How do I add a video to my dish?",
       "How do I publish my dishes with Muse?",
       "How do I see or change my email?",
       "How do I pay for my order?"]
};
function assistantDishLine(d) {
  const r = restaurantById(d.restaurant_id);
  const pct = promoPct(d);
  return `• ${d.name} — ${fcfa(d.price)}${pct ? ` (-${pct}%)` : ""}` +
    (r ? ` ${homeText("chez", "at")} ${r.name}` : "");
}
function assistantRestLine(r) {
  const rating = ratingOf(r.id);
  return `• ${r.name} — ${[r.quartier, r.city].filter(Boolean).join(", ")} · ${openStatus(r).label}` +
    (rating ? ` · ★ ${rating.avg} (${rating.count})` : "") +
    (r.delivery_enabled ? ` · ${homeText("livraison", "delivery")} ${r.delivery_fee ? fcfa(r.delivery_fee) : homeText("gratuite", "free")}` : "");
}
function mentionedRestaurant(q) {
  return state.restaurants.find((r) => norm(r.name) && q.includes(norm(r.name))) ||
    state.restaurants.find((r) => norm(r.name).split(/\s+/)
      .filter((w) => w.length > 3).some((w) => q.includes(w)));
}
async function askAssistant(question) {
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  const q = " " + norm(question).replace(/['’]/g, " ") + " ";
  const has = (...words) => words.some((w) => q.includes(w));
  const btn = (label, action, value) => ({ label, action, value: value || "" });
  const discoverBtn = btn(L("Découvrir les restaurants", "Discover restaurants"), "boutique");
  const createBtn = btn(L("Créer mon restaurant gratuitement", "Create my restaurant for free"), "signup");
  const noData = (what) => ({
    text: L(`Il n'y a encore ${what} sur Zangora : les premiers restaurants arrivent bientôt. Tu as un restaurant ? Crée ton compte, c'est gratuit jusqu'au ${FREE_UNTIL}.`,
            `There are no ${what} on Zangora yet: the first restaurants are coming soon. Do you run a restaurant? Create your account, it is free until March 31, 2027.`),
    buttons: [discoverBtn, createBtn]
  });

  if (has(" bonjour", " salut", " bonsoir", " hello", " hi ") && q.trim().split(/\s+/).length <= 3) {
    return { text: L("Bonjour ! Je suis l'assistant Zangora. Dis-moi ce que tu cherches à manger, ou demande un restaurant ouvert près de toi.",
                     "Hello! I am the Zangora assistant. Tell me what you feel like eating, or ask for an open restaurant near you."),
             buttons: [] };
  }
  if (has("merci", "thank")) {
    return { text: L("Avec plaisir ! Autre chose sur un plat, un restaurant ou une commande ?",
                     "You are welcome! Anything else about a dish, a restaurant or an order?"), buttons: [] };
  }
  if (has("coupon", "bonus", "code promo", "reduction code")) {
    return { text: L("Les coupons et bonus arrivent bientôt sur Zangora. Un code devra se gagner, il ne sera pas donné à tout le monde. Pour le moment, les vraies promotions sont les prix barrés décidés par chaque restaurant.",
                     "Coupons and bonuses are coming soon on Zangora. A code will have to be earned, not given to everyone. For now, real promotions are the crossed-out prices set by each restaurant."),
             buttons: [btn(L("Voir les promos", "See deals"), "promo")] };
  }
  if (has("gratuit", "free until", "essentiel", "choice", "premium", "abonnement", "subscription") &&
      !has("plat", "dish", "poulet", "riz", "poisson", "burger", "pizza")) {
    return { text: L(`Tous les restaurants reçoivent les commandes directement dans Zangora, même en Essentiel gratuit, en retrait et en livraison si le restaurant l'active. Essentiel est gratuit jusqu'au ${FREE_UNTIL}, puis 2 000 FCFA/mois : 1 restaurant, boutique en ligne pour tes plats, 20 plats, commandes directes et QR code en plus pour tes tables. Choice, 4 000 FCFA/mois : plats illimités, offres flash, avis, statistiques de base et équipe de 2. Premium, 7 000 FCFA/mois : tout Choice, équipe de 5, statistiques avancées, mise en avant À la une, support prioritaire et plusieurs établissements. Pour les clients, on commande directement dans l'application, sans compte, et on paie le restaurant à la réception.`,
                     `Every restaurant receives orders directly in Zangora, even on the free Essentiel plan, for pickup and delivery if the restaurant enables it. Essentiel is free until March 31, 2027, then 2,000 FCFA/month: 1 restaurant, online shop for your dishes, 20 dishes, direct orders and a QR code as an extra for your tables. Choice, 4,000 FCFA/month: unlimited dishes, flash deals, reviews, basic statistics and a team of 2. Premium, 7,000 FCFA/month: all of Choice, team of 5, advanced statistics, featured listing, priority support and several locations. Customers order directly in the app, with no account, and pay the restaurant on receipt.`),
             buttons: [createBtn] };
  }
  if (has("muse") || (has("envoyer", "send") && has("plat", "plats", "produit", "produits", "dish", "dishes", "photo"))) {
    return { text: L("Tu peux envoyer tes plats à Muse avec photo, nom et prix, et il t'aide à les publier un par un. Prépare pour chaque plat : une belle photo ou une vidéo courte de 30 secondes maximum, le nom du plat, le prix en FCFA, et si tu veux une petite description. Dans Zangora, l'ajout rapide se fait dans Compte → Mon restaurant → « Mes plats publiés » → « Ajouter un plat », puis « Publier mon plat ».",
                     "You can send your dishes to Muse with a photo, name and price, and it will help you publish them one by one. For each dish, prepare: a nice photo or a short video of 30 seconds maximum, the dish name, the price in FCFA, and a short description if you want. In Zangora, quick add is in Account → My restaurant → “My published dishes” → “Add a dish”, then “Publish my dish”."),
             buttons: [btn(t("account"), "account"), createBtn] };
  }
  if (has("email", "e mail", "adresse mail", "courriel")) {
    return { text: state.user
        ? L(`L'email de ton compte est ${accountEmail() || "non renseigné"}. Tu le vois dans Compte, sous ton nom, et dans Paramètres → « Mon compte » → Email. Pour le changer, appuie sur « Changer mon email » : un email de confirmation partira à la nouvelle adresse, et l'ancien email reste valable jusqu'à la confirmation.`,
            `Your account email is ${accountEmail() || "not on file"}. You can see it in Account, under your name, and in Settings → “My account” → Email. To change it, tap “Change my email”: a confirmation email will be sent to the new address, and the old email stays valid until confirmation.`)
        : L("Connecte-toi d'abord : ensuite, l'email de ton compte s'affiche dans Compte, sous ton nom, et dans Paramètres → « Mon compte » → Email. Tu pourras aussi le changer avec « Changer mon email », avec une confirmation envoyée à la nouvelle adresse.",
            "Log in first: then your account email appears in Account, under your name, and in Settings → “My account” → Email. You can also change it with “Change my email”, with a confirmation sent to the new address."),
             buttons: [btn(t("account"), "account")] };
  }
  if (has("video", "film", "filmer")) {
    return { text: L("Oui, un plat peut avoir une courte vidéo. Dans ton compte restaurant, « Mes plats publiés » → « Ajouter un plat » ou « Modifier » : mets une photo du plat ou directement une vidéo courte avec « Ajouter une vidéo courte » : si tu mets seulement la vidéo, Zangora prend une image de la vidéo comme couverture. La vidéo doit durer 30 secondes maximum et peser 8 Mo maximum, sinon elle est refusée, pour protéger l'espace. Filme un petit moment du plat, par exemple quand il fume. Les clients verront un badge ▶ Vidéo sur le plat et pourront la regarder dans la fiche du plat. Pendant la période gratuite, tous les restaurants peuvent essayer.",
                     "Yes, a dish can have a short video. In your restaurant account, “My published dishes” → “Add a dish” or “Edit”: add a dish photo or directly a short video with “Add a short video”: if you add only the video, Zangora takes a frame from it as the cover. The video must be 30 seconds maximum and 8 MB maximum, otherwise it is refused, to protect storage. Film a short moment of the dish, for example while it is steaming. Customers will see a ▶ Video badge on the dish and can watch it in the dish page. During the free period, every restaurant can try it."),
             buttons: [createBtn] };
  }
  if (has("creer mon restaurant", "creer un restaurant", "create my restaurant", "create a restaurant",
          "inscription restaurant", "devenir restaurant", "ouvrir mon restaurant", "je suis un restaurant",
          "publier mes plats", "publish my dishes", "ajouter un plat", "add a dish")) {
    return { text: L(`C'est simple et gratuit jusqu'au ${FREE_UNTIL} : Compte → « Je suis un restaurant », connecte-toi avec Google ou ton email, remplis les informations de ton restaurant, publie tes plats avec photos et prix dans « Mes plats publiés » : ta boutique en ligne est ouverte, les clients trouvent tes plats dans le magasin Zangora et commandent directement, sans compte. Le QR code vient en plus, pour tes tables et ton comptoir. Tu peux envoyer tes plats à Muse avec photo, nom et prix, et il t'aide à les publier un par un.`,
                     `It is simple and free until March 31, 2027: Account → “I run a restaurant”, sign in with Google or your email, fill in your restaurant details, publish your dishes with photos and prices in “My published dishes”: your online shop is open, customers find your dishes in the Zangora shop and order directly, with no account. The QR code is an extra, for your tables and counter. You can send your dishes to Muse with a photo, name and price, and it will help you publish them one by one.`),
             buttons: [createBtn] };
  }
  if (has("scanner", "scan", "qr code", "qr")) {
    return { text: L("Le QR code est un petit raccourci : appuie sur Scanner en bas, autorise la caméra et vise le QR code sur la table ou au comptoir, la boutique du restaurant s'ouvre. Mais tu n'en as pas besoin pour commander : cherche ton plat sur l'accueil ou dans Boutique.",
                     "The QR code is a small shortcut: tap Scan at the bottom, allow the camera and point at the QR code on the table or counter, the restaurant shop opens. But you do not need it to order: search your dish on the home page or in Shop."),
             buttons: [btn(L("Ouvrir le scanner", "Open the scanner"), "scan")] };
  }
  if (has("suivi", "suivre", "track", "code de commande", "ma commande", "my order", "commande est ou")) {
    return { text: L("Après ta commande, appuie sur « Suivre ma commande » : tu vois l'avancement sans retaper quoi que ce soit. En retrait : 1 Reçue, 2 Confirmée, 3 Prête à récupérer, 4 Récupérée. En livraison : 1 Reçue, 2 Confirmée, 3 En livraison (ton livreur est en route), 4 Livrée. La préparation n'est jamais obligatoire, une boisson déjà prête passe directement à l'étape suivante. Quand c'est prêt ou livré, appuie sur « Confirmer la réception ». Sur un autre téléphone, va dans Mes commandes → Retrouver une commande, écris ton code par exemple ZG-AB12 et ton numéro local par exemple 70 00 00 00, sans +226. Restaurant : quand une commande arrive, appuie sur la grande alerte ou sur « Commandes à traiter », puis gros bouton Confirmer la commande, ensuite C'est prêt à récupérer ou Envoyer en livraison selon le mode du client.",
                     "After ordering, tap “Track my order”: you see the progress without typing anything again. Pickup: 1 Received, 2 Confirmed, 3 Ready for pickup, 4 Picked up. Delivery: 1 Received, 2 Confirmed, 3 Out for delivery (your rider is on the way), 4 Delivered. Preparation is never compulsory: a drink that is already ready goes straight to the next step. When it is ready or delivered, tap “Confirm receipt”. On another phone, go to My orders → Find an order, enter your code e.g. ZG-AB12 and your local number e.g. 70 00 00 00, without +226. Restaurants: when an order arrives, tap the big alert or “Orders to handle”, then the big Confirm button, then Ready for pickup or Send out for delivery depending on the customer's choice."),
             buttons: [btn(t("myOrders"), "orders")] };
  }
  if (has("payer", "paiement", "pay", "payment", "especes", "cash", "carte bancaire", "mobile money", "orange money", "moov", "wave")) {
    return { text: L("Il y a deux façons de payer, toujours directement au restaurant. 1) 💵 Payer à la réception : espèces au comptoir en retrait, ou au livreur en livraison, et le livreur remet l'argent au restaurant. 2) 📱 Payer maintenant par Mobile Money, si le restaurant a réglé son numéro : à la confirmation, choisis Payer maintenant par Mobile Money, copie le numéro Orange Money, Moov Money ou Wave du restaurant, envoie le montant exact produits + livraison, écris le code de l'envoi ou ton numéro d'expéditeur, puis confirme. Le restaurant vérifie ton paiement et appuie sur Paiement reçu avant de préparer ou d'envoyer en livraison. Zangora ne garde jamais l'argent et ne demande jamais ta carte bancaire ni ton code secret. Restaurant : règle tes numéros de réception dans Mon restaurant → Paiement.",
                     "There are two ways to pay, always directly to the restaurant. 1) 💵 Pay on receipt: cash at the counter on pickup, or to the rider on delivery, and the rider gives the money to the restaurant. 2) 📱 Pay now by Mobile Money, if the restaurant has set its number: at checkout, choose Pay now by Mobile Money, copy the restaurant's Orange Money, Moov Money or Wave number, send the exact amount for items + delivery, write the transfer code or your sender number, then confirm. The restaurant checks your payment and taps Payment received before preparing or sending it out. Zangora never holds the money and never asks for your bank card or secret code. Restaurants: set your receiving numbers in My restaurant → Payment."),
             buttons: [btn(t("cart"), "cart")] };
  }
  if (has("comment commander", "how do i order", "how to order", "passer une commande", "commander sans compte")) {
    return { text: L("On commande directement dans Zangora, pour tous les restaurants, même ceux en offre gratuite : choisis un plat sur l'accueil ou dans Boutique, appuie sur + pour l'ajouter au panier, puis Commander, ton nom, ton numéro WhatsApp et ton adresse si c'est une livraison. Tu reçois un code ZG-XXXX, le restaurant voit ta commande tout de suite, et tu paies le restaurant à la réception. Aucun compte n'est nécessaire. Appeler et WhatsApp restent là en plus, si tu veux parler au restaurant.",
                     "You order directly in Zangora, from every restaurant, even those on the free plan: pick a dish on the home page or in Shop, tap + to add it to the cart, then Order, your name, your WhatsApp number and your address for delivery. You get a ZG-XXXX code, the restaurant sees your order right away, and you pay the restaurant on receipt. No account is needed. Call and WhatsApp are still there as extras if you want to talk to the restaurant."),
             buttons: [discoverBtn, btn(t("cart"), "cart")] };
  }
  if (has("support", "contact", "service client", "customer service", "parler a quelqu", "aide humaine")) {
    return { text: L("Le support WhatsApp de Zangora arrive bientôt. En attendant, je peux t'aider ici sur les plats, les restaurants et les commandes, et chaque restaurant peut être appelé ou joint sur WhatsApp depuis sa boutique.",
                     "Zangora WhatsApp support is coming soon. Meanwhile, I can help here with dishes, restaurants and orders, and every restaurant can be called or messaged on WhatsApp from its shop."),
             buttons: [discoverBtn] };
  }
  if (has("langue", "language", "anglais", "english", "francais", "french")) {
    return { text: L("Appuie sur le bouton globe FR/EN en haut de l'écran ou dans ton compte. Le français est la langue par défaut, l'anglais est disponible. Les prix restent en FCFA.",
                     "Tap the FR/EN globe button at the top of the screen or in your account. French is the default language, English is available. Prices stay in FCFA."),
             buttons: [btn(t("account"), "account")] };
  }
  if (has("favori", "favourite", "favorite")) {
    const favs = (state.favorites || []).map(dishById).filter(Boolean);
    return { text: favs.length
        ? L("Tes plats favoris :\n", "Your favourite dishes:\n") + favs.slice(0, 6).map(assistantDishLine).join("\n")
        : L("Tu n'as pas encore de plat favori. Appuie sur le cœur ♡ d'un plat pour le garder dans Compte → Liste de favoris.",
            "You have no favourite dish yet. Tap the heart ♡ on a dish to keep it in Account → Favourites."),
      buttons: [btn(t("account"), "account")] };
  }
  if (has("adresse", "address", "addresses")) {
    return { text: L("Tes adresses se gardent dans Compte → Mes adresses, sur ce téléphone, pour aller plus vite à la commande.",
                     "Your addresses are kept in Account → My addresses, on this phone, to order faster."),
             buttons: [btn(t("account"), "account")] };
  }
  if (has("compte", "connexion", "connecter", "google", "inscription", "sign in", "log in", "sign up", "account")) {
    return { text: L("Les clients commandent sans compte. Le compte sert surtout aux restaurants : Compte → « Je suis un restaurant », avec Google ou un email. Ne donne jamais ton mot de passe Google à quelqu'un : la connexion se fait sur la page officielle de Google.",
                     "Customers order with no account. The account is mainly for restaurants: Account → “I run a restaurant”, with Google or an email. Never give your Google password to anyone: sign-in happens on Google's official page."),
             buttons: [btn(t("account"), "account"), createBtn] };
  }

  if (has("quartier", "neighbourhood", "neighborhood") &&
      has("ouagadougou", "ouaga", "quels", "quelles", "liste", "which", "list", "frequente", "busy")) {
    const frequent = OUAGA_QUARTIERS.slice(0, 20);
    return { text: L("À Ouagadougou, les quartiers les plus fréquentés sur Zangora :\n",
                     "In Ouagadougou, the busiest neighbourhoods on Zangora:\n") +
              frequent.map((name) => "• " + name).join("\n") +
              L(`\nEt ${OUAGA_QUARTIERS.length - frequent.length} autres quartiers dans le sélecteur « Tous les quartiers » en haut de l'accueil. Choisis-en un pour voir ses restaurants.`,
                `\nAnd ${OUAGA_QUARTIERS.length - frequent.length} more in the “All neighbourhoods” selector at the top of the home page. Pick one to see its restaurants.`),
             buttons: frequent.slice(0, 3).map((name) => btn(name, "quartier", name)) };
  }
  const mentioned = mentionedRestaurant(q);
  if (mentioned && has("horaire", "ouvert", "ferme", "hours", "open", "close", "quand")) {
    const status = openStatus(mentioned);
    return { text: `${mentioned.name} (${[mentioned.quartier, mentioned.city].filter(Boolean).join(", ")}) : ${status.label}.` +
        (mentioned.delivery_enabled
          ? L(` Livraison ${mentioned.delivery_fee ? fcfa(mentioned.delivery_fee) : "gratuite"}.`,
              ` Delivery ${mentioned.delivery_fee ? fcfa(mentioned.delivery_fee) : "free"}.`)
          : L(" Retrait seulement pour le moment.", " Pickup only for now.")),
      buttons: [btn(L("Voir la boutique", "See the shop"), "shop", mentioned.id)] };
  }
  if (mentioned && has("menu", "carte", "plats", "dishes", "manger", "eat")) {
    const dishes = state.dishes.filter((d) => d.restaurant_id === mentioned.id);
    if (!dishes.length) return { text: L(`${mentioned.name} n'a pas encore publié de plat. Reviens bientôt, ou découvre les autres restaurants.`,
                                          `${mentioned.name} has not published any dish yet. Come back soon, or discover other restaurants.`),
                                  buttons: [btn(L("Voir la boutique", "See the shop"), "shop", mentioned.id), discoverBtn] };
    return { text: L(`Au menu chez ${mentioned.name} :\n`, `On the menu at ${mentioned.name}:\n`) +
              dishes.slice(0, 8).map(assistantDishLine).join("\n"),
             buttons: [btn(L("Voir la boutique", "See the shop"), "shop", mentioned.id)] };
  }

  if (has("promo", "promotion", "offre", "deal", "reduction", "solde", "flash", "moins cher", "cheapest", "petit prix")) {
    const promos = state.dishes.filter((d) => promoPct(d) > 0 && restaurantById(d.restaurant_id))
      .sort((a, b) => promoPct(b) - promoPct(a));
    if (has("moins cher", "cheapest", "petit prix") && state.dishes.length) {
      const cheap = state.dishes.filter((d) => restaurantById(d.restaurant_id))
        .slice().sort((a, b) => a.price - b.price).slice(0, 6);
      return { text: L("Les plats les moins chers en ce moment :\n", "The cheapest dishes right now:\n") +
                cheap.map(assistantDishLine).join("\n"),
               buttons: [btn(L("Voir les plats", "See dishes"), "home")] };
    }
    if (!promos.length) return { text: L("Aucune promotion en ce moment : les prix barrés apparaîtront ici dès qu'un restaurant baisse vraiment un prix. Les coupons arrivent bientôt, à gagner.",
                                          "No promotion right now: crossed-out prices will appear here as soon as a restaurant really lowers a price. Coupons are coming soon, to be earned."),
                                  buttons: [discoverBtn] };
    return { text: L("Les plats en promo en ce moment :\n", "Dishes on offer right now:\n") +
              promos.slice(0, 6).map(assistantDishLine).join("\n"),
             buttons: [btn(L("Voir les promos", "See deals"), "promo")] };
  }
  if (has("meilleur", "best", "note", "populaire", "popular", "top")) {
    const rated = state.dishes.filter((d) => restaurantById(d.restaurant_id) && dishRating(d))
      .sort((a, b) => Number(dishRating(b).avg) - Number(dishRating(a).avg)).slice(0, 6);
    if (!rated.length) return noData(L("de plat noté", "rated dishes"));
    return { text: L("Les plats les mieux notés par les clients :\n", "The highest-rated dishes:\n") +
              rated.map((d) => assistantDishLine(d) + ` · ★ ${dishRating(d).avg}`).join("\n"),
             buttons: [btn(L("Voir les plats", "See dishes"), "home")] };
  }
  if (has("livraison", "delivery", "livrer", "deliver", "livreur", "rider", "position", "itineraire", "adresse", "address")
      && has("prix", "combien", "gratuit", "payant", "frais", "comment", "ou", "retrait", "recuperer", "price", "how", "free", "fee", "pickup", "ou")) {
    return { text: L("La livraison n'est pas gratuite automatiquement : c'est chaque restaurant qui fixe son prix, par exemple 500, 1 000 ou 1 500 FCFA, ou gratuite s'il le choisit. Dans le panier, tu choisis : Récupérer moi-même, 0 FCFA, ou Livraison, le prix du restaurant s'ajoute au total avant de confirmer. Pas d'accord avec le prix de livraison ? Appuie sur Récupérer moi-même, il disparaît du total. Si tu choisis la livraison, écris ton quartier et un repère, et partage ta position si tu peux : le livreur appuie sur Itinéraire, Google Maps le guide jusqu'à toi, il t'appelle en arrivant et tu paies produits + livraison à la réception. Zangora ne prend rien sur la livraison. Restaurant : règle ton prix dans Mon restaurant → Livraison.",
                     "Delivery is not automatically free: each restaurant sets its own price, for example 500, 1,000 or 1,500 FCFA, or free if it chooses. In the cart you choose: Pick it up myself, 0 FCFA, or Delivery, the restaurant's price is added to the total before you confirm. Not happy with the delivery price? Tap Pick it up myself and it leaves the total. If you choose delivery, write your neighbourhood and a landmark, and share your location if you can: the rider taps Directions, Google Maps guides them to you, they call you on arrival and you pay items + delivery on receipt. Zangora takes nothing from the delivery fee. Restaurants: set your price in My restaurant → Delivery."),
             buttons: [discoverBtn] };
  }
  if (has("livraison", "delivery", "livrer", "deliver") && has("restaurant", "qui", "which", "ou")) {
    const delivering = state.restaurants.filter((r) => r.delivery_enabled);
    if (!delivering.length) return { text: L("Aucun restaurant ne propose encore la livraison sur Zangora. Le retrait reste possible dès qu'un restaurant publie ses plats.",
                                              "No restaurant offers delivery on Zangora yet. Pickup will be possible as soon as a restaurant publishes its dishes."),
                                      buttons: [discoverBtn] };
    return { text: L("Ces restaurants livrent :\n", "These restaurants deliver:\n") +
              delivering.slice(0, 6).map(assistantRestLine).join("\n"),
             buttons: [discoverBtn] };
  }
  if (has("ouvert", "open now", "open restaurants", "restaurants ouverts")) {
    const open = state.restaurants.filter((r) => openStatus(r).open);
    if (!state.restaurants.length) return noData(L("de restaurant", "restaurants"));
    if (!open.length) return { text: L("Aucun restaurant n'est ouvert en ce moment. Leurs horaires sont affichés sur chaque boutique.",
                                        "No restaurant is open right now. Opening hours are shown on each shop."),
                                buttons: [discoverBtn] };
    return { text: L("Restaurants ouverts en ce moment, choisis ton quartier en haut pour ceux près de toi :\n", "Restaurants open right now, pick your area at the top for those near you:\n") +
              open.slice(0, 6).map(assistantRestLine).join("\n"),
             buttons: [discoverBtn] };
  }

  /* Recherche libre dans les vrais plats et restaurants. */
  const stop = new Set(["je", "tu", "il", "elle", "nous", "vous", "veux", "veut", "cherche", "chercher",
    "trouver", "quel", "quels", "quelle", "quelles", "les", "des", "une", "un", "du", "de", "la", "le",
    "au", "aux", "en", "a", "et", "ou", "pour", "avec", "sans", "sur", "dans", "chez", "est", "sont",
    "the", "a", "an", "i", "want", "looking", "for", "which", "what", "where", "near", "me", "please",
    "plat", "plats", "dish", "dishes", "restaurant", "restaurants", "manger", "eat", "food", "menu"]);
  const words = q.trim().split(/\s+/).filter((w) => w.length > 2 && !stop.has(w));
  const priceMatch = norm(question).match(/(?:moins de|under|max|maximum)\s*([\d\s.]+)/);
  const maxPrice = priceMatch ? Number(priceMatch[1].replace(/[^\d]/g, "")) : null;
  const categoryHit = Object.keys(HOME_CATEGORY_WORDS).find((cat) =>
    q.includes(norm(cat)) || HOME_CATEGORY_WORDS[cat].some((w) => q.includes(norm(w))));
  const placeHit = [...new Set([
      ...state.restaurants.flatMap((r) => [r.city, r.quartier]).filter(Boolean),
      ...OUAGA_QUARTIERS, "Ouagadougou"
    ])].sort((a, b) => norm(b).length - norm(a).length)
    .find((place) => q.includes(norm(place)));
  const priceWords = new Set(["moins", "under", "max", "maximum", "fcfa", "francs"]);
  const foodWords = words.filter((w) => !priceWords.has(w) && !/^\d+$/.test(w) &&
    !(placeHit && norm(placeHit).split(/\s+/).includes(w)));
  const dishHits = state.dishes.filter((d) => {
    const r = restaurantById(d.restaurant_id);
    if (!r) return false;
    if (maxPrice && d.price > maxPrice) return false;
    if (placeHit && norm(r.city) !== norm(placeHit) && norm(r.quartier) !== norm(placeHit)) return false;
    if (categoryHit && dishMatchesHomeCategory(d, categoryHit)) return true;
    if (maxPrice && !foodWords.length && !categoryHit) return true;
    const tokens = norm(`${d.name} ${d.category || ""} ${d.description || ""}`)
      .split(/[^a-z0-9]+/).filter(Boolean);
    return foodWords.length && foodWords.some((w) =>
      tokens.some((tok) => tok === w || (w.length >= 4 && tok.startsWith(w))));
  }).sort((a, b) => promoPct(b) - promoPct(a) || a.price - b.price);
  if (dishHits.length) {
    return { text: L("Voici ce que j'ai trouvé pour toi :\n", "Here is what I found for you:\n") +
              dishHits.slice(0, 6).map(assistantDishLine).join("\n") +
              L("\nAppuie sur un plat sur l'accueil pour l'ajouter au panier.",
                "\nTap a dish on the home page to add it to your cart."),
             buttons: dishHits.slice(0, 3).map((d) => btn(d.name, "dish", d.id)) };
  }
  const restHits = state.restaurants.filter((r) => {
    if (placeHit && norm(r.city) !== norm(placeHit) && norm(r.quartier) !== norm(placeHit)) return false;
    const hay = norm(`${r.name} ${r.quartier || ""} ${r.city} ${r.country || ""} ${r.description || ""}`);
    return placeHit || (words.length && words.some((w) => hay.includes(w)));
  });
  if (restHits.length && (placeHit || has("restaurant", "maquis", "boutique", "shop"))) {
    return { text: L("Voici les restaurants trouvés :\n", "Here are the restaurants found:\n") +
              restHits.slice(0, 6).map(assistantRestLine).join("\n"),
             buttons: restHits.slice(0, 3).map((r) => btn(r.name, "shop", r.id)) };
  }
  if (placeHit && OUAGA_QUARTIERS.some((name) => sameQuartier(name, placeHit)) &&
      !restHits.length && !dishHits.length) {
    return { text: L(`Il n'y a pas encore de restaurant publié à ${placeHit} sur Zangora. Les premiers restaurants arrivent bientôt. Tu as un restaurant à ${placeHit} ? Crée ton compte, c'est gratuit jusqu'au ${FREE_UNTIL}.`,
                     `There is no published restaurant in ${placeHit} on Zangora yet. The first restaurants are coming soon. Do you run a restaurant in ${placeHit}? Create your account, it is free until March 31, 2027.`),
             buttons: [btn(L("Voir " + placeHit, "See " + placeHit), "quartier", placeHit), createBtn] };
  }
  if (has("restaurant", "maquis", "boutique")) {
    if (!state.restaurants.length) return noData(L("de restaurant", "restaurants"));
    return { text: L("Les restaurants sur Zangora :\n", "Restaurants on Zangora:\n") +
              state.restaurants.slice(0, 6).map(assistantRestLine).join("\n"),
             buttons: [discoverBtn] };
  }
  if (has("plat", "dish", "manger", "eat", "menu", "faim", "hungry", "commander", "order")) {
    if (!state.dishes.length) return noData(L("de plat publié", "published dishes"));
    return { text: L("Voici des plats publiés par les restaurants :\n", "Here are dishes published by restaurants:\n") +
              state.dishes.slice(0, 6).map(assistantDishLine).join("\n"),
             buttons: [btn(L("Voir les plats", "See dishes"), "home")] };
  }
  return { text: L("Je réponds seulement sur les repas, les restaurants, les commandes et Zangora. Essaie par exemple : « Je cherche quoi manger » ou « Quels restaurants sont ouverts près de moi ? »",
                   "I only answer about meals, restaurants, orders and Zangora. Try for example: “I am looking for something to eat” or “Which restaurants are open near me?”"),
           buttons: [] };
}

function renderAssistant() {
  const fr = state.lang !== "en";
  const box = $("#assistantMessages");
  if (!box) return;
  $("#assistantTitle").textContent = fr ? "Questions et réponses" : "Questions and answers";
  $("#assistantSub").textContent = fr
    ? "Assistant Zangora · repas, restaurants et commandes"
    : "Zangora assistant · meals, restaurants and orders";
  $("#assistantInput").placeholder = fr
    ? "Ex. un poulet braisé en promo ?" : "E.g. grilled chicken on offer?";
  $("#assistantSend").textContent = fr ? "Envoyer" : "Send";
  $("#assistantChips").innerHTML = (ASSISTANT_QUESTIONS[state.lang] || ASSISTANT_QUESTIONS.fr)
    .map((q) => `<button type="button" data-assistant-q="${esc(q)}">${esc(q)}</button>`).join("");
  box.innerHTML = (state.assistantMessages || []).map((m) => `
    <div class="assistant-msg ${m.from}">
      <div class="assistant-bubble">${esc(m.text).replace(/\n/g, "<br>")}</div>
      ${m.buttons && m.buttons.length ? `<div class="assistant-actions">${
        m.buttons.map((b) => `<button type="button" data-assistant-action="${esc(b.action)}"
          data-assistant-value="${esc(b.value || "")}">${esc(b.label)}</button>`).join("")}</div>` : ""}
    </div>`).join("");
  box.scrollTop = box.scrollHeight;
}
function openAssistant() {
  const fr = state.lang !== "en";
  if (!state.assistantMessages || !state.assistantMessages.length) {
    state.assistantMessages = [{ from: "bot", buttons: [],
      text: fr ? "Bonjour ! Je suis l'assistant Zangora. Demande-moi un plat, une promo, un restaurant ouvert, ou comment commander et créer ton restaurant."
               : "Hello! I am the Zangora assistant. Ask me for a dish, a deal, an open restaurant, or how to order and create your restaurant." }];
  }
  $("#legalModal").hidden = true;
  $("#assistantModal").hidden = false;
  document.body.classList.add("assistant-locked");
  renderAssistant();
  setTimeout(() => { const input = $("#assistantInput"); if (input) input.focus(); }, 250);
}
function closeAssistant() {
  $("#assistantModal").hidden = true;
  document.body.classList.remove("assistant-locked");
}
async function sendAssistant(text) {
  const clean = String(text || "").trim().slice(0, 300);
  if (!clean) return;
  try { localStorage.setItem("zangora_assistant_questions",
    String(Number(localStorage.getItem("zangora_assistant_questions") || 0) + 1)); } catch (e) {}
  state.assistantMessages = state.assistantMessages || [];
  state.assistantMessages.push({ from: "user", text: clean, buttons: [] });
  state.assistantMessages.push({ from: "bot", text: "…", buttons: [], typing: true });
  renderAssistant();
  const answer = await askAssistant(clean);
  state.assistantMessages = state.assistantMessages.filter((m) => !m.typing);
  state.assistantMessages.push({ from: "bot", text: answer.text, buttons: answer.buttons || [] });
  state.assistantMessages = state.assistantMessages.slice(-40);
  renderAssistant();
}
function initAssistant() {
  const form = $("#assistantForm");
  if (!form || form.dataset.ready) return;
  form.dataset.ready = "1";
  form.onsubmit = (e) => {
    e.preventDefault();
    const input = $("#assistantInput");
    const value = input.value;
    input.value = "";
    sendAssistant(value);
  };
  $("#assistantClose").onclick = closeAssistant;
  $("#assistantFab").onclick = openAssistant;
  $("#assistantModal").addEventListener("click", (e) => {
    if (e.target === $("#assistantModal")) closeAssistant();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#assistantModal").hidden) closeAssistant();
  });
}

/* ---------- Espace restaurant (accordéon, en ordre) ---------- */
function shopURL(r) {
  return window.location.origin + window.location.pathname + "?r=" + r.id;
}
function qrImgURL(r, size) {
  return "https://api.qrserver.com/v1/create-qr-code/?size=" + (size || 420) + "x" + (size || 420) +
    "&margin=8&data=" + encodeURIComponent(shopURL(r));
}
const ACC_ICONS = {
  profil: "🏪", lien: "🔗", plats: "🍴", commandes: "🧾", livraison: "🛵", horaires: "🕐",
  qr: "▣", stats: "📊", equipe: "👥", offre: "👑", parametres: "⚙️", aide: "🛟"
};
function accSection(id, title, sub, body, open, badge) {
  return `<div class="acc ${open ? "open" : ""}" data-acc="${id}">
    <button class="acc-head"><span class="acc-head-icon" aria-hidden="true">${ACC_ICONS[id] || "•"}</span>
    <span class="acc-head-copy">${title}${sub ? `<small>${sub}</small>` : ""}</span>
    ${badge ? `<em class="acc-badge">${badge}</em>` : ""}
    <span class="acc-arrow">⌄</span></button>
    <div class="acc-body"><div class="acc-inner">${body}</div></div></div>`;
}
async function renderRestaurant() {
  const fr = state.lang !== "en";
  const r = state.myRestaurant;
  if (!r) {
    $("#restaurantContent").innerHTML = `<div class="empty">
      <span class="empty-icon">🍽️</span>${fr ? "Tu n'as pas encore de restaurant." : "You have no restaurant yet."}
      <br><br><button class="btn primary" id="createRestBtn">${t("createRestaurant")}</button></div>`;
    $("#createRestBtn").onclick = () => openRestaurantFlow();
    return;
  }
  const plan = PLANS[r.plan] || PLANS.essentiel;
  const dishes = state.myDishes || [];
  const dayNames = fr ? ["Lundi","Mardi","Mercredi","Jeudi","Vendredi","Samedi","Dimanche"]
                      : ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  const timeOptions = (sel) => {
    let out = "";
    for (let h = 0; h < 24; h++) for (const m of ["00", "30"]) {
      const v = String(h).padStart(2, "0") + ":" + m;
      out += `<option ${v === sel ? "selected" : ""}>${v}</option>`;
    }
    return out;
  };
  const hours = r.hours && Object.keys(r.hours).length ? r.hours : defaultHours();

  const cookView = state.restView === "cuisinier";
  const openInfo = openStatus(r);
  $("#restaurantContent").innerHTML = `
    <div class="rest-topbar">
      <button class="link-btn rest-back" data-nav-go="account">← ${fr ? "Mon compte" : "My account"}</button>
      <div class="rest-top-actions">
        <button type="button" id="restLangTop" aria-label="${t("language")}">🌐<small>${state.lang.toUpperCase()}</small></button>
        <button type="button" id="restSettingsTop" aria-label="${t("settings")}">⚙️</button>
        <button type="button" data-info="notifications" aria-label="Notifications">🔔</button>
      </div>
    </div>
    <div class="rest-view-row">
      <span class="muted small">${fr ? "Vue :" : "View:"}</span>
      <div class="mode-toggle rest-view-toggle" role="tablist">
        <button class="mode-btn ${cookView ? "" : "active"}" data-rest-view="gerant">${fr ? "Gérant" : "Manager"}</button>
        <button class="mode-btn ${cookView ? "active" : ""}" data-rest-view="cuisinier">${fr ? "Cuisinier" : "Cook"}</button>
      </div>
    </div>
    ${cookView ? `<p class="muted small rest-cook-note">${fr
      ? "Vue cuisinier simplifiée sur ce même compte : commandes du jour et plats. Les membres d'équipe séparés arrivent avec l'offre équipe."
      : "Simplified cook view on this same account: today's orders and dishes. Separate team members come with the team plan."}</p>` : ""}
    <div class="profile-head rest-profile">
      ${avatarHTML(r, true)}
      <div><h2>${esc(r.name)} <span class="plan-badge">${plan.name}</span></h2>
        <p class="muted">${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)} · ${esc(openInfo.label)}</p>
        ${r.plan_status === "en_attente" ? `<p class="muted small">${fr
          ? "Offre en attente de validation par le patron de Zangora."
          : "Plan waiting for approval by the Zangora owner."}</p>` : ""}
      </div>
    </div>
    <p class="muted small rest-photo-hint">${fr
      ? "Touche le + sur ta photo pour ajouter ou changer la photo de profil de ton restaurant."
      : "Tap the + on your photo to add or change your restaurant profile photo."}</p>
    <div class="rest-kv-card">
      <div class="kv"><span class="muted">${fr ? "Ville et quartier" : "City and area"}</span>
        <strong>${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)}</strong></div>
      <div class="kv"><span class="muted">${fr ? "Téléphone" : "Phone"}</span>
        <strong>${esc(r.whatsapp || "—")}</strong></div>
    </div>
    <div id="ordersTreatSlot">${ordersTreatCardHTML(fr)}</div>
    <div class="acc-dishes-row rest-big-row">
      <button class="acc-dishes-card" id="bigMyDishes">
        <span class="acc-dishes-icon" aria-hidden="true">🍴</span>
        <span class="acc-dishes-copy"><strong>${fr ? "Mes plats publiés" : "My published dishes"} · ${dishes.filter((d) => d.is_published).length}</strong>
        <small>${fr ? "Entrer voir tes plats comme le client les voit" : "See your dishes as customers see them"}</small></span>
        <span class="acc-card-arrow" aria-hidden="true">›</span>
      </button>
      <button class="acc-shop-card" data-shop="${r.id}">
        <span aria-hidden="true">🏪</span><strong>${t("myShop")}</strong>
      </button>
    </div>
    <input type="file" id="profilePhotoInput" accept="image/*" hidden>

    ${accSection("profil", fr ? "Profil" : "Profile",
      fr ? "Photo, nom, WhatsApp, ville et quartier" : "Photo, name, WhatsApp, city and area", `
      <form id="profileForm">
        <label>${fr ? "Nom du restaurant" : "Restaurant name"}<input name="name" value="${esc(r.name)}" required></label>
        <label>WhatsApp<input name="whatsapp" value="${esc(r.whatsapp || "")}" inputmode="tel"></label>
        <label>${t("city")}<input name="city" value="${esc(r.city)}" required></label>
        ${quartierFieldHTML(r.quartier || "", fr)}
        <label>Description<textarea name="description" rows="2">${esc(cleanRestaurantDescription(r.description))}</textarea></label>
        <button class="btn primary full" type="submit">${fr ? "Enregistrer" : "Save"}</button>
      </form>`, !(state.focusRestaurantOrders || state.ordersToTreatCount > 0))}

    ${accSection("lien", fr ? "Mon lien" : "My link",
      fr ? "Copier et partager ta boutique" : "Copy and share your shop", `
      <p class="muted small" style="word-break:break-all">${esc(shopURL(r))}</p>
      <div class="row-gap">
        <button class="btn primary" id="copyLink">${fr ? "Copier le lien" : "Copy link"}</button>
        <button class="btn" id="shareLink">${fr ? "Partager" : "Share"}</button>
        <button class="btn" data-shop="${r.id}">${fr ? "Voir ma boutique" : "See my shop"}</button>
      </div>`)}

    ${accSection("plats", fr ? "Mes plats publiés" : "My published dishes",
      fr ? "Entrer voir tes plats comme le client les voit" : "See your dishes as customers see them", `
      <button class="btn primary full add-dish-big" id="addDishBtn">
        <span class="add-dish-plus" aria-hidden="true">+</span>
        <span><strong>${fr ? "Ajouter un plat" : "Add a dish"}</strong>
        <small>${fr ? "Photo ou vidéo courte, nom, prix — publier en une fois"
                    : "Photo or short video, name, price — publish in one go"}</small></span>
      </button>
      <p class="muted small add-dish-muse-note">${fr
        ? "Tu peux envoyer tes plats à Muse avec photo, nom et prix, et il t'aide à les publier un par un."
        : "You can send your dishes to Muse with a photo, name and price, and it will help you publish them one by one."}</p>
      ${dishes.length ? dishes.map((d) => `<div class="cart-line">
          ${d.photo_url ? `<img src="${esc(d.photo_url)}" alt="" style="width:52px;height:52px;border-radius:12px;object-fit:cover">`
                        : `<span style="font-size:32px">🍛</span>`}
          <div style="flex:1"><strong>${esc(d.name)}</strong>${hasDishVideo(d)
              ? ` <span class="video-badge video-badge-inline">▶ ${fr ? "Vidéo" : "Video"}</span>` : ""}<br>
            <span class="price">${fcfa(d.price)}</span>
            <span class="muted small">${d.is_published ? (fr ? "Publié" : "Published") : (fr ? "Masqué" : "Hidden")}</span></div>
          <div class="row-gap" style="margin:0">
            <button class="btn small-btn" data-view-dish="${d.id}">${fr ? "Voir mon plat" : "View"}</button>
            <button class="btn small-btn" data-edit-dish="${d.id}">${fr ? "Modifier" : "Edit"}</button>
            <button class="btn small-btn" data-toggle-dish="${d.id}">${d.is_published ? (fr ? "Masquer" : "Hide") : (fr ? "Publier" : "Publish")}</button>
            <button class="btn small-btn danger" data-delete-dish="${d.id}">${fr ? "Supprimer" : "Delete"}</button>
          </div></div>`).join("")
        : `<p class="muted" style="margin-top:10px">${fr ? "Aucun plat pour le moment. Ajoute ton premier plat !" : "No dishes yet. Add your first dish!"}</p>`}`, false, dishes.length || "")}

    ${accSection("commandes", fr ? "Commandes du jour" : "Today's orders",
      state.newOrdersCount > 0
        ? (fr ? state.newOrdersCount + " nouvelle(s) commande(s) à confirmer" : state.newOrdersCount + " new order(s) to confirm")
        : state.ordersToTreatCount > 0
        ? (fr ? state.ordersToTreatCount + " commande(s) à traiter" : state.ordersToTreatCount + " order(s) to handle")
        : (fr ? "Confirmer, prête à récupérer ou en livraison, récupérée ou livrée" : "Confirm, ready for pickup or out for delivery, picked up or delivered"), `
      <div class="kv"><span>🔔 ${fr ? "Son des nouvelles commandes" : "New order sound"}</span>
        <span class="switch"><input type="checkbox" id="soundToggle" ${state.soundOn ? "checked" : ""}><i></i></span></div>
      <p class="muted small">${fr
        ? "Le son fonctionne tant que Zangora est ouvert sur ton téléphone. La grande alerte reste affichée jusqu'à ce que tu confirmes la commande."
        : "The sound works while Zangora is open on your phone."}</p>
      <button class="btn" id="testSound">${fr ? "Tester le son" : "Test the sound"}</button>
      <div id="restaurantOrders" style="margin-top:12px"><p class="muted">…</p></div>`,
      Boolean(state.focusRestaurantOrders || state.ordersToTreatCount > 0),
      state.newOrdersCount || "")}

    ${accSection("livraison", fr ? "Livraison" : "Delivery",
      r.delivery_enabled
        ? (deliveryFeeOf(r) > 0
            ? (fr ? "Activée · " + fcfa(deliveryFeeOf(r)) + " par commande" : "On · " + fcfa(deliveryFeeOf(r)) + " per order")
            : (fr ? "Activée · livraison gratuite" : "On · free delivery"))
        : (fr ? "Désactivée · retrait seulement" : "Off · pickup only"), `
      <p class="muted small">${fr
        ? "C'est toi qui fixes ton prix de livraison. Il s'ajoute au total seulement si le client choisit Livraison ; s'il choisit Récupérer moi-même, il paie 0 FCFA de livraison. Zangora ne prend rien sur la livraison : le client te paie produits + livraison à la réception."
        : "You set your own delivery price. It is added to the total only if the customer chooses Delivery; if they pick it up themselves, delivery is 0 FCFA. Zangora takes nothing from the delivery fee: the customer pays you items + delivery on receipt."}</p>
      <form id="deliveryForm">
        <div class="kv"><span>🛵 ${fr ? "Je propose la livraison" : "I offer delivery"}</span>
          <span class="switch"><input type="checkbox" name="delivery_enabled" id="deliveryEnabledToggle" ${r.delivery_enabled ? "checked" : ""}><i></i></span></div>
        <div id="deliverySettings" ${r.delivery_enabled ? "" : "hidden"}>
          <label>${fr ? "Mon prix de livraison (FCFA par commande)" : "My delivery price (FCFA per order)"}
            <input name="delivery_fee" id="deliveryFeeInput" type="number" min="0" step="50" inputmode="numeric" value="${deliveryFeeOf(r)}"></label>
          <div class="delivery-fee-chips" role="group" aria-label="${fr ? "Prix rapides" : "Quick prices"}">
            ${[0, 500, 1000, 1500].map((v) => `<button type="button" class="sort-chip ${deliveryFeeOf(r) === v ? "active" : ""}" data-delivery-fee="${v}">${v === 0 ? (fr ? "Gratuite · 0" : "Free · 0") : fcfa(v)}</button>`).join("")}
          </div>
          <p class="muted small" id="deliveryPreview"></p>
          <label>${fr ? "Quartiers que je livre (optionnel)" : "Areas I deliver to (optional)"}
            <textarea name="delivery_zones" rows="2" maxlength="300"
              placeholder="${fr ? "Ex. Benogo, Saaba, Zone 1, Karpala…" : "E.g. Benogo, Saaba, Zone 1, Karpala…"}">${esc(deliveryZonesOf(r))}</textarea></label>
        </div>
        <p class="muted small" id="deliveryOffNote" ${r.delivery_enabled ? "hidden" : ""}>${fr
          ? "Livraison désactivée : les clients verront « Retrait seulement » et viendront récupérer leur commande, sans frais."
          : "Delivery off: customers will see “Pickup only” and come to collect their order, with no fee."}</p>
        <button class="btn primary full" type="submit">${fr ? "Enregistrer la livraison" : "Save delivery settings"}</button>
      </form>
      <div class="delivery-how">
        <strong>${fr ? "Comment le livreur trouve le client ?" : "How does the rider find the customer?"}</strong>
        <p class="muted small">${fr
          ? "Le client écrit son quartier et un repère, et peut partager sa position. Dans Commandes du jour, appuie sur 🧭 Itinéraire : Google Maps s'ouvre vers le client. Appelle-le en arrivant, il te paie produits + livraison."
          : "The customer writes their neighbourhood and a landmark, and can share their location. In Today's orders, tap 🧭 Directions: Google Maps opens towards the customer. Call them on arrival; they pay you items + delivery."}</p>
      </div>`)}

    ${accSection("paiement", fr ? "Paiement" : "Payment",
      paymentInfoOf(r).has
        ? (fr ? "À la réception + Mobile Money : " +
            paymentInfoOf(r).methods.map((m) => m.label).join(", ")
              : "On receipt + Mobile Money: " +
            paymentInfoOf(r).methods.map((m) => m.label).join(", "))
        : (fr ? "À la réception seulement · ajoute ton Mobile Money"
              : "On receipt only · add your Mobile Money"), `
      <p class="muted small">${fr
        ? "Deux façons pour tes clients de te payer, directement à toi. 💵 Payer à la réception : espèces au comptoir en retrait, ou au livreur en livraison, et le livreur te remet l'argent. 📱 Payer maintenant par Mobile Money : le client envoie le montant exact à ton numéro avant la préparation ou l'envoi en livraison, et tu appuies sur « Paiement reçu » dans la commande quand tu vois l'argent. Zangora ne garde jamais l'argent."
        : "Two ways for customers to pay you, directly. 💵 Pay on receipt: cash at the counter on pickup, or to the rider on delivery, and the rider gives you the money. 📱 Pay now by Mobile Money: the customer sends the exact amount to your number before preparation or delivery, and you tap “Payment received” on the order when you see the money. Zangora never holds the money."}</p>
      <form id="paymentForm">
        ${PAYMENT_OPERATORS.map((op) => `<label>${op.label} ${fr ? "(numéro de réception)" : "(receiving number)"}
          <input name="pay_${op.key}" inputmode="tel" autocomplete="off"
            value="${esc(paymentInfoOf(r)[op.key])}"
            placeholder="${fr ? "Ex. +226 70 00 00 00" : "E.g. +226 70 00 00 00"}"></label>`).join("")}
        <label>${fr ? "Nom du titulaire (optionnel)" : "Account holder name (optional)"}
          <input name="pay_holder" maxlength="80" value="${esc(paymentInfoOf(r).holder)}"
            placeholder="${fr ? "Ex. Aziz Restaurant" : "E.g. Aziz Restaurant"}"></label>
        <p class="muted small">🛡️ ${fr
          ? "Mets seulement tes numéros de réception, ceux que les clients voient pour te payer. Ne mets jamais ton code secret Mobile Money ici ni ailleurs."
          : "Only enter your receiving numbers, the ones customers see to pay you. Never enter your Mobile Money secret code here or anywhere."}</p>
        <p class="form-error" id="paymentFormError" role="alert" hidden></p>
        <button class="btn primary full" type="submit">${fr ? "Enregistrer mon paiement" : "Save my payment settings"}</button>
      </form>
      <p class="muted small">${paymentInfoOf(r).has
        ? (fr ? "Tes clients voient maintenant le choix : Payer à la réception ou Payer maintenant par Mobile Money."
              : "Your customers now see the choice: Pay on receipt or Pay now by Mobile Money.")
        : (fr ? "Sans numéro Mobile Money, tes clients paient seulement à la réception."
              : "With no Mobile Money number, customers only pay on receipt.")}</p>`)}

    ${accSection("horaires", fr ? "Horaires d'ouverture" : "Opening hours",
      openInfo.label, `
      <div class="row-gap">
        <button class="btn danger" id="forceClose">${fr ? "Fermer maintenant" : "Close now"}</button>
        <button class="btn green" id="forceOpen">${fr ? "Ouvrir maintenant" : "Open now"}</button>
        <button class="btn" id="forceClear">${fr ? "Revenir aux horaires" : "Back to schedule"}</button>
      </div>
      <form id="hoursForm">
        ${dayNames.map((name, i) => {
          const h = hours[String(i + 1)] || { open: "08:00", close: "22:00", closed: false };
          return `<div class="hours-row"><span>${name}</span>
            <select name="open-${i + 1}">${timeOptions(h.open)}</select>
            <select name="close-${i + 1}">${timeOptions(h.close)}</select>
            <label style="margin:0;display:flex;gap:5px;align-items:center;font-size:12px">
              <input type="checkbox" name="closed-${i + 1}" ${h.closed ? "checked" : ""} style="width:auto">
              ${fr ? "Fermé" : "Closed"}</label></div>`;
        }).join("")}
        <button class="btn" type="button" id="applyMonday">${fr ? "Appliquer lundi à tous les jours" : "Apply Monday to all days"}</button>
        <button class="btn primary full" type="submit" style="margin-top:10px">${fr ? "Enregistrer les horaires" : "Save hours"}</button>
      </form>`)}

    ${accSection("qr", fr ? "QR code et Mon affiche QR" : "QR code and my QR poster",
      fr ? "En plus, pour tes tables et ton comptoir : affiche à imprimer" : "As an extra, for your tables and counter: printable poster", `
      <div class="qr-box"><img src="${qrImgURL(r)}" alt="QR code ${esc(r.name)}">
        <p class="muted small">${fr ? "Les clients scannent, voient ton menu et commandent." : "Customers scan, see your menu and order."}</p></div>
      <div class="poster" id="posterBox">
        <div class="poster-top">${logoSVG(56)}
          <div style="font-size:22px;font-weight:700">${esc(r.name)}</div>
          <div class="small">${esc(r.quartier || "")}${r.quartier ? ", " : ""}${esc(r.city)}</div></div>
        <img class="qr" src="${qrImgURL(r, 460)}" alt="">
        <p style="font-weight:600">${fr ? "Scannez pour voir notre menu et commander" : "Scan to see our menu and order"}</p>
        <p class="muted small">${t("slogan")}</p>
        <div class="poster-band"></div>
      </div>
      <div class="row-gap">
        <button class="btn primary" id="printPoster">${fr ? "Imprimer / télécharger l'affiche" : "Print / download poster"}</button>
        <button class="btn" id="sharePoster">${fr ? "Partager" : "Share"}</button>
      </div>`)}

    ${accSection("offre", fr ? "Mon offre" : "My plan",
      fr ? `Abonnement ${plan.name} actif — ${plan.price.toLocaleString("fr-FR")} FCFA/mois, gratuit jusqu'au ${FREE_UNTIL}`
         : `${plan.name} plan active — free until March 31, 2027`, `
      ${Object.entries(PLANS).map(([key, p]) => `<div class="kv">
        <span><strong>${p.name}</strong><br><span class="muted small">${
          key === "essentiel"
            ? (fr ? "1 restaurant, boutique en ligne, 20 plats, commandes directes retrait et livraison, QR code en plus, Appeler / WhatsApp / Itinéraire" : "1 restaurant, online shop, 20 dishes, direct pickup and delivery orders, QR code as an extra, Call / WhatsApp / Directions")
            : key === "choice"
            ? (fr ? "Plats illimités, commandes directes, offres flash, avis, statistiques de base, équipe de 2" : "Unlimited dishes, direct orders, flash deals, reviews, basic statistics, team of 2")
            : (fr ? "Tout Choice, équipe de 5, statistiques avancées, mise en avant À la une, support prioritaire, plusieurs établissements" : "All of Choice, team of 5, advanced statistics, featured listing, priority support, several locations")
        }</span></span>
        <span>${key === "essentiel" ? `${t("free")} ${fr ? "jusqu'au" : "until"} ${FREE_UNTIL}<br>` : ""}${p.price.toLocaleString("fr-FR")} ${t("perMonth")}${
          r.plan === key ? `<br><span class="plan-badge">${fr ? "Ton offre" : "Your plan"}</span>` : ""}</span></div>`).join("")}
      <p class="muted small">${fr
        ? "Petit budget, petit accès. Gros budget, gros accès. Pour changer d'offre, écris au patron de Zangora."
        : "Small budget, small access. Big budget, big access. To change plan, message the Zangora owner."}</p>`)}

    ${accSection("stats", t("statistics"),
      fr ? "Chiffre d'affaires et commandes" : "Revenue and orders", `
      <div id="restaurantStats"><p class="muted">…</p></div>
      ${r.plan === "essentiel" ? `<div class="lock-note"><span>🔒</span><span>${fr
        ? "Avec Essentiel, tu vois l'essentiel ici. Choice ajoute les statistiques de base et Premium les statistiques avancées."
        : "With Essentiel you see the basics here. Choice adds basic statistics and Premium advanced statistics."}</span></div>` : ""}`)}

    ${accSection("equipe", t("team"),
      fr ? "Gérant et cuisiniers" : "Manager and cooks", `
      ${r.plan === "essentiel"
        ? `<div class="lock-note"><span>🔒</span><span>${fr
            ? "L'équipe (gérant, cuisinier) arrive avec Choice (2 personnes) et Premium (5 personnes). Petit budget, petit accès ; gros budget, gros accès."
            : "Team access (manager, cook) comes with Choice (2 people) and Premium (5 people). Small budget, small access; big budget, big access."}</span></div>`
        : `<p class="muted">${fr
            ? "Ton offre permet une équipe de " + (r.plan === "choice" ? "2" : "5") + " personnes. L'ajout de membres arrive bientôt ; en attendant, partage ton lien de boutique avec ton équipe."
            : "Your plan allows a team of " + (r.plan === "choice" ? "2" : "5") + ". Adding members is coming soon; meanwhile share your shop link with your team."}</p>
           <button class="btn" id="teamShare">${fr ? "Partager mon lien" : "Share my link"}</button>`}`)}

    ${accSection("parametres", t("settings"),
      fr ? "Langue, session et restaurant" : "Language, session and restaurant", `
      <div class="kv"><span>🌐 ${t("language")}</span>
        <button class="btn small-btn" id="restLang">${state.lang === "fr" ? "Français → English" : "English → Français"}</button></div>
      <div class="kv"><span>🔔 ${fr ? "Son des nouvelles commandes" : "New order sound"}</span>
        <span class="switch"><input type="checkbox" id="soundToggle2" ${state.soundOn ? "checked" : ""}><i></i></span></div>
      <div class="kv email-kv"><span>✉️ Email</span>
        <strong class="email-kv-value">${esc(accountEmail() || (fr ? "Email non renseigné" : "No email on file"))}</strong></div>
      <p class="muted small">${isGoogleAccount()
        ? (fr ? "Cet email vient de ton compte Google." : "This email comes from your Google account.")
        : (fr ? "C'est l'email de ton compte Zangora." : "This is your Zangora account email.")}</p>
      <button class="btn full" type="button" data-change-email>✉️ ${fr ? "Changer mon email" : "Change my email"}</button>
      <button class="btn danger full" id="restLogout" style="margin-top:10px">${t("logout")}</button>`)}

    ${accSection("aide", fr ? "Aide et informations" : "Help and information",
      fr ? "Questions, aide et informations" : "Questions, help and information", `
      <div class="footer-links" style="justify-content:flex-start">
        <button data-legal="help">${t("help")}</button>
        <button data-legal="terms">${t("terms")}</button>
        <button data-legal="privacy">${t("privacy")}</button>
      </div>
      <p class="muted small">${fr ? "Support bientôt disponible." : "Support coming soon."}</p>`)}`;

  bindRestaurant(r, fr);
  loadRestaurantOrders(r);
}
function bindRestaurant(r, fr) {
  $$("#restaurantContent [data-rest-view]").forEach((b) => {
    b.onclick = () => { state.restView = b.dataset.restView; renderRestaurant(); };
  });
  const langTop = $("#restLangTop"); if (langTop) langTop.onclick = toggleLang;
  const setTop = $("#restSettingsTop");
  if (setTop) setTop.onclick = () => openAccSection("parametres");
  if (state.restView === "cuisinier") {
    ["profil", "lien", "livraison", "paiement", "horaires", "qr", "stats", "equipe", "offre", "parametres"]
      .forEach((id) => {
        const el = document.querySelector(`#restaurantContent [data-acc="${id}"]`);
        if (el) el.hidden = true;
      });
    openAccSection("commandes");
  }
  $$("#restaurantContent .acc-head").forEach((head) => {
    head.onclick = () => {
      const acc = head.parentElement;
      const wasOpen = acc.classList.contains("open");
      $$("#restaurantContent .acc").forEach((a) => a.classList.remove("open"));
      if (!wasOpen) acc.classList.add("open");
    };
  });
  const photoInput = $("#profilePhotoInput");
  const plus = $('#restaurantContent [data-action="profile-photo"]');
  if (plus) plus.onclick = () => photoInput.click();
  photoInput.onchange = async () => {
    const file = photoInput.files[0];
    if (!file) return;
    const dataUrl = await fileToDataURL(file, 512);
    const { error } = await sb.from("restaurants").update({ photo_url: dataUrl }).eq("id", r.id);
    if (error) { toast(t("error")); return; }
    toast(fr ? "Photo enregistrée" : "Photo saved");
    await loadData(); await refreshSession(); renderRestaurant();
  };
  bindQuartierField($("#profileForm"), () => {
    const cityInput = $('#profileForm input[name="city"]');
    return cityInput ? cityInput.value.trim() : (r.city || "");
  });
  $("#profileForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await sb.from("restaurants").update({
      name: f.get("name"), whatsapp: f.get("whatsapp"), city: f.get("city"),
      quartier: f.get("quartier") || null,
      description: buildRestaurantDescription(f.get("description"),
        deliveryZonesOf(r), paymentInfoOf(r))
    }).eq("id", r.id);
    if (error) { toast(error.message); return; }
    toast(fr ? "Enregistré" : "Saved");
    await loadData(); await refreshSession(); renderRestaurant();
  };
  $("#copyLink").onclick = async () => {
    try { await navigator.clipboard.writeText(shopURL(r)); toast(fr ? "Lien copié" : "Link copied"); }
    catch (e) { toast(shopURL(r)); }
  };
  $("#shareLink").onclick = () => shareText(r.name + " sur Zangora", shopURL(r));
  $("#addDishBtn").onclick = () => openDishForm(null, fr);
  $$("#restaurantContent [data-view-dish]").forEach((b) =>
    b.onclick = () => openDish(b.dataset.viewDish));
  $$("#restaurantContent [data-edit-dish]").forEach((b) =>
    b.onclick = () => openDishForm((state.myDishes || []).find((d) => d.id === b.dataset.editDish), fr));
  $$("#restaurantContent [data-toggle-dish]").forEach((b) =>
    b.onclick = async () => {
      const d = (state.myDishes || []).find((x) => x.id === b.dataset.toggleDish);
      await sb.from("dishes").update({ is_published: !d.is_published }).eq("id", d.id);
      await loadData(); await refreshSession(); renderRestaurant();
    });
  $$("#restaurantContent [data-delete-dish]").forEach((b) =>
    b.onclick = async () => {
      if (!confirm(fr ? "Supprimer ce plat ?" : "Delete this dish?")) return;
      const target = (state.myDishes || []).find((x) => x.id === b.dataset.deleteDish);
      const { error } = await sb.from("dishes").delete().eq("id", b.dataset.deleteDish);
      if (!error && target) await deleteDishVideoFile(target.video_url);
      await loadData(); await refreshSession(); renderRestaurant();
    });
  const deliveryForm = $("#deliveryForm");
  if (deliveryForm) {
    const feeInput = $("#deliveryFeeInput");
    const preview = $("#deliveryPreview");
    const updateDeliveryPreview = () => {
      const fee = Math.max(0, Number(feeInput.value) || 0);
      $$("#deliveryForm [data-delivery-fee]").forEach((b) =>
        b.classList.toggle("active", Number(b.dataset.deliveryFee) === fee));
      preview.textContent = fee > 0
        ? (fr ? "Le client verra : Livraison +" + fcfa(fee) + " dans son total, ou Récupérer moi-même 0 FCFA."
              : "Customers will see: Delivery +" + fcfa(fee) + " in their total, or Pick it up myself 0 FCFA.")
        : (fr ? "Le client verra : Livraison gratuite. Tu ne gagnes rien sur la livraison."
              : "Customers will see: Free delivery. You earn nothing on delivery.");
    };
    $$("#deliveryForm [data-delivery-fee]").forEach((b) => b.onclick = () => {
      feeInput.value = b.dataset.deliveryFee; updateDeliveryPreview();
    });
    feeInput.oninput = updateDeliveryPreview;
    updateDeliveryPreview();
    const enabledToggle = $("#deliveryEnabledToggle");
    enabledToggle.onchange = () => {
      $("#deliverySettings").hidden = !enabledToggle.checked;
      $("#deliveryOffNote").hidden = enabledToggle.checked;
    };
    deliveryForm.onsubmit = async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const enabled = f.get("delivery_enabled") === "on";
      const fee = Math.max(0, Math.floor(Number(f.get("delivery_fee")) || 0));
      const { error } = await sb.from("restaurants").update({
        delivery_enabled: enabled,
        delivery_fee: fee,
        description: buildRestaurantDescription(cleanRestaurantDescription(r.description),
          f.get("delivery_zones"), paymentInfoOf(r))
      }).eq("id", r.id);
      if (error) { toast(error.message); return; }
      toast(fr
        ? (enabled ? "Livraison enregistrée : " + (fee > 0 ? fcfa(fee) + " par commande" : "gratuite")
                   : "Livraison désactivée : retrait seulement")
        : (enabled ? "Delivery saved" : "Delivery off: pickup only"));
      await loadData(); await refreshSession(); renderRestaurant();
      openAccSection("livraison");
    };
  }
  const paymentForm = $("#paymentForm");
  if (paymentForm) paymentForm.onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const info = { holder: String(f.get("pay_holder") || "").trim() };
    const errorBox = $("#paymentFormError");
    for (const op of PAYMENT_OPERATORS) {
      const raw = String(f.get("pay_" + op.key) || "").trim();
      info[op.key] = raw ? cleanPaymentNumber(raw) : "";
      if (raw && !info[op.key]) {
        errorBox.textContent = fr
          ? "Le numéro " + op.label + " semble incomplet. Écris le numéro complet, par exemple +226 70 00 00 00, ou laisse la case vide."
          : "The " + op.label + " number looks incomplete. Write the full number, for example +226 70 00 00 00, or leave the box empty.";
        errorBox.hidden = false;
        const field = e.target.querySelector('[name="pay_' + op.key + '"]');
        if (field) field.focus();
        return;
      }
    }
    errorBox.hidden = true;
    const { error } = await sb.from("restaurants").update({
      description: withPaymentInfo(r.description, info)
    }).eq("id", r.id);
    if (error) { toast(error.message); return; }
    const has = PAYMENT_OPERATORS.some((op) => info[op.key]);
    toast(fr
      ? (has ? "Paiement enregistré : tes clients peuvent payer par Mobile Money"
             : "Paiement enregistré : à la réception seulement")
      : (has ? "Payment saved: customers can pay by Mobile Money"
             : "Payment saved: on receipt only"));
    await loadData(); await refreshSession(); renderRestaurant();
    openAccSection("paiement");
  };
  $("#soundToggle").onchange = (e) => {
    state.soundOn = e.target.checked;
    localStorage.setItem("zangora_sound", state.soundOn ? "on" : "off");
    if (state.soundOn) playBell();
  };
  $("#testSound").onclick = () => { playBell(); if (navigator.vibrate) navigator.vibrate(120); };
  const bigDishes = $("#bigMyDishes");
  if (bigDishes) bigDishes.onclick = () => openAccSection("plats");
  const teamShare = $("#teamShare");
  if (teamShare) teamShare.onclick = () => shareText(r.name + " sur Zangora", shopURL(r));
  const restLang = $("#restLang");
  if (restLang) restLang.onclick = toggleLang;
  const sound2 = $("#soundToggle2");
  if (sound2) sound2.onchange = (e) => {
    state.soundOn = e.target.checked;
    localStorage.setItem("zangora_sound", state.soundOn ? "on" : "off");
    const main = $("#soundToggle"); if (main) main.checked = state.soundOn;
    if (state.soundOn) playBell();
  };
  const restLogout = $("#restLogout");
  if (restLogout) restLogout.onclick = async () => {
    await sb.auth.signOut();
    state.user = null; state.myRestaurant = null; state.myDishes = [];
    clearInterval(state.pollTimer);
    state.newOrdersCount = 0; state.ordersToTreatCount = 0; state.latestNewOrder = null;
    updateOrderBadges(); hideOrderAlert();
    renderHome(); showView("account"); toast(t("logout"));
  };
  const setForce = async (value) => {
    const today = nowIn(tzFor(r.country)).date;
    await sb.from("restaurants")
      .update({ force_open: value, force_date: value === null ? null : today }).eq("id", r.id);
    await loadData(); await refreshSession(); renderRestaurant();
  };
  $("#forceClose").onclick = () => setForce(false);
  $("#forceOpen").onclick = () => setForce(true);
  $("#forceClear").onclick = () => setForce(null);
  $("#applyMonday").onclick = () => {
    const form = $("#hoursForm");
    for (let d = 2; d <= 7; d++) {
      form["open-" + d].value = form["open-1"].value;
      form["close-" + d].value = form["close-1"].value;
      form["closed-" + d].checked = form["closed-1"].checked;
    }
  };
  $("#hoursForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const hours = {};
    for (let d = 1; d <= 7; d++) {
      hours[String(d)] = {
        open: f.get("open-" + d), close: f.get("close-" + d),
        closed: f.get("closed-" + d) === "on"
      };
    }
    const { error } = await sb.from("restaurants").update({ hours }).eq("id", r.id);
    if (error) { toast(error.message); return; }
    toast(fr ? "Horaires enregistrés" : "Hours saved");
    await loadData(); await refreshSession(); renderRestaurant();
  };
  $("#printPoster").onclick = () => {
    let area = $("#printArea");
    if (!area) { area = document.createElement("div"); area.id = "printArea"; document.body.appendChild(area); }
    area.innerHTML = $("#posterBox").outerHTML;
    window.print();
  };
  $("#sharePoster").onclick = () =>
    shareText(r.name + " — " + (fr ? "scannez pour commander" : "scan to order"), shopURL(r));
}
function shareText(title, url) {
  if (navigator.share) navigator.share({ title, url }).catch(() => {});
  else if (navigator.clipboard) {
    navigator.clipboard.writeText(url).then(() => toast(url));
  } else toast(url);
}
function fileToDataURL(file, maxSize) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
function openDishForm(dish, fr) {
  const r = state.myRestaurant;
  const plan = PLANS[r.plan] || PLANS.essentiel;
  if (!dish && (state.myDishes || []).length >= plan.maxDishes) {
    toast(fr ? "Limite Essentiel atteinte : 20 plats. Choice donne les plats illimités."
             : "Essentiel limit reached: 20 dishes. Choice gives unlimited dishes.");
    return;
  }
  /* Vidéo courte : pendant la période gratuite, tous les restaurants
     peuvent l'essayer, sans verrouillage par offre. */
  let selectedVideo = null;        // { file, duration }
  let selectedVideoURL = "";
  let removeExistingVideo = false;
  const existingVideoUrl = dish && dish.video_url ? dish.video_url : "";
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>${dish ? (fr ? "Modifier le plat" : "Edit dish") : (fr ? "Ajouter un plat" : "Add a dish")}</h2>
    <p class="muted small dish-quick-intro">${dish
      ? (fr ? "Change ce que tu veux, puis enregistre." : "Change what you want, then save.")
      : (fr ? "Ajout rapide : photo ou vidéo courte, nom, prix, puis publie en une fois."
            : "Quick add: photo or short video, name, price, then publish in one go.")}</p>
    <form id="dishForm" novalidate>
      <label>${fr ? "Photo du plat" : "Dish photo"}
        <input type="file" name="photo" accept="image/*"></label>
      <p class="muted small" style="margin:-4px 0 8px">${fr
        ? "Mets une belle photo, ou une vidéo courte juste en dessous : Zangora prendra une image de la vidéo comme couverture."
        : "Add a nice photo, or a short video just below: Zangora will take a frame from the video as the cover."}</p>
      <div id="photoPreview">${dish && dish.photo_url
        ? `<img class="dish-photo-preview" src="${esc(dish.photo_url)}" alt="">` : ""}</div>
      <div class="dish-video-field">
        <button type="button" class="btn full" id="videoPickBtn">▶ ${fr
          ? "Ajouter une vidéo courte (30 secondes maximum)"
          : "Add a short video (30 seconds maximum)"}</button>
        <input type="file" id="videoInput" hidden
          accept="video/mp4,video/webm,video/quicktime,video/*,.mov,.m4v,.3gp">
        <p class="muted small">${fr
          ? "Optionnel si tu as déjà une photo. 30 secondes et 8 Mo maximum, pour protéger l'espace. Filme un petit moment du plat, par exemple quand il fume."
          : "Optional if you already have a photo. 30 seconds and 8 MB maximum, to protect storage. Film a short moment of the dish, for example while it is steaming."}</p>
        <div id="videoPreview"></div>
        <div class="video-progress" id="videoProgress" hidden>
          <div class="video-progress-track"><i id="videoProgressBar"></i></div>
          <span class="muted small" id="videoProgressText"></span>
        </div>
      </div>
      <label>${fr ? "Nom du plat" : "Dish name"} *
        <input name="name" required maxlength="80" autocomplete="off"
          placeholder="${fr ? "Ex. Poulet braisé" : "E.g. Grilled chicken"}"
          value="${esc(dish ? dish.name : "")}"></label>
      <div class="dish-price-grid">
        <label>${fr ? "Prix (FCFA)" : "Price (FCFA)"} *
          <input name="price" type="number" min="1" step="50" required inputmode="numeric"
            placeholder="1500" value="${dish ? dish.price : ""}"></label>
        <label>${fr ? "Prix barré (optionnel)" : "Crossed price (optional)"}
          <input name="old_price" type="number" min="0" step="50" inputmode="numeric"
            placeholder="2000" value="${dish && dish.old_price ? dish.old_price : ""}"></label>
      </div>
      <p class="muted small" style="margin:-4px 0 8px">${fr
        ? "Le prix barré, c'est ta propre promotion : il doit être plus grand que le prix."
        : "The crossed price is your own promotion: it must be higher than the price."}</p>
      <label>${fr ? "Catégorie" : "Category"}
        <select name="category">${CATEGORIES.slice(1).map((c) =>
          `<option ${dish && dish.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
      <label>${fr ? "Description courte (optionnel)" : "Short description (optional)"}
        <textarea name="description" rows="2" maxlength="240"
          placeholder="${fr ? "Ex. Servi avec attiéké et sauce piment" : "E.g. Served with attiéké and chilli sauce"}">${esc(dish ? dish.description || "" : "")}</textarea></label>
      <p class="form-error" id="dishFormError" hidden></p>
      <button class="btn primary full dish-publish-btn" type="submit">${dish
        ? (fr ? "Enregistrer" : "Save")
        : (fr ? "Publier mon plat" : "Publish my dish")}</button>
    </form>`;
  $("#formModal").hidden = false;

  const renderVideoPreview = () => {
    const box = $("#videoPreview");
    const pickBtn = $("#videoPickBtn");
    if (!box) return;
    if (selectedVideo) {
      pickBtn.textContent = "▶ " + (fr ? "Remplacer la vidéo" : "Replace the video");
      box.innerHTML = `
        <video class="dish-video-preview" src="${selectedVideoURL}" controls muted loop
          playsinline preload="metadata"
          ${dish && dish.photo_url ? `poster="${esc(dish.photo_url)}"` : ""}></video>
        <p class="small">▶ ${fr ? "Vidéo prête" : "Video ready"} ·
          ${formatVideoDuration(selectedVideo.duration)} ·
          ${formatVideoBytes(selectedVideo.file.size)}</p>
        <button type="button" class="btn small-btn danger" id="videoRemoveBtn">${fr
          ? "Retirer la vidéo" : "Remove the video"}</button>`;
    } else if (existingVideoUrl && !removeExistingVideo) {
      pickBtn.textContent = "▶ " + (fr
        ? "Remplacer la vidéo (30 secondes maximum)"
        : "Replace the video (30 seconds maximum)");
      box.innerHTML = `
        <video class="dish-video-preview" src="${esc(existingVideoUrl)}" controls muted loop
          playsinline preload="metadata"
          ${dish && dish.photo_url ? `poster="${esc(dish.photo_url)}"` : ""}></video>
        <p class="small">▶ ${fr ? "Vidéo actuelle du plat" : "Current dish video"}</p>
        <button type="button" class="btn small-btn danger" id="videoRemoveBtn">${fr
          ? "Retirer la vidéo" : "Remove the video"}</button>`;
    } else {
      pickBtn.textContent = "▶ " + (fr
        ? "Ajouter une vidéo courte (30 secondes maximum)"
        : "Add a short video (30 seconds maximum)");
      box.innerHTML = removeExistingVideo
        ? `<p class="muted small">${fr
            ? "La vidéo sera retirée quand tu publieras."
            : "The video will be removed when you publish."}</p>`
        : "";
    }
    const removeBtn = $("#videoRemoveBtn");
    if (removeBtn) removeBtn.onclick = () => {
      if (selectedVideo) {
        selectedVideo = null;
        if (selectedVideoURL) URL.revokeObjectURL(selectedVideoURL);
        selectedVideoURL = "";
        $("#videoInput").value = "";
      } else {
        removeExistingVideo = true;
      }
      renderVideoPreview();
    };
  };
  renderVideoPreview();
  const photoInput = $('#dishForm input[name="photo"]');
  if (photoInput) photoInput.onchange = () => {
    const file = photoInput.files && photoInput.files[0];
    const box = $("#photoPreview");
    if (!file || !box) return;
    const url = URL.createObjectURL(file);
    box.innerHTML = `<img class="dish-photo-preview" src="${url}" alt="">`;
  };
  $("#videoPickBtn").onclick = () => $("#videoInput").click();
  $("#videoInput").onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const check = await validateDishVideo(file, fr);
    if (!check.ok) { toast(check.message); return; }
    if (selectedVideoURL) URL.revokeObjectURL(selectedVideoURL);
    selectedVideo = { file, duration: check.duration };
    selectedVideoURL = URL.createObjectURL(file);
    removeExistingVideo = false;
    renderVideoPreview();
    toast(fr
      ? `Vidéo acceptée : ${formatVideoDuration(check.duration)}, ${formatVideoBytes(file.size)}.`
      : `Video accepted: ${formatVideoDuration(check.duration)}, ${formatVideoBytes(file.size)}.`);
  };

  $("#dishForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const errorBox = $("#dishFormError");
    const showDishError = (message) => {
      if (errorBox) {
        errorBox.textContent = message;
        errorBox.hidden = false;
        errorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else toast(message);
    };
    if (errorBox) errorBox.hidden = true;
    const dishName = String(f.get("name") || "").trim();
    const price = Number(f.get("price"));
    const oldPrice = f.get("old_price") ? Number(f.get("old_price")) : null;
    if (!dishName) {
      showDishError(fr ? "Écris le nom du plat, par exemple « Poulet braisé »."
                       : "Enter the dish name, for example “Grilled chicken”.");
      return;
    }
    if (!price || price <= 0) {
      showDishError(fr ? "Écris le prix du plat en FCFA, par exemple 1500."
                       : "Enter the dish price in FCFA, for example 1500.");
      return;
    }
    if (oldPrice !== null && oldPrice <= price) {
      showDishError(fr ? "Le prix barré doit être plus grand que le prix. Sinon, laisse-le vide."
                       : "The crossed price must be higher than the price. Otherwise, leave it empty.");
      return;
    }
    let photoUrl = dish ? dish.photo_url : null;
    const file = f.get("photo");
    const hasNewPhoto = Boolean(file && file.size);
    const hasVideo = Boolean(selectedVideo || (existingVideoUrl && !removeExistingVideo));
    if (!photoUrl && !hasNewPhoto && !hasVideo) {
      showDishError(fr
        ? "Ajoute une photo du plat, ou une vidéo courte : les clients doivent voir ton plat."
        : "Add a dish photo, or a short video: customers need to see your dish.");
      return;
    }
    const btn = e.target.querySelector("button[type=submit]"); btn.disabled = true;
    const progressBox = $("#videoProgress");
    const progressBar = $("#videoProgressBar");
    const progressText = $("#videoProgressText");
    const setProgress = (ratio, label) => {
      if (!progressBox) return;
      progressBox.hidden = false;
      if (progressBar) progressBar.style.width = Math.round(ratio * 100) + "%";
      if (progressText) progressText.textContent = label;
    };
    try {
      if (hasNewPhoto) photoUrl = await fileToDataURL(file, 900);
      else if (!photoUrl && selectedVideo) {
        /* Vidéo sans photo : une image de la vidéo devient la couverture. */
        photoUrl = await videoFrameToDataURL(selectedVideo.file, 900);
      }
    } catch (err) {
      btn.disabled = false;
      showDishError(fr
        ? "La photo n'a pas pu être lue. Essaie une autre photo, ou ajoute une photo en plus de la vidéo."
        : "The photo could not be read. Try another photo, or add a photo as well as the video.");
      return;
    }
    if (!photoUrl) {
      btn.disabled = false;
      showDishError(fr
        ? "Ajoute aussi une photo du plat : elle servira de couverture."
        : "Also add a dish photo: it will be used as the cover.");
      return;
    }

    /* Vidéo : envoi vers Storage d'abord. Si le SQL vidéo n'est pas
       encore exécuté, on publie le plat avec sa photo, sans casser. */
    let uploaded = null;
    let videoComingSoon = false;
    if (selectedVideo) {
      setProgress(0, fr ? "Envoi de la vidéo… 0 %" : "Sending the video… 0%");
      try {
        uploaded = await uploadDishVideo(selectedVideo.file, r.id, (ratio) => {
          setProgress(ratio, fr
            ? `Envoi de la vidéo… ${Math.round(ratio * 100)} %`
            : `Sending the video… ${Math.round(ratio * 100)}%`);
        });
        setProgress(1, fr ? "Vidéo envoyée, publication du plat…" : "Video sent, publishing the dish…");
      } catch (err) {
        if (isVideoSetupError(err)) {
          videoComingSoon = true;
          if (progressBox) progressBox.hidden = true;
        } else {
          btn.disabled = false;
          if (progressBox) progressBox.hidden = true;
          toast(fr
            ? "La vidéo n'a pas pu être envoyée. Vérifie ta connexion et réessaie, ou retire la vidéo pour publier avec la photo seulement."
            : "The video could not be sent. Check your connection and try again, or remove the video to publish with the photo only.");
          return;
        }
      }
    }

    const payload = {
      restaurant_id: r.id, name: dishName, price, old_price: oldPrice,
      category: f.get("category"),
      description: String(f.get("description") || "").trim() || null,
      photo_url: photoUrl, is_published: true
    };
    const wantsVideoChange = Boolean(uploaded || removeExistingVideo);
    if (uploaded) payload.video_url = uploaded.url;
    else if (removeExistingVideo) payload.video_url = null;

    const saveDish = (body) => dish
      ? sb.from("dishes").update(body).eq("id", dish.id)
      : sb.from("dishes").insert(body);
    let { error } = await saveDish(payload);
    if (error && wantsVideoChange && isVideoSetupError(error)) {
      /* Colonne video_url absente : le plat part quand même, avec photo. */
      videoComingSoon = true;
      const retry = { ...payload };
      delete retry.video_url;
      ({ error } = await saveDish(retry));
      if (!error && uploaded) await deleteDishVideoFile(uploaded.url);
    }
    if (error) {
      if (uploaded) await deleteDishVideoFile(uploaded.url);
      btn.disabled = false;
      if (progressBox) progressBox.hidden = true;
      showDishError(fr
        ? "Le plat n'a pas pu être publié. Vérifie ta connexion et réessaie."
        : "The dish could not be published. Check your connection and try again.");
      return;
    }
    /* Ancien fichier supprimé seulement après publication réussie. */
    if (existingVideoUrl && (uploaded || removeExistingVideo) && !videoComingSoon) {
      await deleteDishVideoFile(existingVideoUrl);
    }
    if (selectedVideoURL) URL.revokeObjectURL(selectedVideoURL);
    $("#formModal").hidden = true;
    toast(videoComingSoon
      ? (fr ? "Plat publié avec sa photo. La vidéo arrive, réessaie bientôt."
            : "Dish published with its photo. Video is coming, try again soon.")
      : (fr ? "Plat publié" : "Dish published"));
    await loadData(); await refreshSession(); renderRestaurant();
    openAccSection("plats");
  };
}
function videoFrameToDataURL(file, maxSize) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    let done = false;
    const finish = (fn, value) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      fn(value);
    };
    const timer = setTimeout(() => finish(reject, new Error("video frame timeout")), 8000);
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const target = Math.min(0.6, Math.max(0, (video.duration || 1) / 3));
      try { video.currentTime = target; } catch (e) { /* première image */ }
    };
    video.onseeked = () => {
      clearTimeout(timer);
      try {
        const scale = Math.min(1, maxSize / Math.max(video.videoWidth || maxSize, video.videoHeight || maxSize));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round((video.videoWidth || maxSize) * scale));
        canvas.height = Math.max(1, Math.round((video.videoHeight || maxSize) * scale));
        canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
        finish(resolve, canvas.toDataURL("image/jpeg", 0.82));
      } catch (e) { finish(reject, e); }
    };
    video.onerror = () => { clearTimeout(timer); finish(reject, new Error("video frame")); };
    video.src = url;
  });
}

/* ---------- Commandes du restaurant + son ---------- */
const ACTIVE_ORDER_STATUSES = ["nouvelle", "acceptee", "en_preparation", "prete"];
function ordersTreatCardHTML(fr) {
  if (!state.myRestaurant || !state.ordersToTreatCount) return "";
  return `<button class="orders-treat-card" data-open-restaurant-orders>
    <span class="orders-treat-icon" aria-hidden="true">🔔</span>
    <span><strong>${fr ? "Commandes à traiter" : "Orders to handle"} · ${state.ordersToTreatCount}</strong>
    <small>${state.newOrdersCount > 0
      ? (fr ? state.newOrdersCount + " nouvelle(s) à confirmer. Appuie ici, tu arrives directement sur la commande."
            : state.newOrdersCount + " new to confirm. Tap here to go straight to the order.")
      : (fr ? "Appuie ici pour continuer : prête à récupérer ou en livraison, puis récupérée ou livrée."
            : "Tap here to continue: ready for pickup or out for delivery, then picked up or delivered.")}</small></span>
    ${state.newOrdersCount > 0 ? `<em class="orders-treat-badge">${state.newOrdersCount}</em>` : ""}
    <span class="acc-card-arrow" aria-hidden="true">›</span>
  </button>`;
}
function updateOrderBadges() {
  const badge = $("#accountBadge");
  if (badge) {
    badge.textContent = state.newOrdersCount > 9 ? "9+" : String(state.newOrdersCount || "");
    badge.hidden = !state.newOrdersCount;
  }
  $$("[data-new-orders-badge]").forEach((el) => {
    el.textContent = state.newOrdersCount > 9 ? "9+" : String(state.newOrdersCount || "");
    el.hidden = !state.newOrdersCount;
  });
  const slot = $("#ordersTreatSlot");
  if (slot) slot.innerHTML = ordersTreatCardHTML(state.lang !== "en");
}
function setOrderCounts(orders) {
  const list = orders || [];
  state.newOrdersCount = list.filter((o) => o.status === "nouvelle").length;
  state.ordersToTreatCount = list.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status)).length;
  const fresh = list.filter((o) => o.status === "nouvelle")
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))[0];
  state.latestNewOrder = fresh || null;
  updateOrderBadges();
  if (!state.newOrdersCount) hideOrderAlert();
  return fresh || null;
}
function openRestaurantOrders(orderId) {
  state.focusRestaurantOrders = true;
  if (orderId) state.highlightOrderId = orderId;
  else if (state.latestNewOrder) state.highlightOrderId = state.latestNewOrder.id;
  /* Le son répétitif s'arrête quand on arrive sur les commandes,
     mais l'alerte visuelle reste jusqu'à l'acceptation. */
  clearInterval(state.alertTimer);
  showView("restaurant");
  openAccSection("commandes");
}
function orderPaymentHTML(o, fr) {
  const pay = orderPaymentOf(o);
  const active = ACTIVE_ORDER_STATUSES.includes(o.status);
  if (pay.method === "mobile") {
    return `<div class="order-payment ${pay.confirmed ? "is-confirmed" : "is-pending"}">
      <strong>📱 ${fr ? "Paiement Mobile Money" : "Mobile Money payment"} · ${esc(pay.operator)}</strong>
      <span>${pay.confirmed
        ? (fr ? "✓ Paiement reçu confirmé · " + fcfa(o.total) + " déjà payés, rien à encaisser."
              : "✓ Payment received confirmed · " + fcfa(o.total) + " already paid, nothing to collect.")
        : (fr ? "À vérifier : le client dit avoir envoyé " + fcfa(o.total) +
              (pay.number ? " au " + esc(pay.number) : "") +
              (pay.reference ? ". Réf/expéditeur : " + esc(pay.reference) : "") +
              ". Vérifie ton Mobile Money avant de préparer ou d'envoyer en livraison."
            : "To check: the customer says they sent " + fcfa(o.total) +
              (pay.number ? " to " + esc(pay.number) : "") +
              (pay.reference ? ". Ref/sender: " + esc(pay.reference) : "") +
              ". Check your Mobile Money before preparing or sending it out.")}</span>
      ${active && !pay.confirmed
        ? `<button class="btn green full" data-payment-received="${o.id}">✓ ${fr ? "Paiement reçu" : "Payment received"}</button>`
        : ""}
    </div>`;
  }
  return `<div class="order-payment is-cash">
    <strong>💵 ${fr ? "Payer à la réception" : "Pay on receipt"}</strong>
    <span>${o.mode === "livraison"
      ? (fr ? "Le client paie " + fcfa(o.total) + " en espèces au livreur, qui te remet l'argent."
            : "The customer pays " + fcfa(o.total) + " in cash to the rider, who gives you the money.")
      : (fr ? "Le client paie " + fcfa(o.total) + " en espèces au comptoir quand il récupère."
            : "The customer pays " + fcfa(o.total) + " in cash at the counter on pickup.")}</span>
  </div>`;
}
async function confirmOrderPayment(o, r, btn) {
  const fr = state.lang !== "en";
  if (btn) { btn.disabled = true; btn.textContent = fr ? "Enregistrement…" : "Saving…"; }
  const note = [String(o.note || "").trim(), ORDER_PAYMENT_CONFIRMED]
    .filter(Boolean).join(" | ");
  const { data, error } = await sb.from("orders")
    .update({ note, updated_at: new Date().toISOString() }).eq("id", o.id).select("id");
  if (error || !data || !data.length) {
    console.error("Zangora paiement reçu:", error && (error.code || error.message));
    toast(fr ? "Le paiement n'a pas pu être confirmé. Vérifie ta connexion, puis réessaie."
             : "The payment could not be confirmed. Check your connection, then try again.");
    loadRestaurantOrders(r);
    return;
  }
  toast(fr ? "✓ Paiement reçu confirmé. Tu peux préparer ou envoyer la commande."
           : "✓ Payment received confirmed. You can prepare or send the order.");
  state.highlightOrderId = o.id;
  await loadRestaurantOrders(r);
}
async function loadRestaurantOrders(r) {
  const box = $("#restaurantOrders");
  if (!box || !sb) return;
  const fr = state.lang !== "en";
  const { data, error } = await sb.from("orders")
    .select("*, order_items(*)").eq("restaurant_id", r.id)
    .order("created_at", { ascending: false }).limit(80);
  if (error) {
    box.innerHTML = `<p class="form-error">${fr
      ? "Les commandes n'ont pas pu se charger. Vérifie ta connexion, puis rouvre Commandes du jour."
      : "Orders could not load. Check your connection, then reopen Today's orders."}</p>`;
    return;
  }
  const rank = { nouvelle: 0, acceptee: 1, en_preparation: 2, prete: 3, terminee: 4, annulee: 5 };
  const orders = (data || []).slice().sort((a, b) =>
    (rank[a.status] ?? 9) - (rank[b.status] ?? 9) ||
    new Date(b.created_at) - new Date(a.created_at));
  setOrderCounts(orders);
  const today = new Date().toDateString();
  const todays = orders.filter((o) => new Date(o.created_at).toDateString() === today);
  const statsBox = $("#restaurantStats");
  if (statsBox) {
    const rating = ratingOf(r.id);
    const done = orders.filter((o) => o.status === "terminee");
    statsBox.innerHTML = `<div class="stat-grid">
      <div class="stat-card"><b>${todays.length}</b>${fr ? "Commandes aujourd'hui" : "Orders today"}</div>
      <div class="stat-card"><b>${fcfa(todays.reduce((a, o) => a + o.total, 0))}</b>${fr ? "Total aujourd'hui" : "Total today"}</div>
      <div class="stat-card"><b>${orders.length}</b>${fr ? "Commandes au total" : "Total orders"}</div>
      <div class="stat-card"><b>${fcfa(done.reduce((a, o) => a + o.total, 0))}</b>${fr ? "Récupérées / livrées" : "Picked up / delivered"}</div>
      <div class="stat-card"><b>${(state.myDishes || []).filter((d) => d.is_published).length}</b>${fr ? "Plats publiés" : "Published dishes"}</div>
      <div class="stat-card"><b>${rating ? "★ " + rating.avg : "—"}</b>${rating ? rating.count + " " + t("reviews").toLowerCase() : (fr ? "Pas encore d'avis" : "No reviews yet")}</div>
    </div>`;
  }
  const active = orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status));
  const finished = orders.filter((o) => !ACTIVE_ORDER_STATUSES.includes(o.status));
  const orderCard = (o) => {
    const phoneDigits = String(o.customer_phone || "").replace(/[^\d+]/g, "");
    const waDigits = phoneDigits.replace(/\D/g, "");
    return `<article class="card rest-order-card ${o.status === "nouvelle" ? "is-new" : ""} ${state.highlightOrderId === o.id ? "is-highlight" : ""}"
      id="rest-order-${o.id}" style="box-shadow:none">
      <div class="rest-order-head">
        <span><strong>${esc(o.order_code)}</strong> · ${esc(o.customer_name || "")}<br>
        <span class="muted small">${new Date(o.created_at).toLocaleString(fr ? "fr-FR" : "en-GB")} ·
        ${o.mode === "livraison" ? "🛵 " + t("delivery") : "🏃 " + t("pickup")}</span></span>
        <span class="status-pill ${o.status === "terminee" || o.status === "prete" ? "done" : o.status === "annulee" ? "cancel" : ""}">${statusLabel(o.status, o.mode, fr)}</span>
      </div>
      <div class="order-steps">${orderStepsHTML(o.status, fr, o.mode)}</div>
      ${(o.order_items || []).length
        ? orderItemsHTML(o.order_items)
        : `<p class="muted small">${fr ? "Plats non détaillés pour cette commande." : "Dishes not detailed for this order."}</p>`}
      <div class="kv"><span>${fr ? "Produits" : "Items"}</span><span>${fcfa(o.subtotal != null ? o.subtotal : (o.total - (Number(o.delivery_fee) || 0)))}</span></div>
      <div class="kv"><span>${o.mode === "livraison" ? "🛵 " + t("deliveryFee") : "🏃 " + t("pickup")}</span>
        <span>${o.mode === "livraison"
          ? (Number(o.delivery_fee) > 0 ? "+" + fcfa(o.delivery_fee) : t("free"))
          : "0 FCFA"}</span></div>
      <div class="kv total rest-order-total"><span>${t("total")} ${orderPaymentOf(o).method === "mobile"
        ? (orderPaymentOf(o).confirmed
            ? (fr ? "déjà payé par Mobile Money" : "already paid by Mobile Money")
            : (fr ? "payé par Mobile Money, à vérifier" : "paid by Mobile Money, to check"))
        : (fr ? "à encaisser à la réception" : "to collect on receipt")}</span><span>${fcfa(o.total)}</span></div>
      ${orderPaymentHTML(o, fr)}
      ${o.mode === "livraison" && addressWithoutMapsUrl(o.address)
        ? `<p class="rest-order-address">📍 ${esc(addressWithoutMapsUrl(o.address))}${mapsUrlFromText(o.address) ? (fr ? " · position partagée ✓" : " · location shared ✓") : ""}</p>` : ""}
      ${cleanOrderNote(o.note) ? `<p class="muted small">📝 ${esc(cleanOrderNote(o.note))}</p>` : ""}
      ${nextStatusButton(o, fr)}
      <div class="row-gap rest-order-actions">
        ${o.mode === "livraison" ? `<a class="btn small-btn primary" target="_blank" rel="noopener"
          href="${esc(itineraryUrlForOrder(o, r))}">🧭 ${fr ? "Itinéraire" : "Directions"}</a>` : ""}
        <a class="btn small-btn" href="tel:${esc(phoneDigits)}">📞 ${fr ? "Appeler le client" : "Call the customer"} ${esc(o.customer_phone || "")}</a>
        ${waDigits ? `<a class="btn small-btn" target="_blank" rel="noopener"
          href="https://wa.me/${esc(waDigits)}?text=${encodeURIComponent((fr ? "Bonjour, c'est " : "Hello, this is ") + r.name + (fr ? " pour ta commande " : " about your order ") + o.order_code)}">💬 WhatsApp</a>` : ""}
        ${["nouvelle", "acceptee", "en_preparation"].includes(o.status)
          ? `<button class="btn small-btn danger" data-order-cancel="${o.id}" data-order-mode="${orderModeOf(o.mode)}">${fr ? "Annuler" : "Cancel"}</button>` : ""}
      </div></article>`;
  };
  box.innerHTML = `
    <div class="rest-orders-summary">
      <strong>${state.ordersToTreatCount
        ? (fr ? state.ordersToTreatCount + " commande(s) à traiter" : state.ordersToTreatCount + " order(s) to handle")
        : (fr ? "Aucune commande à traiter" : "No order to handle")}</strong>
      <span>${fr ? "Aujourd'hui : " + todays.length + " commande(s) · " + fcfa(todays.reduce((a, o) => a + o.total, 0))
                 : "Today: " + todays.length + " order(s) · " + fcfa(todays.reduce((a, o) => a + o.total, 0))}</span>
    </div>
    ${active.length ? `<h3 class="rest-orders-title">🔔 ${fr ? "À traiter maintenant" : "Handle now"}</h3>` + active.map(orderCard).join("") : ""}
    ${finished.length ? `<h3 class="rest-orders-title">${fr ? "Récupérées, livrées et annulées" : "Picked up, delivered and cancelled"}</h3>` + finished.slice(0, 20).map(orderCard).join("") : ""}
    ${!orders.length ? `<div class="empty"><span class="empty-icon">🧾</span>${fr
      ? "Aucune commande pour le moment. Quand un client commande, elle apparaît ici en haut, avec un gros bouton Confirmer la commande."
      : "No orders yet. When a customer orders, it appears here at the top, with a big Confirm button."}</div>` : ""}`;
  $$("#restaurantOrders [data-payment-received]").forEach((b) =>
    b.onclick = () => {
      const order = orders.find((x) => x.id === b.dataset.paymentReceived);
      if (order) confirmOrderPayment(order, r, b);
    });
  $$("#restaurantOrders [data-order-next]").forEach((b) =>
    b.onclick = () => {
      const order = orders.find((x) => x.id === b.dataset.orderNext);
      const pay = order ? orderPaymentOf(order) : null;
      if (pay && pay.method === "mobile" && !pay.confirmed &&
          ["en_preparation", "prete"].includes(b.dataset.next) &&
          !confirm(fr
            ? "Attention : le paiement Mobile Money de " + fcfa(order.total) +
              " n'est pas encore confirmé. Vérifie d'abord ton Mobile Money. Continuer quand même ?"
            : "Careful: the Mobile Money payment of " + fcfa(order.total) +
              " is not confirmed yet. Check your Mobile Money first. Continue anyway?"))
        return;
      updateOrderStatus(b.dataset.orderNext, b.dataset.next, r, b, b.dataset.orderMode);
    });
  $$("#restaurantOrders [data-order-cancel]").forEach((b) =>
    b.onclick = () => {
      if (confirm(fr ? "Annuler cette commande ? Le client verra « Annulée » dans son suivi."
                     : "Cancel this order? The customer will see “Cancelled” in tracking."))
        updateOrderStatus(b.dataset.orderCancel, "annulee", r, b, b.dataset.orderMode);
    });
  if (state.focusRestaurantOrders) {
    openAccSection("commandes");
    const target = state.highlightOrderId && document.getElementById("rest-order-" + state.highlightOrderId);
    setTimeout(() => {
      const el = target || box.querySelector(".rest-order-card.is-new") || box;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 180);
    state.focusRestaurantOrders = false;
  }
}
function nextStatusButton(o, fr) {
  const livraison = orderModeOf(o.mode) === "livraison";
  /* Un seul gros bouton principal, selon le mode du client.
     La préparation n'est jamais imposée : bouton secondaire
     optionnel, seulement pour les plats à cuisiner. */
  const flow = {
    nouvelle: ["acceptee", fr ? "✅ Confirmer la commande" : "✅ Confirm the order"],
    acceptee: ["prete", livraison
      ? (fr ? "🛵 Envoyer en livraison" : "🛵 Send out for delivery")
      : (fr ? "🛎️ C'est prêt à récupérer" : "🛎️ Ready for pickup")],
    en_preparation: ["prete", livraison
      ? (fr ? "🛵 Envoyer en livraison" : "🛵 Send out for delivery")
      : (fr ? "🛎️ C'est prêt à récupérer" : "🛎️ Ready for pickup")],
    prete: ["terminee", livraison
      ? (fr ? "✔️ Marquer comme livrée" : "✔️ Mark as delivered")
      : (fr ? "✔️ Le client a récupéré" : "✔️ Customer picked it up")]
  };
  const next = flow[o.status];
  if (!next) return "";
  const hints = fr ? {
    nouvelle: livraison
      ? "Confirme d'abord. Ensuite, tu pourras l'envoyer en livraison, sans étape de préparation obligatoire."
      : "Confirme d'abord. Ensuite, dis quand c'est prêt à récupérer, sans étape de préparation obligatoire.",
    acceptee: livraison
      ? "Une boisson ou un plat déjà prêt ? Envoie directement en livraison. La préparation est seulement si tu dois cuisiner."
      : "Une boisson ou un plat déjà prêt ? Dis directement que c'est prêt. La préparation est seulement si tu dois cuisiner.",
    en_preparation: livraison
      ? "Quand c'est fini, envoie en livraison : le client verra « Ton livreur est en route »."
      : "Quand c'est fini, dis que c'est prêt : le client viendra récupérer lui-même.",
    prete: livraison
      ? "Appuie quand le livreur a remis la commande au client."
      : "Appuie quand le client est venu récupérer sa commande."
  } : {
    nouvelle: livraison
      ? "Confirm first. Then you can send it out for delivery, with no compulsory preparation step."
      : "Confirm first. Then say when it is ready for pickup, with no compulsory preparation step.",
    acceptee: livraison
      ? "A drink or a dish that is already ready? Send it straight out for delivery. Preparation is only if you need to cook."
      : "A drink or a dish that is already ready? Say it is ready straight away. Preparation is only if you need to cook.",
    en_preparation: livraison
      ? "When it is done, send it out for delivery: the customer will see “Your rider is on the way”."
      : "When it is done, say it is ready: the customer will come and pick it up.",
    prete: livraison
      ? "Tap when the rider has handed the order to the customer."
      : "Tap when the customer has come to pick up the order."
  };
  return `<button class="btn primary full rest-order-next" data-order-next="${o.id}" data-next="${next[0]}" data-order-mode="${orderModeOf(o.mode)}">${next[1]}</button>
    ${o.status === "acceptee" ? `<button class="btn full rest-order-prepare" data-order-next="${o.id}" data-next="en_preparation" data-order-mode="${orderModeOf(o.mode)}">${fr ? "🍳 Je prépare d'abord (optionnel)" : "🍳 I will prepare first (optional)"}</button>` : ""}
    <p class="muted small rest-order-next-hint">${hints[o.status] || ""}</p>`;
}
async function updateOrderStatus(id, status, r, btn, mode) {
  const fr = state.lang !== "en";
  const livraison = orderModeOf(mode) === "livraison";
  if (btn) { btn.disabled = true; btn.textContent = fr ? "Enregistrement…" : "Saving…"; }
  const { data, error } = await sb.from("orders")
    .update({ status, updated_at: new Date().toISOString() }).eq("id", id).select("id");
  if (error || !data || !data.length) {
    console.error("Zangora statut commande:", error && (error.code || error.message));
    toast(fr ? "Le statut n'a pas pu être enregistré. Vérifie ta connexion, puis réessaie."
             : "The status could not be saved. Check your connection, then try again.");
    loadRestaurantOrders(r);
    return;
  }
  const messages = fr ? {
    acceptee: livraison
      ? "Commande confirmée. Quand c'est prêt, appuie sur Envoyer en livraison."
      : "Commande confirmée. Quand c'est prêt, appuie sur C'est prêt à récupérer.",
    en_preparation: "Préparation commencée. Le client le voit dans son suivi.",
    prete: livraison
      ? "En livraison. Le client voit : ton livreur est en route."
      : "Prête à récupérer. Le client peut venir chercher sa commande.",
    terminee: livraison ? "Commande livrée. Merci !" : "Commande récupérée. Merci !",
    annulee: "Commande annulée."
  } : {
    acceptee: livraison
      ? "Order confirmed. When it is ready, tap Send out for delivery."
      : "Order confirmed. When it is ready, tap Ready for pickup.",
    en_preparation: "Preparation started. The customer can see it in tracking.",
    prete: livraison
      ? "Out for delivery. The customer sees: your rider is on the way."
      : "Ready for pickup. The customer can come and collect the order.",
    terminee: livraison ? "Order delivered. Thank you!" : "Order picked up. Thank you!",
    annulee: "Order cancelled."
  };
  toast(messages[status] || (fr ? "Statut enregistré" : "Status saved"));
  state.highlightOrderId = id;
  await loadRestaurantOrders(r);
  checkNewOrders(false);
}

function playBell() {
  try {
    state.audioCtx = state.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const ctx = state.audioCtx;
    if (ctx.state === "suspended") ctx.resume();
    [880, 1174, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = "sine"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.22);
      gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + i * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.22 + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.22);
      osc.stop(ctx.currentTime + i * 0.22 + 0.55);
    });
  } catch (e) { /* navigateur sans son */ }
}
function hideOrderAlert() {
  clearInterval(state.alertTimer);
  const box = $("#newOrderAlert");
  if (box) box.hidden = true;
}
function stopOrderAlert() { hideOrderAlert(); }
function showNewOrderAlert(order) {
  const fr = state.lang !== "en";
  const alertBox = $("#newOrderAlert");
  if (!alertBox || !order) return;
  const count = (order.order_items || []).reduce((a, i) => a + (i.quantity || 0), 0);
  alertBox.innerHTML = `<button type="button" class="order-alert-btn" id="openNewOrder">
    <span class="order-alert-icon" aria-hidden="true">🔔</span>
    <span class="order-alert-copy"><strong>${state.newOrdersCount > 1
      ? (fr ? state.newOrdersCount + " nouvelles commandes à confirmer" : state.newOrdersCount + " new orders to confirm")
      : (fr ? "Nouvelle commande à confirmer" : "New order to confirm")} ${esc(order.order_code || "")}</strong>
    <small>${count ? count + (fr ? " plat(s) · " : " dish(es) · ") : ""}${fcfa(order.total)} · ${fr
      ? "Appuie ici : tu arrives directement sur la commande, puis sur Confirmer la commande."
      : "Tap here: you go straight to the order, then tap Confirm the order."}</small></span>
    <span class="order-alert-go">${fr ? "Voir ›" : "See ›"}</span></button>`;
  alertBox.hidden = false;
  $("#openNewOrder").onclick = () => openRestaurantOrders(order.id);
}
async function checkNewOrders(withSound) {
  if (!sb || !state.myRestaurant) return;
  const { data, error } = await sb.from("orders")
    .select("id, order_code, total, status, created_at, order_items(quantity)")
    .eq("restaurant_id", state.myRestaurant.id)
    .in("status", ACTIVE_ORDER_STATUSES)
    .order("created_at", { ascending: false }).limit(80);
  if (error) return;
  const orders = data || [];
  const before = state.newOrdersCount + "/" + state.ordersToTreatCount;
  const fresh = orders.filter((o) => o.status === "nouvelle" && !state.seenOrderIds.has(o.id));
  const latest = setOrderCounts(orders);
  const changed = before !== state.newOrdersCount + "/" + state.ordersToTreatCount;
  if (!latest) return;
  showNewOrderAlert(latest);
  if (fresh.length) {
    fresh.forEach((o) => state.seenOrderIds.add(o.id));
    localStorage.setItem("zangora_seen_orders", JSON.stringify(Array.from(state.seenOrderIds).slice(-200)));
    if (withSound !== false && state.soundOn) {
      playBell();
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      clearInterval(state.alertTimer);
      state.alertTimer = setInterval(() => { if (state.soundOn) playBell(); }, 6000);
    }
  }
  if ((fresh.length || changed) && !$("#view-restaurant").hidden && $("#restaurantOrders"))
    loadRestaurantOrders(state.myRestaurant);
  if ((fresh.length || changed) && !$("#view-account").hidden) renderAccount();
}
function startOrderPolling() {
  clearInterval(state.pollTimer);
  if (!sb || !state.myRestaurant) return;
  checkNewOrders(true);
  state.pollTimer = setInterval(() => checkNewOrders(true), 10000);
}

/* ---------- Tableau administrateur (Aziz seul) ---------- */
let adminTab = "overview";
let adminData = null;
let adminRestQuery = "", adminDishQuery = "", adminOrderFilter = "all";
const ADMIN_IN_PROGRESS = ["nouvelle", "acceptee", "en_preparation", "prete"];
function adminPlanBadge(plan) {
  const p = PLANS[plan] || PLANS.essentiel;
  return `<span class="adm-plan-badge adm-plan-${esc(plan || "essentiel")}">${plan === "premium" ? "👑 " : ""}${p.name}</span>`;
}
function adminDate(v, withTime) {
  if (!v) return "—";
  const d = new Date(v);
  if (isNaN(d)) return "—";
  const fr = state.lang !== "en";
  return d.toLocaleDateString(fr ? "fr-FR" : "en-GB",
    { day: "numeric", month: fr ? "short" : "short", year: "numeric" }) +
    (withTime ? ", " + d.toLocaleTimeString(fr ? "fr-FR" : "en-GB",
      { hour: "2-digit", minute: "2-digit" }) : "");
}
async function adminWrite(table, values, id, okMsg) {
  const fr = state.lang !== "en";
  const { data, error } = await sb.from(table).update(values).eq("id", id).select("id");
  if (error || !data || !data.length) {
    toast(fr ? "Action refusée par la base (droits admin). Vérifie le schéma Supabase."
             : "Action refused by the database (admin rights). Check the Supabase schema.");
    return false;
  }
  toast(okMsg);
  await loadData();
  await renderAdmin(true);
  return true;
}
async function renderAdmin(force) {
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  if (!isAdmin()) {
    $("#adminContent").innerHTML = `<div class="empty"><span class="empty-icon">🛡️</span>${L(
      "Cette page est réservée au patron de Zangora.",
      "This page is for the Zangora owner only.")}</div>`;
    return;
  }
  if (!adminData || force) {
    $("#adminContent").innerHTML = `<div class="adm-hero"><p class="muted" style="color:#ddd">…</p></div>`;
    const [rRes, dRes, oRes] = await Promise.all([
      sb.from("restaurants").select("*").order("created_at", { ascending: false }),
      sb.from("dishes").select("*").order("created_at", { ascending: false }),
      sb.from("orders").select("*, order_items(dish_name, unit_price, quantity)")
        .order("created_at", { ascending: false }).limit(500)
    ]);
    adminData = {
      rests: rRes.data || [], dishes: dRes.data || [], orders: oRes.data || [],
      error: rRes.error || dRes.error || oRes.error || null
    };
  }
  const { rests, dishes, orders } = adminData;
  const restName = (id) => { const r = rests.find((x) => x.id === id); return r ? r.name : "—"; };
  const today = new Date().toDateString();
  const ordersToday = orders.filter((o) => new Date(o.created_at).toDateString() === today);
  const inProgress = orders.filter((o) => ADMIN_IN_PROGRESS.includes(o.status));
  const clients = new Set(orders.map((o) =>
    String(o.customer_phone || "").replace(/\D/g, "")).filter(Boolean));
  const revenue = orders.filter((o) => o.status !== "annulee")
    .reduce((a, o) => a + Number(o.total || 0), 0);
  const subsUpcoming = rests.reduce((a, r) =>
    a + ((PLANS[r.plan] || PLANS.essentiel).price), 0);
  const pending = rests.filter((r) => r.plan_status === "en_attente");
  const questions = Number(localStorage.getItem("zangora_assistant_questions") || 0);
  const suggestions = loadJSON("zangora_suggestions", []);

  const tabs = [
    ["overview", "▦", L("Vue d'ensemble", "Overview")],
    ["restaurants", "🏪", L("Restaurants", "Restaurants")],
    ["dishes", "🍴", L("Plats", "Dishes")],
    ["orders", "🧾", L("Commandes", "Orders")],
    ["requests", "🛟", L("Demandes", "Requests")],
    ["settings", "⚙️", L("Réglages", "Settings")]
  ];
  const stat = (icon, bg, value, label, sub) => `
    <div class="adm-stat">
      <span class="adm-stat-icon" style="background:${bg}">${icon}</span>
      <div class="adm-stat-copy"><b class="${String(value).length > 9 ? "adm-stat-small" : ""}">${value}</b>
      <strong>${label}</strong><small>${sub}</small></div>
    </div>`;
  const orderRow = (o) => `
    <button class="adm-row" data-adm-order="${o.id}">
      <span class="adm-row-main"><strong>${esc(o.order_code)} · ${esc(restName(o.restaurant_id))}</strong>
      <small>${esc(o.customer_name || "")} · ${adminDate(o.created_at, true)}</small></span>
      <span class="adm-row-side"><b>${fcfa(o.total)}</b>
      <span class="status-pill ${o.status === "terminee" ? "done" : o.status === "annulee" ? "cancel" : ""}">${statusLabel(o.status, o.mode, fr)}</span></span>
    </button>`;
  const restRow = (r) => `
    <button class="adm-row" data-adm-rest="${r.id}">
      <span class="adm-row-main"><strong>${esc(r.name)}</strong>
      <small>${esc(r.quartier ? r.quartier + ", " : "")}${esc(r.city)} · ${L("inscrit le", "joined")} ${adminDate(r.created_at)}</small></span>
      <span class="adm-row-side">${adminPlanBadge(r.plan)}
      <small class="${r.is_active ? "adm-on" : "adm-off"}">${r.is_active ? L("Actif", "Active") : L("Désactivé", "Disabled")}${r.plan_status === "en_attente" ? " · " + L("en attente", "pending") : ""}</small></span>
    </button>`;

  let body = "";
  if (adminTab === "overview") {
    const planRows = Object.keys(PLANS).map((key) => {
      const list = rests.filter((r) => (r.plan || "essentiel") === key);
      const pct = rests.length ? Math.round(list.length / rests.length * 100) : 0;
      return `<div class="adm-plan-row">
        <span class="adm-plan-name adm-plan-text-${key}">${PLANS[key].name}</span>
        <span class="adm-bar"><i class="adm-bar-${key}" style="width:${pct}%"></i></span>
        <span class="adm-plan-num">${list.length} · ${fcfa(list.length * PLANS[key].price)}/${L("mois", "month")}</span>
      </div>`;
    }).join("");
    body = `
    <div class="adm-stat-grid">
      ${stat("🏪", "#ffe7e0", rests.length, L("Restaurants", "Restaurants"),
        `${rests.filter((r) => r.is_active).length} ${L("actifs", "active")} · ${rests.filter((r) => !r.is_active).length} ${L("désactivés", "disabled")}`)}
      ${stat("🍴", "#fff0e0", dishes.filter((d) => d.is_published).length, L("Plats publiés", "Published dishes"),
        `${dishes.length} ${L("plats au total", "dishes in total")} · ${dishes.filter((d) => !d.is_published).length} ${L("masqués", "hidden")}`)}
      ${stat("🧾", "#e2f5ec", orders.length, L("Commandes", "Orders"),
        `${ordersToday.length} ${L("aujourd'hui", "today")} · ${inProgress.length} ${L("en cours", "in progress")}`)}
      ${stat("👥", "#f1f1f1", clients.size, L("Clients", "Customers"),
        L("Numéros différents ayant commandé", "Different numbers that ordered"))}
      ${stat("👛", "#e2f5ec", fcfa(revenue), L("Revenus des commandes", "Order revenue"),
        L("Payés directement aux restaurants", "Paid directly to restaurants"))}
      ${stat("📈", "#ffe7e0", fcfa(subsUpcoming), L("Abonnements à venir", "Upcoming subscriptions"),
        L("Si chaque vrai restaurant paie son offre actuelle", "If every real restaurant pays its current plan"))}
      ${stat("👑", "#fff7db", pending.length, L("Offres en attente", "Pending plans"),
        pending.length ? L("À valider dans Demandes", "To approve in Requests")
                       : L("Aucune validation en attente", "No approval pending"))}
      ${stat("❓", "#f1f1f1", questions, L("Questions reçues", "Questions received"),
        L("Posées à l'assistant Zangora sur ce téléphone", "Asked to the Zangora assistant on this phone"))}
    </div>
    <section class="adm-card">
      <h3>${L("Restaurants par offre", "Restaurants by plan")}</h3>
      <p class="muted">${L(
        `Vrais restaurants seulement. Gratuit jusqu'au ${FREE_UNTIL}, puis les abonnements commencent.`,
        `Real restaurants only. Free until March 31, 2027, then subscriptions begin.`)}</p>
      ${planRows}
    </section>
    <section class="adm-card">
      <div class="adm-card-head"><h3>${L("Dernières commandes", "Latest orders")}</h3>
        <button class="link-btn" data-adm-tab="orders">${L("Voir tout", "See all")}</button></div>
      ${orders.slice(0, 5).map(orderRow).join("") ||
        `<p class="muted">${L("Aucune commande pour le moment.", "No orders yet.")}</p>`}
    </section>
    <section class="adm-card">
      <div class="adm-card-head"><h3>${L("Restaurants récents", "Recent restaurants")}</h3>
        <button class="link-btn" data-adm-tab="restaurants">${L("Voir tout", "See all")}</button></div>
      ${rests.slice(0, 5).map(restRow).join("") ||
        `<p class="muted">${t("emptyRestaurants")}</p>`}
    </section>`;
  } else if (adminTab === "restaurants") {
    const q = norm(adminRestQuery);
    const list = rests.filter((r) => !q ||
      norm(`${r.name} ${r.quartier || ""} ${r.city} ${r.owner_email || ""}`).includes(q));
    body = `<section class="adm-card">
      <h3>${L("Tous les restaurants", "All restaurants")} · ${rests.length}</h3>
      <input id="admRestSearch" type="search" value="${esc(adminRestQuery)}"
        placeholder="${L("Chercher un restaurant, une ville, un email…", "Search a restaurant, city, email…")}">
      <div class="adm-list">${list.map(restRow).join("") ||
        `<p class="muted">${L("Aucun restaurant trouvé.", "No restaurant found.")}</p>`}</div>
    </section>`;
  } else if (adminTab === "dishes") {
    const q = norm(adminDishQuery);
    const list = dishes.filter((d) => !q ||
      norm(`${d.name} ${d.category || ""} ${restName(d.restaurant_id)}`).includes(q));
    body = `<section class="adm-card">
      <h3>${L("Modération des plats", "Dish moderation")} · ${dishes.length}</h3>
      <input id="admDishSearch" type="search" value="${esc(adminDishQuery)}"
        placeholder="${L("Chercher un plat ou un restaurant…", "Search a dish or restaurant…")}">
      <div class="adm-list">${list.map((d) => `
        <div class="adm-dish-row">
          ${d.photo_url ? `<img src="${esc(d.photo_url)}" alt="">`
            : `<span class="adm-dish-ph">${CATEGORY_ICONS[d.category] || "🍛"}</span>`}
          <span class="adm-row-main"><strong>${esc(d.name)}</strong>${hasDishVideo(d)
              ? ` <span class="video-badge video-badge-inline">▶ ${L("Vidéo", "Video")}</span>` : ""}
            <small>${esc(restName(d.restaurant_id))} · ${esc(d.category || "")} · ${fcfa(d.price)}</small>
            <small class="${d.is_published ? "adm-on" : "adm-off"}">${d.is_published
              ? L("Publié", "Published") : L("Masqué", "Hidden")}</small></span>
          <span class="adm-actions">
            <button class="btn small-btn" data-adm-dish-toggle="${d.id}">${d.is_published
              ? L("Masquer", "Hide") : L("Publier", "Publish")}</button>
            <button class="btn small-btn danger" data-adm-dish-del="${d.id}">${L("Supprimer", "Delete")}</button>
          </span>
        </div>`).join("") ||
        `<p class="muted">${L("Aucun plat pour le moment.", "No dishes yet.")}</p>`}</div>
    </section>`;
  } else if (adminTab === "orders") {
    const filters = [["all", L("Toutes", "All")],
      ["nouvelle", L("Reçues", "Received")], ["acceptee", L("Confirmées", "Confirmed")],
      ["en_preparation", L("En préparation (optionnel)", "Preparing (optional)")],
      ["prete", L("Prêtes / En livraison", "Ready / Out for delivery")],
      ["terminee", L("Récupérées / Livrées", "Picked up / Delivered")],
      ["annulee", L("Annulées", "Cancelled")]];
    const list = orders.filter((o) => adminOrderFilter === "all" || o.status === adminOrderFilter);
    body = `<section class="adm-card">
      <h3>${L("Toutes les commandes", "All orders")} · ${orders.length}</h3>
      <div class="order-filter-chips">${filters.map(([key, label]) =>
        `<button class="cat-chip ${adminOrderFilter === key ? "active" : ""}"
          data-adm-order-filter="${key}">${label}</button>`).join("")}</div>
      <div class="adm-list">${list.map(orderRow).join("") ||
        `<p class="muted">${L("Aucune commande dans ce statut.", "No orders with this status.")}</p>`}</div>
    </section>`;
  } else if (adminTab === "requests") {
    body = `
    <section class="adm-card">
      <h3>${L("Demandes d'offre en attente", "Pending plan requests")} · ${pending.length}</h3>
      ${pending.length ? pending.map((r) => `
        <div class="adm-request">
          <span class="adm-row-main"><strong>${esc(r.name)}</strong>
            <small>${esc(r.quartier ? r.quartier + ", " : "")}${esc(r.city)} · ${esc(r.owner_email || "")}</small>
            <small>${L("Offre demandée", "Requested plan")} : ${adminPlanBadge(r.plan)}</small></span>
          <span class="adm-actions">
            <button class="btn small-btn green" data-adm-approve="${r.id}">${L("Valider", "Approve")}</button>
            <button class="btn small-btn danger" data-adm-refuse="${r.id}">${L("Refuser", "Refuse")}</button>
          </span>
        </div>`).join("")
        : `<div class="empty"><span class="empty-icon">🛟</span>${L(
            "Aucune demande en attente. Quand un restaurant choisira Choice ou Premium, sa demande apparaîtra ici.",
            "No pending request. When a restaurant chooses Choice or Premium, its request will appear here.")}</div>`}
    </section>
    <section class="adm-card">
      <h3>${L("Suggestions reçues sur ce téléphone", "Suggestions received on this phone")} · ${suggestions.length}</h3>
      ${suggestions.length ? suggestions.map((s, i) => `
        <div class="adm-request">
          <span class="adm-row-main"><strong>${esc(s.text || "")}</strong>
            <small>${adminDate(s.at, true)}</small></span>
          <button class="btn small-btn danger" data-adm-suggestion-del="${i}">${L("Supprimer", "Delete")}</button>
        </div>`).join("")
        : `<p class="muted">${L(
            "Aucune suggestion gardée sur ce téléphone. Les suggestions des visiteurs restent sur leur téléphone pour le moment, il n'y a pas encore de boîte de réception centrale.",
            "No suggestion saved on this phone. Visitors' suggestions stay on their phone for now; there is no central inbox yet.")}</p>`}
    </section>`;
  } else {
    const ann = loadJSON("zangora_launch_announcement", { on: false, text: "" });
    body = `
    <section class="adm-card">
      <h3>${L("Annonce de lancement", "Launch announcement")}</h3>
      <p class="muted">${L(
        "Éteinte par défaut. Annonce le lancement seulement quand tous les travaux sont finis. Pour le moment, ce réglage reste gardé sur ce téléphone : il ne s'affiche pas encore chez les visiteurs.",
        "Off by default. Announce the launch only when all the work is finished. For now, this setting stays on this phone: it does not show to visitors yet.")}</p>
      <label class="adm-switch-row"><span>${L("Annonce activée", "Announcement on")}</span>
        <span class="switch"><input type="checkbox" id="admAnnOn" ${ann.on ? "checked" : ""}><i></i></span></label>
      <label>${L("Texte de l'annonce", "Announcement text")}
        <textarea id="admAnnText" rows="3" maxlength="300"
          placeholder="${L("Ex. Zangora est lancé à Benogo !", "E.g. Zangora is live in Benogo!")}">${esc(ann.text || "")}</textarea></label>
      <button class="btn primary full" id="admAnnSave">${L("Enregistrer", "Save")}</button>
    </section>
    <section class="adm-card">
      <h3>${L("Réglages du site", "Site settings")}</h3>
      <div class="kv"><span>${L("Support", "Support")}</span><span>${L("Bientôt disponible", "Coming soon")}</span></div>
      <div class="kv"><span>${t("language")}</span>
        <button class="btn small-btn" id="admLang">🌐 ${state.lang.toUpperCase()}</button></div>
      <div class="kv"><span>${L("Restaurants", "Restaurants")}</span>
        <span>${L(`Gratuit jusqu'au ${FREE_UNTIL}`, "Free until March 31, 2027")}</span></div>
      <div class="kv"><span>${L("Offres ensuite", "Plans after that")}</span>
        <span>Essentiel ${fcfa(2000)} · Choice ${fcfa(4000)} · Premium ${fcfa(7000)}/${L("mois", "month")}</span></div>
      <div class="row-gap">
        <button class="btn" data-legal="help">${t("help")}</button>
        <button class="btn" data-legal="terms">${t("terms")}</button>
        <button class="btn" data-legal="privacy">${t("privacy")}</button>
      </div>
    </section>`;
  }

  $("#adminContent").innerHTML = `
    <div class="adm-hero">
      <button class="adm-back" data-adm-account>← ${L("Mon compte", "My account")}</button>
      <div class="adm-hero-row">
        <span class="adm-shield" aria-hidden="true">🛡️</span>
        <div class="adm-hero-copy">
          <h2>${L("Tableau administrateur", "Admin dashboard")}</h2>
          <p>${L("Bonjour Aziz, patron de Zangora. Ton écran à part : les restaurants et les clients ne le voient jamais.",
                 "Hello Aziz, owner of Zangora. Your separate screen: restaurants and customers never see it.")}</p>
        </div>
        <button class="adm-globe" id="admGlobe" title="Français / English">🌐<small>${state.lang.toUpperCase()}</small></button>
      </div>
    </div>
    <nav class="adm-tabs" aria-label="Admin">
      ${tabs.map(([key, icon, label]) => `
        <button class="adm-tab ${adminTab === key ? "active" : ""}" data-adm-tab="${key}">
          <span aria-hidden="true">${icon}</span> ${label}${
          key === "orders" && inProgress.length
            ? `<em class="adm-tab-badge">${inProgress.length}</em>` : ""}${
          key === "requests" && pending.length
            ? `<em class="adm-tab-badge">${pending.length}</em>` : ""}
        </button>`).join("")}
    </nav>
    ${adminData.error ? `<div class="config-banner" style="margin:12px 0">${L(
      "La base a refusé une partie des données admin. Vérifie que le schéma Supabase avec les droits admin est bien exécuté.",
      "The database refused part of the admin data. Check that the Supabase schema with admin rights has been run.")}</div>` : ""}
    <div class="adm-body">${body}</div>`;

  const activeTab = $("#adminContent .adm-tab.active");
  if (activeTab) activeTab.scrollIntoView({ block: "nearest", inline: "center" });
  $$("#adminContent [data-adm-tab]").forEach((b) => b.onclick = () => {
    adminTab = b.dataset.admTab; renderAdmin();
  });
  $("[data-adm-account]").onclick = () => showView("account");
  $("#admGlobe").onclick = () => { toggleLang(); renderAdmin(); };

  const restSearch = $("#admRestSearch");
  if (restSearch) restSearch.oninput = (e) => {
    adminRestQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderAdmin().then(() => {
      const el = $("#admRestSearch"); if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  };
  const dishSearch = $("#admDishSearch");
  if (dishSearch) dishSearch.oninput = (e) => {
    adminDishQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderAdmin().then(() => {
      const el = $("#admDishSearch"); if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  };
  $$("#adminContent [data-adm-order-filter]").forEach((b) => b.onclick = () => {
    adminOrderFilter = b.dataset.admOrderFilter; renderAdmin();
  });
  $$("#adminContent [data-adm-rest]").forEach((b) =>
    b.onclick = () => openAdminRestaurant(b.dataset.admRest));
  $$("#adminContent [data-adm-order]").forEach((b) =>
    b.onclick = () => openAdminOrder(b.dataset.admOrder));
  $$("#adminContent [data-adm-dish-toggle]").forEach((b) => b.onclick = async () => {
    const d = dishes.find((x) => x.id === b.dataset.admDishToggle);
    if (d) await adminWrite("dishes", { is_published: !d.is_published }, d.id,
      d.is_published ? L("Plat masqué", "Dish hidden") : L("Plat publié", "Dish published"));
  });
  $$("#adminContent [data-adm-dish-del]").forEach((b) => b.onclick = async () => {
    const d = dishes.find((x) => x.id === b.dataset.admDishDel);
    if (!d || !confirm(L(`Supprimer définitivement « ${d.name} » ?`,
                         `Permanently delete “${d.name}”?`))) return;
    const { data, error } = await sb.from("dishes").delete().eq("id", d.id).select("id");
    if (error || !data || !data.length) {
      toast(L("Suppression refusée par la base (droits admin).",
              "Deletion refused by the database (admin rights)."));
      return;
    }
    await deleteDishVideoFile(d.video_url);
    toast(L("Plat supprimé", "Dish deleted"));
    await loadData(); await renderAdmin(true);
  });
  $$("#adminContent [data-adm-approve]").forEach((b) => b.onclick = async () => {
    const r = rests.find((x) => x.id === b.dataset.admApprove);
    if (r) await adminWrite("restaurants", { plan_status: "actif" }, r.id,
      L("Offre validée", "Plan approved"));
  });
  $$("#adminContent [data-adm-refuse]").forEach((b) => b.onclick = async () => {
    const r = rests.find((x) => x.id === b.dataset.admRefuse);
    if (!r || !confirm(L(`Refuser la demande de « ${r.name} » ? Il repassera en Essentiel.`,
                         `Refuse “${r.name}”'s request? It will go back to Essentiel.`))) return;
    await adminWrite("restaurants", { plan: "essentiel", plan_status: "actif" }, r.id,
      L("Demande refusée, retour en Essentiel", "Request refused, back to Essentiel"));
  });
  $$("#adminContent [data-adm-suggestion-del]").forEach((b) => b.onclick = () => {
    const list = loadJSON("zangora_suggestions", []);
    list.splice(Number(b.dataset.admSuggestionDel), 1);
    saveJSON("zangora_suggestions", list);
    renderAdmin();
  });
  const annSave = $("#admAnnSave");
  if (annSave) annSave.onclick = () => {
    saveJSON("zangora_launch_announcement",
      { on: $("#admAnnOn").checked, text: $("#admAnnText").value.trim() });
    toast(L("Annonce enregistrée sur ce téléphone", "Announcement saved on this phone"));
  };
  const admLang = $("#admLang");
  if (admLang) admLang.onclick = () => { toggleLang(); renderAdmin(); };
}

function openAdminRestaurant(id) {
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  const r = (adminData.rests || []).find((x) => x.id === id);
  if (!r) return;
  const rDishes = adminData.dishes.filter((d) => d.restaurant_id === id);
  const rOrders = adminData.orders.filter((o) => o.restaurant_id === id);
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>${esc(r.name)}</h2>
    <p class="muted">${esc(r.quartier ? r.quartier + ", " : "")}${esc(r.city)}, ${esc(r.country)}</p>
    <div class="kv"><span>${L("Responsable", "Owner")}</span><span>${esc(r.owner_name || "—")}</span></div>
    <div class="kv"><span>Email</span><span>${esc(r.owner_email || "—")}</span></div>
    <div class="kv"><span>WhatsApp</span><span>${esc(r.whatsapp || "—")}</span></div>
    <div class="kv"><span>${L("Inscrit le", "Joined")}</span><span>${adminDate(r.created_at)}</span></div>
    <div class="kv"><span>${L("État", "Status")}</span>
      <span class="${r.is_active ? "adm-on" : "adm-off"}">${r.is_active
        ? L("Actif", "Active") : L("Désactivé", "Disabled")} · ${esc(r.plan_status)}</span></div>
    <div class="kv"><span>${L("Plats", "Dishes")}</span>
      <span>${rDishes.filter((d) => d.is_published).length} ${L("publiés", "published")} / ${rDishes.length}</span></div>
    <div class="kv"><span>${L("Commandes", "Orders")}</span><span>${rOrders.length}</span></div>
    <label>${L("Offre", "Plan")}
      <select id="admRestPlan">${Object.keys(PLANS).map((p) =>
        `<option value="${p}" ${r.plan === p ? "selected" : ""}>${PLANS[p].name} · ${fcfa(PLANS[p].price)}/${L("mois", "month")}</option>`).join("")}
      </select></label>
    <div class="row-gap">
      <button class="btn primary" id="admRestValidate">${L("Valider l'offre", "Approve plan")}</button>
      <button class="btn ${r.is_active ? "danger" : "green"}" id="admRestToggle">${r.is_active
        ? L("Désactiver", "Disable") : L("Activer", "Enable")}</button>
      ${r.is_active ? `<button class="btn" id="admRestShop">${t("seeShop")}</button>` : ""}
    </div>
    ${rDishes.length ? `<h3>${L("Ses plats", "Its dishes")}</h3>
      ${rDishes.slice(0, 10).map((d) => `<div class="kv"><span>${esc(d.name)}</span>
        <span>${fcfa(d.price)} · ${d.is_published ? L("publié", "published") : L("masqué", "hidden")}</span></div>`).join("")}` : ""}
    ${rOrders.length ? `<h3>${L("Ses dernières commandes", "Its latest orders")}</h3>
      ${rOrders.slice(0, 5).map((o) => `<div class="kv"><span><strong>${esc(o.order_code)}</strong>
        <small class="muted"> ${adminDate(o.created_at, true)}</small></span>
        <span>${fcfa(o.total)} · ${statusLabel(o.status, o.mode, fr)}</span></div>`).join("")}` : ""}`;
  $("#formModal").hidden = false;
  $("#admRestValidate").onclick = async () => {
    const ok = await adminWrite("restaurants",
      { plan: $("#admRestPlan").value, plan_status: "actif" }, r.id,
      L("Offre validée", "Plan approved"));
    if (ok) $("#formModal").hidden = true;
  };
  $("#admRestToggle").onclick = async () => {
    const ok = await adminWrite("restaurants", { is_active: !r.is_active }, r.id,
      r.is_active ? L("Restaurant désactivé", "Restaurant disabled")
                  : L("Restaurant activé", "Restaurant enabled"));
    if (ok) $("#formModal").hidden = true;
  };
  const shopBtn = $("#admRestShop");
  if (shopBtn) shopBtn.onclick = () => { $("#formModal").hidden = true; openShop(r.id); };
}

function openAdminOrder(id) {
  const fr = state.lang !== "en";
  const L = (a, b) => fr ? a : b;
  const o = (adminData.orders || []).find((x) => x.id === id);
  if (!o) return;
  const r = adminData.rests.find((x) => x.id === o.restaurant_id);
  const items = o.order_items || [];
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>${esc(o.order_code)}</h2>
    <p class="muted">${esc(r ? r.name : "—")} · ${adminDate(o.created_at, true)}</p>
    <div class="kv"><span>${L("Client", "Customer")}</span><span>${esc(o.customer_name || "")}</span></div>
    <div class="kv"><span>${L("Numéro", "Phone")}</span><span>${esc(o.customer_phone || "")}</span></div>
    <div class="kv"><span>${L("Mode", "Mode")}</span>
      <span>${o.mode === "livraison" ? t("delivery") : t("pickup")}</span></div>
    ${o.address ? `<div class="kv"><span>${t("address")}</span><span>${esc(o.address)}</span></div>` : ""}
    <div class="kv"><span>${L("Paiement", "Payment")}</span><span>${orderPaymentOf(o).method === "mobile"
      ? "📱 Mobile Money " + esc(orderPaymentOf(o).operator) +
        (orderPaymentOf(o).confirmed ? " · ✓ " + L("reçu", "received") : " · " + L("à vérifier", "to check")) +
        (orderPaymentOf(o).reference ? " · " + esc(orderPaymentOf(o).reference) : "")
      : "💵 " + L("À la réception", "On receipt")}</span></div>
    ${cleanOrderNote(o.note) ? `<div class="kv"><span>${L("Note", "Note")}</span><span>${esc(cleanOrderNote(o.note))}</span></div>` : ""}
    <h3>${L("Plats commandés", "Ordered dishes")}</h3>
    ${items.length ? orderItemsHTML(items)
      : `<p class="muted">${L("Détail des plats indisponible.", "Dish details unavailable.")}</p>`}
    <div class="kv"><span>${t("subtotal")}</span><span>${fcfa(o.subtotal)}</span></div>
    <div class="kv"><span>${t("deliveryFee")}</span><span>${fcfa(o.delivery_fee)}</span></div>
    <div class="kv total"><span>${t("total")}</span><span>${fcfa(o.total)}</span></div>
    <label>${L("Statut de la commande", "Order status")}
      <select id="admOrderStatus">${["nouvelle", "acceptee", "en_preparation", "prete", "terminee", "annulee"]
        .map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${statusLabel(s, o.mode, fr)}</option>`).join("")}
      </select></label>
    <button class="btn primary full" id="admOrderSave">${L("Enregistrer le statut", "Save status")}</button>`;
  $("#formModal").hidden = false;
  $("#admOrderSave").onclick = async () => {
    const ok = await adminWrite("orders",
      { status: $("#admOrderStatus").value, updated_at: new Date().toISOString() }, o.id,
      L("Statut enregistré", "Status saved"));
    if (ok) $("#formModal").hidden = true;
  };
}

/* ---------- Aide, FAQ, pages légales ---------- */
const FAQ = {
  fr: [
    ["Zangora, c'est quoi ?",
     "Zangora est un magasin de repas en ligne : tu rentres, tu cherches quoi manger par envie, catégorie, quartier ou prix, tu vois les restaurants ouverts près de toi, et tu commandes directement en retrait ou en livraison, sans compte. Le QR code n'est qu'un petit raccourci en plus, quand tu es déjà dans un restaurant."],
    ["Comment commander sans compte ?",
     "On commande directement dans Zangora, pour tous les restaurants, même ceux en offre gratuite : choisis un plat sur l'accueil ou dans Boutique, ajoute-le au panier, appuie sur Commander, écris ton nom, ton numéro WhatsApp et ton adresse si c'est une livraison. Tu reçois un code ZG-XXXX et tu paies le restaurant à la réception."],
    ["La livraison est-elle gratuite ? Comment le livreur me trouve ?",
     "Non, pas automatiquement : chaque restaurant fixe son prix de livraison, par exemple 500, 1 000 ou 1 500 FCFA, ou gratuite s'il le choisit. Dans le panier, choisis Récupérer moi-même (0 FCFA) ou Livraison (le prix du restaurant s'ajoute au total avant de confirmer). Si le prix ne te convient pas, appuie sur Récupérer moi-même, la livraison disparaît du total. En livraison, écris ton quartier et un repère, et partage ta position si tu peux : le livreur appuie sur Itinéraire, Google Maps le guide jusqu'à toi, il t'appelle en arrivant, et tu paies produits + livraison à la réception. Zangora ne prend rien sur la livraison."],
    ["Je suis un restaurant, comment régler mon prix de livraison ?",
     "Mon restaurant → section Livraison : active ou désactive la livraison, écris ton prix en FCFA (boutons rapides 500, 1 000, 1 500, ou 0 pour gratuite), ajoute les quartiers que tu livres, puis Enregistrer. Les clients voient ton prix avant de confirmer. Dans Commandes du jour, le bouton Itinéraire ouvre Google Maps vers le client, et le total à recevoir affiche produits + livraison."],
    ["Comment payer ma commande ?",
     "Deux façons, toujours directement au restaurant. Payer à la réception : espèces au comptoir en retrait, ou au livreur en livraison, et le livreur remet l'argent au restaurant. Payer maintenant par Mobile Money, si le restaurant a réglé son numéro Orange Money, Moov Money ou Wave : à la confirmation, copie son numéro, envoie le montant exact produits + livraison, écris le code de l'envoi ou ton numéro d'expéditeur, puis confirme. Le restaurant vérifie et appuie sur Paiement reçu avant de préparer ou d'envoyer en livraison. Zangora ne garde jamais l'argent."],
    ["Je suis un restaurant, comment recevoir le Mobile Money ?",
     "Mon restaurant → section Paiement : écris tes numéros de réception Orange Money, Moov Money et/ou Wave, le nom du titulaire, puis Enregistrer. Tes clients verront le choix Payer maintenant par Mobile Money. Dans Commandes du jour, la commande affiche le paiement à vérifier avec la référence du client : vérifie ton Mobile Money, puis appuie sur Paiement reçu avant de préparer ou d'envoyer en livraison. Ne mets jamais ton code secret."],
    ["Comment suivre ma commande ?",
     "Après la commande, garde ton code (ex. ZG-8K2P). Dans « Mes commandes », tu vois l'avancement selon ton choix. Retrait : reçue, confirmée, prête à récupérer, récupérée. Livraison : reçue, confirmée, en livraison, livrée. La préparation n'est jamais obligatoire. Quand tu as ta commande, appuie sur « Confirmer la réception »."],
    ["Je suis un restaurant, comment commencer ?",
     "Compte → Je suis un restaurant → S'inscrire. Connecte-toi avec Google ou ton email, remplis les informations de ton restaurant, publie tes plats avec photos et prix : ta boutique en ligne est ouverte dans le magasin Zangora et tu reçois tes commandes directes. Le QR code et l'affiche viennent en plus, pour tes tables. C'est gratuit jusqu'au " + FREE_UNTIL + "."],
    ["Comment publier mes plats ?",
     "Dans ton espace restaurant, section « Mes plats publiés », appuie sur le grand bouton « Ajouter un plat » en haut : photo ou vidéo courte, nom, prix en FCFA, catégorie, puis « Publier mon plat ». « Voir mon plat » te montre le plat comme tes clients le voient."],
    ["Puis-je envoyer mes plats à Muse pour les publier ?",
     "Tu peux envoyer tes plats à Muse avec photo, nom et prix, et il t'aide à les publier un par un. Prépare une belle photo ou une vidéo courte de 30 secondes maximum pour chaque plat."],
    ["Comment voir ou changer l'email de mon compte ?",
     "Connecte-toi, puis regarde dans Compte sous ton nom, ou dans Paramètres → « Mon compte » → Email. Pour changer, appuie sur « Changer mon email » : un email de confirmation partira à la nouvelle adresse, et l'ancien email reste valable jusqu'à la confirmation."],
    ["Combien de plats puis-je publier gratuitement ?",
     "Avec l'offre Essentiel, gratuite jusqu'au " + FREE_UNTIL + " puis 2 000 FCFA/mois : 1 restaurant, 20 plats, boutique en ligne, commandes directes, QR code en plus pour les tables, en retrait et livraison, et boutons Appeler / WhatsApp / Itinéraire. Choice (4 000 FCFA/mois) ajoute les plats illimités, les offres flash, les avis, les statistiques de base et une équipe de 2. Premium (7 000 FCFA/mois) ajoute une équipe de 5, les statistiques avancées, la mise en avant À la une, le support prioritaire et plusieurs établissements."],
    ["Les coupons et réductions fonctionnent-ils ?",
     "Pas encore. Les coupons arrivent bientôt sur Zangora. Seuls les prix barrés décidés par le restaurant lui-même sont de vraies promotions."],
    ["Et le QR code, à quoi il sert ?",
     "C'est un petit raccourci en plus : si tu es déjà dans un restaurant, appuie sur Scanner en bas et vise le QR code sur la table ou au comptoir, sa boutique s'ouvre directement. Pour commander depuis chez toi, pas besoin de QR code : cherche ton plat dans le magasin."],
    ["Comment changer la langue ?",
     "Appuie sur le bouton globe FR/EN en haut de l'écran. Le français est la langue par défaut, l'anglais est disponible."]
  ],
  en: [
    ["What is Zangora?",
     "Zangora is an online meal shop: you come in, search what to eat by craving, category, area or price, see restaurants open near you, and order directly for pickup or delivery, with no account. The QR code is only a small extra shortcut, when you are already in a restaurant."],
    ["How do I order with no account?",
     "You order directly in Zangora, from every restaurant, even those on the free plan: pick a dish on the home page or in Shop, add it to the cart, tap Order, write your name, your WhatsApp number and your address for delivery. You get a ZG-XXXX code and pay the restaurant on receipt."],
    ["Is delivery free? How does the rider find me?",
     "No, not automatically: each restaurant sets its own delivery price, for example 500, 1,000 or 1,500 FCFA, or free if it chooses. In the cart, choose Pick it up myself (0 FCFA) or Delivery (the restaurant's price is added to the total before you confirm). If the price does not suit you, tap Pick it up myself and delivery leaves the total. For delivery, write your neighbourhood and a landmark, and share your location if you can: the rider taps Directions, Google Maps guides them to you, they call you on arrival, and you pay items + delivery on receipt. Zangora takes nothing from the delivery fee."],
    ["I run a restaurant, how do I set my delivery price?",
     "My restaurant → Delivery section: switch delivery on or off, enter your price in FCFA (quick buttons 500, 1,000, 1,500, or 0 for free), add the areas you deliver to, then Save. Customers see your price before confirming. In Today's orders, the Directions button opens Google Maps towards the customer, and the total to receive shows items + delivery."],
    ["How do I pay for my order?",
     "Two ways, always directly to the restaurant. Pay on receipt: cash at the counter on pickup, or to the rider on delivery, and the rider gives the money to the restaurant. Pay now by Mobile Money, if the restaurant has set its Orange Money, Moov Money or Wave number: at checkout, copy its number, send the exact amount for items + delivery, write the transfer code or your sender number, then confirm. The restaurant checks it and taps Payment received before preparing or sending it out. Zangora never holds the money."],
    ["I run a restaurant, how do I receive Mobile Money?",
     "My restaurant → Payment section: enter your Orange Money, Moov Money and/or Wave receiving numbers and the account holder name, then Save. Customers will see the Pay now by Mobile Money choice. In Today's orders, the order shows the payment to check with the customer's reference: check your Mobile Money, then tap Payment received before preparing or sending it out. Never enter your secret code."],
    ["How do I track my order?",
     "Keep your code after ordering (e.g. ZG-8K2P). In “My orders” you see the progress for your choice. Pickup: received, confirmed, ready for pickup, picked up. Delivery: received, confirmed, out for delivery, delivered. Preparation is never compulsory. When you have your order, tap “Confirm receipt”."],
    ["I run a restaurant, how do I start?",
     "Account → I run a restaurant → Sign up. Log in with Google or your email, fill in your restaurant details, publish your dishes with photos and prices: your online shop is open in the Zangora shop and you receive direct orders. The QR code and poster are extras, for your tables. It is free until March 31, 2027."],
    ["How do I publish my dishes?",
     "In your restaurant space, “My published dishes” section, tap the big “Add a dish” button at the top: photo or short video, name, price in FCFA, category, then “Publish my dish”. “View” shows the dish exactly as your customers see it."],
    ["Can I send my dishes to Muse to publish them?",
     "You can send your dishes to Muse with a photo, name and price, and it will help you publish them one by one. Prepare a nice photo or a short video of 30 seconds maximum for each dish."],
    ["How do I see or change my account email?",
     "Log in, then look in Account under your name, or in Settings → “My account” → Email. To change it, tap “Change my email”: a confirmation email will be sent to the new address, and the old email stays valid until confirmation."],
    ["How many dishes can I publish for free?",
     "With the Essentiel plan, free until March 31, 2027 then 2,000 FCFA/month: 1 restaurant, 20 dishes, online shop, direct pickup and delivery orders, and Call / WhatsApp / Directions buttons. Choice (4,000 FCFA/month) adds unlimited dishes, flash deals, reviews, basic statistics and a team of 2. Premium (7,000 FCFA/month) adds a team of 5, advanced statistics, featured listing, priority support and several locations."],
    ["Do coupons and discounts work?",
     "Not yet. Coupons are coming soon on Zangora. Only crossed-out prices set by the restaurant itself are real promotions."],
    ["What is the QR code for?",
     "It is a small extra shortcut: if you are already in a restaurant, tap Scan at the bottom and point at the QR code on the table or counter, its shop opens right away. To order from home, no QR code needed: search your dish in the shop."],
    ["How do I change the language?",
     "Tap the FR/EN globe button at the top of the screen. French is the default language, English is available."]
  ]
};
function openLegal(kind) {
  const fr = state.lang !== "en";
  let body = "";
  if (kind === "help") {
    body = `<h2>${fr ? "Questions et réponses" : "Questions and answers"}</h2>
      <p class="muted">${fr
        ? "Réponses sur les repas, les restaurants, les commandes et l'application."
        : "Answers about meals, restaurants, orders and the app."}</p>
      ${(FAQ[state.lang] || FAQ.fr).map(([q, a]) => `<div class="faq-item">
        <button>${esc(q)}<span>⌄</span></button>
        <div class="faq-a" hidden>${esc(a)}</div></div>`).join("")}
      <button class="btn primary full" data-open-assistant style="margin-top:14px">💬 ${fr ? "Poser une question à l'assistant" : "Ask the assistant"}</button>
      <p class="muted" style="margin-top:10px">${fr ? "Support bientôt disponible." : "Support coming soon."}</p>`;
  } else if (kind === "terms") {
    body = fr ? `<div class="legal-text"><h2>Conditions d'utilisation</h2>
      <p>Zangora met en relation les clients et les restaurants du Burkina Faso, de Côte d'Ivoire et du Togo. Le client cherche quoi manger dans le magasin, commande en retrait ou en livraison, et paie directement le restaurant. Zangora ne vend pas de repas et ne touche pas l'argent des commandes.</p>
      <h3>Restaurants</h3>
      <p>Chaque restaurant est responsable de ses plats, de ses prix, de ses photos et de ses horaires. Toutes les offres, y compris Essentiel, reçoivent les commandes directement dans Zangora, en retrait et en livraison si le restaurant l'active. L'offre Essentiel est gratuite jusqu'au ${FREE_UNTIL}, puis 2 000 FCFA/mois : 1 restaurant, 20 plats, boutique en ligne, commandes directes, QR code en plus pour les tables et boutons de contact. Choice coûte 4 000 FCFA/mois et ajoute les plats illimités, les offres flash, les avis, les statistiques de base et une équipe de 2. Premium coûte 7 000 FCFA/mois et ajoute une équipe de 5, les statistiques avancées, la mise en avant À la une, le support prioritaire et plusieurs établissements.</p>
      <h3>Commandes et prix</h3>
      <p>Les prix affichés sont ceux du restaurant, en FCFA. Les frais de livraison éventuels sont fixés par le restaurant. Le client paie directement le restaurant : en espèces à la réception, au comptoir ou au livreur, ou par Mobile Money au numéro de réception réglé par le restaurant. Zangora ne garde jamais l'argent des commandes. Les coupons et bonus ne fonctionnent pas encore ; seuls les prix barrés décidés par le restaurant sont des promotions.</p>
      <h3>Bon usage</h3>
      <p>Les fausses commandes, les faux avis et les contenus trompeurs peuvent entraîner la fermeture du compte ou de la boutique par le patron de Zangora.</p></div>`
    : `<div class="legal-text"><h2>Terms of use</h2>
      <p>Zangora connects customers with restaurants in Burkina Faso, Côte d'Ivoire and Togo. Customers search what to eat in the shop, order for pickup or delivery, and pay the restaurant directly. Zangora does not sell meals and never touches order money.</p>
      <h3>Restaurants</h3>
      <p>Each restaurant is responsible for its dishes, prices, photos and opening hours. Every plan, including Essentiel, receives orders directly in Zangora, for pickup and delivery if the restaurant enables it. The Essentiel plan is free until March 31, 2027, then 2,000 FCFA/month: 1 restaurant, 20 dishes, online shop, direct orders, QR code as an extra for tables and contact buttons. Choice costs 4,000 FCFA/month and adds unlimited dishes, flash deals, reviews, basic statistics and a team of 2. Premium costs 7,000 FCFA/month and adds a team of 5, advanced statistics, featured listing, priority support and several locations.</p>
      <h3>Orders and prices</h3>
      <p>Prices shown are the restaurant's own prices, in FCFA. Any delivery fee is set by the restaurant. The customer pays the restaurant directly: in cash on receipt, at the counter or to the rider, or by Mobile Money to the receiving number set by the restaurant. Zangora never holds order money. Coupons and bonuses do not work yet; only crossed-out prices set by the restaurant are promotions.</p>
      <h3>Fair use</h3>
      <p>Fake orders, fake reviews and misleading content can lead the Zangora owner to close the account or shop.</p></div>`;
  } else {
    body = fr ? `<div class="legal-text"><h2>Confidentialité</h2>
      <p>Zangora collecte seulement ce qui sert à faire fonctionner le service : le nom et le numéro WhatsApp du client pour sa commande, et les informations du restaurant (nom, ville, quartier, plats, prix, horaires) pour sa boutique.</p>
      <h3>Ce que nous ne faisons pas</h3>
      <p>Nous ne vendons pas tes données. Nous ne demandons jamais ton mot de passe Google : la connexion Google se fait sur la page officielle de Google.</p>
      <h3>Tes droits</h3>
      <p>Un restaurant peut modifier ou supprimer ses plats et demander la fermeture de sa boutique. Pour toute question, utilise l'aide dans l'application ; le support WhatsApp arrive bientôt.</p></div>`
    : `<div class="legal-text"><h2>Privacy</h2>
      <p>Zangora only collects what the service needs to work: the customer's name and WhatsApp number for the order, and the restaurant's details (name, city, neighbourhood, dishes, prices, hours) for its shop.</p>
      <h3>What we never do</h3>
      <p>We do not sell your data. We never ask for your Google password: Google sign-in happens on Google's official page.</p>
      <h3>Your rights</h3>
      <p>A restaurant can edit or delete its dishes and ask for its shop to be closed. For any question, use the help in the app; WhatsApp support is coming soon.</p></div>`;
  }
  $("#legalSheet").innerHTML = `<button class="sheet-close" data-close aria-label="×">×</button>` + body;
  $("#legalModal").hidden = false;
  $$("#legalSheet .faq-item button").forEach((b) =>
    b.onclick = () => { const a = b.nextElementSibling; a.hidden = !a.hidden; });
}
function openReview(restaurantId) {
  const fr = state.lang !== "en";
  $("#formSheet").innerHTML = `
    <button class="sheet-close" data-close aria-label="×">×</button>
    <h2>${t("writeReview")}</h2>
    <form id="reviewForm">
      <label>${t("yourName")} *<input name="name" required></label>
      <label>${fr ? "Note" : "Rating"}
        <select name="rating">
          <option value="5">★★★★★</option><option value="4">★★★★☆</option>
          <option value="3">★★★☆☆</option><option value="2">★★☆☆☆</option>
          <option value="1">★☆☆☆☆</option>
        </select></label>
      <label>${t("comment")}<textarea name="comment" rows="3"></textarea></label>
      <button class="btn primary full" type="submit">${t("send")}</button>
    </form>`;
  $("#formModal").hidden = false;
  $("#reviewForm").onsubmit = async (e) => {
    e.preventDefault();
    if (!sb) { toast(t("configSoon")); return; }
    const f = new FormData(e.target);
    const { error } = await sb.from("reviews").insert({
      restaurant_id: restaurantId, author_name: f.get("name"),
      rating: Number(f.get("rating")), comment: f.get("comment") || null
    });
    if (error) { toast(t("error")); return; }
    $("#formModal").hidden = true;
    toast(t("thanks"));
    await loadData(); openShop(restaurantId);
  };
}

/* ---------- Navigation et langue ---------- */
const VIEWS = ["home", "boutique", "shop", "cart", "orders", "account", "restaurant", "admin"];
function showView(name) {
  if (name === "scan") { openScanner(); return; } // feuille par-dessus l'écran actuel
  VIEWS.forEach((v) => { $("#view-" + v).hidden = v !== name; });
  $$("#bottomNav .nav-btn").forEach((b) =>
    b.classList.toggle("active", b.dataset.nav === name ||
      (name === "restaurant" && b.dataset.nav === "account") ||
      (name === "shop" && b.dataset.nav === "boutique")));
  if (name === "boutique") renderBoutique();
  if (name === "cart") renderCart();
  if (name === "orders") {
    renderOrders();
    clearInterval(state.clientOrderTimer);
    state.clientOrderTimer = setInterval(() => {
      if ($("#view-orders").hidden) { clearInterval(state.clientOrderTimer); return; }
      orderStatusFetchAt = 0;
      refreshMyOrderStatuses().then((changed) => {
        if (changed && !$("#view-orders").hidden) renderOrders();
      });
    }, 15000);
  }
  if (name === "account") renderAccount();
  if (name === "restaurant") renderRestaurant();
  if (name === "admin") renderAdmin();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function applyLang() {
  document.documentElement.lang = state.lang;
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $("#langLabel").textContent = state.lang.toUpperCase();
  updateSearchPlaceholder(true);
  const banner = $("#configBanner");
  banner.hidden = CONFIGURED;
  banner.textContent = t("configBanner");
  homeStaticSignature = "";
  renderHome();
  if (!$("#view-boutique").hidden) renderBoutique();
  if (!$("#view-restaurant").hidden) renderRestaurant();
  if (!$("#view-account").hidden) renderAccount();
  if (!$("#view-cart").hidden) renderCart();
  if (!$("#view-shop").hidden && state.currentShopId) openShop(state.currentShopId, { keepScroll: true });
  if (!$("#view-orders").hidden) renderOrders();
  if (!$("#view-admin").hidden) renderAdmin();
  renderScannerText();
  if (state.scanOpen) renderScannerList();
  const fab = $("#assistantFab");
  if (fab) fab.innerHTML = "💬 Questions";
  if (!$("#assistantModal").hidden) renderAssistant();
}
function toggleLang() {
  state.lang = state.lang === "fr" ? "en" : "fr";
  localStorage.setItem("zangora_lang", state.lang);
  applyLang();
}

/* ---------- Suggestions de recherche ---------- */
function renderSuggestions() {
  const box = $("#searchSuggest");
  if (!box) return;
  const q = norm(state.query.trim());
  if (!q) { box.hidden = true; box.innerHTML = ""; return; }
  const dishHits = state.dishes.filter((d) => norm(d.name).includes(q)).slice(0, 4);
  const restHits = state.restaurants.filter((r) => norm(r.name).includes(q)).slice(0, 3);
  if (!dishHits.length && !restHits.length) { box.hidden = true; return; }
  box.innerHTML =
    restHits.map((r) => `<button data-suggest-shop="${r.id}">🏪 ${esc(r.name)}
      <span class="muted small">${esc(r.quartier || "")} ${esc(r.city)}</span></button>`).join("") +
    dishHits.map((d) => `<button data-suggest-dish="${d.id}">${CATEGORY_ICONS[d.category] || "🍛"} ${esc(d.name)}
      <span class="price small">${fcfa(d.price)}</span></button>`).join("");
  box.hidden = false;
  $$("#searchSuggest [data-suggest-shop]").forEach((b) => b.onclick = () => {
    box.hidden = true; openShop(b.dataset.suggestShop);
  });
  $$("#searchSuggest [data-suggest-dish]").forEach((b) => b.onclick = () => {
    box.hidden = true; openDish(b.dataset.suggestDish);
  });
}

/* ---------- Démarrage ---------- */
const SEARCH_EXAMPLES = {
  fr: ["Poulet braisé", "Riz gras", "Jus de bissap", "Poisson braisé", "Attiéké poisson"],
  en: ["Grilled chicken", "Jollof rice", "Bissap juice", "Grilled fish", "Attieke and fish"]
};
let searchExampleIndex = 0;
function updateSearchPlaceholder(reset) {
  const input = $("#searchInput");
  if (!input || input.value || document.activeElement === input) return;
  if (reset) searchExampleIndex = 0;
  const examples = SEARCH_EXAMPLES[state.lang] || SEARCH_EXAMPLES.fr;
  input.placeholder = examples[searchExampleIndex % examples.length];
}
let rotatingIndex = 0;
function updateRotatingText(reset) {
  const el = $("#rotatingText");
  if (!el) return;
  const lines = state.lang === "en"
    ? ["Find your meal, order near you", "All tastes, the best prices.", "Restaurants: free until March 31, 2027"]
    : ["Trouve ton repas, commande près de chez toi", "Tous les goûts, les meilleurs prix.", "Restaurants : gratuit jusqu'au 31 mars 2027"];
  if (reset) rotatingIndex = 0;
  el.classList.add("rotating-out");
  setTimeout(() => {
    el.textContent = lines[rotatingIndex % lines.length];
    el.classList.remove("rotating-out");
  }, reset ? 0 : 260);
}
function init() {
  $("#splashLogo").innerHTML = logoSVG(96);
  $("#brandHome").innerHTML = `${logoSVG(36)}<span class="brand-name">Zang<span>ora</span></span>`;
  updateRotatingText(true);
  updateSearchPlaceholder(true);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setInterval(() => { rotatingIndex += 1; updateRotatingText(false); }, 3600);
    setInterval(() => { searchExampleIndex += 1; updateSearchPlaceholder(false); }, 3200);
  }
  setTimeout(() => $("#splash").classList.add("gone"), 1400);
  $("#splash").addEventListener("click", () => $("#splash").classList.add("gone"));

  $("#brandHome").onclick = () => { showView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  $("#langBtn").onclick = () => { toggleLang(); updateRotatingText(true); updateSearchPlaceholder(true); };
  $("#helpBtn").onclick = () => openAssistant();
  $("#refreshBtn").onclick = loadData;
  $("#searchCamera").onclick = openScanner;
  $("#topCart").onclick = () => showView("cart");
  $("#topBell").onclick = () => {
    if (state.myRestaurant) openRestaurantOrders();
    else if (state.myOrders.length) showView("orders");
    else toast(homeText("Aucune notification pour le moment.", "No notifications yet."));
  };
  $("#searchPromo").onclick = () => {
    state.onlyPromo = true; state.homeTab = "flash"; renderHome(); scrollHomeTo("flash");
  };
  $("#searchGo").onclick = () => {
    $("#searchInput").blur();
    if (!$("#view-boutique").hidden) { renderBoutique(); return; }
    showView("home"); scrollHomeTo("recommendations");
  };
  $("#positionBtn").onclick = () => {
    if (!navigator.geolocation) {
      toast(homeText("La position n'est pas disponible sur cet appareil.", "Location is not available on this device."));
      return;
    }
    toast(homeText("Recherche de ta position…", "Finding your location…"));
    navigator.geolocation.getCurrentPosition(
      () => toast(homeText("Position trouvée. Choisis ta ville et ton quartier pour filtrer les restaurants.",
                           "Location found. Choose your city and neighbourhood to filter restaurants.")),
      () => toast(homeText("Position non autorisée. Choisis ta ville et ton quartier à la main.",
                           "Location not allowed. Choose your city and neighbourhood manually.")),
      { timeout: 8000, maximumAge: 300000 });
  };
  $("#filterToggle").onclick = () => {
    const panel = $("#filterPanel");
    panel.hidden = !panel.hidden;
    $("#filterToggle").setAttribute("aria-expanded", String(!panel.hidden));
  };
  $("#sortSelect").onchange = (e) => { state.sort = e.target.value; renderHome(); };

  /* Anti-tremblement : seuils éloignés (repli après 170 px, réouverture
     avant 35 px), un seul contrôle par image, et aucun changement si
     l'état est déjà le bon. Le repli ne peut donc pas faire osciller
     la page autour d'un même point de défilement. */
  let topbarCompact = false, scrollTicking = false;
  window.addEventListener("scroll", () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const y = Math.max(0, window.scrollY);
      const next = topbarCompact ? y > 35 : y > 170;
      if (next !== topbarCompact) {
        topbarCompact = next;
        $("#topbar").classList.toggle("compact", next);
      }
      scrollTicking = false;
    });
  }, { passive: true });

  const search = $("#searchInput");
  search.addEventListener("input", () => {
    state.query = search.value;
    $("#clearSearch").hidden = !search.value;
    if (!$("#view-boutique").hidden) { renderHome(); renderBoutique(); }
    else if ($("#view-home").hidden) showView("home"); else renderHome();
    renderSuggestions();
  });
  search.addEventListener("focus", () => {
    search.placeholder = t("searchPh");
    renderSuggestions();
  });
  search.addEventListener("blur", () => {
    setTimeout(() => { $("#searchSuggest").hidden = true; updateSearchPlaceholder(false); }, 180);
  });
  search.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); search.blur(); }
    if (e.key === "Escape") { search.value = ""; state.query = ""; $("#searchSuggest").hidden = true; renderHome(); if (!$("#view-boutique").hidden) renderBoutique(); }
  });
  $("#clearSearch").onclick = () => {
    search.value = ""; state.query = ""; $("#clearSearch").hidden = true;
    updateSearchPlaceholder(false); renderHome();
    if (!$("#view-boutique").hidden) renderBoutique();
  };
  $("#citySelect").onchange = (e) => { state.city = e.target.value; state.quartier = ""; renderHome(); if (!$("#view-boutique").hidden) renderBoutique(); };
  initQuartierPicker();
  $("#quartierBtn").onclick = () => openQuartierPicker({
    city: state.city, current: state.quartier, allowAll: true,
    title: homeText("Quartier", "Neighbourhood"),
    onPick: (value) => {
      state.quartier = value;
      renderHome();
      if (!$("#view-boutique").hidden) renderBoutique();
    }
  });
  const setMode = (mode) => {
    state.mode = mode;
    $("#modePickup").classList.toggle("active", mode === "retrait");
    $("#modeDelivery").classList.toggle("active", mode === "livraison");
    renderHome();
    if (!$("#view-boutique").hidden) renderBoutique();
    if (!$("#view-cart").hidden) {
      state.cartModes = state.cartModes || {};
      Object.keys(cartGroups()).forEach((rid) => {
        const r = restaurantById(rid);
        state.cartModes[rid] = mode === "livraison" && r && r.delivery_enabled
          ? "livraison" : "retrait";
      });
      saveCartModes(); renderCart();
    }
  };
  $("#modePickup").onclick = () => setMode("retrait");
  $("#modeDelivery").onclick = () => setMode("livraison");

  $$("#bottomNav .nav-btn").forEach((b) =>
    b.onclick = () => showView(b.dataset.nav));
  initScanner();
  initAssistant();

  document.addEventListener("click", (e) => {
    const close = e.target.closest("[data-close]");
    if (close) {
      const modal = close.closest(".modal");
      if (modal) {
        $$("video", modal).forEach((v) => { try { v.pause(); } catch (err) {} });
        modal.hidden = true;
      }
    }
    const legal = e.target.closest("[data-legal]");
    if (legal) openLegal(legal.dataset.legal);
    const homeTab = e.target.closest("[data-home-tab]");
    if (homeTab) {
      state.homeTab = homeTab.dataset.homeTab;
      renderHome();
      scrollHomeTo(state.homeTab === "flash" ? "flash" :
        state.homeTab === "restaurants" ? "restaurants" : "top");
      return;
    }
    const recommendTab = e.target.closest("[data-recommend-tab]");
    if (recommendTab) { state.recommendTab = recommendTab.dataset.recommendTab; renderHome(); return; }
    const homeScroll = e.target.closest("[data-home-scroll]");
    if (homeScroll) {
      if (homeScroll.dataset.homeFilter === "promo") state.onlyPromo = true;
      if (homeScroll.dataset.homeScroll === "flash") state.homeTab = "flash";
      if (homeScroll.dataset.homeScroll === "restaurants") state.homeTab = "restaurants";
      renderHome(); scrollHomeTo(homeScroll.dataset.homeScroll);
      return;
    }
    const homeLang = e.target.closest("[data-home-lang]");
    if (homeLang) { toggleLang(); updateRotatingText(true); updateSearchPlaceholder(true); return; }
    const boutiqueCat = e.target.closest("[data-boutique-cat]");
    if (boutiqueCat) {
      state.boutiqueCategory = boutiqueCat.dataset.boutiqueCat;
      renderBoutique();
      const target = $("#boutiqueCategoryDishes") || $("#boutiqueRestaurants");
      if (target) target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      return;
    }
    const boutiqueFilter = e.target.closest("[data-boutique-filter]");
    if (boutiqueFilter) { state.boutiqueFilter = boutiqueFilter.dataset.boutiqueFilter; renderBoutique(); return; }
    const myDishes = e.target.closest('[data-action="my-dishes"]');
    if (myDishes) {
      showView("restaurant");
      setTimeout(() => {
        const section = document.querySelector('[data-acc="plats"]');
        if (section) {
          $$("#restaurantContent .acc").forEach((a) => a.classList.toggle("open", a === section));
          section.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 60);
      return;
    }
    const cat = e.target.closest("[data-cat]");
    if (cat) { state.category = cat.dataset.cat; renderHome(); scrollHomeTo("recommendations"); }
    const sortChip = e.target.closest("[data-sort]");
    if (sortChip) { state.sort = sortChip.dataset.sort; renderHome(); }
    const filterChip = e.target.closest("[data-filter]");
    if (filterChip) {
      if (filterChip.dataset.filter === "promo") state.onlyPromo = !state.onlyPromo;
      if (filterChip.dataset.filter === "open") state.onlyOpen = !state.onlyOpen;
      if (filterChip.dataset.filter === "freeDelivery") state.onlyFreeDelivery = !state.onlyFreeDelivery;
      if (filterChip.dataset.filter === "all") { state.onlyOpen = false; state.onlyFreeDelivery = false; }
      renderHome();
    }
    const ctaBtn = e.target.closest('[data-action="restaurant-cta"]');
    if (ctaBtn) {
      openRestaurantFlow();
      return;
    }
    const quickBtn = e.target.closest("[data-quick]");
    if (quickBtn) {
      if (quickBtn.dataset.quick === "help") openLegal("help");
      else showView(quickBtn.dataset.quick);
      return;
    }
    const add = e.target.closest("[data-add]");
    if (add) {
      e.stopPropagation();
      add.classList.remove("plus-pop"); void add.offsetWidth; add.classList.add("plus-pop");
      addToCart(add.dataset.add, 1);
      if (!$("#view-cart").hidden) renderCart();
      return;
    }
    const shopHours = e.target.closest("[data-shop-hours]");
    if (shopHours) { openShopHours(shopHours.dataset.shopHours); return; }
    const shopGallery = e.target.closest("[data-shop-gallery]");
    if (shopGallery) { openShopGallery(shopGallery.dataset.shopGallery); return; }
    const shopReviews = e.target.closest("[data-shop-reviews]");
    if (shopReviews) { openShopReviews(shopReviews.dataset.shopReviews); return; }
    const shopShare = e.target.closest("[data-shop-share]");
    if (shopShare) {
      const sr = restaurantById(shopShare.dataset.shopShare);
      if (sr) shareText(sr.name + " sur Zangora", shopURL(sr));
      return;
    }
    const shopCat = e.target.closest("[data-shop-cat]");
    if (shopCat) {
      state.shopCategory = shopCat.dataset.shopCat;
      if (state.currentShopId) openShop(state.currentShopId, { keepScroll: true });
      return;
    }
    const favDishEarly = e.target.closest("[data-fav-dish]");
    if (favDishEarly) { e.stopPropagation(); toggleFavDish(favDishEarly.dataset.favDish); return; }
    const shop = e.target.closest("[data-shop]");
    if (shop) { $("#dishModal").hidden = true; openShop(shop.dataset.shop); return; }
    const dish = e.target.closest("[data-dish]");
    if (dish) { openDish(dish.dataset.dish); return; }
    const back = e.target.closest("[data-back]");
    if (back) showView("home");
    const openRestOrders = e.target.closest("[data-open-restaurant-orders]");
    if (openRestOrders) {
      $("#legalModal").hidden = true;
      openRestaurantOrders();
      return;
    }
    const navGo = e.target.closest("[data-nav-go]");
    if (navGo) showView(navGo.dataset.navGo);
    const confirmReceptionBtn = e.target.closest("[data-confirm-reception]");
    if (confirmReceptionBtn) {
      const fr = state.lang !== "en";
      confirmReception(confirmReceptionBtn.dataset.confirmReception);
      toast(fr ? "Merci ! Réception confirmée sur ce téléphone. Bon appétit !"
               : "Thank you! Receipt confirmed on this phone. Enjoy your meal!");
      if (!$("#view-orders").hidden) renderOrders();
      return;
    }
    const review = e.target.closest("[data-review]");
    if (review) openReview(review.dataset.review);
    const checkout = e.target.closest("[data-checkout]");
    if (checkout && !checkout.disabled) { openCheckout(checkout.dataset.checkout); return; }
    const cartMode = e.target.closest("[data-cart-mode]");
    if (cartMode && !cartMode.disabled) {
      const splitAt = cartMode.dataset.cartMode.lastIndexOf(":");
      const rid = cartMode.dataset.cartMode.slice(0, splitAt);
      const mode = cartMode.dataset.cartMode.slice(splitAt + 1);
      state.cartModes = state.cartModes || {};
      state.cartModes[rid] = mode;
      saveCartModes(); renderCart(); return;
    }
    const cartClear = e.target.closest("[data-cart-clear]");
    if (cartClear) {
      const rid = cartClear.dataset.cartClear;
      const r = restaurantById(rid);
      const fr = state.lang !== "en";
      if (confirm(fr ? `Vider les plats de ${r ? r.name : "ce restaurant"} ?`
                     : `Clear the dishes from ${r ? r.name : "this restaurant"}?`)) {
        const ids = new Set((cartGroups()[rid] || []).map((x) => x.id));
        state.cart = state.cart.filter((x) => !ids.has(x.id));
        if (state.cartModes) delete state.cartModes[rid];
        state.lastRemovedCart = null;
        saveCart(); saveCartModes(); updateCartBadge(); renderCart();
      }
      return;
    }
    const cartRemove = e.target.closest("[data-cart-remove]");
    if (cartRemove) { removeCartLine(cartRemove.dataset.cartRemove); return; }
    const cartUndo = e.target.closest("[data-cart-undo]");
    if (cartUndo && state.lastRemovedCart) {
      const { line, index } = state.lastRemovedCart;
      state.cart.splice(Math.min(index, state.cart.length), 0, line);
      state.lastRemovedCart = null;
      saveCart(); updateCartBadge(); renderCart(); return;
    }
    const cartUndoClose = e.target.closest("[data-cart-undo-close]");
    if (cartUndoClose) { state.lastRemovedCart = null; renderCart(); return; }
    const minus = e.target.closest("[data-cart-minus]");
    if (minus) {
      ensureCartLineIds();
      const line = state.cart.find((x) => x.id === minus.dataset.cartMinus);
      if (line && line.qty <= 1) removeCartLine(line.id);
      else if (line) {
        line.qty -= 1;
        saveCart(); updateCartBadge(); renderCart();
      }
      return;
    }
    const plus = e.target.closest("[data-cart-plus]");
    if (plus && !plus.disabled) {
      ensureCartLineIds();
      const line = state.cart.find((x) => x.id === plus.dataset.cartPlus);
      if (line) {
        line.qty = Math.min(50, line.qty + 1);
        plus.classList.remove("plus-pop"); void plus.offsetWidth; plus.classList.add("plus-pop");
        saveCart(); updateCartBadge(); renderCart();
      }
      return;
    }
    const favDish = e.target.closest("[data-fav-dish]");
    if (favDish) { e.stopPropagation(); toggleFavDish(favDish.dataset.favDish); return; }
    const followRest = e.target.closest("[data-follow-rest]");
    if (followRest) { toggleFollowRestaurant(followRest.dataset.followRest); return; }
    const copyCodeBtn = e.target.closest("[data-copy-code]");
    if (copyCodeBtn) {
      const fr = state.lang !== "en";
      copyTextToClipboard(copyCodeBtn.dataset.copyCode).then((ok) => {
        copyCodeBtn.textContent = ok ? "✓ " + (fr ? "Code copié" : "Code copied")
                                     : copyCodeBtn.dataset.copyCode;
        toast(ok ? (fr ? "Code copié : " : "Code copied: ") + copyCodeBtn.dataset.copyCode
                 : (fr ? "Copie ce code : " : "Copy this code: ") + copyCodeBtn.dataset.copyCode);
      });
      return;
    }
    const orderFilterBtn = e.target.closest("[data-order-filter]");
    if (orderFilterBtn) { openOrdersFiltered(orderFilterBtn.dataset.orderFilter); return; }
    const changeEmailBtn = e.target.closest("[data-change-email]");
    if (changeEmailBtn) { openChangeEmailSheet(); return; }
    const emailLoginBtn = e.target.closest("[data-email-login]");
    if (emailLoginBtn) { $("#legalModal").hidden = true; openAuth("login"); return; }
    const infoBtn = e.target.closest("[data-info]");
    if (infoBtn) { openInfoSheet(infoBtn.dataset.info); return; }
    const infoGo = e.target.closest("[data-info-go]");
    if (infoGo) { $("#legalModal").hidden = true; showView(infoGo.dataset.infoGo); return; }
    const addressDelete = e.target.closest("[data-address-delete]");
    if (addressDelete) {
      state.addresses.splice(Number(addressDelete.dataset.addressDelete), 1);
      saveJSON("zangora_addresses", state.addresses);
      openInfoSheet("addresses"); return;
    }
    const assistantOpen = e.target.closest("[data-open-assistant]");
    if (assistantOpen) { openAssistant(); return; }
    const assistantQ = e.target.closest("[data-assistant-q]");
    if (assistantQ) { sendAssistant(assistantQ.dataset.assistantQ); return; }
    const assistantAction = e.target.closest("[data-assistant-action]");
    if (assistantAction) {
      const action = assistantAction.dataset.assistantAction;
      const value = assistantAction.dataset.assistantValue;
      closeAssistant();
      if (action === "dish") openDish(value);
      else if (action === "shop") openShop(value);
      else if (action === "scan") openScanner();
      else if (action === "quartier") {
        state.city = "Ouagadougou"; state.quartier = value;
        const citySelect = $("#citySelect"); if (citySelect) citySelect.value = "Ouagadougou";
        showView("boutique"); renderHome(); renderBoutique();
      }
      else if (action === "signup") {
        openRestaurantFlow();
      }
      else if (action === "promo") {
        state.onlyPromo = true; state.homeTab = "flash";
        showView("home"); renderHome(); scrollHomeTo("flash");
      }
      else showView(action);
      return;
    }
    const photoPlus = e.target.closest('[data-action="profile-photo"]');
    if (photoPlus && !$("#view-account").hidden) {
      openRestaurantFlow();
    }
  });
  $$(".modal").forEach((m) => m.addEventListener("click", (e) => {
    if (e.target === m) m.hidden = true;
  })); // le scanner a son propre fond : il arrête aussi la caméra
  document.addEventListener("change", (e) => {
    const noteInput = e.target.closest("[data-cart-note]");
    if (!noteInput) return;
    ensureCartLineIds();
    const line = state.cart.find((x) => x.id === noteInput.dataset.cartNote);
    if (!line) return;
    line.note = noteInput.value.trim().slice(0, 240);
    const duplicate = state.cart.find((x) =>
      x !== line && x.dishId === line.dishId && (x.note || "") === line.note);
    if (duplicate) {
      duplicate.qty = Math.min(50, duplicate.qty + line.qty);
      state.cart = state.cart.filter((x) => x !== line);
    }
    saveCart(); updateCartBadge(); renderCart();
    toast(state.lang === "en" ? "Note saved" : "Note enregistrée");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.closest && e.target.closest("[data-cart-note]"))
      e.target.blur();
  });

  applyLang();
  loadData().then(async () => {
    await refreshSession();
    renderHome();
    // Retour depuis Google ou lien de confirmation email
    if (state.user && !state.myRestaurant && !isAdmin() &&
        (window.location.hash.includes("access_token") ||
         localStorage.getItem("zangora_pending_owner") !== null)) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
      afterAuth();
    }
    // Lien direct vers une boutique : ?r=<id du restaurant> (QR code)
    const rId = new URLSearchParams(window.location.search).get("r");
    if (rId) openShop(rId);
    else maybeShowWelcome();
    if (sb) sb.auth.onAuthStateChange(async () => {
      await refreshSession(); renderHome();
      if (!$("#view-boutique").hidden) renderBoutique();
      if (!$("#view-account").hidden) renderAccount();
    });
  });
}
document.addEventListener("DOMContentLoaded", init);
