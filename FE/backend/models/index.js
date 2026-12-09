import mongoose from 'mongoose';

const { Schema, model } = mongoose;

export function defaultUsername(displayName, id) {
  const name = String(displayName || '').normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 8) || 'artist';
  return `pv_${name}_${String(id).slice(-10)}`;
}

const userSchema = new Schema({
  displayName: { type: String, required: true, maxlength: 80 },
  username: { type: String, lowercase: true, trim: true, maxlength: 24 },
  bio: { type: String, default: '', maxlength: 280 },
  avatarArtworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', default: null },
  featuredArtworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', default: null },
  email: { type: String, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, select: false },
  googleSubject: { type: String, select: false },
  emailVerifiedAt: { type: Date, default: null },
  moderator: { type: Boolean, default: false },
}, { timestamps: true });
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: 'string' } } });
userSchema.index({ googleSubject: 1 }, { unique: true, sparse: true });
userSchema.pre('validate', function () {
  if (this.isNew && !this.username) this.username = defaultUsername(this.displayName, this._id);
});

const artistFollowSchema = new Schema({
  followerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  artistId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
artistFollowSchema.index({ followerId: 1, artistId: 1 }, { unique: true });
artistFollowSchema.index({ artistId: 1, followerId: 1 });

const townPostSchema = new Schema({
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: ['discussion', 'collaboration'], required: true },
  title: { type: String, required: true, maxlength: 100 },
  body: { type: String, required: true, maxlength: 1200 },
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
  replyCount: { type: Number, default: 0 },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });
townPostSchema.index({ deletedAt: 1, createdAt: -1 });
townPostSchema.index({ kind: 1, status: 1, deletedAt: 1, createdAt: -1 });
townPostSchema.index({ authorId: 1, deletedAt: 1, createdAt: -1 });

const townReplySchema = new Schema({
  postId: { type: Schema.Types.ObjectId, ref: 'TownPost', required: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, maxlength: 600 },
  deletedAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
townReplySchema.index({ postId: 1, deletedAt: 1, createdAt: 1 });

const townJoinRequestSchema = new Schema({
  postId: { type: Schema.Types.ObjectId, ref: 'TownPost', required: true },
  applicantId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, default: '', maxlength: 280 },
  status: { type: String, enum: ['pending', 'accepted', 'declined', 'withdrawn'], default: 'pending' },
  roomId: { type: Schema.Types.ObjectId, ref: 'Canvas', default: null },
  decidedAt: { type: Date, default: null },
}, { timestamps: true });
townJoinRequestSchema.index({ postId: 1, applicantId: 1 }, { unique: true });
townJoinRequestSchema.index({ applicantId: 1, updatedAt: -1 });
townJoinRequestSchema.index({ postId: 1, createdAt: -1 });

const activityNotificationSchema = new Schema({
  recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  type: { type: String, enum: ['follow', 'like', 'comment', 'challenge-result', 'town-join-request', 'town-join-accepted', 'town-join-declined'], required: true },
  eventKey: { type: String, required: true },
  artworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', default: null },
  challengeId: { type: Schema.Types.ObjectId, ref: 'Challenge', default: null },
  entryId: { type: Schema.Types.ObjectId, ref: 'ChallengeEntry', default: null },
  townPostId: { type: Schema.Types.ObjectId, ref: 'TownPost', default: null },
  townRequestId: { type: Schema.Types.ObjectId, ref: 'TownJoinRequest', default: null },
  rank: { type: Number, default: null },
  readAt: { type: Date, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
activityNotificationSchema.index({ eventKey: 1 }, { unique: true });
activityNotificationSchema.index({ recipientId: 1, createdAt: -1 });
activityNotificationSchema.index({ recipientId: 1, readAt: 1 });

const canvasSchema = new Schema({
  title: { type: String, default: 'Untitled', maxlength: 120 },
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  gridSize: { type: Number, enum: [16, 32, 64, 128], required: true },
  frameIds: [{ type: Number, required: true }],
  latestSeq: { type: Number, default: 0 },
  clearEpochs: { type: Schema.Types.Mixed, default: {} },
  checkpoint: { type: Schema.Types.Mixed, default: null },
  initialProject: { type: Schema.Types.Mixed, default: null },
  checkpointSeq: { type: Number, default: 0 },
  collaborative: { type: Boolean, default: false },
  dismissedAt: { type: Date, default: null },
  archivedFromRoomId: { type: Schema.Types.ObjectId, ref: 'Canvas', default: null },
  archiveProjectId: { type: Schema.Types.ObjectId, ref: 'Canvas', default: null },
  members: [{ userId: { type: Schema.Types.ObjectId, ref: 'User', required: true }, role: { type: String, enum: ['owner', 'editor', 'viewer'], required: true } }],
  visibility: { type: String, enum: ['private', 'unlisted', 'public'], default: 'private' },
}, { timestamps: true });
canvasSchema.index({ ownerId: 1, updatedAt: -1 });
canvasSchema.index({ visibility: 1, updatedAt: -1 });
canvasSchema.index({ 'members.userId': 1, collaborative: 1, updatedAt: -1 });
canvasSchema.index({ archivedFromRoomId: 1 }, { unique: true,
  partialFilterExpression: { archivedFromRoomId: { $type: 'objectId' } } });

const roomPresenceSchema = new Schema({
  canvasId: { type: Schema.Types.ObjectId, ref: 'Canvas', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  sessionId: { type: String, required: true, maxlength: 64 },
  drawing: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true },
}, { timestamps: true });
roomPresenceSchema.index({ canvasId: 1, userId: 1, sessionId: 1 }, { unique: true });
roomPresenceSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
roomPresenceSchema.index({ canvasId: 1, expiresAt: 1 });

// Short lived relay messages let Vercel function instances share live strokes.
// The canvas and its ordered PixelDelta history remain the durable record.
const roomSignalSchema = new Schema({
  canvasId: { type: Schema.Types.ObjectId, ref: 'Canvas', required: true },
  source: { type: String, required: true, maxlength: 64 },
  type: { type: String, enum: ['preview', 'sync', 'dismiss'], required: true },
  frameId: Number,
  strokeId: String,
  clearEpoch: Number,
  cells: [{ x: Number, y: Number, to: { type: String, default: null } }],
  expiresAt: { type: Date, required: true },
}, { timestamps: false });
roomSignalSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const cellDeltaSchema = new Schema({
  seq: { type: Number, required: true },
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  from: { type: String, default: null },
  to: { type: String, default: null },
  frameId: { type: Number, default: null },
  ownerTo: { type: Schema.Types.ObjectId, ref: 'User', default: null },
}, { _id: false });
const pixelDeltaSchema = new Schema({
  canvasId: { type: Schema.Types.ObjectId, ref: 'Canvas', required: true },
  requestId: { type: String, required: true },
  startSeq: { type: Number, required: true, min: 1 },
  endSeq: { type: Number, required: true, min: 0 },
  frameId: { type: Number, required: true },
  strokeId: { type: String, required: true },
  clearEpoch: { type: Number, default: null },
  contributorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: ['paint', 'undo', 'restore'], default: 'paint' },
  undoOf: { type: String, default: null },
  restoreOf: { type: Schema.Types.ObjectId, ref: 'CanvasVersion', default: null },
  undoSummary: { attempted: Number, reverted: Number, skipped: Number },
  undoneAt: { type: Date, default: null },
  deltas: [cellDeltaSchema],
}, { timestamps: { createdAt: true, updatedAt: false } });
pixelDeltaSchema.index({ canvasId: 1, requestId: 1 }, { unique: true });
pixelDeltaSchema.index({ canvasId: 1, endSeq: 1 });
pixelDeltaSchema.index({ canvasId: 1, contributorId: 1, endSeq: -1 });

const canvasVersionSchema = new Schema({
  canvasId: { type: Schema.Types.ObjectId, ref: 'Canvas', required: true },
  seq: { type: Number, required: true, min: 0 },
  label: { type: String, required: true, maxlength: 80 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  project: { type: Schema.Types.Mixed, required: true },
  ownership: { type: Schema.Types.Mixed, required: true },
  restoreRequestId: { type: String, default: null },
}, { timestamps: { createdAt: true, updatedAt: false } });
canvasVersionSchema.index({ canvasId: 1, createdAt: -1 });
canvasVersionSchema.index({ canvasId: 1, restoreRequestId: 1 }, { unique: true, partialFilterExpression: { restoreRequestId: { $type: 'string' } } });

const roomInviteSchema = new Schema({
  canvasId: { type: Schema.Types.ObjectId, ref: 'Canvas', required: true },
  tokenHash: { type: String, required: true, unique: true },
  role: { type: String, enum: ['editor', 'viewer'], required: true },
  maxUses: { type: Number, min: 1, max: 20, default: 1 },
  uses: { type: Number, min: 0, default: 0 },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
}, { timestamps: true });
roomInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const sessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
}, { timestamps: true });
sessionSchema.index({ userId: 1, revokedAt: 1 });
sessionSchema.index({ tokenHash: 1 }, { unique: true });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const oneTimeTokenSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  tokenHash: { type: String, required: true },
  purpose: { type: String, enum: ['verify', 'reset', 'google-transfer', 'google-link'], required: true },
  audienceOrigin: { type: String, default: null },
  expiresAt: { type: Date, required: true },
  usedAt: { type: Date, default: null },
}, { timestamps: true });
oneTimeTokenSchema.index({ tokenHash: 1, purpose: 1 }, { unique: true });
oneTimeTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
oneTimeTokenSchema.index({ userId: 1, purpose: 1, usedAt: 1 });

const artworkSchema = new Schema({
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, maxlength: 120 },
  description: { type: String, default: '', maxlength: 2000 },
  tags: [{ type: String, lowercase: true, trim: true, maxlength: 24 }],
  visibility: { type: String, enum: ['public', 'unlisted', 'private'], default: 'public' },
  source: { kind: { type: String, enum: ['local', 'project', 'room-version'], required: true }, canvasId: Schema.Types.ObjectId, versionId: Schema.Types.ObjectId, versionLabel: String },
  contributors: [{ userId: { type: Schema.Types.ObjectId, ref: 'User' }, displayName: { type: String, required: true }, changes: { type: Number, default: 0 } }],
  project: { type: Schema.Types.Mixed, required: true },
  coverFrameId: { type: Number, required: true },
  thumbnail: { type: String, required: true },
  example: { type: Boolean, default: false },
  likes: { type: Number, default: 0 },
  dislikes: { type: Number, default: 0 },
  commentCount: { type: Number, default: 0 },
  reportCount: { type: Number, default: 0 },
  hiddenAt: { type: Date, default: null },
  unpublishedAt: { type: Date, default: null },
}, { timestamps: true });
artworkSchema.index({ visibility: 1, hiddenAt: 1, unpublishedAt: 1, createdAt: -1 });
artworkSchema.index({ authorId: 1, createdAt: -1 });
artworkSchema.index({ visibility: 1, likes: -1, createdAt: -1 });
artworkSchema.index({ tags: 1, visibility: 1, createdAt: -1 });

const artworkBookmarkSchema = new Schema({
  artworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });
artworkBookmarkSchema.index({ artworkId: 1, userId: 1 }, { unique: true });
artworkBookmarkSchema.index({ userId: 1, createdAt: -1 });

const artworkReactionSchema = new Schema({
  artworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  value: { type: String, enum: ['like', 'dislike'], required: true },
}, { timestamps: true });
artworkReactionSchema.index({ artworkId: 1, userId: 1 }, { unique: true });

const artworkCommentSchema = new Schema({
  artworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', required: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  text: { type: String, required: true, maxlength: 1000 },
  hiddenAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
  reportCount: { type: Number, default: 0 },
}, { timestamps: true });
artworkCommentSchema.index({ artworkId: 1, _id: -1 });

const artworkReportSchema = new Schema({
  artworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', required: true },
  commentId: { type: Schema.Types.ObjectId, ref: 'ArtworkComment', default: null },
  targetKey: { type: String, required: true },
  reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, enum: ['spam', 'abuse', 'other'], required: true },
  status: { type: String, enum: ['open', 'dismissed', 'actioned'], default: 'open' },
}, { timestamps: true });
artworkReportSchema.index({ targetKey: 1, reporterId: 1 }, { unique: true });
artworkReportSchema.index({ status: 1, createdAt: -1 });

const moderationActionSchema = new Schema({
  moderatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  artworkId: { type: Schema.Types.ObjectId, ref: 'Artwork', required: true },
  commentId: { type: Schema.Types.ObjectId, ref: 'ArtworkComment', default: null },
  action: { type: String, enum: ['hide', 'restore', 'dismiss'], required: true },
  reason: { type: String, default: '', maxlength: 500 },
}, { timestamps: true });
moderationActionSchema.index({ artworkId: 1, createdAt: -1 });

const challengeSchema = new Schema({
  title: { type: String, required: true, maxlength: 120 },
  topic: { type: String, required: true, maxlength: 1000 },
  kind: { type: String, enum: ['creative', 'reference'], required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  votingEndsAt: { type: Date, required: true },
  gridSize: { type: Number, enum: [16, 32, 64, 128], required: true },
  palette: [{ type: String }],
  maxEntries: { type: Number, required: true, min: 2, max: 1000 },
  referenceGrid: { type: Schema.Types.Mixed, default: null },
  referenceThumbnail: { type: String, default: null },
  scoringVersion: { type: String, required: true },
}, { timestamps: true });
challengeSchema.index({ startsAt: -1, _id: -1 });
challengeSchema.index({ endsAt: 1, votingEndsAt: 1 });

const challengeEntrySchema = new Schema({
  challengeId: { type: Schema.Types.ObjectId, ref: 'Challenge', required: true },
  authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true },
  project: { type: Schema.Types.Mixed, required: true },
  thumbnail: { type: String, required: true },
  score: { type: Number, default: null },
  scoreDetails: { type: Schema.Types.Mixed, default: null },
  disqualifiedAt: { type: Date, default: null },
  disqualificationReason: { type: String, default: '' },
}, { timestamps: { createdAt: true, updatedAt: false } });
challengeEntrySchema.index({ challengeId: 1, authorId: 1 }, { unique: true });
challengeEntrySchema.index({ challengeId: 1, createdAt: 1, _id: 1 });
challengeEntrySchema.index({ authorId: 1, createdAt: -1 });

const challengeVoteSchema = new Schema({
  challengeId: { type: Schema.Types.ObjectId, ref: 'Challenge', required: true },
  entryId: { type: Schema.Types.ObjectId, ref: 'ChallengeEntry', required: true },
  voterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
challengeVoteSchema.index({ challengeId: 1, voterId: 1 }, { unique: true });
challengeVoteSchema.index({ challengeId: 1, entryId: 1 });

export const User = model('User', userSchema);
export const ArtistFollow = model('ArtistFollow', artistFollowSchema);
export const TownPost = model('TownPost', townPostSchema);
export const TownReply = model('TownReply', townReplySchema);
export const TownJoinRequest = model('TownJoinRequest', townJoinRequestSchema);
export const ActivityNotification = model('ActivityNotification', activityNotificationSchema);
export const Canvas = model('Canvas', canvasSchema);
export const RoomPresence = model('RoomPresence', roomPresenceSchema);
export const RoomSignal = model('RoomSignal', roomSignalSchema);
export const PixelDelta = model('PixelDelta', pixelDeltaSchema);
export const CanvasVersion = model('CanvasVersion', canvasVersionSchema);
export const RoomInvite = model('RoomInvite', roomInviteSchema);
export const Session = model('Session', sessionSchema);
export const OneTimeToken = model('OneTimeToken', oneTimeTokenSchema);
export const Artwork = model('Artwork', artworkSchema);
export const ArtworkBookmark = model('ArtworkBookmark', artworkBookmarkSchema);
export const ArtworkReaction = model('ArtworkReaction', artworkReactionSchema);
export const ArtworkComment = model('ArtworkComment', artworkCommentSchema);
export const ArtworkReport = model('ArtworkReport', artworkReportSchema);
export const ModerationAction = model('ModerationAction', moderationActionSchema);
export const Challenge = model('Challenge', challengeSchema);
export const ChallengeEntry = model('ChallengeEntry', challengeEntrySchema);
export const ChallengeVote = model('ChallengeVote', challengeVoteSchema);

export const indexedModels = [User, ArtistFollow, TownPost, TownReply, TownJoinRequest, ActivityNotification, Canvas, RoomPresence, RoomSignal, PixelDelta, CanvasVersion, RoomInvite, Session, OneTimeToken, Artwork, ArtworkBookmark, ArtworkReaction, ArtworkComment, ArtworkReport, ModerationAction, Challenge, ChallengeEntry, ChallengeVote];
