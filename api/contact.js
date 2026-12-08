// Vercel Function: receives the contact form and emails it to info@saimal.co.tz.
// Mail goes out through the info@saimal.co.tz mailbox on the company mail server (SMTP).
//
// Environment Variables in the Vercel project (Settings > Environment Variables):
//   SMTP_HOST  mail.saimal.co.tz
//   SMTP_PORT  587
//   SMTP_USER  info@saimal.co.tz
//   SMTP_PASS  (the info@ mailbox password)
//   MAIL_TO    info@saimal.co.tz   (optional, defaults to SMTP_USER)
const nodemailer = require('nodemailer');

const LIMITS = { name: 120, organisation: 160, email: 160, phone: 60, service: 400, message: 5000 };
const clean = (v, max) => String(v == null ? '' : v).replace(/\r/g, '').trim().slice(0, max);
const oneLine = (v) => v.replace(/[\n\t]+/g, ' ');
const esc = (v) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }

  // spam trap: real visitors never see or fill the "website" field
  if (body.website) return res.status(200).json({ ok: true });

  if (Array.isArray(body.service)) body.service = body.service.join(', ');
  const d = {};
  for (const k of Object.keys(LIMITS)) d[k] = clean(body[k], LIMITS[k]);
  for (const k of ['name', 'organisation', 'email', 'phone', 'service']) d[k] = oneLine(d[k]);

  if (!d.name || !d.message || !EMAIL_RE.test(d.email)) {
    return res.status(400).json({ ok: false, error: 'Please fill in your name, a valid email and a few words about the project.' });
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.error('contact: SMTP environment variables are missing');
    return res.status(500).json({ ok: false, error: 'Mail is not configured.' });
  }

  const port = Number(SMTP_PORT || 587);
  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  const rows = [
    ['Name', d.name], ['Organisation', d.organisation || '-'], ['Email', d.email],
    ['Phone', d.phone || '-'], ['Areas of interest', d.service || '-'],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\nAbout the project:\n${d.message}\n\n(Sent from the contact form on saimal.co.tz)`;
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#262626;max-width:640px">
  <div style="border-top:4px solid #D06C18;padding:18px 0 6px"><strong style="font-size:17px">New project enquiry</strong><br><span style="color:#848484">From the contact form on saimal.co.tz</span></div>
  <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:12px 0">
  ${rows.map(([k, v]) => `<tr><td style="padding:7px 14px 7px 0;color:#848484;white-space:nowrap;vertical-align:top;border-bottom:1px solid #E6E6E3">${k}</td><td style="padding:7px 0;border-bottom:1px solid #E6E6E3">${esc(v)}</td></tr>`).join('')}
  </table>
  <p style="margin:18px 0 6px;color:#848484">About the project</p>
  <div style="white-space:pre-wrap;line-height:1.55;background:#F3F3F1;padding:14px 16px">${esc(d.message)}</div>
  <p style="color:#848484;font-size:12px;margin-top:18px">Press Reply to answer ${esc(d.name)} directly.</p>
</div>`;

  try {
    await transporter.sendMail({
      from: { name: 'SAIMAL Website', address: SMTP_USER },
      to: MAIL_TO || SMTP_USER,
      replyTo: { name: d.name, address: d.email },
      subject: `Project enquiry: ${d.organisation || d.name}`,
      text,
      html,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('contact: send failed', err && err.message);
    return res.status(502).json({ ok: false, error: 'Could not send right now.' });
  }
};
