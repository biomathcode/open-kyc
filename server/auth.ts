import { betterAuth } from 'better-auth'
import { magicLink } from 'better-auth/plugins'
import nodemailer from 'nodemailer'
import { pool } from './db/index.js'
import { config } from './config.js'
export async function sendEmail(to: string, subject: string, text: string) {
  if (!process.env.SMTP_URL)
    throw new Error('Email is not configured. Set SMTP_URL and SMTP_FROM.')
  await nodemailer
    .createTransport(process.env.SMTP_URL)
    .sendMail({
      from: process.env.SMTP_FROM || 'OpenKYC <noreply@localhost>',
      to,
      subject,
      text,
    })
}
export const auth = betterAuth({
  database: pool,
  baseURL: config.APP_URL,
  secret: config.BETTER_AUTH_SECRET,
  trustedOrigins: [config.APP_URL],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    sendResetPassword: async ({ user, url }) =>
      sendEmail(
        user.email,
        'Reset your OpenKYC password',
        `Reset your password: ${url}`,
      ),
  },
  plugins: [
    magicLink({
      sendMagicLink: async ({ email, url }) =>
        sendEmail(email, 'Sign in to OpenKYC', `Sign in: ${url}`),
    }),
  ],
  rateLimit: { enabled: true, window: 60, max: 30 },
  advanced: {
    ipAddress: { ipAddressHeaders: ['x-openkyc-client-ip'] },
    useSecureCookies: config.APP_URL.startsWith('https:'),
  },
})
