import axios from "axios";

// Automatically determine API base URL:
// 1. If VITE_API_URL is configured (e.g. external Render/Railway backend), use it.
// 2. Otherwise use relative '/api' which works across all hosts & devices:
//    - On Vercel: routes to serverless /api on the same domain
//    - On mobile / other devices on LAN: routes to /api on that host (proxied by Vite)
//    - On local machine: routes to /api (proxied by Vite to http://localhost:5000)
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Intercept 401 Unauthorized (expired or invalid token) and automatically clear stale credentials
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const url = error.config?.url || "";
      const isAuthAttempt = url.includes("/auth/login") || url.includes("/auth/register");
      if (!isAuthAttempt) {
        console.warn("Unauthorized / Expired session: clearing token from storage.");
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.dispatchEvent(new CustomEvent("auth:expired", { detail: error.response?.data?.message || "Session expired" }));
      }
    }
    return Promise.reject(error);
  }
);

export const errMsg = (e) =>
  e.response?.data?.message || e.message || "Something went wrong. Is the backend running?";

export const homeFor = (role) =>
  role === "admin"
    ? "/admin/dashboard"
    : role === "farmer"
    ? "/farmer/dashboard"
    : "/marketplace";

export const CATEGORIES = [
  "Vegetables",
  "Fruits",
  "Greens",
  "Grains",
  "Pulses",
  "Spices",
  "Plantation",
  "Dairy",
  "Other",
];

export const CATEGORY_ICONS = {
  Vegetables: "🥬",
  Fruits: "🍎",
  Greens: "🌿",
  Grains: "🌾",
  Pulses: "🌱",
  Spices: "🌶️",
  Plantation: "🥥",
  Dairy: "🥛",
  Other: "🧺",
};

export const TN_DISTRICTS = [
  "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore",
  "Dharmapuri", "Dindigul", "Erode", "Kallakurichi", "Kanchipuram",
  "Kanyakumari", "Karur", "Krishnagiri", "Madurai", "Mayiladuthurai",
  "Nagapattinam", "Namakkal", "Nilgiris", "Perambalur", "Pudukkottai",
  "Ramanathapuram", "Ranipet", "Salem", "Sivaganga", "Tenkasi",
  "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
  "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur",
  "Vellore", "Villupuram", "Virudhunagar"
];

export const formatPrice = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

export default api;