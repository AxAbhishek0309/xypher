import mongoose from 'mongoose';

const graphNodeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    path: { type: String, required: true },
    category: {
      type: String,
      enum: ['entry', 'page', 'component', 'service', 'utility', 'configuration'],
      default: 'component',
    },
  },
  { _id: false },
);

const graphEdgeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    source: { type: String, required: true },
    target: { type: String, required: true },
    type: { type: String, default: 'import' },
  },
  { _id: false },
);

const scanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    repositoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Repository',
      required: true,
      index: true,
    },
    repo: { type: String, required: true },
    owner: { type: String, required: true },
    branch: { type: String, default: 'main' },
    commit: { type: String, default: '—' },
    status: { type: String, enum: ['Completed', 'Failed'], default: 'Completed' },
    durationMs: { type: Number, default: 0 },
    files: { type: Number, default: 0 },
    dependencies: { type: Number, default: 0 },
    cycles: { type: Number, default: 0 },
    health: { type: Number, default: 100 },
    truncated: { type: Boolean, default: false },
    warnings: { type: [String], default: [] },
    graph: {
      nodes: { type: [graphNodeSchema], default: [] },
      edges: { type: [graphEdgeSchema], default: [] },
    },
    cycleDetails: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);

export const ScanModel = mongoose.models.Scan || mongoose.model('Scan', scanSchema);
