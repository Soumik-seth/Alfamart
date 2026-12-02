
import nodemailer from "nodemailer";

const email = process.env.SMTP_EMAIL;
const appPassword = process.env.SMTP_APP_PASSWORD;

if (!email || !appPassword) {
  throw new Error("Gmail SMTP environment variables are missing");
}

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: email,
    pass: appPassword,
  },
});

export async function sendOtpEmail(
  recipientEmail: string,
  otp: string
) {
  const result = await transporter.sendMail({
    from: `"AlfaMart" <${email}>`,
    to: recipientEmail,
    subject: "AlfaMart - Password Reset OTP",
    text: `Your AlfaMart password reset OTP is ${otp}. It is valid for 5 minutes. Do not share this OTP with anyone.`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto; padding: 25px; border: 1px solid #e5e5e5; border-radius: 12px;">
        <h2 style="color: #246b3b;">AlfaMart</h2>
        <h3>Password Reset Request</h3>
        <p>Use the following OTP to reset your password:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 10px; color: #246b3b; padding: 15px 0;">
          ${otp}
        </div>
        <p>This OTP is valid for <strong>5 minutes</strong>.</p>
        <p style="color: #777;">If you did not request a password reset, please ignore this email.</p>
        <hr />
        <p style="color: #777; font-size: 12px;">AlfaMart - Organic & More</p>
      </div>
    `,
  });

  return result;
}
