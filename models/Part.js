const mongoose = require("mongoose");

/**
 * Part Master Schema
 * Replaces PostgreSQL parts_master table
 */
const PartSchema = new mongoose.Schema(
  {
    part_no: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    part_desc: {
      type: String,
      required: true,
      trim: true
    }
  },
  {
    timestamps: true
  }
);

// Index for faster lookup by part number
PartSchema.index({ part_no: 1 });

module.exports = mongoose.model("Part", PartSchema);
