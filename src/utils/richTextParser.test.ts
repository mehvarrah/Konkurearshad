import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRichText, truncateRichText} from './richTextParser';

test('parseRichText parses inline and block LaTeX delimiters', () => {
  const tokens = parseRichText('رابطه $x^2 + 1$ و بلوک $$\\frac{a}{b}$$ تمام.');
  assert.deepEqual(tokens, [
    {type: 'text', value: 'رابطه '},
    {type: 'math-inline', value: 'x^2 + 1'},
    {type: 'text', value: ' و بلوک '},
    {type: 'math-block', value: '\\frac{a}{b}'},
    {type: 'text', value: ' تمام.'},
  ]);

  const parens = parseRichText('با \\(\\sigma_x\\) و \\[E=mc^2\\]');
  assert.equal(parens[1].type, 'math-inline');
  assert.equal(parens[3].type, 'math-block');
});

test('parseRichText parses bold, italic, bold-italic, strike, and code', () => {
  const tokens = parseRichText('این **بولد** و *ایتالیک* و ***ترکیبی*** و ~~خط‌خورده~~ و `VMA` است.');
  assert.deepEqual(
    tokens.filter((t) => t.type !== 'text').map((t) => t.type),
    ['bold', 'italic', 'bold-italic', 'strike', 'code'],
  );
});

test('parseRichText supports nested LaTeX inside bold and italic', () => {
  const tokens = parseRichText('پس **$r = 1$** و *مقدار $\\theta$* مهم است.');
  assert.equal(tokens[1].type, 'bold');
  if (tokens[1].type === 'bold') {
    assert.deepEqual(tokens[1].children, [{type: 'math-inline', value: 'r = 1'}]);
  }
  assert.equal(tokens[3].type, 'italic');
});

test('parseRichText leaves snake_case identifiers and escaped dollars untouched', () => {
  const snake = parseRichText('ترتیب G_sb < G_se < G_sa و C_u و هزینه \\$50 است.');
  assert.deepEqual(snake, [
    {type: 'text', value: 'ترتیب G_sb < G_se < G_sa و C_u و هزینه $50 است.'},
  ]);
});

test('parseRichText handles unclosed delimiters and multiplication spaces safely', () => {
  const mul = parseRichText('ضرب 2 * 3 * 4 بدون ایتالیک و متن با **ناقص');
  assert.deepEqual(mul, [
    {type: 'text', value: 'ضرب 2 * 3 * 4 بدون ایتالیک و متن با **ناقص'},
  ]);
});

test('truncateRichText avoids cutting inside bold or math expressions', () => {
  const short = truncateRichText('مثال **اسفنج خیس** و فرمول $H_{dr}^2 / C_v$ است.', 22);
  assert.ok(short.endsWith('…'));
  assert.ok(!short.includes('$H_{'));
});
