// UI-6.1: This is the car listing code
// This file has no server code, so both the form (browser) and the server can use it.

export const CATEGORIES = ["Compact", "Sedan", "SUV", "Truck", "Van", "Luxury"] as const;
export const TRANSMISSIONS = ["Automatic", "Manual"] as const;

export type NewCar = {
  make: string;
  model: string;
  year: number;
  category: (typeof CATEGORIES)[number];
  transmission: (typeof TRANSMISSIONS)[number];
  seats: number;
  dailyRate: number;
  imageUrl: string;
  description: string;
};

export type CarFieldErrors = Partial<Record<keyof NewCar, string>>;

// Checks the form. Returns either the cleaned-up car or a message for each bad field.
export function validateCar(
  form: Record<string, string>,
): { car: NewCar; errors?: undefined } | { car?: undefined; errors: CarFieldErrors } {
  const errors: CarFieldErrors = {};
  const text = (name: string) => (form[name] ?? "").trim();

  const make = text("make");
  const model = text("model");
  const year = Number(text("year"));
  const seats = Number(text("seats"));
  const dailyRate = Number(text("dailyRate"));
  const category = text("category");
  const transmission = text("transmission");
  const imageUrl = text("imageUrl");
  const description = text("description");
  const maxYear = new Date().getFullYear() + 1;

  if (!make) errors.make = "Enter the car's make (e.g. Toyota).";
  else if (make.length > 40) errors.make = "Make must be 40 characters or less.";
  if (!model) errors.model = "Enter the car's model (e.g. Corolla).";
  else if (model.length > 40) errors.model = "Model must be 40 characters or less.";
  if (!text("year") || !Number.isInteger(year) || year < 1990 || year > maxYear)
    errors.year = `Year must be between 1990 and ${maxYear}.`;
  if (!CATEGORIES.includes(category as NewCar["category"])) errors.category = "Pick a category.";
  if (!TRANSMISSIONS.includes(transmission as NewCar["transmission"]))
    errors.transmission = "Pick a transmission.";
  if (!text("seats") || !Number.isInteger(seats) || seats < 2 || seats > 15)
    errors.seats = "Seats must be between 2 and 15.";
  if (!text("dailyRate") || !Number.isFinite(dailyRate) || dailyRate <= 0 || dailyRate > 2000)
    errors.dailyRate = "Daily rate must be more than $0 and at most $2000.";
  if (imageUrl && !/^https?:\/\/\S+$/i.test(imageUrl))
    errors.imageUrl = "Photo link must start with http:// or https://";
  if (description.length > 500) errors.description = "Description must be 500 characters or less.";

  if (Object.keys(errors).length > 0) return { errors };
  return {
    car: {
      make,
      model,
      year,
      category: category as NewCar["category"],
      transmission: transmission as NewCar["transmission"],
      seats,
      dailyRate: Math.round(dailyRate * 100) / 100,
      imageUrl,
      description,
    },
  };
}