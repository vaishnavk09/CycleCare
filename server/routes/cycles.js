const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Cycle = require('../models/Cycle');
const User = require('../models/User');

// @route   GET api/cycles
// @desc    Get all cycles for current user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const cycles = await Cycle.find({ userId: req.user.id }).sort({ startDate: -1 });
    res.json(cycles);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/cycles
// @desc    Add new cycle
// @access  Private
router.post('/', auth, async (req, res) => {
  try {
    const newCycle = new Cycle({
      userId: req.user.id,
      ...req.body
    });

    const cycle = await newCycle.save();

    // Optionally update user's cycles array
    await User.findByIdAndUpdate(req.user.id, { $push: { cycles: cycle.id } });

    res.json(cycle);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT api/cycles/:id
// @desc    Update cycle
// @access  Private
router.put('/:id', auth, async (req, res) => {
  try {
    let cycle = await Cycle.findById(req.params.id);

    if (!cycle) return res.status(404).json({ msg: 'Cycle not found' });

    // Make sure user owns cycle
    if (cycle.userId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    cycle = await Cycle.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });

    res.json(cycle);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   DELETE api/cycles/:id
// @desc    Delete cycle
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    let cycle = await Cycle.findById(req.params.id);

    if (!cycle) return res.status(404).json({ msg: 'Cycle not found' });

    // Make sure user owns cycle
    if (cycle.userId.toString() !== req.user.id) {
      return res.status(401).json({ msg: 'Not authorized' });
    }

    await Cycle.findByIdAndDelete(req.params.id);

    // Remove from user's cycles array
    await User.findByIdAndUpdate(req.user.id, { $pull: { cycles: req.params.id } });

    res.json({ msg: 'Cycle removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
