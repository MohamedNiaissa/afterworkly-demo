const axios = require("axios");

// Fonction temporaire de notification WebSocket (compatibilité)
async function notifyWS(url, payload, method = 'post') {
  try {
    if (!process.env.WS_SERVER_URL) {
      console.log('⚠️ WS_SERVER_URL non configuré, notification ignorée');
      return;
    }
    
    console.log('🔔 Notification WS envoyée:', payload, url, method);
    await axios[method](url, payload, {
      headers: { 'Content-Type': 'application/json' },
    });
    console.log(`📡 Notification WS envoyée: ${method.toUpperCase()} ${url}`);
  } catch (error) {
    console.error('❌ Erreur notification WebSocket:', error.message);
  }
}

// Fonction pour les suppressions WebSocket
async function notifyWSDelete(url, data) {
  try {
    if (!process.env.WS_SERVER_URL) {
      console.log('⚠️ WS_SERVER_URL non configuré, notification DELETE ignorée');
      return;
    }
    
    await axios.delete(url, {
      data,
      headers: { 'Content-Type': 'application/json' },
    });
    console.log(`📡 Notification DELETE WS envoyée: ${url}`);
  } catch (error) {
    console.error('❌ Erreur notification DELETE WebSocket:', error.message);
  }
}

module.exports = { notifyWS, notifyWSDelete };