const assert = require("assert");
const fs = require("fs");
const path = require("path");

describe("Azure file metadata", () => {
  it("stores file metadata as a JSON array", () => {
    const filePath = path.join(__dirname, "..", "filesData.json");
    const metadata = JSON.parse(fs.readFileSync(filePath, "utf8"));

    assert(Array.isArray(metadata));
  });
});
