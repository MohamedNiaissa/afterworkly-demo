const multer = require('multer');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const multerS3 = require('multer-s3');

// Configurer le client S3
const s3 = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Configurer le multer pour qu'il utilise S3 pour le stockage des fichiers
const upload = multer({
  storage: multerS3({
    s3: s3,
    bucket: process.env.AWS_S3_BUCKET_NAME,
    key: function (req, file, cb) {
      cb(null, `events/${Date.now()}_${file.originalname}`); // Assurer un nom de fichier unique
    },
    // Définir le type de contenu de manière dynamique en fonction de l'extension du fichier
    contentType: multerS3.AUTO_CONTENT_TYPE, // Détecter automatiquement le type de contenu (par exemple, image/jpeg, image/png)
    contentDisposition: function (req, file, cb) {
      // Force le fichier à être 'displayed inline' (comme une image) dans le navigateur plutot que de le télécharger
      cb(null, 'inline');
    },
  }),
});

module.exports = upload;
