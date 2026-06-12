const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Mood = require('../models/Mood');
const User = require('../models/User');

// @route   GET api/moods
// @desc    Get all mood entries for current user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const moods = await Mood.find({ userId: req.user.id }).sort({ date: -1 });
    res.json(moods);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/moods
// @desc    Add new mood entry
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const newMood = new Mood({
      userId: req.user.id,
      ...req.body
    });

    const mood = await newMood.save();

    // Optionally update user's moods array
    await User.findByIdAndUpdate(req.user.id, { $push: { moods: mood.id } });

    res.json(mood);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/moods/:id
// @desc    Update mood entry
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    let mood = await Mood.findById(req.params.id);

    if (!mood) return res.status(404).json({ msg: 'Mood entry not found' });

    // Make sure user owns mood entry
    if (mood.userId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    mood = await Mood.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });

    res.json(mood);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/moods/:id
// @desc    Delete mood entry
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    let mood = await Mood.findById(req.params.id);

    if (!mood) return res.status(404).json({ msg: 'Mood entry not found' });

    // Make sure user owns mood entry
    if (mood.userId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    await Mood.findByIdAndDelete(req.params.id);

    // Remove from user's moods array
    await User.findByIdAndUpdate(req.user.id, { $pull: { moods: req.params.id } });

    res.json({ msg: 'Mood entry removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
