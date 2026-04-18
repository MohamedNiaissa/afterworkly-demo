const {connectedUsers} = require("../socket");

exports.sendMessageToEveryOne = async (senderUserId, topic, data = {}) => { // socketId
    const results = [];
    const connectedUserIds = Object.keys(connectedUsers);
    
    console.log(`🌍 Tentative d'envoi de "${topic}" à tous (${connectedUserIds.length} connectés) sauf ${senderUserId}`);

    for (const [userId, socket] of Object.entries(connectedUsers)) {
        if (userId !== senderUserId && socket?.connected) {
            try {
                socket.emit(topic, data);
                results.push({ success: true, userId });
                console.log(`✅ Message "${topic}" envoyé à l'utilisateur ${userId}`);
            } catch (err) {
                results.push({ success: false, userId, error: err.message });
                console.log(`❌ Erreur envoi à ${userId}:`, err.message);
            }
        } else if (userId === senderUserId) {
            console.log(`⏭️ Ignoré ${userId} (expéditeur)`);
        } else {
            console.log(`⚠️ Utilisateur ${userId} non connecté`);
        }
    }

    console.log(`📊 Résultat envoi "${topic}": ${results.filter(r => r.success).length}/${results.length} succès`);
    return results;
}


exports.sendMessageToSpecificPeople = (receiversId, topic, data) => {
    const results = [];

    console.log(`🔔 Tentative d'envoi de "${topic}" à ${receiversId.length} destinataires:`, receiversId);

    for (const userId of receiversId) {
        const socket = connectedUsers[userId];
        
        if (socket?.connected) {
            try {
                socket.emit(topic, data);
                results.push({ success: true, userId });
                console.log(`✅ Message "${topic}" envoyé à l'utilisateur ${userId}`);
            } catch (err) {
                results.push({ success: false, userId, error: err.message });
                console.log(`❌ Erreur envoi à ${userId}:`, err.message);
            }
        } else {
            results.push({ success: false, userId, error: 'User not connected or socket disconnected' });
            console.log(`⚠️ Utilisateur ${userId} non connecté ou socket déconnecté`);
        }
    }

    console.log(`📊 Résultat envoi "${topic}": ${results.filter(r => r.success).length}/${results.length} succès`);
    return results;
}


exports.sendMessageToSomeOne = (receiverId, topic, data) => {

    let result = null

    const socket = connectedUsers[receiverId]

    if (socket?.connected) {
        try {
            socket.emit(topic, data);
            result = { success: true, receiverId };
        } catch (err) {
            result = { success: false, receiverId, error: err.message }
        }
    }

    return result;
}
