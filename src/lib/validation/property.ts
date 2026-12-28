import { z } from "zod";
import { PROPERTY_STATUSES, PROPERTY_TYPES } from "@/types/enums";
import {
  archivedQuery,
  money,
  multi,
  optionalText,
  orderQuery,
  pageQuery,
  requiredText,
  searchQuery,
} from "./common";

const rooms = z.number().int().min(0).max(50).nullish();

const propertyShape = {
  name: requiredText("Name"),
  type: z.enum(PROPERTY_TYPES, { error: "Choose a property type" }),
  location: requiredText("Location", 120),
  city: requiredText("City", 80),
  builder: requiredText("Builder", 120),
  price: money.min(1, "Price must be above zero"),
  areaSqft: z
    .number({ error: "Enter the area in square feet" })
    .int("Enter whole square feet")
    .min(1, "Area must be above zero")
    .max(10_000_000),
  bedrooms: rooms,
  bathrooms: rooms,
  status: z.enum(PROPERTY_STATUSES, { error: "Choose a status" }),
  description: z.string().trim().max(4000),
  amenities: z.array(requiredText("Amenity", 60)).max(30),
  /** A local path such as /images/properties/villa.svg. Remote links are not allowed. */
  imageRef: optionalText(200).refine(
    (value) => !value || (value.startsWith("/") && !value.startsWith("//")),
    "Use a local image path",
  ),
};

export const propertyCreateSchema = z.strictObject(propertyShape);
export const propertyUpdateSchema = z.strictObject(propertyShape).partial();

export const PROPERTY_SORT_FIELDS = ["createdAt", "name", "price", "areaSqft"] as const;

export const propertyListQuerySchema = z.strictObject({
  q: searchQuery,
  type: multi(z.enum(PROPERTY_TYPES)),
  status: multi(z.enum(PROPERTY_STATUSES)),
  location: searchQuery,
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  archived: archivedQuery,
  sort: z.enum(PROPERTY_SORT_FIELDS).optional(),
  order: orderQuery,
  ...pageQuery,
});

export type PropertyCreateInput = z.input<typeof propertyCreateSchema>;
export type PropertyUpdateInput = z.input<typeof propertyUpdateSchema>;
export type PropertyListQuery = z.output<typeof propertyListQuerySchema>;
