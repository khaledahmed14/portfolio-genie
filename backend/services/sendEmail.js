const nodemailer = require("nodemailer");
const AppError = require("../utils/appError");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendEmail = async ({ to, subject, html, text, signal }) => {
  if (signal?.aborted) {
    throw new AppError("Email request was aborted", 499);
  }

  let abortHandler;

  try {
    const sendPromise = transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
      text,
    });

    const result = signal
      ? await Promise.race([
          sendPromise,
          new Promise((resolve, reject) => {
            abortHandler = () => {
              reject(new AppError("Email request was aborted", 499));
            };

            signal.addEventListener("abort", abortHandler, { once: true });

            if (signal.aborted) {
              abortHandler();
            }
          }),
        ])
      : await sendPromise;

    return result;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError("Failed to send email", 502);
  } finally {
    if (abortHandler) {
      signal.removeEventListener("abort", abortHandler);
    }
  }
};

module.exports = sendEmail;
