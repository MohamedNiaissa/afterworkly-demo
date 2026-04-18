const {connectedUsers} = require("../socket");
const {sendMessageToEveryOne, sendMessageToSpecificPeople: sendMessageToSpecificPeople, sendMessageToSomeOne} = require("../utils/notification");
exports.testNotify = async (req, res, next) => {
    const { userId, data } = req.body;

    const targetSocket = connectedUsers[userId];

    if (targetSocket) {
        targetSocket.emit('server-response', data || { message: 'Hello from HTTP WS test' });
        return res.status(200).json({ success: true, message: 'Message sent to user via WS.' });
    }

    return res.status(404).json({ success: false, message: 'User not connected via WS.' });
}


exports.editEvent = async (req, res, next) => {
    const { isPublic, isOldEventPublic,  userId, eventData } = req.body;


    if (!eventData || !userId) {
        return res.status(400).json({ error: 'Missing updatedEvent or userId' });
    }

    let results = []
    if (isPublic !== null) {

        if (isPublic) {
            const isUserInEvent = eventData.participants.some(
                participant =>  participant.type === 'member' ? participant.userId._id.toString() === userId.toString() : participant.outsiderId.toString() === userId.toString()
            )
            const isUserCreator = userId === eventData.creator
            const updatedEventData = {
                ...eventData,
                redirect: isUserInEvent || isUserCreator ? 'false' : 'true'
            }
            results = await sendMessageToEveryOne(userId, "event-update", updatedEventData)
        } else {

            if (isOldEventPublic) {
                for (const [userId, socket] of Object.entries(connectedUsers)) {

                    const isUserInEvent = eventData.participants.some(
                        participant =>  participant.type === 'member' ? participant.userId._id.toString() === userId.toString() : participant.outsiderId.toString() === userId.toString()
                    )
                    const isUserCreator = userId === eventData.creator

                    const updatedEventData = {
                        ...eventData,
                        redirect: isUserInEvent || isUserCreator ? 'false' : 'true'
                    }

                    const result = await sendMessageToSomeOne(userId, "event-update", updatedEventData)
                    results.push(result)
                }
            } else {
                // case where it was already private

                const participantIds = [];

                for (const participant of eventData.participants) {
                    participantIds.push(participant.type === 'member' ? participant.userId._id.toString() : participant.outsiderId)
                }

                results = sendMessageToSpecificPeople(participantIds, "event-update", eventData)
            }

        }

    }

    return res.status(201).json({message: 'messgae sent successfuly', results: results});

}

exports.joinOrLeaveParticipant = async (req, res, next) => {

    const { isPublic, userId, participantsData, removedUserId } = req.body;

    if (!participantsData || !userId) {
        return res.status(400).json({ error: 'Missing updatedEvent or userId' });
    }

    let results = []
    if (isPublic !== null) {
        if (isPublic) {
            results = await sendMessageToEveryOne(userId, "event-participant-join", participantsData)
        } else {
            let participantIds = []
            
            let parsedParticipants = [];
            if (typeof participantsData.participants === 'string') {
                parsedParticipants = JSON.parse(participantsData.participants);
            } else {
                parsedParticipants = participantsData.participants;
            }
            
            for (const participant of parsedParticipants) {
                participantIds.push(participant.type === 'member' ? participant.userId.toString() : participant.outsiderId.toString())
            }

            if (userId !== participantsData.creator) {
                participantIds.push(participantsData.creator)
            }

         
            if (removedUserId) {
                results.push(await sendMessageToSomeOne(removedUserId, "event-participant-join", participantsData))
            }

            results.push(sendMessageToSpecificPeople(participantIds, "event-participant-join", participantsData))
        }

    }

    return res.status(201).json({message: 'messgae sent successfuly', results: results});

}

exports.eventCreatedOrDeleted = async (req, res, next) => {
    const { userId } = req.body;

    let results = []

    results = await sendMessageToEveryOne(userId, "event-update", {})

    return res.status(201).json({message: 'messgae sent successfuly', results: results});

}

exports.joinOutsider = async (req, res, next) => {
    const { userId, isPublic, participants, eventId, creator } = req.body;

    let results = []

    if (isPublic) {
        results = await sendMessageToEveryOne(userId, "event-outsider-join", {eventId})
    } else {
        let participantIds = []
        
        for (const participant of JSON.parse(participants)) {
            // Corriger la logique pour récupérer le bon ID selon le type
            const participantId = participant.type === 'member' 
                ? participant.userId.toString() 
                : participant.outsiderId.toString();
            participantIds.push(participantId);
        }

        if (userId !== creator) {
            console.log("ADD creator", creator);
            participantIds.push(creator)
        } else {
            console.log("creator is the same as userId", creator);
        }

        results = await sendMessageToSpecificPeople(participantIds, "event-outsider-join", {eventId})
    }
    
    return res.status(201).json({message: 'message sent successfuly', results: results});
}

exports.deleteEvent = async (req, res, next) => {
    const {eventId, userId, redirectMessage} = req.body;

    let results = []

    await sendMessageToEveryOne(userId, "event-delete", {
        eventId,
        redirectMessage
    })

    return res.status(201).json({message: 'message sent successfuly', results: results});
}

exports.quitOutsider = async (req, res, next) => {
    const { userId, isPublic, participants, eventId, creator } = req.body;

    let results = []

    if (isPublic) {
        results = await sendMessageToEveryOne(userId, "event-outsider-quit", {eventId})
    } else {
        let participantIds = []
        
        for (const participant of JSON.parse(participants)) {
            // Récupérer le bon ID selon le type
            const participantId = participant.type === 'member' 
                ? participant.userId.toString() 
                : participant.outsiderId.toString();
            participantIds.push(participantId);
        }

        if (userId !== creator) {
            participantIds.push(creator)
        }

        results = await sendMessageToSpecificPeople(participantIds, "event-outsider-quit", {eventId})
    }
    
    return res.status(201).json({message: 'quit notification sent successfully', results: results});
}
