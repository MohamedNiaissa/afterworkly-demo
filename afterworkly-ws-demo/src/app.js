const express = require('express')
require('dotenv').config();
const app = express();
const errorHandler = require('./middlewares/errorHandler');
const eventRoutes = require('./routes/event');
const memoryRoutes = require('./routes/memory');
const userProfileUpdateRoutes = require('./routes/userProfileUpdate');

app.use(express.json());

app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content, Accept, Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    next();
});

app.use('/events', eventRoutes);

app.use('/memories', memoryRoutes);

app.use('/user-profile-update', userProfileUpdateRoutes);

app.use(errorHandler);

module.exports = app;
