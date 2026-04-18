const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Event = require('../models/Event');
const {getClientToken} = require("../utils/keycloak");
const axios = require("axios");
const { AppError, ErrorMessages, AppException, HttpStatusCodes, logError } = require('../utils/errors');
const { checkUserExistsEverywhere, createUserInKeycloak, getUserFromKeycloakByEmail } = require('../utils/authUtils');
const { notifyWS } = require('../utils/notification');

// Fonction utilitaire pour notifier les mises à jour de profil utilisateur via WebSocket
const notifyUserProfileUpdate = async (userId, updatedUserData, userEvents) => {
  // Notifier la route WebSocket avec la structure attendue
  await notifyWS(`${process.env.WS_SERVER_URL}/user-profile-update`, {
    userId: userId.toString(),
    updatedUserData: {
      userId: userId.toString(),
      username: updatedUserData.username,
      photo: updatedUserData.photo,
      banner: updatedUserData.banner,
      bio: updatedUserData.bio,
      availability: updatedUserData.availability,
      preferences: updatedUserData.preferences
    },
    userEvents: userEvents.map(event => ({
      eventId: event._id.toString(),
      isPublic: event.isPublic,
      participants: event.participants
        .filter(participant => participant.userId) // Filtrer les participants sans userId
        .map(participant => ({
          userId: participant.userId.toString(),
          status: participant.status,
          type: participant.type
        })),
      creator: event.creator.toString()
    }))
  });
};


exports.signup = async (req, res, next) => {
    try {
        const { email, username, password } = req.body;

        // Vérifie si le nom d'utilisateur existe déjà
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            throw new AppException(AppError.USERNAME_TAKEN, HttpStatusCodes.BAD_REQUEST, ErrorMessages[AppError.USERNAME_TAKEN]);
        }

        // Étape 1 : Obtenir un token admin auprès de Keycloak
        const token = await getClientToken();

        // Étape 2 : Vérifier si l'utilisateur existe déjà dans Keycloak et MongoDB
        const { existsInMongo, existsInKeycloak } = await checkUserExistsEverywhere(email, token);
        if (existsInMongo || existsInKeycloak) {
            console.log("User already exists in MongoDB or Keycloak");
            return next(new AppException(AppError.USER_ALREADY_EXISTS, HttpStatusCodes.CONFLICT, ErrorMessages[AppError.USER_ALREADY_EXISTS]));
        }

        // Étape 3 : Créer un utilisateur dans Keycloak
        const userData = {
            username,
            email,
            firstName: username,
            lastName: "User",
            enabled: true,
            credentials: [
                {
                    type: "password",
                    value: password,
                    temporary: false,
                },
            ],
        };

        await createUserInKeycloak(userData, token);

        // Étape 4 : Récupérer l'utilisateur de Keycloak (pour obtenir l'ID de Keycloak)
        const keycloakUser = await getUserFromKeycloakByEmail(email, token);

        // Étape 5 : Stocker l'utilisateur dans MongoDB
        const newUser = new User({
            keycloak_id: keycloakUser.id,
            username,
            first_name: username,
            last_name: "User",
            email,
            availability: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"],
            roles: [],
        });

        await newUser.save();
        console.log("✅ User stored in MongoDB");

        return res.status(201).json(newUser);
    } catch (error) {
        logError("Error creating user:", error);
        return next(error);
    }
};

exports.test = (req, res, next) => {
  res.send("test text");
};

exports.login = async (req, res, next) => {
    try {
        const { mail, password } = req.body;

        // Étape 1 : S'authentifier avec Keycloak
        const tokenResponse = await axios.post(
            process.env.KEYCLOAK_TOKEN_URL,
            new URLSearchParams({
                client_id: process.env.KEYCLOAK_CLIENT_ID,
                client_secret: process.env.KEYCLOAK_CLIENT_SECRET,
                grant_type: "password",
                username: mail, // keycloak needs the field username
                password,
            }),
            {
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
            }
        );

        const keycloakData = tokenResponse.data; // Contient access_token, refresh_token, etc.
        console.log("✅ Keycloak Login Success");

        // Étape 2 : Décodage du jeton pour obtenir des informations sur l'utilisateur
        const decodedToken = jwt.decode(keycloakData.access_token); // Obtiens des informations sur l'utilisateur
        // console.log("decodedToken", decodedToken);

        if (!decodedToken) {
            throw new AppException(AppError.INVALID_CREDENTIALS, HttpStatusCodes.UNAUTHORIZED, "Invalid token received from Keycloak");
        }

        const keycloakId = decodedToken.sub; // Unique user ID from Keycloak
        // console.log("🔑 Keycloak User ID:", keycloakId);

        // Étape 3 : Vérifier si l'utilisateur existe dans MongoDB
        let user = await User.findOne({keycloak_id: keycloakId });
        if (!user) {
           throw new AppException(AppError.USER_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.USER_NOT_FOUND]);
        }

        // Étape 4 : Renvoi du token et des données de l'utilisateur au frontend
        return res.status(200).json({
            token: keycloakData.access_token,
            refresh_token: keycloakData.refresh_token,
            user: user,
        });

    } catch (error) {
        const responseData = error.response?.data;
        if (responseData?.error === "invalid_grant") {
            return next(new AppException(AppError.INVALID_CREDENTIALS, HttpStatusCodes.UNAUTHORIZED, ErrorMessages[AppError.INVALID_CREDENTIALS]));
        }

        console.error(" Login failed:", responseData || error.message);

         return next(new AppException(AppError.UNKNOWN_ERROR, HttpStatusCodes.INTERNAL_SERVER_ERROR, "Login failed, please try again."));
    }
};

exports.getUsers = async (req, res, next) => {
    try {
        const users = await User.find({}, { username: 1, email: 1, _id: 1, photo: 1, availability: 1, preferences: 1})
        return res.status(200).json({users});
    } catch (error) {
        logError("Erreur lors de la récupération des utilisateurs", error.response?.data || error.message);
        return next(error);
    }
}


exports.refresh = async (req, res, next) => {
    try {
        const { refresh_token } = req.body;

        if (!refresh_token) {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, "Refresh token is required");
        }

        const data = new URLSearchParams(); // URLSearchParams pour envoyer de la data du type application/x-www-form-urlencoded -> attendu par keycloak
        data.append("client_id", process.env.KEYCLOAK_CLIENT_ID);
        data.append("client_secret", process.env.KEYCLOAK_CLIENT_SECRET);
        data.append("grant_type", "refresh_token");
        data.append("refresh_token", refresh_token);

        const response = await axios.post(
            `${process.env.KEYCLOAK_BASE_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
            data,
            { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
        );

        res.json({
            access_token: response.data.access_token,
            refresh_token: response.data.refresh_token,
            expires_in: response.data.expires_in, // Expiration time
        });


    } catch (error) {
        logError("Refresh token error:", error.response?.data || error.message);
        return next(error);
    }
}


// Récupérer les données utilisateur et ses événements
// Récupérer le profil utilisateur et ses événements
exports.getUserProfile = async (req, res, next) => {
    try {
        const userId = req.auth.userId;

        const user = await User.findById(userId);
        if (!user) {
            throw new AppException(AppError.USER_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.USER_NOT_FOUND]);
        }

        const eventsCreated = await Event.find({ creator: userId });
        const eventsParticipating = await Event.find({ 'participants.userId': userId, 'participants.status': 'confirmed' });
        res.status(200).json({
            user: {
                username: user.username,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                bio: user.bio || '',
                photo: user.photo || 'https://afterworkly-media.s3.eu-north-1.amazonaws.com/profil_photo.jpg',
                banner: user.banner || 'https://afterworkly-media.s3.eu-north-1.amazonaws.com/billy-huynh-W8KTS-mhFUE-unsplash.jpg',
                availability: user.availability || [],
                preferences: user.preferences || [],
                notifications: user.notifications ?? true
            },
            eventsCreated,
            eventsParticipating,
        });
    } catch (error) {
        logError('Erreur lors de la récupération du profil utilisateur :' , error);
        return next(error);
    }
};


// Mise à jour du profil utilisateur
exports.updateUserProfile = async (req, res, next) => {

    try {
        const userId = req.auth.userId;
        const updates = req.body;

        // Vérifier si seul le champ notifications a été modifié
        const updateKeys = Object.keys(updates);
        const shouldNotify = !(updateKeys.length === 1 && updateKeys[0] === 'notifications');

        // Vérifier et nettoyer les préférences pour éviter les valeurs null
        if (Array.isArray(updates.preferences)) {
            updates.preferences = updates.preferences.filter((pref) => pref && typeof pref === 'object' && 'value' in pref);
        }

        const updatedUser = await User.findByIdAndUpdate(userId, updates, {
            new: true,
            runValidators: true,
        });

        if (!updatedUser) {
            throw new AppException(AppError.USER_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.USER_NOT_FOUND]);
        }

        // Notifier via WebSocket si ce n'est pas seulement le champ notifications qui a été modifié
        if (shouldNotify) {
            // Récupérer tous les événements où l'utilisateur est impliqué
            const userEvents = await Event.find({
                $or: [
                    { creator: userId },
                    { 'participants.userId': userId }
                ]
            });

            await notifyUserProfileUpdate(userId, {
                username: updatedUser.username,
                banner: updatedUser.banner,
                photo: updatedUser.photo,
                bio: updatedUser.bio,
                availability: updatedUser.availability,
                preferences: updatedUser.preferences
            }, userEvents);
        }

        res.status(200).json({
            message: 'Profil mis à jour avec succès.',
            user: {
                username: updatedUser.username,
                bio: updatedUser.bio,
                photo: updatedUser.photo,
                banner: updatedUser.banner,
                availability: updatedUser.availability,
                preferences: updatedUser.preferences,
                notifications: updatedUser.notifications,
            },
        });
    } catch (error) {
        logError('Erreur lors de la mise à jour du profil :', error);
        return next(error);
    }
};

exports.updateAvatar = async (req, res, next) => {
    try {
        const userId = req.auth.userId;
        const uploadType = req.body?.type || 'photo';
        
        const files = req.files;
        let filePath = null;
        
        if (uploadType === 'banner' && files?.banner && files.banner[0]) {
            filePath = files.banner[0].location;
        } else if (uploadType === 'photo' && files?.avatar && files.avatar[0]) {
            filePath = files.avatar[0].location;
        } else if (!uploadType || uploadType === 'photo') {
            filePath = files?.avatar?.[0]?.location;
        } else if (uploadType === 'banner') {
            filePath = files?.banner?.[0]?.location;
        }

        // Vérifier si le fichier est fourni
        if (!filePath) {
            throw new AppException(AppError.BAD_REQUEST, HttpStatusCodes.BAD_REQUEST, `Fichier ${uploadType} manquant.`);
        }

        // Déterminer le champ à mettre à jour
        const updateField = uploadType === 'banner' ? 'banner' : 'photo';
        
        // Mise à jour de l'utilisateur avec le nouveau chemin d'accès
        const user = await User.findByIdAndUpdate(userId, { [updateField]: filePath }, { new: true });

        // Si l'utilisateur n'est pas trouvé
        if (!user) {
            throw new AppException(AppError.USER_NOT_FOUND, HttpStatusCodes.NOT_FOUND, ErrorMessages[AppError.USER_NOT_FOUND]);
        }

        // Notifier via WebSocket pour la mise à jour de photo
        // Récupérer tous les événements où l'utilisateur est impliqué
        const userEvents = await Event.find({
            $or: [
                { creator: userId },
                { 'participants.userId': userId }
            ]
        });

        await notifyUserProfileUpdate(userId, {
            username: user.username,
            photo: user.photo,
            banner: user.banner,
            bio: user.bio,
            availability: user.availability,
            preferences: user.preferences
        }, userEvents);


        return res.status(200).json({
            message: `${uploadType === 'banner' ? 'Banner' : 'Avatar'} mis à jour avec succès.`,
            [updateField]: filePath,
        });
    } catch (error) {
        logError(`Erreur lors de la mise à jour du ${req.body?.type || 'avatar'} :`, error);
        return next(error);
    }
};

exports.getUserInfo = async (req, res, next) => {
    const userId = req.params?.id || ''

    try {
        const user = await User.findOne({ _id: userId });

        if (user) {
            return res.status(200).json({ user });
        } else {
            return res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error('Error fetching user:', error);
        return next(error);
    }


}
