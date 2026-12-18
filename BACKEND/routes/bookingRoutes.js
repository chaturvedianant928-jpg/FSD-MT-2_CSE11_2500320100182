const express = require("express");
const router = express.Router();
const {
  createBooking,
  getAllBookings,
  getBookingById,
  getBookingsByCustomer,
  cancelBooking,
} = require("../controllers/bookingController");

router.post("/", createBooking);
router.get("/", getAllBookings);
router.get("/customer/:customerId", getBookingsByCustomer);
router.get("/:id", getBookingById);
router.put("/:id/cancel", cancelBooking);

module.exports = router;
