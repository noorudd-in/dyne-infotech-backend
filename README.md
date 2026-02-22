# Products Ratings and Review Analytics Dashboard

A Node.js/Express backend designed to ingest, clean, and analyze complex e-commerce datasets.


### Prerequisites
Create a database named `dyne_infotech` before starting.

### How to run
- Clone the repository
- Run `npm install`
- Change the `.env` values with your postgres credentials
- Run `npx sequelize-cli db:migrate` if the tables is not created.
- Run `npm start`
- Make sure you see `Database connection established successfully.` and `Backend Service is up and running at port 3000`

### Note
- Uses a Map-based approach to handle duplicate `product_id` entries in raw files.
- Captures all reviews from duplicate product rows and associates them with a single master product record.