'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Product extends Model {
    static associate(models) {
      Product.belongsTo(models.Category, {
        foreignKey: 'category_id',
        as: 'category'
      });
      Product.hasMany(models.Review, {
        foreignKey: 'product_id',
        as: 'reviews'
      });
    }
  }

  Product.init({
    product_id: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    category_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    name: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    about: DataTypes.TEXT,
    actual_price: DataTypes.NUMERIC,
    discounted_price: DataTypes.NUMERIC,
    discount_percentage: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 0,
        max: 100
      }
    },
    rating: DataTypes.NUMERIC,
    rating_count: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'Product',
    tableName: 'products',
    timestamps: true,
    underscored: false
  });

  return Product;
};