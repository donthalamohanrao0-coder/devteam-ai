/** Static fictional content for the demo seed. No real people, companies or contact details. */
import type { PropertyStatus, PropertyType } from "@/generated/prisma/enums";

export const LOCALITIES = [
  "Gachibowli",
  "Madhapur",
  "Kondapur",
  "Kokapet",
  "Financial District",
  "Kukatpally",
  "Miyapur",
  "Narsingi",
] as const;

export const SOURCES = [
  { id: "src_website", name: "Website", weight: 22 },
  { id: "src_whatsapp", name: "WhatsApp", weight: 14 },
  { id: "src_facebook", name: "Facebook Ads", weight: 14 },
  { id: "src_instagram", name: "Instagram Ads", weight: 10 },
  { id: "src_google", name: "Google Ads", weight: 14 },
  { id: "src_portal", name: "Property Portal", weight: 12 },
  { id: "src_referral", name: "Referral", weight: 9 },
  { id: "src_walkin", name: "Walk-in", weight: 5 },
];

export const SALESPEOPLE = [
  { name: "Aarav Menon", jobTitle: "Sales Manager" },
  { name: "Bhavya Reddy", jobTitle: "Senior Sales Executive" },
  { name: "Charan Iyer", jobTitle: "Senior Sales Executive" },
  { name: "Divya Sharma", jobTitle: "Sales Executive" },
  { name: "Farhan Ali", jobTitle: "Sales Executive" },
  { name: "Gayathri Nair", jobTitle: "Sales Executive" },
  { name: "Harsha Vardhan", jobTitle: "Sales Executive" },
  { name: "Isha Kulkarni", jobTitle: "Sales Associate" },
];

export const FIRST_NAMES = [
  "Aditi",
  "Akhil",
  "Ananya",
  "Anil",
  "Anusha",
  "Arjun",
  "Ashwini",
  "Deepak",
  "Deepthi",
  "Ganesh",
  "Harini",
  "Imran",
  "Jyothi",
  "Karthik",
  "Kavya",
  "Keerthi",
  "Kiran",
  "Lakshmi",
  "Manoj",
  "Meghana",
  "Naveen",
  "Neha",
  "Nikhil",
  "Pooja",
  "Pranav",
  "Priya",
  "Rahul",
  "Ramya",
  "Ravi",
  "Sameera",
  "Sandeep",
  "Sanjana",
  "Shreya",
  "Sneha",
  "Srinivas",
  "Swathi",
  "Tarun",
  "Varun",
  "Vidya",
  "Zoya",
];

export const LAST_NAMES = [
  "Rao",
  "Reddy",
  "Sharma",
  "Varma",
  "Naidu",
  "Gupta",
  "Khan",
  "Chowdary",
  "Pillai",
  "Joshi",
  "Mehta",
  "Murthy",
  "Shetty",
  "Agarwal",
  "Desai",
  "Bose",
];

const BUILDERS = [
  "Banyan Crest Developers",
  "Lotus Arc Constructions",
  "Deccan Grove Builders",
  "Silver Fern Estates",
  "Granite Hill Projects",
];

type Spec = [
  name: string,
  type: PropertyType,
  locality: (typeof LOCALITIES)[number],
  priceLakh: number,
  areaSqft: number,
  bedrooms: number | null,
  status?: PropertyStatus,
];

const SPECS: Spec[] = [
  ["Banyan Heights 2BHK", "APARTMENT", "Kondapur", 78, 1180, 2],
  ["Lotus Arc Residency", "APARTMENT", "Gachibowli", 115, 1650, 3],
  ["Fern Skyline Towers", "APARTMENT", "Financial District", 165, 2100, 3],
  ["Deccan Grove Homes", "APARTMENT", "Kukatpally", 62, 1050, 2],
  ["Miyapur Meadows", "APARTMENT", "Miyapur", 48, 950, 2],
  ["Madhapur Courtyard", "APARTMENT", "Madhapur", 135, 1780, 3],
  ["Kokapet Lakeview", "APARTMENT", "Kokapet", 210, 2450, 4],
  ["Narsingi Orchard Flats", "APARTMENT", "Narsingi", 92, 1420, 3, "RESERVED"],
  ["Crest Compact Living", "APARTMENT", "Miyapur", 36, 720, 1],
  ["Granite Point Apartments", "APARTMENT", "Kondapur", 98, 1500, 3, "SOLD"],
  ["Silver Fern Villas", "VILLA", "Kokapet", 480, 4200, 4],
  ["Arc Garden Villas", "VILLA", "Gachibowli", 620, 4800, 5],
  ["Orchard Lane Villas", "VILLA", "Narsingi", 320, 3200, 4],
  ["Granite Ridge Villas", "VILLA", "Financial District", 790, 5600, 5],
  ["Palm Court Villa", "VILLA", "Kondapur", 260, 2900, 3, "RESERVED"],
  ["Tulip Independent House", "INDEPENDENT_HOUSE", "Kukatpally", 145, 2200, 3],
  ["Jasmine Corner House", "INDEPENDENT_HOUSE", "Miyapur", 105, 1800, 3],
  ["Neem Street Duplex", "INDEPENDENT_HOUSE", "Madhapur", 240, 2700, 4],
  ["Gulmohar House", "INDEPENDENT_HOUSE", "Narsingi", 185, 2400, 3, "SOLD"],
  ["Kokapet Ridge Plot", "RESIDENTIAL_PLOT", "Kokapet", 175, 2700, null],
  ["Green Acre Plot", "RESIDENTIAL_PLOT", "Narsingi", 85, 1800, null],
  ["Fern Business Suite", "COMMERCIAL", "Financial District", 310, 2600, null],
  ["Madhapur Retail Front", "COMMERCIAL", "Madhapur", 195, 1400, null, "RESERVED"],
  ["Kukatpally Office Floor", "COMMERCIAL", "Kukatpally", 130, 1600, null, "INACTIVE"],
];

const TYPE_DETAILS: Record<PropertyType, { image: string; amenities: string[]; summary: string }> =
  {
    APARTMENT: {
      image: "apartment",
      amenities: [
        "Lift",
        "Covered parking",
        "Power backup",
        "Clubhouse",
        "Gym",
        "Children's play area",
      ],
      summary: "Gated community apartment",
    },
    VILLA: {
      image: "villa",
      amenities: ["Private garden", "Two-car parking", "Clubhouse", "Swimming pool", "Security"],
      summary: "Villa in a gated enclave",
    },
    INDEPENDENT_HOUSE: {
      image: "independent-house",
      amenities: ["Terrace", "Car parking", "Borewell", "Power backup"],
      summary: "Independent house on its own plot",
    },
    RESIDENTIAL_PLOT: {
      image: "residential-plot",
      amenities: ["Compound wall", "Blacktop road", "Water connection", "Street lighting"],
      summary: "Residential plot in a planned layout",
    },
    COMMERCIAL: {
      image: "commercial",
      amenities: ["Lift", "Visitor parking", "Power backup", "Fire safety system"],
      summary: "Commercial space on a main road",
    },
  };

export const PROPERTIES = SPECS.map(
  ([name, type, location, priceLakh, areaSqft, bedrooms, status = "AVAILABLE"], index) => {
    const details = TYPE_DETAILS[type];
    return {
      id: `prop_${String(index + 1).padStart(2, "0")}`,
      name,
      type,
      location,
      city: "Hyderabad",
      builder: BUILDERS[index % BUILDERS.length]!,
      price: priceLakh * 100_000,
      areaSqft,
      bedrooms,
      bathrooms: bedrooms,
      status,
      description: `${details.summary} in ${location}. Fictional listing for demonstration.`,
      amenities: details.amenities,
      imageRef: `/images/properties/${details.image}.svg`,
    };
  },
);

export const REQUIREMENTS = [
  "Prefers an east-facing unit.",
  "Wants to be close to the office commute route.",
  "Needs two covered parking slots.",
  "Looking for a ready-to-move property.",
  "Schools nearby are a priority.",
  "Open to under-construction options with a clear handover date.",
];

export const NOTE_BODIES = [
  "Spoke on phone. Customer wants to see options on the weekend.",
  "Budget is firm; asked for properties within the stated range.",
  "Family will join for the site visit.",
  "Customer is comparing with another project in the same locality.",
  "Asked about home loan paperwork and timelines.",
  "Prefers a higher floor with good ventilation.",
  "Requested the floor plan before visiting.",
  "Decision expected after discussing with family.",
];

export const FOLLOW_UP_NOTES = [
  "Confirm budget and preferred locality.",
  "Share the shortlisted properties.",
  "Check availability for a site visit.",
  "Discuss price and payment schedule.",
  "Collect feedback after the visit.",
];

export const VISIT_FEEDBACK = [
  "Liked the layout; wants to discuss price.",
  "Location works, but the unit felt small.",
  "Happy with amenities; bringing family next time.",
  "Wants to compare one more option before deciding.",
];

export const LOST_REASONS = [
  "Bought from another agency",
  "Budget does not match available options",
  "Postponed the purchase",
  "Preferred a different locality",
  "Stopped responding",
];
