import { Schema, model, Document, Types } from 'mongoose';

export type ReviewSeverity = 'critical' | 'warning' | 'suggestion' | 'info';

export interface IReviewFinding {
  file: string;
  line: number | null;
  severity: ReviewSeverity;
  category: 'bug' | 'security' | 'performance' | 'code-smell' | 'style' | 'complexity';
  message: string;
  suggestion: string | null;
}

export interface IPRReview extends Document {
  _id: Types.ObjectId;
  repository: Types.ObjectId;
  requestedBy: Types.ObjectId;
  prNumber: number;
  prTitle: string;
  prUrl: string;
  summary: string;
  findings: IReviewFinding[];
  overallRiskScore: number;
  aiModel: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewFindingSchema = new Schema<IReviewFinding>(
  {
    file: { type: String, required: true },
    line: { type: Number, default: null },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'suggestion', 'info'],
      required: true,
    },
    category: {
      type: String,
      enum: ['bug', 'security', 'performance', 'code-smell', 'style', 'complexity'],
      required: true,
    },
    message: { type: String, required: true },
    suggestion: { type: String, default: null },
  },
  { _id: false },
);

const prReviewSchema = new Schema<IPRReview>(
  {
    repository: {
      type: Schema.Types.ObjectId,
      ref: 'Repository',
      required: true,
      index: true,
    },
    requestedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    prNumber: {
      type: Number,
      required: true,
    },
    prTitle: {
      type: String,
      required: true,
    },
    prUrl: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
      required: true,
    },
    findings: {
      type: [reviewFindingSchema],
      default: [],
    },
    overallRiskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    aiModel: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

prReviewSchema.index({ repository: 1, prNumber: 1 });

export const PRReview = model<IPRReview>('PRReview', prReviewSchema);
