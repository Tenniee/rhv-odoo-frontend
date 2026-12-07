// frontend/src/config/index.js
export const API_BASE_URL =
  process.env.NEXT_API_BASE_URL 
  //|| process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export const APP_NAME = "Redeemers Health Village";

export const TOKEN_KEY = "rhv_access_token";
export const EXPIRES_KEY = "rhv_token_expires_at";