const {sendMessageToEveryOne, sendMessageToSpecificPeople: sendMessageToSpecificPeople} = require("../utils/notification");

exports.createMemory = async (req, res, next) => {
    const { userId, memories, eventId, isPublic, participants, creator } = req.body;
    
    if (!memories || !eventId || !userId) {
        return res.status(400).json({ error: 'Missing memories or eventId or userId' });
    }

    let results = []

    if (isPublic) {
        results = await sendMessageToEveryOne(userId, "memory-changed", {memories, eventId})
    } else {
        let participantIds = []
        for (const participant of participants) {
            if (participant.userId && participant.userId !== userId) {
                if (participant.type === 'member') {
                    participantIds.push(participant.userId)
                }
                // outsider pas notifié car pas accès au memories
            }
        }

         // Ajouter le créateur s'il n'est pas déjà dans les participants
         if (!participantIds.includes(creator)) {
            console.log("creator", creator);
        
            participantIds.push(creator);
        }
        
        results = sendMessageToSpecificPeople(participantIds, "memory-changed", {memories, eventId})
    }


    return res.status(201).json({message: 'messgae sent successfuly', results: results});
}