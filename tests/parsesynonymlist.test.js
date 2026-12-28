const { parseSynonymList, splitList } = require('../functions/utilities.js');

test('parseSynonymList trims values and uses the name if there is no synonym', () => {
  expect(parseSynonymList(' a = x : y ,plain, b=,,=orphan')).toStrictEqual([
    ['a', ['x', 'y']],
    ['plain', ['plain']],
    ['b', ['b']]
  ]);
});

test('splitList accepts values that are not text', () => {
  expect(splitList(5)).toStrictEqual(['5']);
  expect(splitList(undefined)).toStrictEqual([]);
});
