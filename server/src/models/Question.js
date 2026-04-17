const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema(
  {
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    modelAnswer: { type: String, required: true },
    maxScore: { type: Number, default: 100 },
    rubric: [
      {
        label: { type: String, required: true },
        weight: { type: Number, required: true, min: 0, max: 100 },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', questionSchema);
