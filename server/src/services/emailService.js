import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import logger from '../utils/logger.js';
import { welcomeTemplate } from '../emails/welcome.js';
import { resetPasswordTemplate } from '../emails/resetPassword.js';
import { verificationTemplate } from '../emails/verification.js';
import { fileSharedTemplate } from '../emails/fileShared.js';

const transporter = nodemailer.createTransport({
  host: env.smtp.host,
  port: env.smtp.port,
  secure: env.smtp.port === 465,
  auth: { user: env.smtp.user, pass: env.smtp.pass },
});

const sendMail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      html,
    });
    logger.info(`Email sent to ${to}: ${subject}`);
  } catch (error) {
    logger.error(`Email failed to ${to}:`, error.message);
    throw error;
  }
};

export const emailService = {
  sendWelcome: (user) =>
    sendMail({
      to: user.email,
      subject: 'Welcome to CloudVault',
      html: welcomeTemplate(user.name, env.clientUrl),
    }),

  sendVerification: (user, token) =>
    sendMail({
      to: user.email,
      subject: 'Verify your CloudVault account',
      html: verificationTemplate(user.name, `${env.clientUrl}/verify-email?token=${token}`),
    }),

  sendPasswordReset: (user, token) =>
    sendMail({
      to: user.email,
      subject: 'Reset your CloudVault password',
      html: resetPasswordTemplate(user.name, `${env.clientUrl}/reset-password?token=${token}`),
    }),

  sendFileShared: (email, sharerName, fileName, shareUrl) =>
    sendMail({
      to: email,
      subject: `${sharerName} shared a file with you`,
      html: fileSharedTemplate(sharerName, fileName, shareUrl),
    }),

  sendUploadNotification: (user, fileName) =>
    sendMail({
      to: user.email,
      subject: 'File uploaded successfully',
      html: fileSharedTemplate(user.name, fileName, `${env.clientUrl}/files`),
    }),
};
