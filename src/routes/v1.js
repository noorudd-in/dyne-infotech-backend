const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const uploadMiddleware = require('../middlewares/upload');
const dashboardController = require('../controllers/dashboardController');

const uploadLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 20,
    message: {
        success: false,
        data: null,
        message: 'Too many requests, please try again after 10 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

router.post('/upload', uploadLimiter, uploadMiddleware.single('file'), dashboardController.handleUpload);
router.get('/products', dashboardController.getProducts);
router.get('/analytics', dashboardController.getAnalytics);

module.exports = router;