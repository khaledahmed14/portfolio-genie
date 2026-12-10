const nodemailer = require("nodemailer");
const config = require("../config/env");
const AppError = require("../utils/appError");

const smtpHost = config.smtp?.host || process.env.SMTP_HOST;
const smtpPort = Number(config.smtp?.port || process.env.SMTP_PORT) || 587;
const smtpUser = config.smtp?.user || process.env.SMTP_USER;
const smtpPass = config.smtp?.pass || process.env.SMTP_PASS;
const smtpFrom = config.smtp?.from || process.env.SMTP_FROM || smtpUser;

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpPort === 465,
  connectionTimeout: 15_000,
  socketTimeout: 20_000,
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
});

const sendEmail = async ({ to, subject, html, text, signal }) => {
  if (signal?.aborted) {
    throw new AppError("Email request was aborted", 499);
  }

  let abortHandler;

  try {
    const sendPromise = transporter.sendMail({
      from: smtpFrom,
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

    console.error("[sendEmail] delivery error details:", {
      message: error?.message,
      code: error?.code,
      response: error?.response,
      responseCode: error?.responseCode,
      command: error?.command,
    });

    throw new AppError("Failed to send email", 502);
  } finally {
    if (abortHandler) {
      signal.removeEventListener("abort", abortHandler);
    }
  }
};

module.exports = sendEmail;