import type { Track } from './sound';
import RIDE from './lift-ride.m4a' with { loader: 'binary' };

export const LIFT_RIDE: Track = { file: RIDE, from: 0.5, seconds: 15 };
