import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Category from '../models/categoryModel.js';
import Product from '../models/productModel.js';

dotenv.config();

const PREFIXES = [
  'Obsidian', 'Eclipse', 'Nocturnal', 'Phantom', 'Cyber',
  'Brutalist', 'Concrete', 'Acid', 'Monolith', 'Tokyo',
  'Vanguard', 'Drift', 'Kinetic', 'Raw', 'Subculture',
  'Archive', 'Void', 'Mirage', 'Zenith', 'Static',
];

const SUFFIXES = [
  'Heavy Tee', 'Boxy Tee', 'Drop Shoulder Tee', 'Oversized Tee', 'Loopknit Tee',
];

const FITS = ['Oversized Fit', 'Boxy Cut', 'Drop Shoulder', 'Relaxed Fit'];
const THEMES = ['Street', 'Vintage', 'Cyberpunk', 'Anime', 'Minimal', 'Typography'];
const SUBCATEGORIES = [
  'Back Print', 'Front Graphic', 'Solid Essentials',
  'Vintage Art', 'Typography', 'Minimalist',
];
const MATERIALS = [
  '100% French Terry Cotton (240 GSM)',
  'Heavyweight Combed Cotton (260 GSM)',
  'Silicon Washed Loopknit (280 GSM)',
  'Pre-Shrunk Bio-Washed Cotton (250 GSM)',
];
const BADGES = ['NEW DROP', 'BESTSELLER', 'LIMITED', 'ESSENTIAL', 'ARCHIVE', 'POPULAR'];

const COLOR_PALETTE = [
  { name: 'Pitch Black', hex: '#0a0a0c' },
  { name: 'Vintage Charcoal', hex: '#27272a' },
  { name: 'Vintage Bone', hex: '#e5dfd3' },
  { name: 'Acid Crimson', hex: '#991b1b' },
  { name: 'Slate Blue', hex: '#334155' },
  { name: 'Sand Dune', hex: '#d6c7a1' },
  { name: 'Forest Green', hex: '#166534' },
  { name: 'Pure White', hex: '#f5f5f7' },
];

const FALLBACK_CATEGORIES = [
  { slug: 'oversized', name: 'Oversized Tees' },
  { slug: 'graphic', name: 'Graphic Tees' },
  { slug: 'essentials', name: 'Essentials' },
  { slug: 'new-arrivals', name: 'New Arrivals' },
];

const SIZE_LIST = ['S', 'M', 'L', 'XL', 'XXL'];

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function seed100Tshirts() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/iconic_db';
  await mongoose.connect(mongoUri);
  console.log('[MongoDB Connected]');

  // Read live active categories from DB if available
  const dbCategories = await Category.find({ isActive: true }).lean();
  const categories = dbCategories.length > 0
    ? dbCategories.map((c) => ({
        slug: c.slug || slugify(c.name),
        name: c.name,
      }))
    : FALLBACK_CATEGORIES;

  const batchTag = Date.now().toString(36).slice(-4);
  const productsToInsert = [];

  for (let i = 0; i < 100; i++) {
    const prefix = PREFIXES[i % PREFIXES.length];
    const suffix = SUFFIXES[Math.floor(i / PREFIXES.length) % SUFFIXES.length];
    const editionNum = String(i + 1).padStart(3, '0');
    const name = `${prefix} ${suffix} #${editionNum}`;
    const slug = `${slugify(`${prefix}-${suffix}`)}-${editionNum}-${batchTag}`;

    const cat = categories[i % categories.length];
    const fit = FITS[i % FITS.length];
    const theme = THEMES[i % THEMES.length];
    const subcategory = SUBCATEGORIES[i % SUBCATEGORIES.length];
    const material = MATERIALS[i % MATERIALS.length];
    const badge = BADGES[i % BADGES.length];

    const price = 799 + (i % 8) * 100; // ₹799 to ₹1,499
    const originalPrice = price + 400 + (i % 3) * 100;
    const discount = Math.round(((originalPrice - price) / originalPrice) * 100);

    // Pick 2 colorways per t-shirt, with NO image
    const c1 = COLOR_PALETTE[i % COLOR_PALETTE.length];
    const c2 = COLOR_PALETTE[(i + 3) % COLOR_PALETTE.length];
    const colors = [
      { name: c1.name, hex: c1.hex, image: '' },
      { name: c2.name, hex: c2.hex, image: '' },
    ];

    const sizes = i % 3 === 0 ? ['S', 'M', 'L', 'XL', 'XXL'] : ['S', 'M', 'L', 'XL'];
    const variants = [];
    let totalStock = 0;

    for (const sz of sizes) {
      for (const col of colors) {
        const stock = 8 + ((i + sz.length) % 15);
        totalStock += stock;
        variants.push({
          sku: `ICN-${editionNum}-${sz}-${col.name.slice(0, 3).toUpperCase()}-${batchTag}`,
          size: sz,
          color: col.name,
          price,
          originalPrice,
          discount,
          stock,
          image: '',
          isActive: true,
        });
      }
    }

    productsToInsert.push({
      name,
      slug,
      description: `${name} crafted in ${material} with a ${fit.toLowerCase()} silhouette and ${theme.toLowerCase()} aesthetic.`,
      price,
      originalPrice,
      formattedPrice: `₹${price.toLocaleString('en-IN')}`,
      discount,
      category: cat.slug,
      categoryLabel: cat.name,
      categoryName: cat.name,
      subcategory,
      fit,
      theme,
      material,
      badge,
      image: '',
      images: [],
      sizes,
      colors,
      stock: totalStock,
      variants,
      isActive: true,
      isFeatured: i % 5 === 0,
      isBestseller: i % 4 === 0,
      isNewArrival: i % 2 === 0,
      rating: Number((4.2 + (i % 8) * 0.1).toFixed(1)),
      numReviews: 4 + (i % 25),
    });
  }

  // insertMany preserves image: '' and images: [] without triggering pre('save') fallback image
  const inserted = await Product.insertMany(productsToInsert, { ordered: false });
  const totalCount = await Product.countDocuments();

  console.log(`Inserted ${inserted.length} t-shirts without images.`);
  console.log(`Total products in DB: ${totalCount}`);
  await mongoose.disconnect();
}

seed100Tshirts().catch(async (err) => {
  console.error('Seed 100 error:', err.message);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
