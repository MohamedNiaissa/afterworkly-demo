const express = require('express')
const mongoose = require('mongoose');
require('dotenv').config();
const app = express();
const swaggerUi = require('swagger-ui-express');
const swaggerDocs = require('./swagger');
const cors = require('cors'); // CORS middleware

const userRoutes = require('./routes/user')
const eventRoutes = require('./routes/event');
const eventOutsiderRoutes = require('./routes/event-outsider');
const memoryRoutes = require('./routes/memory');
const authenticateToken = require("./middleware/auth");
const errorHandler = require('./middleware/errorHandler');
const { AppError, AppException,HttpStatusCodes,  } = require('./utils/errors');
const {testEmail} = require("./controllers/event");


const corsOptions = {
    origin: 'http://localhost:5173', // Allow the frontend domain
    methods: 'GET, POST, PUT, DELETE, PATCH, OPTIONS', // Allowed HTTP methods
    allowedHeaders: 'Origin, X-Requested-With, Content, Accept, Content-Type, Authorization', // Allow custom headers (Authorization header)
    preflightContinue: false,
    optionsSuccessStatus: 200, // Set status code for successful OPTIONS requests
};

// Apply the CORS middleware globally
app.use(cors(corsOptions));

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('Connexion à MongoDB réussie !'))
    .catch((error) => console.log('Connexion à MongoDB échouée !',error.message));

app.use(express.json()); // intercepte requête avec un content type json et les mets à dispositions dans req.body

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content, Accept, Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    next();
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));
app.use('/auth', userRoutes)
app.use('/events', authenticateToken, eventRoutes);
app.use('/events-outsider', eventOutsiderRoutes);
app.use('/memories', memoryRoutes);

// app.post('/testmail', testEmail)


app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });


app.use((req, res, next) => {
return next(
    new AppException(AppError.NOT_FOUND, HttpStatusCodes.NOT_FOUND, "Cette ressource n'existe pas.")
);
});

app.use(errorHandler);

module.exports = app; // rendre accessible ds les autres fichier
