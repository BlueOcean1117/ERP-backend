const XLSX = require("xlsx");
const fs = require("fs");
const nodemailer = require("nodemailer");
const Shipment = require("../models/Shipment");
const Part = require("../models/Part");

/* =======================
   MAIL CONFIG
======================= */
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS
  }
});

/* =======================
   CREATE SHIPMENT
======================= */
exports.create = async (req, res) => {
  try {
    const data = { ...req.body };

    ["part_qty", "net_wt", "gross_wt", "total_cost"].forEach(f => {
      if (data[f] !== undefined && data[f] !== "")
        data[f] = Number(data[f]);
    });

    if (data.part_no && data.part_desc) {
      await Part.updateOne(
        { part_no: data.part_no },
        { part_desc: data.part_desc },
        { upsert: true }
      );
    }

    const shipment = await Shipment.create({
      ...data,
      status: "ACTIVE",
      delivery_status: "IN_PROCESS"
    });

    res.json({ id: shipment._id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create shipment" });
  }
};

/* =======================
   UPDATE SHIPMENT
======================= */

exports.update = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id === "undefined") {
      return res.status(400).json({ message: "Invalid shipment ID" });
    }

    // clean empty strings
    const data = {};
    Object.keys(req.body).forEach(key => {
      data[key] = req.body[key] === "" ? null : req.body[key];
    });

    const updated = await Shipment.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Shipment not found" });
    }

    res.json({ success: true, shipment: updated });

  } catch (err) {
    console.error("UPDATE ERROR:", err);
    res.status(500).json({ message: "update failed", error: err.message });
  }
};


/* =======================
   GET ONE
======================= */
exports.get = async (req, res) => {
  try {
    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) return res.status(404).json(null);
    res.json(shipment);
  } catch (err) {
    res.status(500).json({ message: "fetch failed" });
  }
};

/* =======================
   LIST
======================= */
exports.list = async (_, res) => {
  try {
    const shipments = await Shipment.find()
      .sort({ createdAt: -1 })
      .limit(500);
    res.json(shipments);
  } catch (err) {
    res.status(500).json({ message: "list failed" });
  }
};

/* =======================
   BULK UPLOAD (EXCEL)
======================= */
exports.bulkUpload = async (req, res) => {
  try {
    const workbook = XLSX.readFile(req.file.path);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet);

    await Shipment.insertMany(
      rows.map(r => ({
        ...r,
        status: "ACTIVE",
        delivery_status: "IN_PROCESS"
      }))
    );

    fs.unlinkSync(req.file.path);
    res.json({ success: true, inserted: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Bulk upload failed" });
  }
};

/* =======================
   DELIVERY STATUS
======================= */
exports.updateDeliveryStatus = async (req, res) => {
  await Shipment.findByIdAndUpdate(req.params.id, {
    delivery_status: req.body.delivery_status
  });
  res.json({ success: true });
};

/* =======================
   STATUS UPDATE
======================= */
exports.updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updated = await Shipment.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    res.json({ success: true, shipment: updated });
  } catch (err) {
    res.status(500).json({ message: "status update failed" });
  }
};

/* =======================
   MANUAL DESC
======================= */
exports.updateManualDesc = async (req, res) => {
  await Shipment.findByIdAndUpdate(req.params.id, {
    manual_desc: req.body.manual_desc
  });
  res.json({ success: true });
};

/* =======================
   DASHBOARD
======================= */
exports.dashboard = async (_, res) => {
  try {
    const totalShipments = await Shipment.countDocuments();

    const modeWise = await Shipment.aggregate([
      { $group: { _id: "$mode", count: { $sum: 1 } } },
      { $project: { mode: "$_id", count: 1, _id: 0 } }
    ]);

    const statusWise = await Shipment.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { status: "$_id", count: 1, _id: 0 } }
    ]);

    res.json({ totalShipments, modeWise, statusWise });
  } catch (err) {
    res.status(500).json({ message: "Dashboard fetch failed" });
  }
};

/* =======================
   SEND MAIL
======================= */
exports.sendTrackingMail = async (req, res) => {
  try {
    const { notify_email, bl_no, container_no, etd, eta, email_message } =
      req.body;

    await transporter.sendMail({
      from: process.env.MAIL_USER,
      to: notify_email,
      subject: "Shipment Tracking Update",
      html: `
        <p><b>BL No:</b> ${bl_no}</p>
        <p><b>Container No:</b> ${container_no}</p>
        <p><b>ETD:</b> ${etd}</p>
        <p><b>ETA:</b> ${eta}</p>
        <p>${email_message || ""}</p>
      `
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false });
  }
};
