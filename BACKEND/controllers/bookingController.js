const Booking = require("../models/Booking");
const Room = require("../models/Room");
const Customer = require("../models/Customer");

exports.createBooking = async (req, res) => {
  try {
    const { room, customer, checkInDate, checkOutDate } = req.body;

    const roomDoc = await Room.findById(room);
    if (!roomDoc) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }
    if (roomDoc.status === "Maintenance") {
      return res
        .status(400)
        .json({ success: false, message: "Room is under maintenance" });
    }

    const customerDoc = await Customer.findById(customer);
    if (!customerDoc) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }

    const inDate = new Date(checkInDate);
    const outDate = new Date(checkOutDate);
    const nights = Math.ceil((outDate - inDate) / (1000 * 60 * 60 * 24));
    if (isNaN(nights) || nights <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid check-in or check-out date" });
    }

    // Overlapping active booking check
    const overlap = await Booking.findOne({
      room,
      status: "Booked",
      checkInDate: { $lt: outDate },
      checkOutDate: { $gt: inDate },
    });
    if (overlap) {
      return res
        .status(409)
        .json({ success: false, message: "Room is already booked for these dates" });
    }

    const totalAmount =
      req.body.totalAmount !== undefined
        ? req.body.totalAmount
        : nights * roomDoc.pricePerNight;

    const booking = await Booking.create({
      room,
      customer,
      checkInDate: inDate,
      checkOutDate: outDate,
      totalAmount,
      status: "Booked",
    });

    const populated = await booking.populate([
      { path: "room", select: "roomNumber roomType pricePerNight status" },
      { path: "customer", select: "fullName email phone" },
    ]);

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("room", "roomNumber roomType pricePerNight status")
      .populate("customer", "fullName email phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate("room", "roomNumber roomType pricePerNight status")
      .populate("customer", "fullName email phone");

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }
    res.json({ success: true, data: booking });
  } catch (err) {
    res.status(400).json({ success: false, message: "Invalid booking ID" });
  }
};

exports.getBookingsByCustomer = async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.params.customerId })
      .populate("room", "roomNumber roomType pricePerNight status")
      .populate("customer", "fullName email phone")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (err) {
    res.status(400).json({ success: false, message: "Invalid customer ID" });
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    if (booking.status === "Cancelled") {
      return res
        .status(400)
        .json({ success: false, message: "Booking is already cancelled" });
    }

    booking.status = "Cancelled";
    await booking.save();

    res.json({ success: true, message: "Booking cancelled", data: booking });
  } catch (err) {
    res.status(400).json({ success: false, message: "Invalid booking ID" });
  }
};
