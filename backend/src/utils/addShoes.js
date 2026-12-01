require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Product = require('../models/Product');

// Adds sample shoes only. It never deletes existing products.
const SHOES = [
  { name: 'White Canvas Sneakers', category: 'shoes', size: '40', condition: 'good', priceCentavos: 45000, description: 'Classic low-top sneakers, clean and minimal.', measurements: { soleLengthCm: 26 }, imageUrls: ['https://placehold.co/600x800?text=White+Sneakers'] },
  { name: 'Chunky Platform Sneakers', category: 'shoes', size: '39', condition: 'fair', priceCentavos: 38000, description: 'Thick chunky sole, Y2K streetwear look.', measurements: { soleLengthCm: 25 }, imageUrls: ['https://placehold.co/600x800?text=Platform+Sneakers'] },
  { name: 'Brown Leather Loafers', category: 'shoes', size: '41', condition: 'excellent', priceCentavos: 65000, description: 'Smooth leather loafers, old money style.', measurements: { soleLengthCm: 27 }, imageUrls: ['https://placehold.co/600x800?text=Loafers'] },
];

async function main() {
  await connectDB();
  const existing = await Product.countDocuments({ category: 'shoes' });
  if (existing > 0) {
    console.log(`Shoes already exist (${existing}). Nothing added.`);
  } else {
    const inserted = await Product.insertMany(SHOES);
    console.log(`Added ${inserted.length} shoes`);
  }
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Add shoes failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});