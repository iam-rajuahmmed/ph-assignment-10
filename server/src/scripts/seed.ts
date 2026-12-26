import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from '../config/db';
import { WasteCategory } from '../models/WasteCategory';
import { ServiceArea } from '../models/ServiceArea';
import { RecyclingCenter } from '../models/RecyclingCenter';
import { CollectionRequest } from '../models/CollectionRequest';
import { Payment } from '../models/Payment';
import { Notification } from '../models/Notification';
import { createCredentialUser, findUserByEmail } from '../utils/userCollection';

async function ensureUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'admin' | 'operator' | 'customer';
}) {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    console.log(`User already exists (${input.role}): ${input.email}`);
    return existing;
  }
  const created = await createCredentialUser(input);
  console.log(`Created ${input.role}: ${input.email}`);
  return created;
}

async function seed() {
  await connectDB();

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@ecopulse.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123456';

  const admin = await ensureUser({
    name: 'EcoPulse Admin',
    email: adminEmail,
    phone: '+1-555-0100',
    password: adminPassword,
    role: 'admin',
  });

  const op1 = await ensureUser({
    name: 'Marcus Vance',
    email: 'operator@ecopulse.com',
    phone: '+1-555-0101',
    password: 'Operator@123456',
    role: 'operator',
  });

  const op2 = await ensureUser({
    name: 'Elena Rostova',
    email: 'operator2@ecopulse.com',
    phone: '+1-555-0102',
    password: 'Operator@123456',
    role: 'operator',
  });

  const customer = await ensureUser({
    name: 'Aria Chen',
    email: 'customer@ecopulse.com',
    phone: '+1-555-0199',
    password: 'Customer@123456',
    role: 'customer',
  });

  // Seed Waste Categories
  const categoryDefs = [
    {
      name: 'Plastic & PET',
      slug: 'plastic-pet',
      description:
        'Clean household and commercial plastic bottles, HDPE containers, food tubs, and packaging films.',
      image: '/images/categories/plastic.svg',
      pricePerKg: 1.5,
      acceptedExamples: ['PET water bottles', 'Milk & detergent jugs', 'Food containers', 'Clean HDPE tubs'],
      recyclableGuide: 'Empty liquids, rinse lightly, and crush bottles to save space.',
      isActive: true,
    },
    {
      name: 'Paper & Cardboard',
      slug: 'paper-cardboard',
      description:
        'Corrugated shipping boxes, office paper, newspapers, magazines, and dry paperboard cartons.',
      image: '/images/categories/paper.svg',
      pricePerKg: 0.9,
      acceptedExamples: ['Cardboard boxes', 'Office paper', 'Newspapers & magazines', 'Cereal cartons'],
      recyclableGuide: 'Flatten cardboard boxes and keep paper free from grease or moisture.',
      isActive: true,
    },
    {
      name: 'Glass Containers',
      slug: 'glass-containers',
      description:
        'Clear, green, and amber glass bottles and jars sorted safely for cullet remelting.',
      image: '/images/categories/glass.svg',
      pricePerKg: 1.2,
      acceptedExamples: ['Beverage glass bottles', 'Sauce & jam jars', 'Cosmetic glass containers'],
      recyclableGuide: 'Remove metal lids and rinse jars; avoid mixing broken window glass.',
      isActive: true,
    },
    {
      name: 'Scrap Metal & Cans',
      slug: 'scrap-metal-cans',
      description:
        'Aluminum drink cans, steel food tins, copper wire offcuts, and light household scrap metal.',
      image: '/images/categories/metal.svg',
      pricePerKg: 2.2,
      acceptedExamples: ['Aluminum soda cans', 'Steel food tins', 'Clean foil trays', 'Brass & copper fixtures'],
      recyclableGuide: 'Rinse food residue from tins and keep sharp scrap bundled securely.',
      isActive: true,
    },
    {
      name: 'E-Waste & Electronics',
      slug: 'e-waste-electronics',
      description:
        'Decommissioned laptops, smartphones, cables, circuit boards, and small household appliances.',
      image: '/images/categories/ewaste.svg',
      pricePerKg: 3.5,
      acceptedExamples: ['Old laptops & tablets', 'Phones & chargers', 'Keyboards & routers', 'Small appliances'],
      recyclableGuide: 'Back up and wipe personal data from storage devices prior to pickup.',
      isActive: true,
    },
    {
      name: 'Organic & Compostables',
      slug: 'organic-compostables',
      description:
        'Yard trimmings, kitchen fruit & vegetable scraps, coffee grounds, and biodegradable garden waste.',
      image: '/images/categories/organic.svg',
      pricePerKg: 0.75,
      acceptedExamples: ['Vegetable & fruit peels', 'Garden clippings', 'Coffee grounds', 'Dry leaves'],
      recyclableGuide: 'Keep free of plastics, meat bones, and synthetic packaging.',
      isActive: true,
    },
  ];

  const categories = [];
  for (const cat of categoryDefs) {
    const doc = await WasteCategory.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    categories.push(doc);
  }
  console.log(`Seeded ${categories.length} waste categories.`);

  // Seed Service Areas
  const areaDefs = [
    {
      name: 'Downtown Metro',
      city: 'Metro City',
      description: 'Central residential towers, cafes, and commercial offices.',
      isActive: true,
    },
    {
      name: 'Greenview North',
      city: 'Metro City',
      description: 'Suburban residential neighborhoods and community parks.',
      isActive: true,
    },
    {
      name: 'Riverside District',
      city: 'Metro City',
      description: 'Waterfront apartments, retail hubs, and eco-industrial zones.',
      isActive: true,
    },
    {
      name: 'Oakridge Heights',
      city: 'Northvale',
      description: 'Townhomes, schools, and local business corridors.',
      isActive: true,
    },
  ];

  const areas = [];
  for (const area of areaDefs) {
    const doc = await ServiceArea.findOneAndUpdate(
      { name: area.name, city: area.city },
      { $setOnInsert: area },
      { upsert: true, new: true }
    );
    areas.push(doc);
  }
  console.log(`Seeded ${areas.length} service areas.`);

  // Seed Recycling Centers
  const centerDefs = [
    {
      name: 'EcoLoop Materials Recovery Facility',
      address: '420 Greenway Industrial Pkwy',
      city: 'Metro City',
      acceptedTypes: ['Plastic & PET', 'Paper & Cardboard', 'Glass Containers', 'Scrap Metal & Cans'],
      phone: '+1-555-0201',
      isActive: true,
    },
    {
      name: 'CircuitCycle E-Waste Hub',
      address: '88 Tech Park Ave, Suite B',
      city: 'Metro City',
      acceptedTypes: ['E-Waste & Electronics', 'Scrap Metal & Cans'],
      phone: '+1-555-0202',
      isActive: true,
    },
    {
      name: 'Verdant Bio-Compost Center',
      address: '1500 Riverbend Rd',
      city: 'Northvale',
      acceptedTypes: ['Organic & Compostables', 'Paper & Cardboard'],
      phone: '+1-555-0203',
      isActive: true,
    },
  ];

  const centers = [];
  for (const center of centerDefs) {
    const doc = await RecyclingCenter.findOneAndUpdate(
      { name: center.name },
      { $setOnInsert: center },
      { upsert: true, new: true }
    );
    centers.push(doc);
  }
  console.log(`Seeded ${centers.length} recycling centers.`);

  // Seed Sample Collection Requests if none exist
  const existingReqCount = await CollectionRequest.countDocuments();
  if (existingReqCount === 0) {
    const now = new Date();
    const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000);
    const daysAhead = (d: number) => new Date(now.getTime() + d * 86400000);

    // 1. COMPLETED request with full recycling & payment
    const req1 = await CollectionRequest.create({
      requestNumber: 'ECO-20261201-1001',
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      assignedOperatorId: op1.id,
      assignedOperatorName: op1.name,
      assignedOperatorPhone: op1.phone,
      areaId: areas[0]._id,
      areaName: areas[0].name,
      city: areas[0].city,
      pickupAddress: '245 Maplewood Residences, Apt 4B',
      preferredDate: daysAgo(12),
      preferredTimeSlot: '09:00 AM - 12:00 PM',
      scheduledDate: daysAgo(11),
      scheduledTimeSlot: '09:00 AM - 12:00 PM',
      instructions: 'Call on arrival at the security gate.',
      items: [
        {
          categoryId: categories[0]._id,
          categoryName: categories[0].name,
          categoryImage: categories[0].image,
          unitPrice: categories[0].pricePerKg,
          estimatedWeightKg: 18,
          actualWeightKg: 20,
          description: 'Sorted PET bottles and HDPE containers',
          recyclableWeightKg: 16.5,
          nonRecyclableWeightKg: 3.5,
          recyclingCenterId: centers[0]._id,
          recyclingCenterName: centers[0].name,
          processingNotes: 'Baled clean PET and separated contaminated caps.',
          processingStatus: 'PROCESSED',
          processedAt: daysAgo(9),
        },
        {
          categoryId: categories[1]._id,
          categoryName: categories[1].name,
          categoryImage: categories[1].image,
          unitPrice: categories[1].pricePerKg,
          estimatedWeightKg: 15,
          actualWeightKg: 14,
          description: 'Flattened delivery cartons',
          recyclableWeightKg: 13,
          nonRecyclableWeightKg: 1,
          recyclingCenterId: centers[0]._id,
          recyclingCenterName: centers[0].name,
          processingNotes: 'Sent to pulping line.',
          processingStatus: 'PROCESSED',
          processedAt: daysAgo(9),
        },
      ],
      estimatedTotalFee: 40.5,
      finalTotalFee: 42.6,
      status: 'COMPLETED',
      paymentStatus: 'PAID',
      collectionNotes: 'All bags neatly sorted and weighed.',
      collectedAt: daysAgo(11),
      completedAt: daysAgo(9),
      statusHistory: [
        { status: 'REQUESTED', note: 'Submitted by customer.', actorId: customer.id, actorRole: 'customer', timestamp: daysAgo(14) },
        { status: 'APPROVED', note: `Assigned to ${op1.name}.`, actorId: admin.id, actorRole: 'admin', timestamp: daysAgo(13) },
        { status: 'SCHEDULED', note: 'Pickup confirmed.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(12) },
        { status: 'COLLECTED', note: 'Actual weight 34 kg recorded.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(11) },
        { status: 'AWAITING_PAYMENT', note: 'Final fee $42.60 generated.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(11) },
        { status: 'PAID', note: 'Stripe payment verified.', actorId: customer.id, actorRole: 'customer', timestamp: daysAgo(10) },
        { status: 'COMPLETED', note: 'Recycling sorted & processed.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(9) },
      ],
      createdAt: daysAgo(14),
      updatedAt: daysAgo(9),
    });

    await Payment.create({
      requestId: req1._id,
      requestNumber: req1.requestNumber,
      customerId: customer.id,
      customerEmail: customer.email,
      transactionId: 'pi_demo_seed_1001',
      stripeSessionId: 'cs_demo_seed_1001',
      amount: 42.6,
      currency: 'usd',
      paymentMethod: 'Stripe Checkout',
      status: 'PAID',
      paidAt: daysAgo(10),
    });

    // 2. PAID request waiting for operator recycling sorting
    const req2 = await CollectionRequest.create({
      requestNumber: 'ECO-20261218-1002',
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      assignedOperatorId: op1.id,
      assignedOperatorName: op1.name,
      assignedOperatorPhone: op1.phone,
      areaId: areas[1]._id,
      areaName: areas[1].name,
      city: areas[1].city,
      pickupAddress: '78 Cedar Lane, Greenview North',
      preferredDate: daysAgo(5),
      preferredTimeSlot: '02:00 PM - 05:00 PM',
      scheduledDate: daysAgo(4),
      scheduledTimeSlot: '02:00 PM - 05:00 PM',
      items: [
        {
          categoryId: categories[3]._id,
          categoryName: categories[3].name,
          categoryImage: categories[3].image,
          unitPrice: categories[3].pricePerKg,
          estimatedWeightKg: 10,
          actualWeightKg: 12,
          description: 'Aluminum cans & copper wiring',
          recyclableWeightKg: 0,
          nonRecyclableWeightKg: 0,
          processingStatus: 'PENDING',
        },
        {
          categoryId: categories[4]._id,
          categoryName: categories[4].name,
          categoryImage: categories[4].image,
          unitPrice: categories[4].pricePerKg,
          estimatedWeightKg: 6,
          actualWeightKg: 5.5,
          description: 'Old router, laptop battery & chargers',
          recyclableWeightKg: 0,
          nonRecyclableWeightKg: 0,
          processingStatus: 'PENDING',
        },
      ],
      estimatedTotalFee: 43.0,
      finalTotalFee: 45.65,
      status: 'PAID',
      paymentStatus: 'PAID',
      collectionNotes: 'Collected safely in insulated e-waste bins.',
      collectedAt: daysAgo(4),
      statusHistory: [
        { status: 'REQUESTED', note: 'Submitted by customer.', actorId: customer.id, actorRole: 'customer', timestamp: daysAgo(6) },
        { status: 'APPROVED', note: `Assigned to ${op1.name}.`, actorId: admin.id, actorRole: 'admin', timestamp: daysAgo(5) },
        { status: 'SCHEDULED', note: 'Pickup scheduled.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(5) },
        { status: 'COLLECTED', note: '17.5 kg collected.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(4) },
        { status: 'AWAITING_PAYMENT', note: 'Final fee $45.65 calculated.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(4) },
        { status: 'PAID', note: 'Payment verified via Stripe.', actorId: customer.id, actorRole: 'customer', timestamp: daysAgo(3) },
      ],
      createdAt: daysAgo(6),
      updatedAt: daysAgo(3),
    });

    await Payment.create({
      requestId: req2._id,
      requestNumber: req2.requestNumber,
      customerId: customer.id,
      customerEmail: customer.email,
      transactionId: 'pi_demo_seed_1002',
      stripeSessionId: 'cs_demo_seed_1002',
      amount: 45.65,
      currency: 'usd',
      paymentMethod: 'Stripe Checkout',
      status: 'PAID',
      paidAt: daysAgo(3),
    });

    // 3. AWAITING_PAYMENT request ready for Customer to pay
    await CollectionRequest.create({
      requestNumber: 'ECO-20261223-1003',
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      assignedOperatorId: op1.id,
      assignedOperatorName: op1.name,
      assignedOperatorPhone: op1.phone,
      areaId: areas[2]._id,
      areaName: areas[2].name,
      city: areas[2].city,
      pickupAddress: '19 Riverfront Plaza, Suite 202',
      preferredDate: daysAgo(2),
      preferredTimeSlot: '09:00 AM - 12:00 PM',
      scheduledDate: daysAgo(1),
      scheduledTimeSlot: '09:00 AM - 12:00 PM',
      items: [
        {
          categoryId: categories[2]._id,
          categoryName: categories[2].name,
          categoryImage: categories[2].image,
          unitPrice: categories[2].pricePerKg,
          estimatedWeightKg: 12,
          actualWeightKg: 14.5,
          description: 'Clean glass jars and bottles',
          processingStatus: 'PENDING',
        },
      ],
      estimatedTotalFee: 14.4,
      finalTotalFee: 17.4,
      status: 'AWAITING_PAYMENT',
      paymentStatus: 'UNPAID',
      collectionNotes: 'Collected intact in padded crates.',
      collectedAt: daysAgo(1),
      statusHistory: [
        { status: 'REQUESTED', note: 'Submitted by customer.', actorId: customer.id, actorRole: 'customer', timestamp: daysAgo(3) },
        { status: 'APPROVED', note: `Assigned to ${op1.name}.`, actorId: admin.id, actorRole: 'admin', timestamp: daysAgo(2) },
        { status: 'SCHEDULED', note: 'Pickup scheduled.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(2) },
        { status: 'COLLECTED', note: '14.5 kg collected.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(1) },
        { status: 'AWAITING_PAYMENT', note: 'Final fee $17.40 ready for customer payment.', actorId: op1.id, actorRole: 'operator', timestamp: daysAgo(1) },
      ],
      createdAt: daysAgo(3),
      updatedAt: daysAgo(1),
    });

    // 4. SCHEDULED request assigned to op2
    await CollectionRequest.create({
      requestNumber: 'ECO-20261225-1004',
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      assignedOperatorId: op2.id,
      assignedOperatorName: op2.name,
      assignedOperatorPhone: op2.phone,
      areaId: areas[3]._id,
      areaName: areas[3].name,
      city: areas[3].city,
      pickupAddress: '310 Oakridge Blvd',
      preferredDate: daysAhead(1),
      preferredTimeSlot: '12:00 PM - 03:00 PM',
      scheduledDate: daysAhead(1),
      scheduledTimeSlot: '12:00 PM - 03:00 PM',
      items: [
        {
          categoryId: categories[5]._id,
          categoryName: categories[5].name,
          categoryImage: categories[5].image,
          unitPrice: categories[5].pricePerKg,
          estimatedWeightKg: 25,
          actualWeightKg: null,
          description: 'Garden trimmings and compostable kitchen scraps',
          processingStatus: 'PENDING',
        },
      ],
      estimatedTotalFee: 18.75,
      finalTotalFee: null,
      status: 'SCHEDULED',
      paymentStatus: 'UNPAID',
      statusHistory: [
        { status: 'REQUESTED', note: 'Submitted by customer.', actorId: customer.id, actorRole: 'customer', timestamp: daysAgo(2) },
        { status: 'APPROVED', note: `Assigned to ${op2.name}.`, actorId: admin.id, actorRole: 'admin', timestamp: daysAgo(1) },
        { status: 'SCHEDULED', note: 'Pickup confirmed for tomorrow.', actorId: op2.id, actorRole: 'operator', timestamp: daysAgo(1) },
      ],
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
    });

    // 5. REQUESTED awaiting Admin approval
    await CollectionRequest.create({
      requestNumber: 'ECO-20261226-1005',
      customerId: customer.id,
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      areaId: areas[0]._id,
      areaName: areas[0].name,
      city: areas[0].city,
      pickupAddress: '245 Maplewood Residences, Apt 4B',
      preferredDate: daysAhead(3),
      preferredTimeSlot: '09:00 AM - 12:00 PM',
      instructions: 'Boxes are stacked by the side entrance.',
      items: [
        {
          categoryId: categories[0]._id,
          categoryName: categories[0].name,
          categoryImage: categories[0].image,
          unitPrice: categories[0].pricePerKg,
          estimatedWeightKg: 8,
          actualWeightKg: null,
          description: 'Plastic milk jugs & bottles',
          processingStatus: 'PENDING',
        },
        {
          categoryId: categories[1]._id,
          categoryName: categories[1].name,
          categoryImage: categories[1].image,
          unitPrice: categories[1].pricePerKg,
          estimatedWeightKg: 12,
          actualWeightKg: null,
          description: 'Mixed office paper & cartons',
          processingStatus: 'PENDING',
        },
      ],
      estimatedTotalFee: 22.8,
      finalTotalFee: null,
      status: 'REQUESTED',
      paymentStatus: 'UNPAID',
      statusHistory: [
        { status: 'REQUESTED', note: 'Submitted by customer.', actorId: customer.id, actorRole: 'customer', timestamp: now },
      ],
    });

    await Notification.insertMany([
      {
        userId: customer.id,
        title: 'Final Fee Ready for Payment',
        message: 'Final fee for request ECO-20261223-1003 is $17.40. Please complete your payment.',
        type: 'AWAITING_PAYMENT',
        isRead: false,
      },
      {
        userId: op1.id,
        title: 'Payment Confirmed — Ready for Recycling',
        message: 'Customer completed payment for request ECO-20261218-1002. Record sorting & recycling.',
        type: 'PAYMENT_COMPLETED',
        isRead: false,
      },
      {
        userId: admin.id,
        title: 'New Waste Collection Request',
        message: 'Aria Chen submitted request ECO-20261226-1005 for Downtown Metro.',
        type: 'REQUEST_CREATED',
        isRead: false,
      },
    ]);

    console.log('Seeded 5 sample collection requests, payments, and notifications.');
  }

  console.log('\nDemo Credentials:');
  console.log(`  Admin:    ${adminEmail} / ${adminPassword}`);
  console.log('  Operator: operator@ecopulse.com / Operator@123456');
  console.log('  Customer: customer@ecopulse.com / Customer@123456');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
