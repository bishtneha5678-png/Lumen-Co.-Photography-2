/* ============================================================
   LUMEN & CO. — Studio, Equipment & Content Data
   Zero-backend local data store with INR pricing
   ============================================================ */

window.SOLIS_DATA = {
  studios: [
    {
      id: 'solis-loft',
      name: 'The Daylight Loft',
      category: 'daylight',
      categoryLabel: 'Daylight',
      tagline: 'South & west floor-to-ceiling steel windows bathed in golden hour light.',
      description: 'Our flagship 2,400 sq ft corner loft features 16-foot ceilings, industrial steel windows on two exposures, polished radiant concrete floors, and curated architectural furniture ready to shoot.',
      rate: 12000,
      halfDay: 43500,
      fullDay: 80500,
      size: '2,400 sq ft',
      capacity: 18,
      ceiling: '16 ft',
      light: 'South / West Natural',
      floor: 'Polished Concrete',
      rating: 4.9,
      reviews: 128,
      image: 'images/studio-hero.jpg',
      availableToday: true,
      nextSlot: 'Today, 2:00 PM',
      amenities: [
        '2× Profoto D2 1000W Strobes',
        'Full blackout curtain system',
        'Private HMU & styling suite',
        'Freight elevator access',
        'Sonos sound system',
        'Espresso & sparkling water bar',
        'High-speed fiber Wi-Fi (1 Gbps)',
        'Steamer & rolling wardrobe rack'
      ],
      bookedSlots: {
        baseBusy: ['09:00', '10:00']
      }
    },
    {
      id: 'solis-cyc',
      name: 'Atelier Cyclorama',
      category: 'cyclorama',
      categoryLabel: 'Cyclorama',
      tagline: 'Seamless two-wall infinity cove built for fashion, beauty, and e-commerce.',
      description: 'A pristine 3,100 sq ft commercial soundstage with a 28×24 ft matte white cyclorama wall, overhead truss lighting grid, diffused north skylights, and drive-in loading access.',
      rate: 15500,
      halfDay: 55500,
      fullDay: 102500,
      size: '3,100 sq ft',
      capacity: 28,
      ceiling: '20 ft',
      light: 'Overhead Skylight + Grid',
      floor: 'White Infinity Cove',
      rating: 5.0,
      reviews: 94,
      image: 'images/studio-cyc.jpg',
      availableToday: true,
      nextSlot: 'Today, 4:00 PM',
      amenities: [
        '28×24 ft curved infinity cove',
        'Motorized overhead lighting truss',
        '3-phase 200A Camlock power',
        'Drive-in roll-up cargo door',
        'Dual vanity hair & makeup room',
        'Client lounge with 4K monitor',
        'V-flats, apple boxes & sandbags',
        'Fresh white cove paint on request'
      ],
      bookedSlots: {
        baseBusy: ['11:00', '12:00', '13:00']
      }
    },
    {
      id: 'solis-salon',
      name: 'Maison Salon',
      category: 'editorial',
      categoryLabel: 'Editorial',
      tagline: 'Warm Parisian apartment set with herringbone oak and arched French doors.',
      description: 'Designed for intimate portraits, bridal editorials, and luxury lifestyle campaigns. Sheer linen drapery softens north-facing daylight across sculptural seating and travertine plinths.',
      rate: 10500,
      halfDay: 37500,
      fullDay: 70500,
      size: '1,350 sq ft',
      capacity: 10,
      ceiling: '13 ft',
      light: 'Soft Diffused North',
      floor: 'Herringbone Oak',
      rating: 4.9,
      reviews: 76,
      image: 'images/studio-editorial.jpg',
      availableToday: true,
      nextSlot: 'Tomorrow, 9:00 AM',
      amenities: [
        'Arched French windows & sheer linen',
        'Curated sculptural furniture set',
        'Travertine & plaster plinth collection',
        'Continuous LED bi-color key light',
        'Private changing room & mirror',
        'Wardrobe rack & handheld steamer',
        'Kitchenette & coffee service',
        'Direct passenger elevator'
      ],
      bookedSlots: {
        baseBusy: ['14:00', '15:00']
      }
    },
    {
      id: 'solis-noir',
      name: 'Stage Noir',
      category: 'video',
      categoryLabel: 'Film & Dark',
      tagline: 'Acoustically treated dark stage tailored for cinema, portraits, and product.',
      description: 'A moody 1,900 sq ft controlled-light studio wrapped in matte charcoal walls and acoustic slats. Ideal for dramatic editorial lighting, music visuals, and luxury product commercials.',
      rate: 14000,
      halfDay: 49500,
      fullDay: 92500,
      size: '1,900 sq ft',
      capacity: 16,
      ceiling: '18 ft',
      light: 'Total Blackout / Controlled',
      floor: 'Matte Slate Concrete',
      rating: 4.8,
      reviews: 62,
      image: 'images/studio-noir.jpg',
      availableToday: false,
      nextSlot: 'Tomorrow, 10:00 AM',
      amenities: [
        'Sound-treated matte charcoal walls',
        'Overhead cinema rigging rails',
        'Director monitor cart included',
        '2× Aputure 600d Pro LED fixtures',
        'Hazer machine (on request)',
        'Green room & private shower',
        'Heavy-duty dolly track space',
        'Dedicated client check-in desk'
      ],
      bookedSlots: {
        baseBusy: ['09:00', '10:00', '11:00', '15:00', '16:00']
      }
    },
    {
      id: 'solis-sound',
      name: 'The Podcast Room',
      category: 'video',
      categoryLabel: 'Podcast & Video',
      tagline: 'Turnkey walnut-slat acoustic suite for podcasts, interviews, and reels.',
      description: 'Step in, sit down, and hit record. Built for creators, founders, and agencies needing broadcast-grade audio and cinema-lit multi-camera setups with zero friction.',
      rate: 8000,
      halfDay: 28500,
      fullDay: 53500,
      size: '680 sq ft',
      capacity: 6,
      ceiling: '11 ft',
      light: 'Warm Architectural Key',
      floor: 'Engineered Walnut',
      rating: 4.9,
      reviews: 84,
      image: 'images/studio-podcast.jpg',
      availableToday: true,
      nextSlot: 'Today, 1:00 PM',
      amenities: [
        '4× Shure SM7B broadcast microphones',
        'Rodecaster Pro II audio console',
        'Acoustic walnut slat treatment',
        'Interchangeable lounge & desk sets',
        'Key, fill & hair LED lighting',
        'Live teleprompter monitor',
        'Soundproof glass entry door',
        'Complimentary coffee & snacks'
      ],
      bookedSlots: {
        baseBusy: ['10:00', '11:00']
      }
    }
  ],

  equipment: [
    {
      id: 'eq-profoto-kit',
      name: 'Profoto Pro-11 Strobe Pack',
      category: 'Lighting',
      description: 'Dual 2400Ws generator with two ProHead Plus lamps, air remote, and rolling case.',
      price: 9200,
      unit: 'per session',
      maxQty: 2
    },
    {
      id: 'eq-aputure-600',
      name: 'Aputure 600d Pro LED + Dome',
      category: 'Lighting',
      description: 'Daylight-balanced 600W continuous fixture with Light Dome III softbox modifier.',
      price: 6300,
      unit: 'per session',
      maxQty: 4
    },
    {
      id: 'eq-hasselblad',
      name: 'Hasselblad X2D 100C Body + 55mm',
      category: 'Cameras',
      description: 'Medium-format 100MP mirrorless kit with 55mm f/2.5V lens and 3 extra batteries.',
      price: 13900,
      unit: 'per session',
      maxQty: 1
    },
    {
      id: 'eq-sony-fx6',
      name: 'Sony FX6 Cinema Camera Kit',
      category: 'Cameras',
      description: 'Full-frame 4K120 cinema package with 24-70mm GM II lens, matte box, and tripod.',
      price: 15500,
      unit: 'per session',
      maxQty: 2
    },
    {
      id: 'eq-backdrop-roll',
      name: 'Seamless Paper Backdrop (9 ft)',
      category: 'Backdrops',
      description: 'Fresh 9ft×36ft Savage seamless roll. Available in Bone, Warm Gray, Charcoal, Terracotta.',
      price: 2950,
      unit: 'per roll',
      maxQty: 5
    },
    {
      id: 'eq-scrim-kit',
      name: '8×8 Butterfly Scrim & Frame',
      category: 'Grip',
      description: 'Complete overhead diffusion frame with full silk, unbleached muslin, and ultra-bounce.',
      price: 4600,
      unit: 'per session',
      maxQty: 2
    },
    {
      id: 'eq-tether-station',
      name: 'Digital Tech Tether Cart',
      category: 'Production',
      description: '27" calibrated Apple Studio Display on rolling InnoVativ cart with TetherPro cables.',
      price: 8000,
      unit: 'per session',
      maxQty: 1
    },
    {
      id: 'eq-assistant',
      name: 'On-Set Lighting Assistant',
      category: 'Crew',
      description: 'Experienced studio assistant to help rig lighting, manage power, and swap modifiers.',
      price: 15000,
      unit: 'per 4h block',
      maxQty: 2
    },
    {
      id: 'eq-catering',
      name: 'Artisanal Craft & Lunch Service',
      category: 'Hospitality',
      description: 'Seasonal lunch platters, pastries, cold-pressed juices, and espresso bar for up to 10.',
      price: 11800,
      unit: 'per group',
      maxQty: 3
    }
  ],

  packages: [
    {
      id: 'pkg-creator',
      name: 'Half-Day Session',
      price: '₹37,500',
      period: '/ 4 hours',
      featured: false,
      studioId: 'solis-salon',
      hours: 4,
      description: 'Perfect for portraits, brand refreshes, and quick editorial lookbooks.',
      features: [
        '4 consecutive studio hours',
        'Included house strobes & stands',
        'Private HMU & steaming corner',
        'High-speed Wi-Fi & Sonos audio',
        '15-min early load-in grace window'
      ]
    },
    {
      id: 'pkg-production',
      name: 'Full-Day Production',
      price: '₹80,500',
      period: '/ 8 hours',
      featured: true,
      studioId: 'solis-loft',
      hours: 8,
      description: 'Our most-booked option for commercial campaigns, fashion, and e-commerce.',
      features: [
        '8 consecutive studio hours',
        '16% savings vs. hourly rate',
        'Fresh seamless backdrop included',
        'Rolling tether & client lounge',
        'Dedicated studio manager on call'
      ]
    },
    {
      id: 'pkg-cyclorama',
      name: 'Commercial Stage',
      price: '₹1,02,500',
      period: '/ 8 hours',
      featured: false,
      studioId: 'solis-cyc',
      hours: 8,
      description: 'Full infinity cove soundstage built for high-volume shoots and film crews.',
      features: [
        '28×24 ft seamless white cyclorama',
        'Motorized overhead truss grid',
        'Drive-in roll-up cargo access',
        '200A 3-phase production power',
        'Dual vanity hair & makeup suite'
      ]
    }
  ],

  testimonials: [
    {
      quote: 'The light in The Daylight Loft between 2 and 5 PM is unmatched. Booking took two minutes and the studio was spotless when our crew rolled in.',
      author: 'Ananya Deshmukh',
      role: 'Fashion Photographer, Editorial Contributor'
    },
    {
      quote: 'We shoot every seasonal campaign on the Atelier Cyclorama. Having Profoto packs, V-flats, and the tether cart ready on arrival saves us hours.',
      author: 'Rohan Malhotra',
      role: 'Creative Director, Kora Apparel'
    },
    {
      quote: 'Finally a studio website where you can just open it, see real availability, pick gear, and confirm your booking with zero back-and-forth emails.',
      author: 'Meera Nair',
      role: 'Executive Producer, Northlight Films'
    }
  ],

  faqs: [
    {
      q: 'Do I need to create an account to book a studio?',
      a: 'No! You can browse availability, configure your gear, and confirm a reservation right away. Every confirmed booking generates a unique reference code and is saved directly in your My Bookings tab.'
    },
    {
      q: 'What is included with every studio rental?',
      a: 'Every room includes Wi-Fi, Sonos audio, basic grip (C-stands, sandbags, apple boxes), a clothing rack, handheld steamer, private changing area, and complimentary espresso and sparkling water.'
    },
    {
      q: 'Can I reschedule or cancel my booking?',
      a: 'Yes. You can reschedule or cancel directly from the My Bookings page. Changes made at least 48 hours before your shoot time are completely free of charge.'
    },
    {
      q: 'Is overtime available if my shoot runs late?',
      a: 'If the studio is open immediately after your session, you may extend in 1-hour increments at your room’s standard hourly rate. Let our on-site manager know before your final hour begins.'
    },
    {
      q: 'Do you offer discounts for full-day bookings or promo codes?',
      a: 'Yes! Booking 4 hours applies a half-day rate (~10% off), and 8+ hours unlocks our full-day rate (~17% off). You can also try promo code LUMEN10 during checkout for an extra 10% off.'
    }
  ],

  timeSlots: [
    '08:00', '09:00', '10:00', '11:00', '12:00',
    '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'
  ]
};
