const Booking = require("../models/bookingModel");
const Payment = require("../models/paymentModel");
const Property = require("../models/propertyModel");

// ── STEP 1: Initiate Mock Payment ─────────────────────────────────────────────
// POST /payment/initiate
const initiatePayment = async (req, res) => {
  try {
    const { propertyId, checkIn, checkOut, guestsCount, paymentType = "full" } = req.body;
    const guestId = req.user._id || req.user.id;

    // 1. fetch property
    const property = await Property.findById(propertyId);
    if (!property)
      return res.status(404).json({ message: "Property not found" });

    // 2. calculate nights + total
    const nights = Math.ceil(
      (new Date(checkOut) - new Date(checkIn)) / (1000 * 60 * 60 * 24)
    );
    if (nights <= 0)
      return res.status(400).json({ message: "Invalid dates" });

    const totalPrice = nights * property.pricePerNight;

    // 3. calculate amount based on paymentType
    let amountToPay;
    if (paymentType === "full") {
      amountToPay = Math.round(totalPrice * 0.95); // 5% discount
    } else {
      amountToPay = Math.round(totalPrice * 0.30); // 30% advance
    }

    // 4. create booking as "pending"
    const booking = await Booking.create({
      property:   propertyId,
      guest:      guestId,
      host:       property.host,
      checkIn,
      checkOut,
      guestsCount,
      totalPrice,
      status:     "pending",
    });

    // 5. create pending Payment record
    await Payment.create({
      booking:       booking._id,
      guest:         guestId,
      host:          property.host,
      amount:        amountToPay,
      paymentStatus: "pending",
      paymentMethod: "upi",
    });

    res.status(200).json({
      success:       true,
      bookingId:     booking._id,
      amount:        amountToPay,
      propertyTitle: property.title,
    });

  } catch (error) {
    console.log("PAYMENT INITIATE ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// ── STEP 2: Mock Verify — directly confirm booking ───────────────────────────
// POST /payment/verify
const verifyPayment = async (req, res) => {
  try {
    const { bookingId } = req.body;

    // directly confirm booking + payment
    await Booking.findByIdAndUpdate(bookingId, { status: "confirmed" });
    await Payment.findOneAndUpdate(
      { booking: bookingId },
      { paymentStatus: "paid" }
    );

    res.status(200).json({ success: true, bookingId });

  } catch (error) {
    console.log("PAYMENT VERIFY ERROR:", error.message);
    res.status(500).json({ message: error.message });
  }
};

module.exports = { initiatePayment, verifyPayment };