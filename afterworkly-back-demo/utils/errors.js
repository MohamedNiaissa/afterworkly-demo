const HttpStatusCodes = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  PARTIAL_CONTENT: 206,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  REQUEST_TIMEOUT: 408,
  CONFLICT: 409,
  GONE: 410,
  UNPROCESSABLE_ENTITY: 422,
  INTERNAL_SERVER_ERROR: 500,
  NOT_IMPLEMENTED: 501,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
};


 const AppError = {
    USERNAME_INVALID_CHARACTERS : 'USERNAME_INVALID_CHARACTERS',
    USER_ALREADY_EXISTS : 'USER_ALREADY_EXISTS',
    REALM_NOT_FOUND : 'REALM_NOT_FOUND',
    TOKEN_FETCH_FAILED : 'TOKEN_FETCH_FAILED',
    UNKNOWN_ERROR : 'UNKNOWN_ERROR',
    UNAUTHENTICATED : 'UNAUTHENTICATED',
    USER_NOT_FOUND : 'USER_NOT_FOUND',
    EVENT_NOT_FOUND : 'EVENT_NOT_FOUND',
    INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
    BAD_REQUEST: 'BAD_REQUEST',
    EVENT_FORBIDDEN: 'EVENT_FORBIDDEN',
    USER_CANNOT_ACCESS: 'USER_CANNOT_ACCESS',
    ALREADY_PARTICIPATING: "ALREADY_PARTICIPATING",
    INVALID_TOKEN: 'INVALID_TOKEN',
    TOKEN_NOT_FOUND: 'TOKEN_NOT_FOUND',
    TOKEN_EXPIRED: 'TOKEN_EXPIRED',
    USERNAME_TAKEN: 'USERNAME_TAKEN',
  }


const ErrorMessages = {
    [AppError.USERNAME_INVALID_CHARACTERS]: "Le nom d'utilisateur contient des caractères invalides.",
    [AppError.USER_ALREADY_EXISTS]: "L'utilisateur existe déjà.",
    [AppError.REALM_NOT_FOUND]: "Le realm spécifié n'existe pas.",
    [AppError.TOKEN_FETCH_FAILED]: "Impossible de récupérer le token.",
    [AppError.UNKNOWN_ERROR]: "Une erreur inconnue s'est produite.",
    [AppError.UNAUTHENTICATED]: "Vous devez être authentifié pour accéder à cette ressource.",
    [AppError.USER_NOT_FOUND]: "Utilisateur introuvable.",
    [AppError.EVENT_NOT_FOUND]: "Événement introuvable.",
    [AppError.INVALID_CREDENTIALS]: "Identifiants invalides.",
    [AppError.BAD_REQUEST]: "Requête invalide.",
    [AppError.USER_CANNOT_ACCESS]: "L'utilisateur ne peut accéder à cette ressource.",
    [AppError.EVENT_FORBIDDEN]: "Accès non autorisé à cet événement.",
    [AppError.ALREADY_PARTICIPATING]: "L'utilisateur participe déjà à l'événement",
    [AppError.INVALID_TOKEN]: 'Le format du token n\'est pas valide ',
    [AppError.TOKEN_NOT_FOUND]: 'Lien non trouvé',
    [AppError.TOKEN_EXPIRED]: 'Le lien n\'est plus valide',
    [AppError.USERNAME_TAKEN]: 'Ce nom d\'utilisateur est déjà pris',
    [HttpStatusCodes.BAD_REQUEST]: "Requête invalide.",
    [HttpStatusCodes.UNAUTHORIZED]: "Non autorisé.",
    [HttpStatusCodes.FORBIDDEN]: "Accès Interdit.",
    [HttpStatusCodes.NOT_FOUND]: "Non trouvé.",
    [HttpStatusCodes.REQUEST_TIMEOUT]: "Délai d'attente dépassé.",
    [HttpStatusCodes.CONFLICT]: "Conflit.",
    [HttpStatusCodes.GONE]: "Parti.",
    [HttpStatusCodes.UNPROCESSABLE_ENTITY]: "Entité non traitée.",
    [HttpStatusCodes.INTERNAL_SERVER_ERROR]: "Erreur interne du serveur.",
    [HttpStatusCodes.NOT_IMPLEMENTED]: "Non implémenté.",
    [HttpStatusCodes.BAD_GATEWAY]: "Passerelle incorrecte.",
    [HttpStatusCodes.SERVICE_UNAVAILABLE]: "Service indisponible.",
    [HttpStatusCodes.GATEWAY_TIMEOUT]: "Délai d'attente de la passerelle dépassé.",
  };


  class AppException extends Error {
    constructor(code = AppError.UNKNOWN_ERROR, status = 500, customMessage) {
      super(customMessage || ErrorMessages[code] || 'Erreur inconnue.');
      this.code = code;
      this.status = status;
    }
  }

  function logError(context, error) {
    const env = process.env.NODE_ENV || 'development';

    if (env === 'development') {
      console.error(`[${context}]`, error.message);
      console.error(error.stack);
    }
  }


  module.exports = {
    AppError,
    ErrorMessages,
    AppException,
    HttpStatusCodes,
    logError
  };
