import { Schema, model, Document, Types } from 'mongoose';

export interface IRepository extends Document {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  githubRepoId: number;
  fullName: string;
  name: string;
  private: boolean;
  defaultBranch: string;
  language: string | null;
  stars: number;
  forks: number;
  openIssuesCount: number;
  healthScore: number | null;
  lastAnalyzedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const repositorySchema = new Schema<IRepository>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    githubRepoId: {
      type: Number,
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    private: {
      type: Boolean,
      default: false,
    },
    defaultBranch: {
      type: String,
      default: 'main',
    },
    language: {
      type: String,
      default: null,
    },
    stars: {
      type: Number,
      default: 0,
    },
    forks: {
      type: Number,
      default: 0,
    },
    openIssuesCount: {
      type: Number,
      default: 0,
    },
    healthScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
    lastAnalyzedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

export const Repository = model<IRepository>('Repository', repositorySchema);
