const mongoose = require('mongoose');
const id1 = new mongoose.Types.ObjectId();
const id2 = new mongoose.Types.ObjectId();

const Schema = new mongoose.Schema({
  friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
});
const Model = mongoose.model('Test', Schema);

const doc = new Model({ friends: [id1] });

console.log('Includes string:', doc.friends.includes(id1.toString()));
console.log('Includes ObjectId:', doc.friends.includes(id1));

try {
  doc.friends.includes(id2.toString());
  console.log('No throw for string includes');
} catch (e) {
  console.error('Throw for string includes:', e);
}
