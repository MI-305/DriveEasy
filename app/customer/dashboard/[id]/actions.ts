"use server";

import { redirect } from "next/navigation";
import { readSessionCookie } from "@/app/lib/session";
import { isLocation } from "@/app/lib/locations";
import { todayInToronto, validateBookingDates, type BookingFieldErrors } from "@/app/lib/booking-rules";
import {
  BookingError,
  cancelPendingBooking,
  createPendingBooking,
  deliverBookingCode,
} from "@/app/lib/bookings";

export type BookingFormState = {
  message: string;
  errors: BookingFieldErrors;
  values: Record<string, string>;
  attempt: number; // changes every submit so the form redraws with the right values
};

// UA-2.2: runs on the server when a customer presses BOOK THIS CAR. carId is bound in by the form.
export async function startBookingAction(
  carId: string,
  prev: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const customer = await readSessionCookie("customer");
  if (!customer) redirect("/customer/login");

  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") values[key] = value;
  }
  const failed = (message: string, errors: BookingFieldErrors = {}): BookingFormState => ({
    message,
    errors,
    values,
    attempt: prev.attempt + 1,
  });

  const checked = validateBookingDates(values, todayInToronto());
  const dropoffLocation = values.dropoffLocation ?? "";
  const errors: BookingFieldErrors = {
    ...checked.errors,
    ...(isLocation(dropoffLocation) ? {} : { dropoffLocation: "Choose a drop-off location." }),
  };
  if (!checked.dates || Object.keys(errors).length > 0) return failed("Please fix the highlighted fields.", errors);

  let bookingId: string;
  try {
    const { booking, code } = await createPendingBooking({
      customerUsername: customer.username,
      carId,
      ...checked.dates,
      dropoffLocation,
    });
    bookingId = booking.id;

    try {
      await deliverBookingCode(booking, code);
    } catch (error) {
      await cancelPendingBooking(booking.id); // don't hold the car if the code can't be sent
      throw error;
    }
  } catch (error) {
    if (error instanceof BookingError) return failed(error.message);
    console.error("Booking error:", error);
    return failed("Could not start the booking. Please try again.");
  }

  // UA-2.3: go enter the emailed code.
  redirect(`/customer/bookings/${bookingId}`);
}