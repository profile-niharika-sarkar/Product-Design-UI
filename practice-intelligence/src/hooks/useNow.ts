import { useState } from 'react';

/** The time this view opened, so that everything on one screen agrees on what "today" is. */
export const useNow = () => useState(() => new Date())[0];
