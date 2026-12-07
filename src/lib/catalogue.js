// frontend/src/lib/catalogue.js

// An item code made by the system when the person leaves it empty.
export const autoSku = () => `ITM-${Date.now().toString(36).slice(-5).toUpperCase()}`;