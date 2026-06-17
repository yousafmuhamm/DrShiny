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
  url: "https://drshiny.example.com", // TODO: replace with live domain
  phoneDisplay: "403-617-4558",
  phoneHref: "tel:+14036174558",
  email: "drshinycarwash@gmail.com",
  city: "Calgary",
  region: "AB",
  regionName: "Alberta",
  country: "CA",
  hours: "Mon – Sun: 8:00 AM – 9:30 PM",
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    google: "https://www.google.com/maps",
  },
} as const;

export type NavItem = { label: string; href: string };

export const navItems: NavItem[] = [
  { label: "Home", href: "#home" },
  { label: "About Us", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Pricing", href: "#services" },
  { label: "Gallery", href: "#gallery" },
  { label: "Contact", href: "#contact" },
];

/** Section ids observed for active-link highlighting (de-duplicated). */
export const sectionIds = [
  "home",
  "about",
  "services",
  "gallery",
  "contact",
] as const;

export type VehicleSize = "sedan" | "suv" | "truck";

export const vehicleSizes: { id: VehicleSize; label: string }[] = [
  { id: "sedan", label: "Sedan" },
  { id: "suv", label: "SUV" },
  { id: "truck", label: "Truck" },
];

export type Service = {
  id: string;
  name: string;
  icon: "wash" | "deluxe" | "complete";
  /** Base prices keyed by vehicle size. */
  prices: Record<VehicleSize, number>;
  features: string[];
  popular?: boolean;
};

export const services: Service[] = [
  {
    id: "exterior-wash",
    name: "Exterior Wash",
    icon: "wash",
    prices: { sedan: 70, suv: 90, truck: 110 },
    features: [
      "Hand wash & dry",
      "Wheels & tire cleaning",
      "Tire dressing",
      "Windows cleaning",
    ],
  },
  {
    id: "deluxe-detailing",
    name: "Deluxe Detailing",
    icon: "deluxe",
    prices: { sedan: 150, suv: 180, truck: 210 },
    popular: true,
    features: [
      "Everything in Exterior Wash",
      "Interior vacuum",
      "Interior wipe down",
      "Dashboard & console clean",
    ],
  },
  {
    id: "complete-detail",
    name: "Complete Detail",
    icon: "complete",
    prices: { sedan: 250, suv: 290, truck: 330 },
    features: [
      "Exterior & interior deep clean",
      "Shampoo seats & mats",
      "Clay bar treatment",
      "Polish & wax",
    ],
  },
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

// TODO: confirm final neighborhood list with client.
export const serviceAreas = [
  "Downtown Calgary",
  "Beltline",
  "Mission",
  "Kensington",
  "Bridgeland",
  "Inglewood",
  "Mount Royal",
  "Signal Hill",
  "Aspen Woods",
  "Tuscany",
  "Evanston",
  "Cranston",
  "Mahogany",
  "Auburn Bay",
  "McKenzie Towne",
  "Airdrie",
  "Chestermere",
  "Okotoks",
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
