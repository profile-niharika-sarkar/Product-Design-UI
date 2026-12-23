/** Vercel function. vercel.json sends every /api/* request here. */
import { createApp } from '../server/app.js';

const { handle } = createApp();
export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
