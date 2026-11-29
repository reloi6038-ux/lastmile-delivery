// src/validators/riderValidator.js
// express-validator chains for rider endpoints.

const { body, param } = require("express-validator");
const { RIDER_AVAILABILITY } = require("../constants/status");

const updateProfile = [
  body("serviceArea")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 120 })
    .withMessage("Service area must be up to 120 characters"),

  body("vehicle").optional().isObject().withMessage("Vehicle must be an object"),

  body("vehicle.type")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 40 })
    .withMessage("Vehicle type must be up to 40 characters"),

  body("vehicle.model")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 60 })
    .withMessage("Vehicle model must be up to 60 characters"),

  body("vehicle.registrationNumber")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 30 })
    .withMessage("Vehicle registration must be up to 30 characters"),
];

const setAvailability = [
  body("availability")
    .isString()
    .isIn(Object.values(RIDER_AVAILABILITY))
    .withMessage("availability must be one of: " + Object.values(RIDER_AVAILABILITY).join(", ")),
];

const uploadDocument = [
  body("type")
    .isString()
    .isIn(["nin", "drivers_license", "vehicle_registration", "other"])
    .withMessage("Invalid document type"),
];

const verifyRider = [
  body("decision")
    .isString()
    .isIn(["approved", "rejected"])
    .withMessage("decision must be 'approved' or 'rejected'"),
  body("notes")
    .optional()
    .isString()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Notes must be up to 500 characters"),
];

const riderIdParam = [param("id").isMongoId().withMessage("Invalid rider id")];

module.exports = {
  updateProfile,
  setAvailability,
  uploadDocument,
  verifyRider,
  riderIdParam,
};