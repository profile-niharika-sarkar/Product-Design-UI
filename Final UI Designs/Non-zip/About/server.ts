import express, { type NextFunction, type Request, type Response } from 'express';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: ['.env.local', '.env'] });

const app = express();
const rootDir = dirname(fileURLToPath(import.meta.url));
const recipient = 'admin@thebradburygroup.net';
const inquiryTypes: Record<string, string> = {
  discovery: 'Discovery Call',
  speaking: 'Speaking Engagement',
  workshop: 'Workshop',
};

class ValidationError extends Error {}

function readText(value: unknown, field: string, maxLength: number, required = false): string {
  if (typeof value !== 'string') {
    if (!required && value == null) return '';
    throw new ValidationError(`Please provide a valid ${field}.`);
  }

  const text = value.trim();
  if (required && !text) throw new ValidationError(`Please provide your ${field}.`);
  if (text.length > maxLength) throw new ValidationError(`${field} is too long.`);
  return text;
}

app.use(express.json({ limit: '10kb' }));

app.post('/api/bookings', async (req: Request, res: Response) => {
  try {
    const body = req.body ?? {};
    const name = readText(body.name, 'name', 150, true);
    const email = readText(body.email, 'email', 254, true);
    const organization = readText(body.organization, 'organization', 200, true);
    const role = readText(body.role, 'role', 150);
    const estimatedDate = readText(body.estimatedDate, 'target date', 150);
    const selectedTopic = readText(body.selectedTopic, 'focus topic', 200);
    const notes = readText(body.notes, 'additional context', 5000);
    const inquiryType =
      typeof body.inquiryType === 'string' ? inquiryTypes[body.inquiryType] : undefined;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ValidationError('Please provide a valid email address.');
    }
    if (!inquiryType) throw new ValidationError('Please choose a valid engagement type.');

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (
      !host ||
      !from ||
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535 ||
      Boolean(user) !== Boolean(pass)
    ) {
      console.error('Booking email delivery is not configured correctly.');
      res.status(503).json({ error: 'Email delivery is not configured. Please try again later.' });
      return;
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure:
        process.env.SMTP_SECURE === 'true' ||
        (process.env.SMTP_SECURE !== 'false' && port === 465),
      ...(user && pass ? { auth: { user, pass } } : {}),
    });

    const details = [
      `Name: ${name}`,
      `Email: ${email}`,
      `Organization: ${organization}`,
      `Role: ${role || 'Not provided'}`,
      `Engagement type: ${inquiryType}`,
      `Target date / timeline: ${estimatedDate || 'Not provided'}`,
      `Primary focus topic: ${selectedTopic || 'Not provided'}`,
      '',
      'Additional context or goals:',
      notes || 'Not provided',
    ].join('\n');

    await transporter.sendMail({
      from,
      to: recipient,
      replyTo: email,
      subject: `Website inquiry: ${inquiryType}`,
      text: details,
    });

    res.status(200).json({ message: 'Your request was sent successfully.' });
  } catch (error) {
    if (error instanceof ValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }

    console.error('Failed to send booking request email:', error);
    res.status(500).json({ error: 'We could not send your request. Please try again later.' });
  }
});

app.use(express.static(join(rootDir, 'dist')));
app.get('*', (_req: Request, res: Response) => {
  res.sendFile(join(rootDir, 'dist', 'index.html'));
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number(error.status)
      : 500;

  if (status >= 500) console.error('Request processing failed:', error);
  res.status(status >= 400 && status < 500 ? status : 500).json({
    error: status === 413 ? 'The request is too large.' : 'The request could not be processed.',
  });
});

const port = Number(process.env.PORT || 3001);
app.listen(port, '0.0.0.0', () => {
  console.log(`Booking API listening on port ${port}`);
});
