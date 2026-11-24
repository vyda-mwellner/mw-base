import type { Track } from '../../ui/sound';

import FILE from './piano.m4a' with { loader: 'binary' };

export const TRACK: Track = { file: FILE, from: 0.5, seconds: 144.75 };
