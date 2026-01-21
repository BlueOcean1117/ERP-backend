const mongoose = require("mongoose");

const ShipmentSchema = new mongoose.Schema(
  {
    enquiry_no: String,
    ff: String,
    customer: String,
    invoice_no: String,
    invoice_date: Date,

    part_no: String,
    part_desc: String,
    part_qty: Number,

    box_size: String,
    net_wt: Number,
    gross_wt: Number,
    package_type: String,

    mode: String,
    dispatch_date: Date,
    incoterm: String,

    sb_no: String,
    sb_date: Date,

    etd: Date,
    bl_no: String,
    container_no: String,
    eta: Date,
    final_delivery: Date,

    total_cost: Number,

    status: { type: String, default: "ACTIVE" },
    delivery_status: { type: String, default: "IN_PROCESS" },

    manual_desc: String,

    label_files: [String],
    label_urls: [String],

    notify_email: String,
    email_message: String
  },
  { timestamps: true }
);

module.exports = mongoose.model("Shipment", ShipmentSchema);
