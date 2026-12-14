const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const configured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

let cloudinary = null;
if (configured) {
  cloudinary = require("cloudinary").v2;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const IMAGE_EXT = [".png", ".jpg", ".jpeg", ".webp", ".gif"];

async function saveFile(file, folder) {
  const ext = path.extname(file.originalname).toLowerCase();
  const id = crypto.randomBytes(8).toString("hex");

  if (cloudinary) {
    const isImage = IMAGE_EXT.includes(ext);
    // documents are stored as "raw" with the extension kept, so they open correctly
    const options = isImage
      ? { folder, resource_type: "image" }
      : { folder, resource_type: "raw", public_id: `${id}${ext}` };
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(options, (err, r) => (err ? reject(err) : resolve(r)))
        .end(file.buffer);
    });
    return { fileUrl: result.secure_url, publicId: result.public_id, resourceType: result.resource_type };
  }

  if (process.env.NODE_ENV === "production") {
    const err = new Error("File storage isn't configured on the server");
    err.status = 503;
    throw err;
  }

  const dir = path.join(__dirname, "..", "uploads", folder);
  fs.mkdirSync(dir, { recursive: true });
  const name = `${Date.now()}-${id}${ext}`;
  fs.writeFileSync(path.join(dir, name), file.buffer);
  return { fileUrl: `uploads/${folder}/${name}`, publicId: "", resourceType: "local" };
}

async function deleteFile(item) {
  try {
    if (!item) return;
    if (item.resourceType === "local") {
      if (item.fileUrl && item.fileUrl.startsWith("uploads/") && !item.fileUrl.includes("..")) {
        fs.unlink(path.join(__dirname, "..", item.fileUrl), () => {});
      }
      return;
    }
    if (cloudinary && item.publicId) {
      await cloudinary.uploader.destroy(item.publicId, { resource_type: item.resourceType || "image" });
    }
  } catch (err) {
    console.warn("Could not delete a stored file:", err.message);
  }
}

module.exports = { saveFile, deleteFile };