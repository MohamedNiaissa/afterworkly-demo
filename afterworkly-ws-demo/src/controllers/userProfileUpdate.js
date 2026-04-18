const {sendMessageToEveryOne, sendMessageToSpecificPeople: sendMessageToSpecificPeople} = require("../utils/notification");

exports.updateUserProfile = async (req, res, next) => {
    const { userId, updatedUserData, userEvents } = req.body;

    if (!userId || !updatedUserData || !userEvents) {
        return res.status(400).json({ error: 'Missing userId, updatedUserData or userEvents' });
    }

    let results = [];

    // Parcourir tous les événements de l'utilisateur
    for (const event of userEvents) {
        
        // Vérifier si l'événement est public ou privé
        if (event.isPublic) {
            const result = await sendMessageToEveryOne(userId, "user-profile-update", {updatedUserData, eventId: event.eventId});
            results.push(...result);
        } else {
            const participantIds = event.participants.map(participant => 
                participant.type === 'member' ? participant.userId.toString() : participant.outsiderId
            );
            
            // Ajouter le créateur s'il n'est pas déjà dans les participants
            if (!participantIds.includes(event.creator.toString())) {
                participantIds.push(event.creator.toString());
            }
            
            const result = sendMessageToSpecificPeople(participantIds, "user-profile-update", {updatedUserData, eventId: event.eventId});
            results.push(...result);
        }
    }

    return res.status(200).json({
        message: 'User profile update notifications sent successfully',
        results: results
    });
}