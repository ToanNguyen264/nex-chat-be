import "dotenv/config";
import nodemailer from "nodemailer";

const mailUser = process.env.MAIL_USER;
const mailPass = process.env.MAIL_PASS;

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: mailUser,
        pass: mailPass,
    },
});

export const sendRegisterOtpEmail = async (
    toEmail: string,
    otpCode: string
) => {
    if (!mailUser || !mailPass) {
        throw new Error("MAIL_USER or MAIL_PASS is missing in .env");
    }

    await transporter.sendMail({
        from: `"Nex Chat" <${mailUser}>`,
        to: toEmail,
        subject: "Mã xác thực đăng ký Nex Chat",
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
                <h2 style="color: #4648d4; margin-top: 0;">Xác thực tài khoản Nex Chat</h2>
                <p>Mã OTP đăng ký của bạn là:</p>
                <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #111827; padding: 12px 0;">
                    ${otpCode}
                </div>
                <p style="color: #6b7280; font-size: 13px;">Mã có hiệu lực trong <b>5 phút</b>. Không chia sẻ mã này cho bất kỳ ai.</p>
            </div>
        `,
    });
};
