import mongoose from 'mongoose';

const repositorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    owner: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    branch: { type: String, default: 'main' },
    language: { type: String, default: 'JavaScript' },
    commit: { type: String, default: '—' },
    files: { type: Number, default: 0 },
    dependencies: { type: Number, default: 0 },
    cycles: { type: Number, default: 0 },
    health: { type: Number, default: 100 },
    latestScanId: { type: String, default: null },
    lastScannedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

repositorySchema.index({ userId: 1, fullName: 1 }, { unique: true });

export const RepositoryModel =
  mongoose.models.Repository || mongoose.model('Repository', repositorySchema);
