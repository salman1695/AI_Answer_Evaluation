const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
    answerText: { type: String, default: '' },
    imagePath: { type: String, default: '' },
    score: { type: Number, default: 0 },
    feedback: { type: String, default: '' },
    rubricScore: { type: Number, default: 0 },
    rubricDetails: { type: Array, default: [] },
    evaluatedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Submission', submissionSchema);
