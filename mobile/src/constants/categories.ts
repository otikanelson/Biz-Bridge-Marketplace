// Must match the enum in backend/src/models/service.js
export const CATEGORIES = [
  'Woodworking', 'Pottery & Ceramics', 'Leathercraft', 'Textile Art', 'Jewelry Making', 'Metalwork',
  'Glass Art', 'Traditional Clothing', 'Painting & Drawing', 'Sculpture', 'Basket Weaving', 'Beadwork',
  'Paper Crafts', 'Soap & Candle Making', 'Calabash Carving', 'Musical Instruments', 'Hair Braiding & Styling',
  'Furniture Restoration', 'Shoemaking', 'Sign Writing', 'Tie & Dye', 'Adire Textile', 'Food Preservation',
  'Batik', 'Embroidery', 'Photography', 'Other',
];

export const QUICK_CATEGORIES = [
  'Woodworking', 'Pottery & Ceramics', 'Jewelry Making', 'Textile Art', 'Metalwork', 'Hair Braiding & Styling',
  'Basket Weaving', 'Embroidery',
];

/** Tiered pricing is only accepted for these (backend serviceController). */
export const TIERED_CATEGORIES = ['Woodworking', 'Metalwork', 'Textile Art'];

export const options = (values: string[]) => values.map((v) => ({ value: v, label: v }));
