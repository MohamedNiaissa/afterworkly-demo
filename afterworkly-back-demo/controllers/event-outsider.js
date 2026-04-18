const Event = require('../models/Event');
const User = require('../models/User');
const { logError, AppException, AppError, HttpStatusCodes, ErrorMessages} = require('../utils/errors');
const { ObjectId } = require("mongodb");
const {Types} = require("mongoose");
const OutsiderJoinLink = require('../models/OutsiderJoinLink');
const { generateSecureToken, calculateExpirationDate, validateTokenFormat } = require('../utils/joinLinkUtils');
const { sendTemplatedEmailForOutsiders, sendTemplatedEmail } = require('../utils/mailer');
const { isDeadlinePassed, formatDeadlineForEmail } = require("../utils/deadlineUtils");
const { notifyWS } = require('../utils/notification');

exports.getEventByIdFromOutsider = async (req, res, next) => {
    const eventId = req.params.id;
    // console.log(eventId)
    try {
        const event = await Event.findById(new Types.ObjectId(eventId)).populate({
            path: 'participants.userId',
            select: 'username photo',
        });

        //console.log(event.participants.userId)
        const transformedEvent = event.toObject() ;
        transformedEvent.participants = transformedEvent.participants.map(participant => {
           if (participant.type === "member") {
               return {
                   status: participant.status,
                   type: participant.type,
                   username: participant.userId?.username || '',
                   photo: participant.userId?.photo || ''
               }
           } else {
               return {
                   status: participant.status,
                   type: participant.type,
                   username: participant.username,
                   photo: participant.photo
               }
           }
        });

        //console.log(transformedEvent)

        return res.status(200).json({ event : transformedEvent });
    } catch(error) {
        logError('send email to outsider', error, error.message);
        return next(error);
    }

}


exports.addOutsiderParticipation = async (req, res, next) => {
    const event = await Event.findById(req.params.id);
    const { username, outsiderId } = req.body;

    try {
        if (!event) {
            throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
        }

        // Vérifie si la date limite pour rejoindre l'événement est dépassée
        if (isDeadlinePassed(event.deadline)) {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'La date limite pour rejoindre cet événement est dépassée.');
        }

        // Vérifie si le nom d'utilisateur existe dans la collection User
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            throw new AppException(AppError.USERNAME_TAKEN, HttpStatusCodes.BAD_REQUEST, ErrorMessages[AppError.USERNAME_TAKEN]);
        }

        // Vérifie si le nom d'utilisateur existe déjà parmi les participants (membres et outsiders)
        const participantExists = event.participants.some(p => p.username === username);
        if (participantExists) {
            throw new AppException(AppError.USERNAME_TAKEN, HttpStatusCodes.BAD_REQUEST, ErrorMessages[AppError.USERNAME_TAKEN]);
        }

        if (!outsiderId) {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'User ID est requis');
        }

        event.participants.push(
            {
                username: username,
                outsiderId: outsiderId,
                photo: req.file ? req.file.location : 'https://afterworkly-media.s3.eu-north-1.amazonaws.com/profil_photo.jpg',
                type: 'outsider',
                status: 'confirmed'
            }
        );

        const updatedEvent = await event.save();
        try {
            // Populer l'événement pour obtenir les détails complets des participants
            const populatedEvent = await updatedEvent.populate({
                path: 'participants.userId',
                select: '_id',
            });

            // Formatter les données comme dans les autres fonctions
            const participantsData = {
                eventId: populatedEvent._id.toString(),
                creator: populatedEvent.creator,
                timestamp: Date.now().toString(),
                participants: JSON.stringify(populatedEvent.participants.map(p => (
                    p.type === "member" ? {
                        userId: p.userId?._id || "",
                        type: p.type
                    } : {
                        outsiderId: p.outsiderId || "",
                        type: p.type
                    }
                )))
            };

            await notifyWS(`${process.env.WS_SERVER_URL}/events/outsider/join`, {
                isPublic: populatedEvent.isPublic,
                userId: outsiderId,
                eventId: populatedEvent._id.toString(),
                participants: participantsData.participants,
                creator: populatedEvent.creator,
            }, 'put');
        } catch (error) {
            logError('error while notifying WS', error, error.message);
        }

        return res.status(200).json({ message: 'Ajout de participation de l\'outsider.', updatedEvent: updatedEvent });
    } catch (error) {
        logError('error while pushing participants', error, error.message);
        return next(error);
    }
}

exports.quitEvent = async (req, res, next) => {
    const { username } = req.body;
    const eventId = req.params.id;

    try {
        const event = await Event.findById(eventId)
            .populate('participants.userId', '_id username')
            
        if (!event) {
            throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
        }

        const participantIndex = event.participants.findIndex(p => p.username === username && p.type === 'outsider');

        if (participantIndex === -1) throw new Error('Not participating');
        
        // Récupérer l'outsiderId avant de le supprimer
        const outsiderIdToRemove = event.participants[participantIndex].outsiderId;
        
        event.participants.splice(participantIndex, 1);
        await event.save();

        // Notifier via WebSocket après avoir sauvegardé l'événement
        try {
            // Préparer les données des participants pour la notification
            const participantsData = {
                participants: JSON.stringify(event.participants.map(p => (
                    p.type === "member" ? {
                        userId: p.userId?._id || "",
                        type: p.type
                    } : {
                        outsiderId: p.outsiderId || "",
                        type: p.type
                    }
                )))
            };

            await notifyWS(`${process.env.WS_SERVER_URL}/events/outsider/quit`, {
                isPublic: event.isPublic,
                userId: outsiderIdToRemove, // Utiliser l'ID de l'outsider qui a quitté
                eventId: event._id.toString(),
                participants: participantsData.participants,
                creator: event.creator
            }, 'put');
        } catch (wsError) {
            logError('error while notifying WS for outsider quit', wsError, wsError.message);
        }

        res.status(200).json({ message: "user has been deleted from the event" });

    } catch (error) {
        logError('error while removing outsider participant', error, error.message);
        return next(error);
    }
}

exports.generateJoinLink = async (req, res, next) => {
    const eventId = req.params.eventId;

    try {
        const event = await Event.findById(eventId);
        if (!event) {
            throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
        }

        // Generation du nouveau lien join event
        const token = generateSecureToken();
        const expiresAt = calculateExpirationDate();

        const joinLink = new OutsiderJoinLink({
            eventId,
            token,
            expiresAt
        });

        await joinLink.save();
        const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

        res.status(201).json({
            link: `${baseUrl}/join?token=${token}&eventId=${eventId}`,
            expiresAt
        });
    } catch (error) {
        logError('error generating join link', error, error.message);
        return next(error);
    }
};

exports.validateJoinLink = async (req, res, next) => {
    const { token } = req.query;
    const eventId = req.params.eventId;

    try {
        if (!token || !validateTokenFormat(token)) {
            throw new AppException(AppError.INVALID_TOKEN, HttpStatusCodes.BAD_REQUEST, 'Format du token invalide');
        }

        const joinLink = await OutsiderJoinLink.findOne({ token, eventId });
        if (!joinLink) {
            throw new AppException(AppError.TOKEN_NOT_FOUND, HttpStatusCodes.NOT_FOUND, 'Le lien n\'a pas été trouvé');
        }

        if (!joinLink.isValid()) {
            throw new AppException(AppError.TOKEN_EXPIRED, HttpStatusCodes.BAD_REQUEST, 'Le lien n\'est plus valide');
        }

        // Check si la date limite pour rejoindre l'événement est dépassée
        const event = await Event.findById(eventId);
        if (event && isDeadlinePassed(event.deadline)) {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'La date limite pour rejoindre cet événement est dépassée.');
        }

        res.status(200).json({ valid: true });
    } catch (error) {
        logError('error validating join link', error, error.message);
        return next(error);
    }
};

exports.useJoinLink = async (req, res, next) => {
    const { token } = req.body;
    const eventId = req.params.eventId;

    try {
        if (!token || !validateTokenFormat(token)) {
            throw new AppException(AppError.INVALID_TOKEN, HttpStatusCodes.BAD_REQUEST, 'Invalid token format');
        }

        const joinLink = await OutsiderJoinLink.findOne({ token, eventId });
        if (!joinLink) {
            throw new AppException(AppError.TOKEN_NOT_FOUND, HttpStatusCodes.NOT_FOUND, 'Join link not found');
        }

        if (!joinLink.isValid()) {
            throw new AppException(AppError.TOKEN_EXPIRED, HttpStatusCodes.BAD_REQUEST, 'Join link is no longer valid');
        }

        // Check si la date limite pour rejoindre l'événement est dépassée
        const event = await Event.findById(eventId);
        if (event && isDeadlinePassed(event.deadline)) {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'La date limite pour rejoindre cet événement est dépassée.');
        }

        // Increment uses and mark as used if max uses reached
        joinLink.currentUses += 1;
        if (joinLink.currentUses >= joinLink.maxUses) {
            joinLink.isUsed = true;
        }

        await joinLink.save();

        res.status(200).json({ message: 'Join link used successfully' });
    } catch (error) {
        logError('error using join link', error, error.message);
        return next(error);
    }
};

exports.sendInvitation = async (req, res, next) => {
    const eventId = req.params.eventId;
    const { email, name } = req.body;

    try {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, 'Invalid email format');
        }

        // Recherche un événement par son ID et récupère le nom d'utilisateur du créateur
        const event = await Event.findById(eventId).populate('creator', 'username');
        if (!event) {
            throw new AppException(AppError.EVENT_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.EVENT_NOT_FOUND]);
        }

        // Vérifier si l'email existe déjà dans la collection des utilisateurs
        const existingUser = await User.findOne({ email: email });
        
        if (existingUser && existingUser._id.toString() !== event.creator.toString()) {
            // Vérifier si l'utilisateur participe déjà à l'événement
            const isParticipating = event.participants.includes(existingUser._id);
            
            if (!isParticipating) {
                // Envoyer un email avec le template pour les membres
                await sendTemplatedEmail(
                    email,
                    existingUser.username,
                    `Vous avez été invité à un événement !`,
                    parseInt(process.env.MAILJET_TEMPLATE_ID_INVITATION_MEMBER),
                    {
                        name: existingUser.username,
                        eventDeadline: formatDeadlineForEmail(event.deadline),
                        eventName: event.title,
                        date: event.date,
                        time: event.time,
                        location: event.location,
                        creator: event.creator.username,
                        eventId: event._id
                    }
                );

                // Ajouter l'utilisateur existant comme participant en attente
                event.participants.push({
                    userId: existingUser._id,
                    status: 'pending',
                    type: 'member'
                });
                await event.save();                

                return res.status(200).json({
                    message: 'Invitation sent successfully to existing member'
                });
            }
        }

        // Générer un lien d'entrée
        const token = generateSecureToken();
        const expiresAt = calculateExpirationDate();

        // Enregistrer le lien d'entrée
        const joinLink = new OutsiderJoinLink({
            eventId,
            token,
            expiresAt
        });
        await joinLink.save();

        // Construire l'URL d'entrée
        const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const joinUrl = `${baseUrl}/join?token=${token}&eventId=${eventId}`;

        // Envoyer un email
        await sendTemplatedEmailForOutsiders(
            email,
            name || email.split('@')[0],
            `Invitation à l'événement: ${event.title}`,
            parseInt(process.env.MAILJET_TEMPLATE_ID_INVITATION),
            {
                eventTitle: event.title,
                eventDate: event.date,
                eventTime: event.time,
                eventLocation: event.location,
                joinUrl: joinUrl,
                recipientName: name || email.split('@')[0],
                creatorName: event.creator.username,
                eventCode: event.code,
                eventDeadline: formatDeadlineForEmail(event.deadline)
            }
        );

        res.status(200).json({
            message: 'Invitation sent successfully'
        });
    } catch (error) {
        logError('error sending invitation', error, error.message);
        return next(error);
    }
};
