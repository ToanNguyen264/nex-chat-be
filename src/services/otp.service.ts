import Redis from "ioredis";
import { redisConnectionOptions } from "../configs/redis";

const redis = new Redis(redisConnectionOptions);

const OTP_EXPIRE_SECONDS = 300; // 5 phút
const COOLDOWN_SECONDS = 60; // 60 giây chờ gửi lại

export interface PendingRegisterUser {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    userName: string;
    phoneNumber: string | null;
}

// 1. Tạo mã OTP ngẫu nhiên 6 chữ số
export const generateOtp = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// 2. Lưu mã OTP + thông tin đăng ký tạm vào Redis (hạn 5 phút)
export const saveRegisterOtp = async (
    email: string,
    otp: string,
    pendingUser: PendingRegisterUser
) => {
    const cleanEmail = email.toLowerCase().trim();
    const otpKey = `otp:register:${cleanEmail}`;
    const cooldownKey = `otp:cooldown:${cleanEmail}`;

    // Kiểm tra có đang trong thời gian chờ 60s không
    const waitSeconds = await redis.ttl(cooldownKey);
    if (waitSeconds > 0) {
        return { success: false, waitSeconds };
    }

    // Lưu OTP + thông tin user vào Redis trong 5 phút
    const data = JSON.stringify({ otp, pendingUser });
    await redis.set(otpKey, data, "EX", OTP_EXPIRE_SECONDS);

    // Khóa gửi lại trong 60 giây
    await redis.set(cooldownKey, "1", "EX", COOLDOWN_SECONDS);

    return { success: true, waitSeconds: 0 };
};

// 3. Kiểm tra mã OTP người dùng nhập
export const verifyRegisterOtp = async (email: string, otp: string) => {
    const cleanEmail = email.toLowerCase().trim();
    const otpKey = `otp:register:${cleanEmail}`;
    const cooldownKey = `otp:cooldown:${cleanEmail}`;

    const rawData = await redis.get(otpKey);
    if (!rawData) {
        return { success: false, message: "Mã OTP đã hết hạn hoặc không tồn tại" };
    }

    const saved = JSON.parse(rawData);
    if (saved.otp !== otp.trim()) {
        return { success: false, message: "Mã OTP không chính xác" };
    }

    // Đúng mã -> xóa khỏi Redis để không dùng lại lần 2
    await redis.del(otpKey);
    await redis.del(cooldownKey);

    return {
        success: true,
        pendingUser: saved.pendingUser as PendingRegisterUser,
    };
};
