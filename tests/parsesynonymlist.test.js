const { parseSynonymList } = require('../functions/utilities.js');

test('parseSynonymList trims values and skips entries without "="', () => {
  expect(parseSynonymList(' a = x : y ,broken, b=z')).toStrictEqual([
    ['a', ['x', 'y']],
    ['b', ['z']]
  ]);
});
