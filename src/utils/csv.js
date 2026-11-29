// src/utils/csv.js
// Streaming CSV response helper. Rows are pushed as they arrive.
// Dates are formatted as ISO strings; ObjectIds are stringified.

const { stringify } = require("csv-stringify");

function coerce(value) {
  if (value === undefined || value === null) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object" && value.toString) {
    // ObjectId, Buffer, etc. → string
    return value.toString();
  }
  return value;
}

async function streamCsv(res, { filename, columns, rows }) {
  const safeFilename = String(filename).replace(/[^A-Za-z0-9._-]/g, "_");
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="' + safeFilename + '"');
  res.setHeader("Cache-Control", "no-store");

  const stringifier = stringify({
    header: true,
    columns: columns.map((c) => ({ key: c.key, header: c.header })),
  });
  stringifier.pipe(res);

  try {
    for await (const row of rows) {
      const flat = {};
      for (const col of columns) {
        let value = row;
        for (const part of col.key.split(".")) {
          if (value == null) break;
          value = value[part];
        }
        flat[col.key] = coerce(value);
      }
      if (!stringifier.write(flat)) {
        await new Promise((resolve) => stringifier.once("drain", resolve));
      }
    }
    stringifier.end();
  } catch (err) {
    stringifier.destroy(err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "CSV export failed" });
    }
  }
}

module.exports = { streamCsv };