const csv = require('csv-parser');
const { Readable } = require('stream');
const xlsx = require('xlsx');
const { sequelize } = require('../models');
const dashboardRepo = require('../repositories/dashboardRepository');

const parseCSV = (fileBuffer) => {
    return new Promise((resolve, reject) => {
        const results = [];
        Readable.from(fileBuffer)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => resolve(results))
            .on('error', (error) => reject(error));
    });
};

const parseExcel = (fileBuffer) => {
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    return xlsx.utils.sheet_to_json(worksheet, { defval: '' });
};

const processUpload = async (fileBuffer, mimetype) => {
    let rawData = [];

    if (mimetype === 'text/csv') {
        rawData = await parseCSV(fileBuffer);
    } else if (
        mimetype === 'application/vnd.ms-excel' ||
        mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ) {
        rawData = parseExcel(fileBuffer);
    } else {
        throw new Error('Unsupported file format. Please upload a CSV or Excel file.');
    }

    const transaction = await sequelize.transaction();

    try {
        const categoriesSet = new Set();
        const rawProducts = [];
        const processedReviews = [];

        for (const row of rawData) {
            if (!row.product_id) continue;

            const rootCategory = String(row.category || '')
                .split('|')[0]
                .trim() || 'Uncategorized';
            categoriesSet.add(rootCategory);

            const actualPrice = parseFloat(
                String(row.actual_price || '0').replace(/[₹,]/g, '')
            );

            const discountedPrice = parseFloat(
                String(row.discounted_price || '0').replace(/[₹,]/g, '')
            );

            let discountPercentage = 0;

            if (actualPrice > 0 && discountedPrice >= 0 && discountedPrice <= actualPrice) {
                discountPercentage = Math.round(
                    ((actualPrice - discountedPrice) / actualPrice) * 100
                );
            }

            rawProducts.push({
                raw_product_id: String(row.product_id),
                category_name: rootCategory,
                name: String(row.product_name || ''),
                about: String(row.about_product || ''),
                actual_price: parseFloat(String(row.actual_price || '0').replace(/[₹,]/g, '')),
                discounted_price: parseFloat(String(row.discounted_price || '0').replace(/[₹,]/g, '')),
                discount_percentage: discountPercentage,
                rating: parseFloat(row.rating) || 0,
                rating_count: parseInt(String(row.rating_count || '0').replace(/,/g, ''), 10) || 0,
                raw_users: String(row.user_name || ''),
                raw_titles: String(row.review_title || ''),
                raw_contents: String(row.review_content || '')
            });
        }

        const categoryObjects = Array.from(categoriesSet).map(name => ({ name }));
        const dbCategories = await dashboardRepo.insertCategories(categoryObjects, transaction);
        const categoryMap = new Map(dbCategories.map(c => [c.name, c.id]));

        const productsMap = new Map();
        for (const p of rawProducts) {
            productsMap.set(p.raw_product_id, {
                product_id: p.raw_product_id,
                category_id: categoryMap.get(p.category_name),
                name: p.name,
                about: p.about,
                actual_price: p.actual_price,
                discounted_price: p.discounted_price,
                discount_percentage: p.discount_percentage,
                rating: p.rating,
                rating_count: p.rating_count
            });
        }

        const uniqueProductsToInsert = Array.from(productsMap.values());
        const dbProducts = await dashboardRepo.upsertProducts(uniqueProductsToInsert, transaction);
        const productMap = new Map(dbProducts.map(p => [p.product_id, p.id]));

        for (const p of rawProducts) {
            const dbProductId = productMap.get(p.raw_product_id);
            if (!dbProductId || !p.raw_users) continue;

            const users = p.raw_users.split(',');
            const titles = p.raw_titles.split(',');
            const contents = p.raw_contents ? p.raw_contents.split(/,(?!\s)/) : [];

            const maxLen = Math.max(users.length, titles.length, contents.length);

            for (let i = 0; i < maxLen; i++) {
                processedReviews.push({
                    product_id: dbProductId,
                    reviewer_name: users[i] ? users[i].trim() : 'Anonymous',
                    review_title: titles[i] ? titles[i].trim() : '',
                    review_content: contents[i] ? contents[i].trim() : ''
                });
            }
        }

        await dashboardRepo.insertReviews(processedReviews, transaction);
        await transaction.commit();

        return {
            productsProcessed: uniqueProductsToInsert.length,
            reviewsProcessed: processedReviews.length
        };

    } catch (error) {
        await transaction.rollback();
        throw error;
    }
};

const getProductsList = async (page = 1, limit = 10, search = '', category = '') => {
    const parsedPage = parseInt(page, 10) > 0 ? parseInt(page, 10) : 1;
    const parsedLimit = parseInt(limit, 10) > 0 ? parseInt(limit, 10) : 10;
    const offset = (parsedPage - 1) * parsedLimit;

    const { count, rows } = await dashboardRepo.fetchProducts(offset, parsedLimit, search, category);

    return {
        totalItems: count,
        totalPages: Math.ceil(count / parsedLimit),
        currentPage: parsedPage,
        itemsPerPage: parsedLimit,
        products: rows
    };
};

const getDashboardAnalytics = async () => {
    return await dashboardRepo.getAnalyticsData();
};

module.exports = {
    processUpload,
    getProductsList,
    getDashboardAnalytics
};