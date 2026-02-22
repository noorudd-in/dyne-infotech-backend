const express = require("express");
const cors = require("cors");
const rateLimit = require('express-rate-limit');
const { PORT } = require("./config/index");
const { sequelize } = require("./models");

const app = express();
const v1Routes = require('./routes/v1');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const allowedOrigins = [
    'http://localhost:5173',
    'https://dyne-infotech.noorudd.in'
]
app.use(cors({
    origin: function (origin, callback) {
        if (!origin) return callback(null, true);

        if (allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.set('trust proxy', 1);

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        success: false,
        data: null,
        message: 'Too many requests, please try again after 15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

app.get('/ping', (req, res) => {
    res.status(200).json({ message: 'pong', status: 'up' });
});

app.use('/api/v1', apiLimiter, v1Routes);

app.use((err, req, res, next) => {
    console.error('[Error]:', err.message);
    res.status(err.status || 500).json({
        status: false,
        data: null,
        message: err.message || 'Internal Server Error'
    });
});

sequelize.authenticate()
    .then(async () => {
        console.log('Database connection established successfully.');

        app.listen(PORT, () => {
            console.log(`Backend Service is up and running at port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('Unable to connect to the database:', error);
        process.exit(1);
    });