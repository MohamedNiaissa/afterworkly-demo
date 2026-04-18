const jwt = require("jsonwebtoken");
const NodeCache = require("node-cache");
const User = require("../models/User");

const userCache = new NodeCache({ stdTTL: 60 * 5 }); // Cache for 5 minutes

module.exports = (req, res, next) => {
  if (req.headers.purpose === 'prefetch') {
    console.log('Requête prefetch ignorée.');
    return next();
  }

  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Access token required" });
    }

    const token = authHeader.split(" ")[1];

    let userId = "";

    // Vérifier le token en utilisant la clé publique de Keycloak (définie dans env)
    jwt.verify(token, process.env.KEYCLOAK_PUBLIC_KEY, { algorithms: ["RS256"] }, async (err, decodedToken) => {
      if (err) {
        return res.status(403).json({ message: "Invalid or expired token" });
      }

      // Si le token est valide, vérifier si l'identifiant de l'utilisateur est dans le cache
      // Vérifier si l'_id (userId) est dans le cache
      userId = userCache.get(decodedToken.sub); // decodedToken.sub comme clé, userId comme valeur

      console.log("userId in cache", userId)

      if (!userId) {
        // Si l'identifiant n'est pas trouvé dans le cache, l'utilisateur est récupéré dans la base de données.
        const user = await User.findOne({ keycloak_id: decodedToken.sub });

        if (user) {
          userId = user._id;
          // Stocker le userId dans le cache avec le decodedToken.sub comme clé pendant 5 minutes
          userCache.set(decodedToken.sub, user._id);
        } else {
          // Si l'utilisateur n'est pas trouvé dans la base de données, répondre par une erreur.
          return res.status(404).json({ message: "User not found" });
        }
      }

      // Attache userId à req.auth
      req.auth = { userId: userId };
      next();
    });
  } catch (error) {
    res.status(401).json({ message: "Authentication failed" });
  }
};
