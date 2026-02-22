'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Review extends Model {
    static associate(models) {
      Review.belongsTo(models.Product, {
        foreignKey: 'product_id',
        as: 'product'
      });
    }
  }

  Review.init({
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    reviewer_name: DataTypes.TEXT,
    review_title: DataTypes.TEXT,
    review_content: DataTypes.TEXT
  }, {
    sequelize,
    modelName: 'Review',
    tableName: 'reviews',
    timestamps: true,
    underscored: false
  });

  return Review;
};