// Sample marketplace content for `npm run db:seed`.
// These are invented sample artisans, clearly flagged with `isSample: true` in the database and
// labelled "Sample" in the UI. No ratings or counts are invented here: every rating on the site
// comes from a seeded review on a seeded completed booking.

const svc = (lga, extra = []) => [lga, ...extra].map((name) => ({ name, lga: name, type: 'lga' }));

export const SAMPLE_ARTISANS = [
  {
    key: 'oko',
    username: 'oko_woodworks',
    contactName: 'Tunde Bakare',
    businessName: 'Oko Woodworks',
    lga: 'Ikorodu',
    address: 'Sabo, Ikorodu',
    businessDescription:
      'Small joinery workshop making furniture to order from iroko, mahogany and teak. We measure on site, share drawings before cutting, and finish everything by hand.',
    specialties: ['Woodworking', 'Furniture Restoration'],
    yearEstablished: 2014,
    services: [
      {
        title: 'Made-to-measure furniture',
        category: 'Woodworking',
        description:
          'Tables, wardrobes, shelving and bed frames built to your room and budget. Pick a piece type below; we confirm measurements and wood choice on the first visit.',
        pricing: {
          type: 'categorized',
          categories: [
            { name: 'Furniture Making', price: 120000, duration: '2–3 weeks', description: 'Tables, chairs, bed frames' },
            { name: 'Custom Shelving', price: 55000, duration: '1 week', description: 'Wall or alcove shelving' },
            { name: 'Cabinet Making', price: 210000, duration: '3–4 weeks', description: 'Wardrobes and kitchen units' },
          ],
        },
        tags: ['furniture', 'carpentry', 'wardrobe', 'table'],
        areas: ['Kosofe', 'Ikeja'],
        advert: {
          headline: 'Furniture that fits the room you actually have',
          story:
            'Most rooms in Lagos are not standard sizes, so we start with a tape measure, not a catalogue. You get a simple drawing and a wood sample before any cutting starts.',
        },
      },
      {
        title: 'Furniture repair & refinishing',
        category: 'Furniture Restoration',
        description:
          'Wobbly chairs, water-stained tables and peeling veneer repaired and refinished. We collect within Ikorodu and Kosofe.',
        pricing: { type: 'fixed', basePrice: 35000, baseDuration: '5–7 days' },
        tags: ['repair', 'restoration', 'refinishing'],
        areas: ['Kosofe'],
      },
      {
        title: 'Solid wood dining table (6 seater)',
        category: 'Woodworking',
        description:
          'A six-seater iroko dining table with a hand-rubbed oil finish. Chairs can be added; ask in your request.',
        pricing: { type: 'fixed', basePrice: 185000, baseDuration: '3 weeks' },
        tags: ['dining table', 'iroko', 'furniture'],
        areas: ['Ikeja', 'Lagos Mainland'],
      },
    ],
  },
  {
    key: 'adaeze',
    username: 'adaeze_clay',
    contactName: 'Adaeze Nwankwo',
    businessName: 'Adaeze Clay Studio',
    lga: 'Lagos Mainland',
    address: 'Sabo-Yaba',
    businessDescription:
      'Wheel-thrown tableware and planters in small batches. Food-safe glazes, fired in our own kiln. Commissions for cafés and gifts welcome.',
    specialties: ['Pottery & Ceramics'],
    yearEstablished: 2018,
    services: [
      {
        title: 'Handmade ceramic dinner set',
        category: 'Pottery & Ceramics',
        description:
          'Plates, bowls and mugs thrown to order in your choice of glaze. Price depends on the number of pieces and glaze, so tell us what you need.',
        pricing: { type: 'negotiate', description: 'Quoted per set after we agree sizes and glaze.' },
        tags: ['ceramics', 'tableware', 'mugs', 'plates'],
        areas: ['Surulere', 'Eti-Osa'],
        advert: {
          headline: 'Tableware made for your table',
          story:
            'Every set starts with a short call about how you eat and serve. We throw a test piece in your glaze before making the full set.',
        },
      },
      {
        title: 'Terracotta planters (set of 3)',
        category: 'Pottery & Ceramics',
        description: 'Three unglazed terracotta planters in small, medium and large, with drainage holes and saucers.',
        pricing: { type: 'fixed', basePrice: 18000, baseDuration: '1 week' },
        tags: ['planters', 'terracotta', 'garden'],
        areas: ['Surulere'],
      },
      {
        title: 'Beginner pottery session (2 hours)',
        category: 'Pottery & Ceramics',
        description: 'A hands-on wheel session at the studio. You keep two pieces, glazed and fired a week later.',
        pricing: { type: 'fixed', basePrice: 15000, baseDuration: '2 hours' },
        tags: ['class', 'workshop', 'pottery wheel'],
        areas: [],
      },
    ],
  },
  {
    key: 'kemi',
    username: 'kemi_adire',
    contactName: 'Kemi Olaniyan',
    businessName: 'Kemi Adire House',
    lga: 'Surulere',
    address: 'Aguda, Surulere',
    businessDescription:
      'Hand-dyed adire using indigo, cassava-paste resist and tie-dye methods. Fabric by the yard or sewn into outfits for events.',
    specialties: ['Adire Textile', 'Tie & Dye', 'Textile Art'],
    yearEstablished: 2016,
    services: [
      {
        title: 'Custom adire fabric (per 5 yards)',
        category: 'Adire Textile',
        description: 'Indigo adire dyed to a pattern you choose from our pattern book, or a family design you bring.',
        pricing: { type: 'fixed', basePrice: 25000, baseDuration: '10 days' },
        tags: ['adire', 'indigo', 'fabric'],
        areas: ['Lagos Mainland', 'Lagos Island'],
        advert: {
          headline: 'Indigo, by hand, in Surulere',
          story:
            'Adire takes days: paste, dry, dye, rinse, repeat. We send a photo of your fabric at each stage so you can see it come together.',
        },
      },
      {
        title: 'Aso-ebi tie & dye for events',
        category: 'Textile Art',
        description: 'Matching tie-dye fabric for weddings and parties. Choose a package by group size.',
        pricing: {
          type: 'categorized',
          categories: [
            { name: 'Fabric Dyeing', price: 60000, duration: '2 weeks', description: 'Up to 10 people' },
            { name: 'Custom Clothing', price: 150000, duration: '3 weeks', description: 'Up to 10 sewn outfits' },
          ],
        },
        tags: ['aso-ebi', 'tie and dye', 'wedding'],
        areas: ['Lagos Mainland'],
      },
      {
        title: 'Tie & dye refresh for old clothes',
        category: 'Tie & Dye',
        description: 'Bring faded cotton shirts and dresses; we over-dye them in indigo or a colour of your choice.',
        pricing: { type: 'fixed', basePrice: 6000, baseDuration: '4 days' },
        tags: ['tie and dye', 'upcycle'],
        areas: [],
      },
    ],
  },
  {
    key: 'musa',
    username: 'ironside_metal',
    contactName: 'Musa Ibrahim',
    businessName: 'Ironside Metal Works',
    lga: 'Oshodi-Isolo',
    address: 'Isolo Industrial Estate',
    businessDescription: 'Welding and fabrication for homes and small businesses: gates, burglary-proof frames, railings and repairs.',
    specialties: ['Metalwork'],
    yearEstablished: 2011,
    services: [
      {
        title: 'Gates, railings & burglary-proof frames',
        category: 'Metalwork',
        description: 'Fabricated, primed and painted on site. Choose the type of job; we measure and confirm before cutting steel.',
        pricing: {
          type: 'categorized',
          categories: [
            { name: 'Metal Fabrication', price: 180000, duration: '2 weeks', description: 'Sliding or swing gates' },
            { name: 'Decorative Metalwork', price: 95000, duration: '1–2 weeks', description: 'Stair and balcony railings' },
            { name: 'Repair Services', price: 20000, duration: '1–2 days', description: 'Welding repairs on site' },
          ],
        },
        tags: ['gate', 'welding', 'railings', 'security'],
        areas: ['Mushin', 'Ikeja', 'Surulere'],
        advert: {
          headline: 'Steelwork measured and fitted on site',
          story: 'We bring the welder to you for repairs, and build larger pieces in the workshop before fitting them in one visit.',
        },
      },
      {
        title: 'Welding repair visit',
        category: 'Metalwork',
        description: 'A same-week visit to fix broken hinges, cracked frames and loose railings.',
        pricing: { type: 'fixed', basePrice: 15000, baseDuration: 'Same week' },
        tags: ['welding', 'repair'],
        areas: ['Mushin'],
      },
    ],
  },
  {
    key: 'funmi',
    username: 'ona_beads',
    contactName: 'Funmi Adeyemi',
    businessName: 'Ọ̀nà Beads & Jewelry',
    lga: 'Lagos Island',
    address: 'Idumota, Lagos Island',
    businessDescription: 'Coral, glass and brass bead jewellery for weddings and everyday wear, strung and finished by hand.',
    specialties: ['Beadwork', 'Jewelry Making'],
    yearEstablished: 2019,
    services: [
      {
        title: 'Bridal coral bead set',
        category: 'Beadwork',
        description: 'Necklace, bracelet and earrings in coral-style beads for traditional weddings. We agree colours and length with you.',
        pricing: { type: 'negotiate', description: 'Depends on bead type and number of layers.' },
        tags: ['bridal', 'coral beads', 'wedding', 'traditional'],
        areas: ['Eti-Osa', 'Lagos Mainland'],
        advert: {
          headline: 'Wedding beads, strung for you',
          story: 'We lay the design out on a board and send you a photo before stringing, so the colours and lengths are right on the day.',
        },
      },
      {
        title: 'Brass & glass bead bracelets (set of 3)',
        category: 'Jewelry Making',
        description: 'Three stackable bracelets with brass spacers and recycled glass beads.',
        pricing: { type: 'fixed', basePrice: 12000, baseDuration: '3 days' },
        tags: ['bracelet', 'gift', 'glass beads'],
        areas: [],
      },
      {
        title: 'Jewellery repair & restringing',
        category: 'Jewelry Making',
        description: 'Broken necklaces and bead sets restrung on stronger wire with new clasps.',
        pricing: { type: 'fixed', basePrice: 5000, baseDuration: '2 days' },
        tags: ['repair', 'restringing'],
        areas: ['Lagos Mainland'],
      },
    ],
  },
  {
    key: 'chinedu',
    username: 'lekki_leather',
    contactName: 'Chinedu Eze',
    businessName: 'Lekki Leather Co.',
    lga: 'Eti-Osa',
    address: 'Lekki Phase 1',
    businessDescription: 'Hand-stitched leather goods and made-to-measure footwear using locally tanned leather.',
    specialties: ['Leathercraft', 'Shoemaking'],
    yearEstablished: 2017,
    services: [
      {
        title: 'Made-to-measure leather sandals',
        category: 'Shoemaking',
        description: 'We trace your feet, you pick the leather and strap style, and we hand-stitch the pair.',
        pricing: { type: 'fixed', basePrice: 28000, baseDuration: '1 week' },
        tags: ['sandals', 'footwear', 'leather'],
        areas: ['Ibeju-Lekki', 'Lagos Island'],
        advert: {
          headline: 'Sandals cut to your feet',
          story: 'A short fitting, a tracing on paper, and a week later your pair is ready. Resoling is free in the first year.',
        },
      },
      {
        title: 'Leather laptop bag',
        category: 'Leathercraft',
        description: 'A structured laptop bag with padded sleeve, brass hardware and your initials embossed.',
        pricing: { type: 'fixed', basePrice: 65000, baseDuration: '2 weeks' },
        tags: ['bag', 'laptop bag', 'leather'],
        areas: ['Ibeju-Lekki'],
      },
      {
        title: 'Custom leather goods',
        category: 'Leathercraft',
        description: 'Wallets, belts, notebook covers or something else you have in mind. Tell us the item and quantity.',
        pricing: { type: 'negotiate' },
        tags: ['wallet', 'belt', 'corporate gifts'],
        areas: [],
      },
    ],
  },
  {
    key: 'bisi',
    username: 'braids_by_bisi',
    contactName: 'Bisi Ogunleye',
    businessName: 'Braids by Bisi',
    lga: 'Alimosho',
    address: 'Egbeda',
    businessDescription: 'Home-service braiding and natural hair styling. Knotless, cornrows, Fulani braids and kids’ styles.',
    specialties: ['Hair Braiding & Styling'],
    yearEstablished: 2020,
    services: [
      {
        title: 'Knotless braids (home service)',
        category: 'Hair Braiding & Styling',
        description: 'Medium knotless braids, mid-back length. Extensions not included; we can buy them for you at cost.',
        pricing: { type: 'fixed', basePrice: 22000, baseDuration: '5–6 hours' },
        tags: ['knotless', 'braids', 'home service'],
        areas: ['Ikeja', 'Agege', 'Ifako-Ijaiye'],
        advert: {
          headline: 'Braids at home, on your schedule',
          story: 'We come to you with everything needed. Book a morning slot for longer styles so you are done by evening.',
        },
      },
      {
        title: 'Cornrows & kids’ styles',
        category: 'Hair Braiding & Styling',
        description: 'Neat cornrows and simple braided styles for children, with gentle handling and short sessions.',
        pricing: { type: 'fixed', basePrice: 8000, baseDuration: '2 hours' },
        tags: ['cornrows', 'kids', 'braids'],
        areas: ['Agege'],
      },
    ],
  },
  {
    key: 'yusuf',
    username: 'badagry_carving',
    contactName: 'Yusuf Danjuma',
    businessName: 'Badagry Carving Collective',
    lga: 'Badagry',
    address: 'Badagry Marina',
    businessDescription: 'Carved calabashes, wood sculpture and decorative pieces for homes, hotels and gifts.',
    specialties: ['Calabash Carving', 'Sculpture'],
    yearEstablished: 2009,
    services: [
      {
        title: 'Carved decorative calabash',
        category: 'Calabash Carving',
        description: 'A hand-carved calabash bowl with traditional patterns, sealed for display.',
        pricing: { type: 'fixed', basePrice: 9500, baseDuration: '1 week' },
        tags: ['calabash', 'decor', 'gift'],
        areas: ['Ojo', 'Amuwo-Odofin'],
        advert: {
          headline: 'Calabash carving from the coast',
          story: 'Each pattern is drawn freehand before carving, so no two bowls are the same. We can add a name or date for gifts.',
        },
      },
      {
        title: 'Commissioned wood sculpture',
        category: 'Sculpture',
        description: 'Busts, figures and wall pieces carved from a photo or sketch. We agree size and wood before starting.',
        pricing: { type: 'negotiate' },
        tags: ['sculpture', 'carving', 'commission'],
        areas: ['Ojo'],
      },
    ],
  },
];

export const SAMPLE_CUSTOMERS = [
  { username: 'sample_amara', fullName: 'Amara Okoye', lga: 'Eti-Osa' },
  { username: 'sample_dayo', fullName: 'Dayo Adebayo', lga: 'Ikeja' },
  { username: 'sample_halima', fullName: 'Halima Bello', lga: 'Surulere' },
  { username: 'sample_tobi', fullName: 'Tobi Martins', lga: 'Lagos Mainland' },
];

// Short review texts used for seeded completed bookings (ratings are spread 3–5).
export const SAMPLE_REVIEWS = [
  { rating: 5, comment: 'Measured carefully and finished a day early. Would book again.' },
  { rating: 4, comment: 'Good work and clear communication. Delivery took a little longer than planned.' },
  { rating: 5, comment: 'Exactly what we agreed, and tidy work.' },
  { rating: 4, comment: 'Happy with the result. Sent progress photos, which helped.' },
  { rating: 3, comment: 'Decent result but we had to reschedule twice.' },
  { rating: 5, comment: 'Lovely finish, and the price matched the listing.' },
];
