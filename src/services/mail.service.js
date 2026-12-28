import { env } from "../config/env.js";
import nodemailer from "nodemailer";
const mail = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;
export async function send(user, url, subject) {
  if (mail)
    await mail.sendMail({
      from: env.MAIL_FROM,
      to: user.email,
      subject,
      text:
        subject + "\n" + url + "\nIgnore this email if you did not request it.",
    });
  else console.log("Development mailbox:", subject, url);
}
