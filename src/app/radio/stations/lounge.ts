import type { Track } from '../../ui/sound';

import FILE from './lounge.m4a' with { loader: 'binary' };

export const TRACK: Track = { file: FILE, from: 0.5, seconds: 29.97 };
