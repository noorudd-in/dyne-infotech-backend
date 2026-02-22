const { Op } = require('sequelize');
const { sequelize, Category, Product, Review } = require('../models');

const insertCategories = async (categories, transaction) => {
    await Category.bulkCreate(categories, { ignoreDuplicates: true, transaction });
    return await Category.findAll({ transaction });
};

const upsertProducts = async (products, transaction) => {
    await Product.bulkCreate(products, {
        updateOnDuplicate: ['name', 'about', 'actual_price', 'discounted_price', 'discount_percentage', 'rating', 'rating_count'],
        transaction
    });
    return await Product.findAll({ attributes: ['id', 'product_id'], transaction });
};

const insertReviews = async (reviews, transaction) => {
    return await Review.bulkCreate(reviews, { transaction });
};

const fetchProducts = async (offset, limit, search, categoryName) => {
    const whereClause = {};
    const categoryWhereClause = {};

    if (search) {
        whereClause.name = { [Op.iLike]: `%${search}%` };
    }

    if (categoryName) {
        categoryWhereClause.name = categoryName;
    }

    return await Product.findAndCountAll({
        where: whereClause,
        include: [
            {
                model: Category,
                as: 'category',
                where: Object.keys(categoryWhereClause).length ? categoryWhereClause : undefined,
                attributes: ['name']
            }
        ],
        limit: limit,
        offset: offset,
        order: [['createdAt', 'DESC']]
    });
};

const getAnalyticsData = async () => {
    const productsPerCategory = await Product.findAll({
        attributes: [
            [sequelize.col('category.name'), 'category'],
            [sequelize.fn('COUNT', sequelize.col('Product.id')), 'count']
        ],
        include: [{ model: Category, as: 'category', attributes: [] }],
        group: ['category.name'],
        raw: true
    });

    const topReviewedProducts = await Product.findAll({
        attributes: ['name', 'rating_count'],
        order: [['rating_count', 'DESC']],
        limit: 10,
        raw: true
    });


    const discountStats = await Product.findOne({
        attributes: [
            [sequelize.fn('MIN', sequelize.col('discount_percentage')), 'min'],
            [sequelize.fn('MAX', sequelize.col('discount_percentage')), 'max']
        ],
        raw: true
    });

    const maxDiscount = Math.ceil(Number(discountStats.max || 0));
    const minDiscount = Number(discountStats.min ?? 0);

    let bucketSize;
    if (maxDiscount <= 10) bucketSize = 2;
    else if (maxDiscount <= 20) bucketSize = 5;
    else if (maxDiscount <= 50) bucketSize = 10;
    else bucketSize = 20;

    const rangeCases = [];

    rangeCases.push(
        `WHEN discount_percentage >= 0 AND discount_percentage <= ${bucketSize} THEN '0-${bucketSize}%'`
    );

    for (let start = bucketSize; start < maxDiscount; start += bucketSize) {
        const end = start + bucketSize;
        rangeCases.push(
            `WHEN discount_percentage > ${start} AND discount_percentage <= ${end} THEN '${start}-${end}%'`
        );
    }

    const discountCaseStatement = `
    CASE
        ${rangeCases.join('\n')}
        ELSE 'Unknown'
    END
`;

    const discountDistribution = await Product.findAll({
        attributes: [
            [sequelize.literal(discountCaseStatement), 'range'],
            [sequelize.fn('COUNT', sequelize.col('id')), 'count']
        ],
        group: ['range'],
        raw: true
    });

    const categoryAvgRating = await Product.findAll({
        attributes: [
            [sequelize.col('category.name'), 'category'],
            [
                sequelize.fn(
                    'TRUNC',
                    sequelize.fn('AVG', sequelize.col('rating')),
                    2
                ),
                'averageRating'
            ]
        ],
        include: [{ model: Category, as: 'category', attributes: [] }],
        group: ['category.name'],
        raw: true
    });

    return {
        productsPerCategory,
        topReviewedProducts,
        discountDistribution,
        categoryAvgRating
    };
};

module.exports = {
    insertCategories,
    upsertProducts,
    insertReviews,
    fetchProducts,
    getAnalyticsData
};