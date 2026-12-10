import bcrypt from 'bcryptjs';
import { getDb } from './schema.js';
import { ensureSampleAssets } from './sampleAssets.js';

export function seedDatabaseIfEmpty(): void {
  ensureSampleAssets();
  const db = getDb();

  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingUsers.count > 0) {
    return;
  }

  const passwordHash = bcrypt.hashSync('Detective@2026', 10);

  // 1. Seed Users & Profiles (Student, Coordinator, Admin)
  const users = [
    { id: 'usr-student-1', email: 'aarav.sharma@campus.edu', role: 'student', name: 'Aarav Sharma', sid: 'CS2024-042', dept: 'Computer Science', phone: '+91-98765-43210' },
    { id: 'usr-student-2', email: 'priya.nair@campus.edu', role: 'student', name: 'Priya Nair', sid: 'EC2024-118', dept: 'Electronics & Comm.', phone: '+91-98765-11223' },
    { id: 'usr-student-3', email: 'rohan.verma@campus.edu', role: 'student', name: 'Rohan Verma', sid: 'ME2023-089', dept: 'Mechanical Eng.', phone: '+91-98765-99887' },
    { id: 'usr-coord-1', email: 'coordinator@campus.edu', role: 'coordinator', name: 'Meera Iyer', sid: 'STAFF-LF-02', dept: 'Campus Security & L&F', phone: '+91-98765-00002' },
    { id: 'usr-admin-1', email: 'admin@campus.edu', role: 'admin', name: 'Dr. Vikram Rao', sid: 'ADMIN-01', dept: 'Student Affairs', phone: '+91-98765-00001' },
  ];

  const insertUser = db.prepare(`INSERT INTO users (id, email, password_hash, role, email_verified) VALUES (?, ?, ?, ?, 1)`);
  const insertProfile = db.prepare(`INSERT INTO profiles (id, full_name, student_id_code, department, phone, contact_preference) VALUES (?, ?, ?, ?, ?, 'both')`);

  for (const u of users) {
    insertUser.run(u.id, u.email, passwordHash, u.role);
    insertProfile.run(u.id, u.name, u.sid, u.dept, u.phone);
  }

  // 2. Seed Campus Locations (10 required configurable locations)
  const locations = [
    { id: 'loc-library', name: 'Library', code: 'LIB', zone: 'Academic Core', lat: 12.9716, lng: 77.5946, x: 48, y: 34, nearby: ['Main Entrance', 'Computer Laboratory', 'Classrooms'], desc: 'Central 4-floor campus library & reading hall' },
    { id: 'loc-canteen', name: 'Canteen', code: 'CNT', zone: 'Student Hub', lat: 12.9721, lng: 77.5952, x: 64, y: 52, nearby: ['Auditorium', 'Hostel', 'Classrooms'], desc: 'Main student food court and coffee kiosk' },
    { id: 'loc-lab', name: 'Computer Laboratory', code: 'CSL', zone: 'Academic Core', lat: 12.9718, lng: 77.5942, x: 34, y: 32, nearby: ['Library', 'Classrooms', 'Administrative Block'], desc: 'CS & AI Innovation Lab Block' },
    { id: 'loc-classrooms', name: 'Classrooms', code: 'LH', zone: 'Academic Core', lat: 12.9714, lng: 77.5948, x: 50, y: 48, nearby: ['Library', 'Computer Laboratory', 'Canteen'], desc: 'Lecture Hall Complex A & B' },
    { id: 'loc-auditorium', name: 'Auditorium', code: 'AUD', zone: 'Cultural Wing', lat: 12.9724, lng: 77.5955, x: 74, y: 38, nearby: ['Canteen', 'Administrative Block', 'Main Entrance'], desc: 'Main 1200-seat Convocation Auditorium' },
    { id: 'loc-parking', name: 'Parking Area', code: 'PRK', zone: 'Perimeter', lat: 12.9708, lng: 77.5938, x: 20, y: 74, nearby: ['Main Entrance', 'Sports Ground'], desc: 'Two-wheeler and cycle parking bay' },
    { id: 'loc-sports', name: 'Sports Ground', code: 'SPT', zone: 'Recreation', lat: 12.9705, lng: 77.5960, x: 78, y: 76, nearby: ['Hostel', 'Parking Area'], desc: 'Cricket/football turf & basketball court' },
    { id: 'loc-admin', name: 'Administrative Block', code: 'ADM', zone: 'Central Plaza', lat: 12.9712, lng: 77.5936, x: 26, y: 48, nearby: ['Main Entrance', 'Computer Laboratory', 'Auditorium'], desc: 'Dean office, accounts, and Lost & Found Desk' },
    { id: 'loc-hostel', name: 'Hostel', code: 'HST', zone: 'Residential', lat: 12.9726, lng: 77.5962, x: 82, y: 58, nearby: ['Canteen', 'Sports Ground'], desc: 'Student residential blocks A-D' },
    { id: 'loc-entrance', name: 'Main Entrance', code: 'GATE', zone: 'Perimeter', lat: 12.9710, lng: 77.5944, x: 38, y: 66, nearby: ['Library', 'Parking Area', 'Administrative Block'], desc: 'North Gate security & visitor reception' },
  ];

  const insertLoc = db.prepare(`INSERT INTO campus_locations (id, name, building_code, zone, latitude, longitude, map_x, map_y, nearby_locations, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const l of locations) {
    insertLoc.run(l.id, l.name, l.code, l.zone, l.lat, l.lng, l.x, l.y, JSON.stringify(l.nearby), l.desc);
  }

  // 3. Seed 10 Lost Items
  const lostItems = [
    {
      id: 'lost-1', user_id: 'usr-student-1', name: 'Black boAt Wireless Headphones', cat: 'Electronics',
      desc: 'Matte black over-ear wireless headphones (boAt Rockerz 450) with a small diagonal scratch on the left earcup.',
      brand: 'boAt', colour: 'Black', features: 'Small scratch on left earcup, red charging port rubber flap missing',
      date: '2026-12-08', time: '11:00', loc_id: 'loc-library', loc_name: 'Library',
      add: 'Left on 2nd floor silent study table near window', conf: 'Serial ends in 8842, red sticker inside headband cushion',
      sensitive: 0, status: 'MATCH IDENTIFIED', img: '/uploads/samples/lost-headphones.svg'
    },
    {
      id: 'lost-2', user_id: 'usr-student-2', name: 'Matte Black Hydro Flask 1L', cat: 'Other',
      desc: 'Large 1-litre matte black insulated stainless steel water bottle with wide-mouth loop cap and NASA sticker.',
      brand: 'Hydro Flask', colour: 'Black', features: 'Wide mouth black loop cap, white NASA sticker on base',
      date: '2026-12-07', time: '15:30', loc_id: 'loc-lab', loc_name: 'Computer Laboratory',
      add: 'Forgotten under workstation 14 after AI lab', conf: 'Small dent near bottom rim and NASA sticker',
      sensitive: 0, status: 'MATCH IDENTIFIED', img: '/uploads/samples/lost-bottle-hydro.svg'
    },
    {
      id: 'lost-3', user_id: 'usr-student-1', name: 'Navy Blue Wildcraft Backpack', cat: 'Bags',
      desc: '28L navy blue Wildcraft college backpack with a distinctive red zipper pull on the front pocket.',
      brand: 'Wildcraft', colour: 'Navy Blue', features: 'Red paracord zipper pull, padded laptop sleeve',
      date: '2026-12-05', time: '17:45', loc_id: 'loc-sports', loc_name: 'Sports Ground',
      add: 'Left near basketball bleachers after evening match', conf: 'Contains spiral physics notebook with name Aarav on page 1',
      sensitive: 0, status: 'MATCH IDENTIFIED', img: '/uploads/samples/lost-backpack.svg'
    },
    {
      id: 'lost-4', user_id: 'usr-student-2', name: 'Casio fx-991EX Scientific Calculator', cat: 'Electronics',
      desc: 'Black and white Casio ClassWiz fx-991EX scientific calculator with slide-on hard cover.',
      brand: 'Casio', colour: 'Black', features: 'Initials PN written on back of slide cover',
      date: '2026-12-06', time: '10:15', loc_id: 'loc-classrooms', loc_name: 'Classrooms',
      add: 'Left on desk in Lecture Hall B-204 after Maths quiz', conf: 'Initials P.N. in silver marker inside protective cover',
      sensitive: 0, status: 'CLAIM APPROVED', img: '/uploads/samples/calculator.svg'
    },
    {
      id: 'lost-5', user_id: 'usr-student-3', name: 'Brown Leather Bifold Wallet', cat: 'Wallets and Money',
      desc: 'Classic dark brown leather bifold wallet containing metro card and library pass.',
      brand: 'Woodland', colour: 'Brown', features: 'Embossed tree logo on corner, stitched edge',
      date: '2026-12-08', time: '13:20', loc_id: 'loc-canteen', loc_name: 'Canteen',
      add: 'May have slipped out near juice counter', conf: 'Contains green metro card and Rs 340 cash plus gym receipt',
      sensitive: 1, status: 'ADMIN REVIEW', img: '/uploads/samples/wallet.svg'
    },
    {
      id: 'lost-6', user_id: 'usr-student-1', name: 'Campus Student ID Card', cat: 'Identity Cards',
      desc: 'Official university smart ID card with blue lanyard.',
      brand: 'Campus ID', colour: 'Blue', features: 'Blue nylon lanyard with silver clip',
      date: '2026-12-09', time: '09:30', loc_id: 'loc-auditorium', loc_name: 'Auditorium',
      add: 'Dropped near auditorium main foyer', conf: 'ID Code CS2024-042, blood group O+',
      sensitive: 1, status: 'CLAIM PENDING', img: '/uploads/samples/student-id.svg'
    },
    {
      id: 'lost-7', user_id: 'usr-student-2', name: 'Samsung Galaxy S23 Smartphone', cat: 'Electronics',
      desc: 'Phantom Black Samsung Galaxy S23 in a transparent TPU case with a tiny crack on top-right corner.',
      brand: 'Samsung', colour: 'Black', features: 'Clear case, small crack near top-right bezel',
      date: '2026-12-09', time: '14:00', loc_id: 'loc-parking', loc_name: 'Parking Area',
      add: 'Dropped near bicycle stand B', conf: 'Lockscreen wallpaper is a mountain sunset photo',
      sensitive: 1, status: 'LOST', img: '/uploads/samples/phone.svg'
    },
    {
      id: 'lost-8', user_id: 'usr-student-3', name: 'Apple AirPods Pro 2nd Gen', cat: 'Electronics',
      desc: 'White Apple AirPods Pro charging case with MagSafe.',
      brand: 'Apple', colour: 'White', features: 'Micro-scuff on hinge, green LED indicator',
      date: '2026-12-03', time: '16:00', loc_id: 'loc-library', loc_name: 'Library',
      add: 'Left in group discussion room 3', conf: 'Paired name in Bluetooth is Rohan AirPods',
      sensitive: 0, status: 'RECOVERED', img: '/uploads/samples/airpods.svg'
    },
    {
      id: 'lost-9', user_id: 'usr-student-1', name: 'Titan Silver Analog Wristwatch', cat: 'Watches and Accessories',
      desc: 'Stainless steel Titan analog watch with deep blue dial.',
      brand: 'Titan', colour: 'Silver', features: 'Blue dial, date window at 3 o clock',
      date: '2026-12-02', time: '18:00', loc_id: 'loc-hostel', loc_name: 'Hostel',
      add: 'Left in hostel common washroom sink counter', conf: 'Engraving 2024 on caseback',
      sensitive: 0, status: 'RECOVERED', img: '/uploads/samples/watch.svg'
    },
    {
      id: 'lost-10', user_id: 'usr-student-3', name: 'CLRS Introduction to Algorithms Book', cat: 'Books and Stationery',
      desc: 'Hardcover 4th Edition Algorithms textbook with yellow sticky tabs on chapter 15.',
      brand: 'MIT Press', colour: 'Purple', features: 'Yellow sticky notes, folded corner on page 360',
      date: '2026-12-09', time: '12:15', loc_id: 'loc-classrooms', loc_name: 'Classrooms',
      add: 'Left in Seminar Room 102', conf: 'Handwritten formula sheet tucked inside back cover',
      sensitive: 0, status: 'LOST', img: '/uploads/samples/textbook.svg'
    },
  ];

  const insertLost = db.prepare(`
    INSERT INTO lost_items (id, user_id, item_name, category, description, brand, colour, model_or_features, date_lost, time_lost, location_id, location_name, additional_details, confidential_details, is_sensitive, is_demo, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const insertImg = db.prepare(`
    INSERT INTO item_images (id, item_type, lost_item_id, found_item_id, image_url, mime_type, file_size, is_primary)
    VALUES (?, ?, ?, ?, ?, 'image/svg+xml', 2048, 1)
  `);
  const insertAnalysis = db.prepare(`
    INSERT INTO image_analysis (id, image_id, item_type, item_id, primary_object, predicted_category, detected_colours, detected_brand, visual_features, structured_description, analysis_mode, confidence)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'local-heuristic', 0.91)
  `);

  for (const item of lostItems) {
    insertLost.run(item.id, item.user_id, item.name, item.cat, item.desc, item.brand, item.colour, item.features, item.date, item.time, item.loc_id, item.loc_name, item.add, item.conf, item.sensitive, item.status);
    const imgId = `img-${item.id}`;
    insertImg.run(imgId, 'lost', item.id, null, item.img);
    insertAnalysis.run(`ana-${item.id}`, imgId, 'lost', item.id, item.name, item.cat, JSON.stringify([item.colour]), item.brand, JSON.stringify([item.features]), item.desc);
  }

  // 4. Seed 10 Found Items
  const foundItems = [
    {
      id: 'found-1', user_id: 'usr-student-2', name: 'Black Wireless Over-Ear Headphones', cat: 'Electronics',
      desc: 'Black wireless headphones found on bench near the library entrance. Has a visible scratch on left earcup.',
      brand: 'boAt', colour: 'Black', features: 'Scratch on left earcup, missing port rubber cover',
      conf: 'Red sticker visible inside headband cushion',
      date: '2026-12-08', time: '11:30', loc_id: 'loc-library', loc_name: 'Library',
      add: 'Handed to library front desk', sensitive: 0, status: 'MATCH IDENTIFIED', img: '/uploads/samples/found-headphones.svg'
    },
    {
      id: 'found-2', user_id: 'usr-coord-1', name: 'Black Insulated Steel Water Bottle', cat: 'Other',
      desc: '750ml black stainless steel bottle with narrow screw cap. No stickers.',
      brand: 'Milton', colour: 'Black', features: 'Narrow silver-rimmed screw cap, plain black body',
      conf: 'No stickers, clean interior',
      date: '2026-12-07', time: '17:00', loc_id: 'loc-lab', loc_name: 'Computer Laboratory',
      add: 'Found outside CS Lab 2', sensitive: 0, status: 'MATCH IDENTIFIED', img: '/uploads/samples/found-bottle-milton.svg'
    },
    {
      id: 'found-3', user_id: 'usr-coord-1', name: 'Navy Blue Backpack with Red Zipper', cat: 'Bags',
      desc: 'Navy blue Wildcraft backpack turned in at Main Entrance security cabin.',
      brand: 'Wildcraft', colour: 'Navy Blue', features: 'Red paracord zipper pull on front pocket',
      conf: 'Contains physics spiral notebook belonging to Aarav',
      date: '2026-12-07', time: '09:00', loc_id: 'loc-entrance', loc_name: 'Main Entrance',
      add: 'Brought to security gate by morning shift guard', sensitive: 0, status: 'MATCH IDENTIFIED', img: '/uploads/samples/found-backpack.svg'
    },
    {
      id: 'found-4', user_id: 'usr-coord-1', name: 'Casio Scientific Calculator', cat: 'Electronics',
      desc: 'Casio fx-991EX calculator found in Lecture Hall B-204.',
      brand: 'Casio', colour: 'Black', features: 'Slide cover with silver initials inside',
      conf: 'Initials P.N. written inside cover',
      date: '2026-12-06', time: '12:00', loc_id: 'loc-classrooms', loc_name: 'Classrooms',
      add: 'Kept at Admin Lost & Found locker 4', sensitive: 0, status: 'CLAIM APPROVED', img: '/uploads/samples/calculator.svg'
    },
    {
      id: 'found-5', user_id: 'usr-coord-1', name: 'Brown Bifold Leather Wallet', cat: 'Wallets and Money',
      desc: 'Dark brown leather wallet found near canteen seating area.',
      brand: 'Woodland', colour: 'Brown', features: 'Embossed tree corner logo',
      conf: 'Contains green metro card and Rs 340 cash',
      date: '2026-12-08', time: '14:15', loc_id: 'loc-canteen', loc_name: 'Canteen',
      add: 'Secured at Administrative Block L&F desk', sensitive: 1, status: 'ADMIN REVIEW', img: '/uploads/samples/wallet.svg'
    },
    {
      id: 'found-6', user_id: 'usr-student-3', name: 'University Student ID Card', cat: 'Identity Cards',
      desc: 'Student smart ID card with blue lanyard found near auditorium steps.',
      brand: 'Campus ID', colour: 'Blue', features: 'Blue nylon lanyard',
      conf: 'ID Code CS2024-042, O+ blood group',
      date: '2026-12-09', time: '10:05', loc_id: 'loc-auditorium', loc_name: 'Auditorium',
      add: 'Turned in to Auditorium reception', sensitive: 1, status: 'CLAIM PENDING', img: '/uploads/samples/student-id.svg'
    },
    {
      id: 'found-7', user_id: 'usr-coord-1', name: 'Hostel & Bike Keyring', cat: 'Keys',
      desc: 'Two silver keys attached to a blue anodized carabiner.',
      brand: 'Generic', colour: 'Blue', features: 'Blue carabiner clip with 2 keys',
      conf: 'Key tag marked B-214',
      date: '2026-12-09', time: '11:45', loc_id: 'loc-parking', loc_name: 'Parking Area',
      add: 'Found near motorcycle bay 3', sensitive: 0, status: 'FOUND', img: '/uploads/samples/keys.svg'
    },
    {
      id: 'found-8', user_id: 'usr-coord-1', name: 'Apple AirPods Pro Case', cat: 'Electronics',
      desc: 'White AirPods Pro charging case found in library discussion room.',
      brand: 'Apple', colour: 'White', features: 'Micro-scuff on hinge',
      conf: 'Bluetooth name Rohan AirPods verified',
      date: '2026-12-03', time: '16:45', loc_id: 'loc-library', loc_name: 'Library',
      add: 'Recovered by owner', sensitive: 0, status: 'RECOVERED', img: '/uploads/samples/airpods.svg'
    },
    {
      id: 'found-9', user_id: 'usr-coord-1', name: 'Titan Silver Watch', cat: 'Watches and Accessories',
      desc: 'Silver strap watch with blue dial found in Hostel Block B.',
      brand: 'Titan', colour: 'Silver', features: 'Blue dial, date window',
      conf: 'Engraved 2024 on back',
      date: '2026-12-02', time: '19:10', loc_id: 'loc-hostel', loc_name: 'Hostel',
      add: 'Recovered by owner', sensitive: 0, status: 'RECOVERED', img: '/uploads/samples/watch.svg'
    },
    {
      id: 'found-10', user_id: 'usr-student-1', name: 'Black Wired Earphones', cat: 'Electronics',
      desc: '3.5mm wired black earphones found in Administrative Block corridor.',
      brand: 'JBL', colour: 'Black', features: 'Angled 3.5mm jack',
      conf: 'Foam ear tips missing on right side',
      date: '2026-12-09', time: '15:00', loc_id: 'loc-admin', loc_name: 'Administrative Block',
      add: 'Dropped at Admin reception', sensitive: 0, status: 'FOUND', img: '/uploads/samples/found-headphones.svg'
    },
  ];

  const insertFound = db.prepare(`
    INSERT INTO found_items (id, user_id, item_name, category, description, brand, colour, distinctive_features, confidential_details, date_found, time_found, location_id, location_name, additional_info, is_sensitive, is_demo, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  for (const item of foundItems) {
    insertFound.run(item.id, item.user_id, item.name, item.cat, item.desc, item.brand, item.colour, item.features, item.conf, item.date, item.time, item.loc_id, item.loc_name, item.add, item.sensitive, item.status);
    const imgId = `img-${item.id}`;
    insertImg.run(imgId, 'found', null, item.id, item.img);
    insertAnalysis.run(`ana-${item.id}`, imgId, 'found', item.id, item.name, item.cat, JSON.stringify([item.colour]), item.brand, JSON.stringify([item.features]), item.desc);
  }

  // 5. Seed 6 AI Matches (covering all 5 demo scenarios + recoveries)
  const matches = [
    {
      id: 'match-1', lost_id: 'lost-1', found_id: 'found-1',
      overall: 93.5, img: 94, desc: 92, attr: 95, loc: 98, time: 92,
      cat: 'Strong potential match',
      exp: 'Both images show matte black over-ear wireless headphones with a left-earcup scratch. Descriptions align on boAt branding and missing port flap. Both reports occur at the Library within 30 minutes on 2026-12-08.',
      matching: ['Category: Electronics', 'Brand: boAt', 'Colour: Black', 'Left earcup scratch', 'Location: Library', 'Same day (30 min gap)'],
      conflicting: [],
      status: 'MATCH IDENTIFIED'
    },
    {
      id: 'match-2', lost_id: 'lost-2', found_id: 'found-2',
      overall: 54.0, img: 74, desc: 48, attr: 35, loc: 90, time: 75,
      cat: 'Weak potential match',
      exp: 'Both items are matte black insulated bottles found near the Computer Laboratory on the same day, causing high visual/location overlap. However, brand (Hydro Flask vs Milton), capacity (1L vs 750ml), cap style, and NASA sticker presence conflict.',
      matching: ['Colour: Black', 'Location: Computer Laboratory', 'Same date: 2026-12-07'],
      conflicting: ['Brand mismatch: Hydro Flask vs Milton', 'Capacity mismatch: 1L vs 750ml', 'Cap style: Wide loop vs Narrow screw', 'NASA sticker absent on found bottle'],
      status: 'MATCH IDENTIFIED'
    },
    {
      id: 'match-3', lost_id: 'lost-3', found_id: 'found-3',
      overall: 74.5, img: 88, desc: 84, attr: 90, loc: 35, time: 42,
      cat: 'Possible match',
      exp: 'Strong visual and attribute alignment on Navy Blue Wildcraft backpack with red paracord zipper pull. However, there is a notable location discrepancy (Sports Ground vs Main Entrance) and a 39-hour time gap.',
      matching: ['Category: Bags', 'Brand: Wildcraft', 'Colour: Navy Blue', 'Red zipper pull'],
      conflicting: ['Location discrepancy: Sports Ground vs Main Entrance', 'Time gap: ~39 hours between reports'],
      status: 'MATCH IDENTIFIED'
    },
    {
      id: 'match-4', lost_id: 'lost-4', found_id: 'found-4',
      overall: 95.0, img: 95, desc: 94, attr: 98, loc: 100, time: 90,
      cat: 'Strong potential match',
      exp: 'Exact match on Casio fx-991EX ClassWiz calculator in Classrooms (Lecture Hall B-204) within 2 hours.',
      matching: ['Brand: Casio', 'Model: fx-991EX', 'Location: Classrooms', 'Initials on cover'],
      conflicting: [],
      status: 'CLAIM APPROVED'
    },
    {
      id: 'match-5', lost_id: 'lost-5', found_id: 'found-5',
      overall: 91.0, img: 89, desc: 90, attr: 92, loc: 96, time: 90,
      cat: 'Strong potential match',
      exp: 'Strong match on brown Woodland leather bifold wallet in Canteen within 55 minutes. Sensitive item flagged for verification.',
      matching: ['Category: Wallets and Money', 'Brand: Woodland', 'Colour: Brown', 'Location: Canteen'],
      conflicting: [],
      status: 'ADMIN REVIEW'
    },
    {
      id: 'match-6', lost_id: 'lost-6', found_id: 'found-6',
      overall: 96.0, img: 92, desc: 95, attr: 98, loc: 100, time: 95,
      cat: 'Strong potential match',
      exp: 'Student ID card with blue lanyard reported lost and found at Auditorium within 35 minutes. Identity details masked for privacy.',
      matching: ['Category: Identity Cards', 'Colour: Blue', 'Location: Auditorium'],
      conflicting: [],
      status: 'CLAIM PENDING'
    },
  ];

  const insertMatch = db.prepare(`
    INSERT INTO ai_matches (id, lost_item_id, found_item_id, overall_score, image_score, description_score, attribute_score, location_score, time_score, match_category, explanation, matching_attributes, conflicting_attributes, ai_mode, status, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'local-heuristic', ?, 1)
  `);

  for (const m of matches) {
    insertMatch.run(m.id, m.lost_id, m.found_id, m.overall, m.img, m.desc, m.attr, m.loc, m.time, m.cat, m.exp, JSON.stringify(m.matching), JSON.stringify(m.conflicting), m.status);
  }

  // 6. Seed 3 Verification Cases (Claims + Questions + Answers)
  const claims = [
    {
      id: 'claim-1', match_id: 'match-4', lost_id: 'lost-4', found_id: 'found-4', claimant: 'usr-student-2',
      status: 'CLAIM APPROVED', conf: 94.0, rec: 'APPROVE',
      exp: 'Claimant accurately identified the silver marker initials (P.N.) inside the slide cover and the exact lecture hall.',
      admin_by: 'usr-admin-1', override: null,
      recovery: 'Collect from Administrative Block Lost & Found Desk (Locker #4) between 9 AM and 5 PM with your Student ID.',
      qs: [
        { id: 'vq-1', q: 'What initials or mark are written on the inside of the calculator cover?', hint: 'P.N. in silver marker', ans: 'P.N. written in silver marker inside the protective cover', sim: 0.96 },
        { id: 'vq-2', q: 'Which specific lecture hall and exam/class did you lose it in?', hint: 'Lecture Hall B-204 Maths quiz', ans: 'Lecture Hall B-204 right after the Maths quiz', sim: 0.92 },
      ]
    },
    {
      id: 'claim-2', match_id: 'match-5', lost_id: 'lost-5', found_id: 'found-5', claimant: 'usr-student-3',
      status: 'ADMIN REVIEW', conf: 68.0, rec: 'ADMIN_REVIEW',
      exp: 'Claimant correctly identified the green metro card, but cash estimate differed slightly (said ~400 vs 340) and omitted the gym receipt. Escalated for coordinator verification.',
      admin_by: null, override: null,
      recovery: null,
      qs: [
        { id: 'vq-3', q: 'Name two non-cash cards or receipts inside the wallet.', hint: 'green metro card and gym receipt', ans: 'Green metro card and maybe a bus ticket', sim: 0.65 },
        { id: 'vq-4', q: 'Approximately how much cash was inside the wallet?', hint: 'Rs 340', ans: 'Around 400 rupees', sim: 0.71 },
      ]
    },
    {
      id: 'claim-3', match_id: 'match-6', lost_id: 'lost-6', found_id: 'found-6', claimant: 'usr-student-1',
      status: 'CLAIM PENDING', conf: null, rec: null,
      exp: 'Awaiting claimant answers to ownership verification questions.',
      admin_by: null, override: null,
      recovery: null,
      qs: [
        { id: 'vq-5', q: 'What is the last 3 digits of your Student ID code printed on the card?', hint: '042', ans: null, sim: null },
        { id: 'vq-6', q: 'What blood group is printed on the back of the ID card?', hint: 'O+', ans: null, sim: null },
      ]
    },
  ];

  const insertClaim = db.prepare(`
    INSERT INTO claims (id, match_id, lost_item_id, found_item_id, claimant_user_id, status, verification_confidence, ai_recommendation, ai_explanation, admin_decision_by, recovery_instructions, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const insertQ = db.prepare(`INSERT INTO verification_questions (id, claim_id, question_text, expected_hint, order_index) VALUES (?, ?, ?, ?, ?)`);
  const insertA = db.prepare(`INSERT INTO verification_answers (id, claim_id, question_id, user_id, answer_text, similarity_score, evaluation_notes) VALUES (?, ?, ?, ?, ?, ?, ?)`);

  for (const c of claims) {
    insertClaim.run(c.id, c.match_id, c.lost_id, c.found_id, c.claimant, c.status, c.conf, c.rec, c.exp, c.admin_by, c.recovery);
    c.qs.forEach((q, idx) => {
      insertQ.run(q.id, c.id, q.q, q.hint, idx);
      if (q.ans) {
        insertA.run(`va-${q.id}`, c.id, q.id, c.claimant, q.ans, q.sim, `Semantic similarity: ${Math.round((q.sim || 0) * 100)}%`);
      }
    });
  }

  // 7. Seed Agent Activity Logs for the Investigation Feed
  const activities = [
    { id: 'act-1', inv: 'inv-demo-1', match: 'match-1', agent: 'Image Detective', task: 'Analysing uploaded headphone photographs', status: 'completed', findings: 'Detected Matte Black Over-Ear Headphones (boAt) with left earcup scratch', ms: 142 },
    { id: 'act-2', inv: 'inv-demo-1', match: 'match-1', agent: 'Description Detective', task: 'Comparing semantic keywords & attributes', status: 'completed', findings: '92% semantic overlap: scratch on left earcup, missing port flap', ms: 98 },
    { id: 'act-3', inv: 'inv-demo-1', match: 'match-1', agent: 'Location & Time Investigator', task: 'Evaluating campus proximity & timeline', status: 'completed', findings: 'Same location (Library) within 30 minutes -> 95% contextual score', ms: 44 },
    { id: 'act-4', inv: 'inv-demo-1', match: 'match-1', agent: 'Ownership Verification Agent', task: 'Preparing confidential verification questions', status: 'completed', findings: 'Generated 3 non-public verification prompts from hidden details', ms: 65 },
    { id: 'act-5', inv: 'inv-demo-1', match: 'match-1', agent: 'Notification & Recovery Agent', task: 'Dispatching match alert to Aarav Sharma', status: 'completed', findings: 'In-app match notification delivered with secure claim link', ms: 31 },
  ];

  const insertAct = db.prepare(`INSERT INTO agent_activity (id, investigation_id, match_id, agent_name, current_task, processing_status, findings, execution_mode, duration_ms) VALUES (?, ?, ?, ?, ?, ?, ?, 'local-heuristic', ?)`);
  for (const a of activities) {
    insertAct.run(a.id, a.inv, a.match, a.agent, a.task, a.status, a.findings, a.ms);
  }

  // 8. Seed Notifications
  const notifs = [
    { id: 'notif-1', user: 'usr-student-1', title: 'Strong Match Found (93.5%)', msg: 'Our AI Detective found a strong match for your Black boAt Wireless Headphones near the Library.', type: 'match_identified', link: '/matches/match-1', read: 0 },
    { id: 'notif-2', user: 'usr-student-1', title: 'Verification Requested: Student ID Card', msg: 'Please answer 2 quick ownership verification questions for your Student ID Card.', type: 'verification_request', link: '/verify/claim-3', read: 0 },
    { id: 'notif-3', user: 'usr-student-2', title: 'Claim Approved: Casio fx-991EX', msg: 'Your ownership claim was approved! Collect your calculator at Admin Block Locker #4.', type: 'claim_approved', link: '/verify/claim-1', read: 0 },
    { id: 'notif-4', user: 'usr-admin-1', title: 'Admin Review Required: Brown Leather Wallet', msg: 'AI Verification scored 68% and flagged Claim #claim-2 for manual administrator review.', type: 'admin_review', link: '/admin/claims', read: 0 },
  ];

  const insertNotif = db.prepare(`INSERT INTO notifications (id, user_id, title, message, notification_type, link_url, is_read) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  for (const n of notifs) {
    insertNotif.run(n.id, n.user, n.title, n.msg, n.type, n.link, n.read);
  }

  // 9. Seed Status History Audit Trail
  const histories = [
    { id: 'hist-1', type: 'lost_item', eid: 'lost-1', prev: null, next: 'LOST', by: 'usr-student-1', notes: 'Lost item report submitted' },
    { id: 'hist-2', type: 'lost_item', eid: 'lost-1', prev: 'LOST', next: 'MATCH IDENTIFIED', by: 'usr-student-1', notes: 'AI Matching Engine identified 93.5% match (#match-1)' },
    { id: 'hist-3', type: 'lost_item', eid: 'lost-4', prev: 'VERIFICATION IN PROGRESS', next: 'CLAIM APPROVED', by: 'usr-admin-1', notes: 'Ownership verified (94% confidence)' },
    { id: 'hist-4', type: 'lost_item', eid: 'lost-8', prev: 'CLAIM APPROVED', next: 'RECOVERED', by: 'usr-coord-1', notes: 'Handover completed and signed off by coordinator' },
    { id: 'hist-5', type: 'lost_item', eid: 'lost-9', prev: 'CLAIM APPROVED', next: 'RECOVERED', by: 'usr-coord-1', notes: 'Watch returned to Rohan Verma at Hostel Desk' },
  ];
  const insertHist = db.prepare(`INSERT INTO item_status_history (id, entity_type, entity_id, previous_status, new_status, changed_by, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  for (const h of histories) {
    insertHist.run(h.id, h.type, h.eid, h.prev, h.next, h.by, h.notes);
  }

  // 10. Seed Default Matching Weights
  db.prepare(`INSERT INTO app_settings (key, value) VALUES ('matching_weights', ?)`).run(
    JSON.stringify({ image: 35, description: 25, attributes: 20, location: 10, time: 10 })
  );
}
