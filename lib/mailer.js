import nodemailer from 'nodemailer';

// With no SMTP_HOST set, emails are only logged to the console (handy for local development).
const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : nodemailer.createTransport({ jsonTransport: true });

export async function sendMail({ to, subject, html }) {
  const info = await transport.sendMail({ from: process.env.MAIL_FROM || 'LifeLink <no-reply@lifelink.demo>', to, subject, html });
  if (!process.env.SMTP_HOST) console.log(`[mail:dev] "${subject}" → ${to}`);
  return info;
}

const wrap = (title, text) => `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto"><h2 style="color:#e5391f">${title}</h2><p>${text}</p><hr><small>Educational project. Not for real medical use.</small></div>`;
export const templates = {
  welcome: (name) => ({ subject: 'Welcome to LifeLink', html: wrap(`Welcome, ${name}`, 'Thank you for choosing to give someone a second chance.') }),
  otp: (code) => ({ subject: 'Your LifeLink sign-in code', html: wrap('Your sign-in code', `Use <b style="font-size:22px">${code}</b> within 10 minutes.`) }),
  decision: (name, approved) => ({ subject: `Your hospital application was ${approved ? 'approved' : 'rejected'}`, html: wrap(approved ? 'You are approved' : 'Application update', `Hello ${name}, your hospital application has been ${approved ? 'approved. You can now access your dashboard.' : 'rejected. Please contact support for details.'}`) }),
  family: (donor, kin) => ({ subject: `${donor} has pledged to donate organs`, html: wrap('A message from LifeLink', `Hello ${kin}, ${donor} has registered as an organ donor and named you as next of kin. Please talk with them about this decision.`) }),
};
