import mongoose from "mongoose";

let connectPromise = null;
let warnedInMemory = false;

mongoose.connection.on("disconnected", () => {
  connectPromise = null;
});

export const connectDB = async () => {
  const uri = (process.env.MONGO_URI || process.env.MONGODB_CONNECTIONSTRING || "").trim();

  if (!uri) {
    if (!warnedInMemory) {
      warnedInMemory = true;
      console.log(
        "[FirstFeels] Chưa cấu hình MONGO_URI trong .env — đang chạy chế độ lưu trữ local/in-memory."
      );
    }
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    return true;
  }

  if (connectPromise && mongoose.connection.readyState === 2) {
    return connectPromise;
  }

  connectPromise = (async () => {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
      console.log("[FirstFeels] Đã kết nối MongoDB thành công!");
      return true;
    } catch (error) {
      console.error("[FirstFeels] Lỗi kết nối MongoDB:", error.message);
      connectPromise = null;
      return false;
    }
  })();

  return connectPromise;
};

export const isMongoConnected = () => mongoose.connection.readyState === 1;
