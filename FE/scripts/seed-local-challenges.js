import mongoose from 'mongoose';
import { config } from '../backend/config.js';
import { User, Challenge } from '../backend/models/index.js';
import { PALETTE } from '../frontend/js/core/state.js';
import { encodeGrid } from '../frontend/js/core/codec.js';
import { projectThumbnail } from '../backend/projectSnapshot.js';
import { CREATIVE_SCORING_VERSION, REFERENCE_SCORING_VERSION } from '../backend/challengeScoring.js';

if (process.env.NODE_ENV === 'production' || !/^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(config.mongoUri)) {
  throw new Error('This seed command only runs against local development MongoDB');
}
await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
try {
  let host = await User.findOne({ email: 'challenges@pixelverse.local' });
  if (!host) host = await User.create({ displayName: 'PixelVerse', email: 'challenges@pixelverse.local', emailVerifiedAt: new Date() });
  const now = Date.now();
  const seed = async (title, fields) => {
    const existing = await Challenge.findOne({ title, createdBy: host.id });
    if (existing) {
      if (fields.kind === 'reference' && existing.votingEndsAt <= existing.endsAt) {
        existing.votingEndsAt = new Date(existing.endsAt.getTime() + 3600_000);
        await existing.save();
      }
      return;
    }
    const challenge = await Challenge.create({ title, createdBy: host.id, startsAt: new Date(now - 60_000),
      endsAt: new Date(now + 48 * 3600_000), votingEndsAt: new Date(now + (fields.kind === 'creative' ? 72 : 49) * 3600_000),
      gridSize: 32, palette: PALETTE, maxEntries: 100,
      scoringVersion: fields.kind === 'creative' ? CREATIVE_SCORING_VERSION : REFERENCE_SCORING_VERSION, ...fields });
    process.stdout.write(`Created local challenge: ${challenge.title} (${challenge.id})\n`);
  };
  await seed('Moonlit campsite', { kind: 'creative', topic: 'Make a tiny campsite under a moonlit sky. Use one 32 × 32 frame and the PixelVerse palette.' });
  const grid = Array.from({ length: 32 }, () => Array(32).fill(null));
  const shape = [
    '....PP....PP....', '..PPPPPPPPPPPP..', '.PPPPPPPPPPPPPP.', 'PPPPPPPPPPPPPPPP',
    'PPPPRRPPPPDDRPPP', 'PPPRRRRPPDDDDPPP', 'PPRRRRRRDDDDDDPP', 'PRRRRRRRDDDDDDDP',
    'PRRRRRRRDDDDDDDP', 'PPRRRRRRDDDDDDPP', 'PPPRRRRRDDDDDDPP', 'PPPPRRRRDDDDPPPP',
    '.PPPPPRRDDPPPP..', '..PPPPPPPPPPPP..', '....PPPPPPPP....', '......PPPP......',
  ];
  const colors = { P: '#ff2e88', R: '#f43f5e', D: '#d946ef' };
  shape.forEach((row, y) => [...row].forEach((char, x) => { if (colors[char]) grid[y + 8][x + 8] = colors[char]; }));
  const project = { v: 2, gridSize: 32, activeFrame: 0, frames: [{ id: 1, g: encodeGrid(grid) }] };
  await seed('Recreate the pixel heart', { kind: 'reference', topic: 'Recreate the heart as closely as you can. Placement and colour both affect accuracy.',
    referenceGrid: project.frames[0].g, referenceThumbnail: projectThumbnail(project, 1) });
} finally { await mongoose.disconnect(); }
