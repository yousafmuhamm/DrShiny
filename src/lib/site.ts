/**
 * Central business + content config for Dr. Shiny.
 * Edit values here to update them everywhere on the site.
 */

export const site = {
  name: "Dr. Shiny Car Wash & Detailing",
  shortName: "Dr. Shiny",
  tagline: "Premium care. Delivered to you.",
  description:
    "Professional mobile car wash and detailing in Calgary, AB. We come to you and make your car shine like new.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://drshinycarwash.com",
  phoneDisplay: "403-617-4558",
  phoneHref: "tel:+14036174558",
  email: "drshinycarwash@gmail.com",
  city: "Calgary",
  region: "AB",
  regionName: "Alberta",
  country: "CA",
  hours: "Mon – Sun: 7:00 AM – 11:30 PM",
  // Paste the full profile URLs when ready. Empty entries are hidden in the UI,
  // so dead "https://facebook.com/" links never ship.
  social: {
    facebook: "",
    instagram: "",
    google: "",
  },
} as const;

export type NavItem = { label: string; href: string };

export const navItems: NavItem[] = [
  { label: "Home", href: "#home" },
  { label: "About Us", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Pricing", href: "#services" },
  { label: "Contact", href: "#contact" },
];

/** Section ids observed for active-link highlighting (de-duplicated). */
export const sectionIds = [
  "home",
  "about",
  "services",
  "contact",
] as const;

export type VehicleSize = "sedan" | "suv" | "truck" | "minivan";

export const vehicleSizes: { id: VehicleSize; label: string }[] = [
  { id: "sedan", label: "Coupe/Sedan" },
  { id: "suv", label: "SUV" },
  { id: "truck", label: "Truck" },
  { id: "minivan", label: "3rd Row/Minivans" },
];

export type Service = {
  id: string;
  name: string;
  icon: "wash" | "deluxe" | "complete";
  /** Base prices keyed by vehicle size. */
  prices: Record<VehicleSize, number>;
  /** How long the job blocks the calendar, in minutes (fallback default). */
  durationMinutes: number;
  /**
   * Per-vehicle job duration in minutes. Bigger vehicles usually take longer.
   * When a vehicle is missing here, `durationMinutes` is used as the fallback.
   */
  durations?: Record<VehicleSize, number>;
  features: string[];
  popular?: boolean;
};

/** Resolve a service's duration for a specific vehicle, with a safe fallback. */
export function serviceDurationMinutes(
  service: { durationMinutes: number; durations?: Record<VehicleSize, number> },
  vehicle: VehicleSize,
): number {
  return service.durations?.[vehicle] ?? service.durationMinutes;
}

export const services: Service[] = [
  {
    id: "basic-detailing",
    name: "Basic Detailing",
    icon: "wash",
    durationMinutes: 180,
    durations: { sedan: 180, suv: 180, truck: 180, minivan: 180 },
    prices: { sedan: 130, suv: 150, truck: 150, minivan: 170 },
    features: [
      "Full interior vacuum",
      "Complete interior wipe down",
      "Clean & steam all plastics, vinyl, console and cup holders",
      "Floor mats washed and dressed",
      "Air freshener",
      "UV protection",
      "Leather protection",
      "For all vehicles with NO pet hair",
    ],
  },
  {
    id: "deluxe-detailing",
    name: "Deluxe Detailing",
    icon: "deluxe",
    durationMinutes: 270,
    durations: { sedan: 210, suv: 240, truck: 240, minivan: 300 },
    prices: { sedan: 170, suv: 180, truck: 190, minivan: 220 },
    popular: true,
    features: [
      "Everything in Basic Detailing",
      "Door jambs cleaning",
      "Interior floor, mats and trunk shampooing",
      "Leather or fabric seats shampoo/extraction including stain removal",
      "Leather conditioning treatment (if applicable)",
      "Salt stain removal on carpet and mats",
    ],
  },
  {
    id: "aloha",
    name: "Aloha",
    icon: "complete",
    durationMinutes: 360,
    durations: { sedan: 360, suv: 360, truck: 360, minivan: 360 },
    prices: { sedan: 235, suv: 245, truck: 255, minivan: 285 },
    features: [
      "Everything in Deluxe Detailing",
      "Complete exterior wash",
      "Wheel & tire cleaning",
      "Gas cap cleaning",
      "Tire dressing",
      "Sealant wax (3–6 months durability)",
    ],
  },
];

/**
 * Business hours used to generate bookable time slots.
 * Minutes are wall-clock minutes past midnight in the shop's timezone.
 * 8:00 AM = 480, 9:30 PM = 1290.
 */
export const businessHours = {
  timeZone: "America/Edmonton",
  openMinutes: 420,
  closeMinutes: 1410,
  slotStepMinutes: 30,
  bookingWindowDays: 90,
} as const;

export type LocationType = "mobile" | "dropoff";

export const locationTypes: {
  id: LocationType;
  label: string;
  description: string;
  requiresAddress: boolean;
}[] = [
  {
    id: "mobile",
    label: "Mobile — we come to you",
    description: "We bring everything to your home, office, or driveway.",
    requiresAddress: true,
  },
  {
    id: "dropoff",
    label: "Drop-off at our shop",
    description: "Bring your vehicle to us at the time you choose.",
    requiresAddress: false,
  },
];

/**
 * Drop-off shop address. Shown on the contact section, the booking form's
 * drop-off option, and drop-off booking confirmations. Override with the
 * SHOP_ADDRESS environment variable if it ever changes.
 */
export const shopAddress =
  process.env.SHOP_ADDRESS || "158 Osprey Hill Way SW, Calgary";

export type AddonPriceType = "fixed" | "from" | "quote";

export type Addon = {
  id: string;
  label: string;
  /** "fixed" shows the price, "from" shows "From $X", "quote" shows "Price on quote". */
  priceType: AddonPriceType;
  /** Displayed/estimate value in cents. Low end for "from"; 0/undefined for "quote". */
  priceCents?: number;
  /** Extra time the add-on blocks on the calendar, in minutes. */
  addMinutes: number;
};

export const addons: Addon[] = [
  { id: "headlights-restoration", label: "Headlights Restoration", priceType: "fixed", priceCents: 6500, addMinutes: 45 },
  { id: "clay-bar", label: "Clay Bar", priceType: "fixed", priceCents: 12000, addMinutes: 60 },
  { id: "pet-hair", label: "Pet Hair Removal", priceType: "from", priceCents: 3000, addMinutes: 30 },
  { id: "engine-bay-wash", label: "Engine Bay Wash", priceType: "fixed", priceCents: 6000, addMinutes: 30 },
  { id: "headliner", label: "Headliner Cleaning", priceType: "from", priceCents: 5000, addMinutes: 45 },
  { id: "tire-dressing", label: "Tire Dressing", priceType: "fixed", priceCents: 3000, addMinutes: 15 },
  { id: "work-vehicle", label: "Work Vehicle", priceType: "quote", addMinutes: 60 },
  { id: "polishing", label: "Polishing", priceType: "quote", addMinutes: 90 },
  { id: "paint-correction", label: "Paint Correction", priceType: "quote", addMinutes: 120 },
];

export const trustItems = [
  {
    icon: "truck" as const,
    title: "Mobile Service",
    body: "We come to your location",
  },
  {
    icon: "leaf" as const,
    title: "Premium Products",
    body: "High quality & eco-friendly",
  },
  {
    icon: "sparkle" as const,
    title: "Expert Detailers",
    body: "Trained & background checked",
  },
  {
    icon: "shield" as const,
    title: "Satisfaction Guaranteed",
    body: "We're not happy until you are",
  },
];

export const whyChoosePoints = [
  "Convenient mobile service — we come to you",
  "Top of the line equipment & eco-friendly products",
  "Skilled professionals with a passion for detail",
  "100% satisfaction guarantee",
];

export type Testimonial = {
  name: string;
  vehicle: string;
  rating: number;
  quote: string;
  initials: string;
};

// TODO: replace with real Google review exports.
export const testimonials: Testimonial[] = [
  {
    name: "Sarah M.",
    vehicle: "Audi Q5",
    rating: 5,
    initials: "SM",
    quote:
      "They came right to my driveway and my SUV looks better than the day I bought it. The interior detail was spotless. Booking was effortless.",
  },
  {
    name: "James T.",
    vehicle: "Ford F-150",
    rating: 5,
    initials: "JT",
    quote:
      "I've tried a few mobile detailers in Calgary and Dr. Shiny is on another level. Clay bar and wax made my truck shine like new.",
  },
  {
    name: "Priya K.",
    vehicle: "Tesla Model 3",
    rating: 5,
    initials: "PK",
    quote:
      "Professional, on time, and incredibly thorough. They used eco-friendly products and I didn't have to leave my house. Highly recommend!",
  },
  {
    name: "Marcus L.",
    vehicle: "BMW 3 Series",
    rating: 5,
    initials: "ML",
    quote:
      "The complete detail package is worth every penny. Paint correction and the attention to detail blew me away. My go-to from now on.",
  },
  {
    name: "Emily R.",
    vehicle: "Honda CR-V",
    rating: 5,
    initials: "ER",
    quote:
      "Friendly team, fair pricing, and they nailed the pet hair I thought was impossible to remove. The convenience can't be beat.",
  },
];

export type Faq = { q: string; a: string };

export const faqs: Faq[] = [
  {
    q: "How does booking work?",
    a: "Pick your service and vehicle size, then fill out the booking form with your address and preferred date. We'll confirm your appointment by phone or text, usually within a couple of hours, and arrive fully equipped at your location.",
  },
  {
    q: "How long does a typical detail take?",
    a: "An exterior wash runs about 45–60 minutes, a deluxe detail roughly 2–3 hours, and a complete detail 4–5 hours depending on vehicle size and condition. We'll give you an accurate window when we confirm.",
  },
  {
    q: "Do you need power or water access?",
    a: "Our vans carry their own water and power, so in most cases you don't need to provide anything. If on-site water or a standard outlet is available it helps, but it's never required — that's the beauty of a fully mobile service.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We accept all major credit and debit cards, e-transfer, and cash. Payment is collected once the job is complete and you're happy with the result.",
  },
  {
    q: "What happens if the weather is bad?",
    a: "Light rain isn't usually a problem for interior work, but for heavy rain, snow, or extreme cold we'll proactively reach out to reschedule at no charge. Your satisfaction and a quality finish always come first.",
  },
  {
    q: "Is your work guaranteed?",
    a: "Absolutely. We back every detail with a 100% satisfaction guarantee. If something isn't right, let us know and we'll make it right — that's our promise.",
  },
];
