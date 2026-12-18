import mongoose from "mongoose";

const revokedTokenSchema = new mongoose.Schema({
  jti: {
    type: String,
    required: true,
    unique: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 },
  },
});

const RevokedToken =
  mongoose.models.RevokedToken ||
  mongoose.model("RevokedToken", revokedTokenSchema);

const memoryRevokedJtis = new Map();

const pruneMemoryRevoked = (now = Date.now()) => {
  if (memoryRevokedJtis.size < 2000) return;
  for (const [key, expMs] of memoryRevokedJtis) {
    if (expMs <= now) memoryRevokedJtis.delete(key);
  }
};

export const revokeJti = async (jti, expiresAt = null) => {
  const cleanJti = String(jti || "").trim();
  if (!cleanJti) return;

  const fallbackMs = Date.now() + 14 * 24 * 60 * 60 * 1000;
  const expDate =
    expiresAt instanceof Date && !Number.isNaN(expiresAt.getTime())
      ? expiresAt
      : new Date(fallbackMs);

  if (mongoose.connection.readyState === 1) {
    await RevokedToken.updateOne(
      { jti: cleanJti },
      { $set: { expiresAt: expDate } },
      { upsert: true }
    );
    return;
  }

  pruneMemoryRevoked();
  memoryRevokedJtis.set(cleanJti, expDate.getTime());
};

export const isJtiRevoked = async (jti) => {
  const cleanJti = String(jti || "").trim();
  if (!cleanJti) return false;

  if (mongoose.connection.readyState === 1) {
    const found = await RevokedToken.exists({
      jti: cleanJti,
      expiresAt: { $gt: new Date() },
    });
    return Boolean(found);
  }

  const expMs = memoryRevokedJtis.get(cleanJti);
  if (!expMs) return false;
  if (expMs <= Date.now()) {
    memoryRevokedJtis.delete(cleanJti);
    return false;
  }
  return true;
};

export default RevokedToken;
