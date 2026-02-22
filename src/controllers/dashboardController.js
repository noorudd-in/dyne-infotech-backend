const dashboardService = require('../services/dashboardService');

const handleUpload = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                status: false,
                data: null,
                message: 'No CSV or Excel file provided.'
            });
        }

        const data = await dashboardService.processUpload(req.file.buffer, req.file.mimetype);

        return res.status(200).json({
            status: true,
            data: data,
            message: 'File processed and data imported successfully.'
        });
    } catch (error) {
        next(error);
    }
};

const getProducts = async (req, res, next) => {
    try {
        const { page, limit, search, category } = req.query;

        const data = await dashboardService.getProductsList(page, limit, search, category);

        return res.status(200).json({
            status: true,
            data: data,
            message: 'Products retrieved successfully.'
        });
    } catch (error) {
        next(error);
    }
};

const getAnalytics = async (req, res, next) => {
    try {
        const data = await dashboardService.getDashboardAnalytics();
        return res.status(200).json({
            status: true,
            data: data,
            message: 'Analytics data retrieved successfully.'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    handleUpload,
    getProducts,
    getAnalytics
};