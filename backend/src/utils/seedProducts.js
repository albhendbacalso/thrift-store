require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Product = require('../models/Product');

// Prices are in centavos: 85000 = ₱850.00
const SAMPLE_ITEMS = [
  { name: 'Vintage Denim Jacket', category: 'outerwear', size: 'M', condition: 'good', priceCentavos: 85000, description: 'Medium wash, slight fading on cuffs.', measurements: { chestCm: 52, lengthCm: 66 }, imageUrls: ['https://placehold.co/600x800?text=Denim+Jacket'] },
  { name: 'Floral Blouse', category: 'tops', size: 'S', condition: 'excellent', priceCentavos: 35000, description: 'Lightweight, button front.', measurements: { chestCm: 46, lengthCm: 60 }, imageUrls: ['https://placehold.co/600x800?text=Floral+Blouse'] },
  { name: 'Striped Knit Sweater', category: 'tops', size: 'L', condition: 'good', priceCentavos: 42000, description: 'Cozy knit, small pill near hem.', measurements: { chestCm: 56, lengthCm: 64 }, imageUrls: ['https://placehold.co/600x800?text=Knit+Sweater'] },
  { name: 'High-Waist Mom Jeans', category: 'bottoms', size: '28', condition: 'good', priceCentavos: 48000, description: 'Classic straight leg.', measurements: { waistCm: 71, lengthCm: 98 }, imageUrls: ['https://placehold.co/600x800?text=Mom+Jeans'] },
  { name: 'Pleated Midi Skirt', category: 'bottoms', size: 'S', condition: 'excellent', priceCentavos: 39900, description: 'Elastic waistband.', measurements: { waistCm: 64, lengthCm: 70 }, imageUrls: ['https://placehold.co/600x800?text=Midi+Skirt'] },
  { name: 'Linen Summer Dress', category: 'dresses', size: 'M', condition: 'excellent', priceCentavos: 65000, description: 'Breathable linen, side pockets.', measurements: { chestCm: 90, lengthCm: 110 }, imageUrls: ['https://placehold.co/600x800?text=Linen+Dress'] },
  { name: 'Wool Trench Coat', category: 'outerwear', size: 'L', condition: 'fair', priceCentavos: 120000, description: 'Warm, one button missing (spare included).', measurements: { chestCm: 58, lengthCm: 102 }, imageUrls: ['https://placehold.co/600x800?text=Trench+Coat'] },
  { name: 'Black Leather Belt', category: 'accessories', size: 'M', condition: 'good', priceCentavos: 15000, description: 'Brass buckle.', measurements: { lengthCm: 105 }, imageUrls: ['https://placehold.co/600x800?text=Leather+Belt'] },
  { name: 'Graphic Band Tee', category: 'tops', size: 'XL', condition: 'fair', priceCentavos: 19900, description: 'Soft cotton, faded print.', measurements: { chestCm: 60, lengthCm: 72 }, imageUrls: ['https://placehold.co/600x800?text=Band+Tee'] },
  { name: 'Corduroy Pants', category: 'bottoms', size: 'M', condition: 'good', priceCentavos: 52000, description: 'Wide wale, relaxed fit.', measurements: { waistCm: 78, lengthCm: 100 }, imageUrls: ['https://placehold.co/600x800?text=Corduroy+Pants'] },
];

async function main() {
  const reset = process.argv.includes('--reset');
  await connectDB();

  const existing = await Product.countDocuments();
  if (existing > 0 && !reset) {
    console.log(`Products already exist (${existing}). Run with --reset to replace them.`);
  } else {
    if (reset) await Product.deleteMany({}); // removes held and sold items too
    const inserted = await Product.insertMany(SAMPLE_ITEMS);
    console.log(`Seeded ${inserted.length} products`);
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});