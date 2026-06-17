import { useMemo, useState } from 'react'
import heroImg from './assets/math-mission-hero.png'
import './App.css'

type Question = {
  id: string
  story: string
  prompt: string
  visual: QuestionVisual
  answer: number
  choices: number[]
  hint: string
}

type QuestionVisual =
  | { type: 'groups'; groups: number[] }
  | { type: 'bars'; bars: { label: string; value: number }[] }
  | { type: 'pattern'; values: (number | string)[] }
  | { type: 'clock'; hour: number; addHours: number }
  | { type: 'sharing'; total: number; people: number }
  | { type: 'perimeter'; width: number; height: number }
  | { type: 'bottles'; bottles: { label: string; value: number }[] }
  | { type: 'scale'; left: number; right: number }
  | { type: 'shapes'; shapes: { label: string; sides: number }[] }

type AnswerState = 'idle' | 'correct' | 'incorrect'
type Screen = 'library' | 'playing' | 'complete'

type GameMeta = {
  id: string
  title: string
  topic: string
  description: string
}

const TOTAL_ROUNDS = 5

const gameCatalog: GameMeta[] = [
  {
    id: 'many-objects-different-shapes',
    title: 'Many Objects - Different Shapes',
    topic: 'Shapes Around Us',
    description: 'Notice everyday objects, compare shapes, and choose smart answers.',
  },
  {
    id: 'different-views-different-sides',
    title: 'Different Views - Different Sides',
    topic: 'Spatial Reasoning',
    description: 'Think about front, side, and top views before choosing an answer.',
  },
  {
    id: 'some-more-shapes',
    title: 'Some More Shapes',
    topic: '2D and 3D Shapes',
    description: 'Explore corners, sides, faces, and shape patterns through missions.',
  },
  {
    id: 'knowing-numbers',
    title: 'Knowing Numbers',
    topic: 'Number Sense',
    description: 'Read, compare, and build numbers with friendly challenge rounds.',
  },
  {
    id: 'how-much-more-less',
    title: 'How Much More - How Much Less?',
    topic: 'Comparison and Difference',
    description: 'Compare quantities and find the difference in real-life scenes.',
  },
  {
    id: 'how-many-times',
    title: 'How Many Times?',
    topic: 'Multiplication as Equal Groups',
    description: 'Count equal groups, choose the total, and finish the mission.',
  },
  {
    id: 'equal-groups',
    title: 'Equal Groups Quest',
    topic: 'Equal Shares and Equal Groups',
    description: 'Spot groups that match and build confidence with visual counting.',
  },
  {
    id: 'how-long-is-this',
    title: 'How Long Is This?',
    topic: 'Length Measurement',
    description: 'Estimate and calculate lengths using classroom and home objects.',
  },
  {
    id: 'how-much-weigh',
    title: 'How Much Does It Weigh?',
    topic: 'Weight Measurement',
    description: 'Compare weights and solve kilogram and gram missions.',
  },
  {
    id: 'bottles-hold',
    title: 'How Much Do These Bottles Hold?',
    topic: 'Capacity Measurement',
    description: 'Count litres and millilitres through bottle-filling challenges.',
  },
  {
    id: 'tick-tock-clock',
    title: 'Tick-Tock Goes the Clock',
    topic: 'Time',
    description: 'Read clocks, add time, and solve school-day time puzzles.',
  },
  {
    id: 'dividing-equal-parts',
    title: 'Dividing Into Equal Parts',
    topic: 'Division and Sharing',
    description: 'Share objects fairly and find how many each child receives.',
  },
  {
    id: 'smart-tables',
    title: 'Smart Tables Run',
    topic: 'Smart Tables',
    description: 'Use table patterns to solve quickly without repeating questions.',
  },
  {
    id: 'borders-boundaries',
    title: 'Borders and Boundaries',
    topic: 'Perimeter',
    description: 'Walk around gardens, fields, and shapes to find boundaries.',
  },
  {
    id: 'halves-look-alike',
    title: 'Halves That Look Alike',
    topic: 'Fractions and Symmetry',
    description: 'Find equal halves and notice when two parts really match.',
  },
  {
    id: 'patterns',
    title: 'Patterns',
    topic: 'Number and Shape Patterns',
    description: 'Spot what comes next in number, colour, and shape patterns.',
  },
  {
    id: 'ai-digital-literacy',
    title: 'Introduction to Artificial Intelligence and Digital Literacy',
    topic: 'AI and Digital Thinking',
    description: 'Sort data, follow rules, and make simple digital decisions.',
  },
  {
    id: 'maths-around-us',
    title: 'Maths Around Us',
    topic: 'Real-Life Maths',
    description: 'Use maths in markets, homes, streets, classrooms, and games.',
  },
]

const shuffle = <T,>(items: T[]) => {
  const copy = [...items]

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]]
  }

  return copy
}

const createChoices = (answer: number, options: number[]) => {
  const distractors = new Set(options.filter((option) => option > 0 && option !== answer))
  let offset = 1

  while (distractors.size < 3) {
    distractors.add(answer + offset)
    if (answer - offset > 0) {
      distractors.add(answer - offset)
    }
    offset += 1
  }

  return shuffle([answer, ...shuffle([...distractors]).slice(0, 3)])
}

const buildGameWarmupDeck = (game: GameMeta): Question[] => {
  const topic = game.topic
  const seed = game.id.length
  const n = (offset: number, mod: number, min: number) => ((seed + offset) % mod) + min
  const withBase = (templates: Omit<Question, 'id' | 'story'>[]) =>
    templates.map((template, index) => ({
      id: `${game.id}-${index + 1}`,
      story: topic,
      ...template,
    }))

  if (['many-objects-different-shapes', 'some-more-shapes'].includes(game.id)) {
    const sides = n(2, 3, 3)
    const edges = n(5, 4, 3)
    const shapeName = sides === 3 ? 'triangle' : sides === 4 ? 'square' : 'pentagon'
    return withBase([
      {
        prompt: `How many sides does a ${shapeName} have?`,
        answer: sides,
        choices: createChoices(sides, [sides + 1, sides + 2, Math.max(1, sides - 1)]),
        hint: 'Count the straight sides around the shape.',
        visual: { type: 'shapes', shapes: [{ label: shapeName, sides }] },
      },
      {
        prompt: `A box shows ${edges} edges. 2 more edges are added. How many edges now?`,
        answer: edges + 2,
        choices: createChoices(edges + 2, [edges, edges + 1, edges + 4]),
        hint: 'Add the new visible edges.',
        visual: { type: 'bars', bars: [{ label: 'Shown', value: edges }, { label: 'New', value: 2 }] },
      },
      {
        prompt: 'How many corners does a rectangle have?',
        answer: 4,
        choices: createChoices(4, [2, 3, 5]),
        hint: 'A rectangle has one corner at each turn.',
        visual: { type: 'shapes', shapes: [{ label: 'Rectangle', sides: 4 }] },
      },
      {
        prompt: 'Pattern: circle, square, circle, square. The second square is in which place?',
        answer: 4,
        choices: createChoices(4, [3, 5, 6]),
        hint: 'Squares appear in the even places.',
        visual: { type: 'pattern', values: ['circle', 'square', 'circle', 'square', '?'] },
      },
      {
        prompt: `There are ${n(9, 5, 3)} round plates and ${n(12, 4, 2)} square plates. How many plates are there?`,
        answer: n(9, 5, 3) + n(12, 4, 2),
        choices: createChoices(n(9, 5, 3) + n(12, 4, 2), [n(9, 5, 3), n(12, 4, 2), n(9, 5, 3) + n(12, 4, 2) + 2]),
        hint: 'Add both types of plates.',
        visual: { type: 'bars', bars: [{ label: 'Round', value: n(9, 5, 3) }, { label: 'Square', value: n(12, 4, 2) }] },
      },
    ])
  }

  if (game.id === 'different-views-different-sides') {
    const blocks = n(3, 4, 3)
    return withBase([
      {
        prompt: `A tower has ${blocks} blocks. You can see all of them. How many blocks are visible?`,
        answer: blocks,
        choices: createChoices(blocks, [blocks - 1, blocks + 1, blocks + 2]),
        hint: 'The front view shows every block in the tower.',
        visual: { type: 'bars', bars: [{ label: 'Front view', value: blocks }] },
      },
      {
        prompt: 'You can see the top, front, and side of a cube. How many faces can you see?',
        answer: 3,
        choices: createChoices(3, [1, 2, 4]),
        hint: 'Count top, front, and side.',
        visual: { type: 'shapes', shapes: [{ label: 'Cube view', sides: 3 }] },
      },
      {
        prompt: `${blocks + 2} blocks are in one line. You see 1 block from the side. How many are hidden?`,
        answer: blocks + 1,
        choices: createChoices(blocks + 1, [1, blocks, blocks + 2]),
        hint: 'Only the first block is visible from the side.',
        visual: { type: 'bars', bars: [{ label: 'Row', value: blocks + 2 }, { label: 'Seen', value: 1 }] },
      },
      {
        prompt: 'From the top, the shape looks like a circle. How many corners do you see?',
        answer: 0,
        choices: createChoices(0, [2, 3, 4]),
        hint: 'A circle has no corners.',
        visual: { type: 'shapes', shapes: [{ label: 'Top view', sides: 0 }] },
      },
      {
        prompt: `You see ${blocks} squares from the top and 2 from the front. How many squares in all?`,
        answer: blocks + 2,
        choices: createChoices(blocks + 2, [blocks, 2, blocks + 4]),
        hint: 'Add the squares from both views.',
        visual: { type: 'bars', bars: [{ label: 'Top', value: blocks }, { label: 'Front', value: 2 }] },
      },
    ])
  }

  if (game.id === 'knowing-numbers') {
    const hundreds = n(2, 4, 2)
    const tens = n(5, 5, 1)
    const ones = n(7, 5, 1)
    const number = hundreds * 100 + tens * 10 + ones
    return withBase([
      {
        prompt: `${hundreds} hundreds, ${tens} tens, and ${ones} ones. What number is it?`,
        answer: number,
        choices: createChoices(number, [number + 10, number - 10, hundreds * 100 + ones * 10 + tens]),
        hint: 'Hundreds come first, then tens, then ones.',
        visual: { type: 'bars', bars: [{ label: 'Hundreds', value: hundreds }, { label: 'Tens', value: tens }, { label: 'Ones', value: ones }] },
      },
      {
        prompt: `Which number is 10 more than ${number}?`,
        answer: number + 10,
        choices: createChoices(number + 10, [number + 1, number - 10, number + 100]),
        hint: '10 more changes the tens place.',
        visual: { type: 'pattern', values: [number - 10, number, '?'] },
      },
      {
        prompt: `Which hundred is nearest to ${number}?`,
        answer: Math.round(number / 100) * 100,
        choices: createChoices(Math.round(number / 100) * 100, [200, 300, 400, 500]),
        hint: 'Look at the tens digit to decide the nearest hundred.',
        visual: { type: 'bars', bars: [{ label: 'Number', value: Math.round(number / 10) }] },
      },
      {
        prompt: `${number} - ${ones} = ?`,
        answer: number - ones,
        choices: createChoices(number - ones, [number - tens, number + ones, number - 10]),
        hint: 'Subtract the ones.',
        visual: { type: 'bars', bars: [{ label: 'Start', value: Math.round(number / 10) }, { label: 'Take away', value: ones }] },
      },
      {
        prompt: `What comes next? ${number}, ${number + 5}, ${number + 10}, __`,
        answer: number + 15,
        choices: createChoices(number + 15, [number + 12, number + 20, number + 10]),
        hint: 'The pattern adds 5.',
        visual: { type: 'pattern', values: [number, number + 5, number + 10, '?'] },
      },
    ])
  }

  if (game.id === 'how-long-is-this') {
    const a = n(1, 10, 8)
    const b = n(4, 6, 4)
    return withBase([
      {
        prompt: `A pencil is ${a} cm. An eraser is ${b} cm. What is the total length?`,
        answer: a + b,
        choices: createChoices(a + b, [a - b, a + b + 2, a]),
        hint: 'Add both lengths.',
        visual: { type: 'bars', bars: [{ label: 'Pencil', value: a }, { label: 'Eraser', value: b }] },
      },
      {
        prompt: `A ribbon is ${a + b} cm. Tara cuts ${b} cm. How much is left?`,
        answer: a,
        choices: createChoices(a, [b, a + b, a - 2]),
        hint: 'Subtract the cut piece.',
        visual: { type: 'bars', bars: [{ label: 'Ribbon', value: a + b }, { label: 'Cut', value: b }] },
      },
      {
        prompt: `Which is longer: ${a} cm or ${b} cm?`,
        answer: Math.max(a, b),
        choices: createChoices(Math.max(a, b), [Math.min(a, b), a + b, Math.abs(a - b)]),
        hint: 'The larger number shows the longer length.',
        visual: { type: 'bars', bars: [{ label: 'A', value: a }, { label: 'B', value: b }] },
      },
      {
        prompt: `One path is ${a} m. Another is ${a + 3} m. How much longer is it?`,
        answer: 3,
        choices: createChoices(3, [a, a + 3, 6]),
        hint: 'Find the difference between the two paths.',
        visual: { type: 'bars', bars: [{ label: 'Path 1', value: a }, { label: 'Path 2', value: a + 3 }] },
      },
      {
        prompt: `Start at ${a} cm. Add ${b} cm two times. What is the length?`,
        answer: a + b * 2,
        choices: createChoices(a + b * 2, [a + b, a + b * 3, b * 2]),
        hint: 'Add the growth two times.',
        visual: { type: 'pattern', values: [a, a + b, '?'] },
      },
    ])
  }

  if (game.id === 'how-much-weigh') {
    const rice = n(1, 5, 2)
    const dal = n(4, 4, 2)
    return withBase([
      {
        prompt: `Rice is ${rice} kg. Dal is ${dal} kg. What is the total weight?`,
        answer: rice + dal,
        choices: createChoices(rice + dal, [rice - dal, rice + dal + 2, rice]),
        hint: 'Add the weights.',
        visual: { type: 'scale', left: rice, right: dal },
      },
      {
        prompt: `A pumpkin is ${rice + dal} kg. A melon is ${dal} kg. How much heavier is the pumpkin?`,
        answer: rice,
        choices: createChoices(rice, [dal, rice + dal, rice + 2]),
        hint: 'Subtract to compare weights.',
        visual: { type: 'scale', left: rice + dal, right: dal },
      },
      {
        prompt: `Which is heavier: ${rice} kg or ${dal + 1} kg?`,
        answer: Math.max(rice, dal + 1),
        choices: createChoices(Math.max(rice, dal + 1), [Math.min(rice, dal + 1), rice + dal + 1, Math.abs(rice - dal)]),
        hint: 'The bigger kg number is heavier.',
        visual: { type: 'scale', left: rice, right: dal + 1 },
      },
      {
        prompt: `${rice * 1000} g is equal to how many kg?`,
        answer: rice,
        choices: createChoices(rice, [rice + 1, rice * 10, rice * 100]),
        hint: '1000 grams make 1 kilogram.',
        visual: { type: 'bars', bars: [{ label: 'grams', value: rice }] },
      },
      {
        prompt: `A basket is ${rice} kg. With fruits it is ${rice + dal} kg. What is the fruit weight?`,
        answer: dal,
        choices: createChoices(dal, [rice, rice + dal, dal + 2]),
        hint: 'Find the extra weight added.',
        visual: { type: 'bars', bars: [{ label: 'Basket', value: rice }, { label: 'Total', value: rice + dal }] },
      },
    ])
  }

  if (game.id === 'bottles-hold') {
    const first = n(2, 3, 2)
    const second = n(4, 3, 2)
    return withBase([
      {
        prompt: `One bottle has ${first} L. Another has ${second} L. How many litres in all?`,
        answer: first + second,
        choices: createChoices(first + second, [first, second, first + second + 2]),
        hint: 'Add both bottle amounts.',
        visual: { type: 'bottles', bottles: [{ label: 'Bottle A', value: first }, { label: 'Bottle B', value: second }] },
      },
      {
        prompt: `A can has ${first + second} L. We use ${first} L. How many litres are left?`,
        answer: second,
        choices: createChoices(second, [first, first + second, second + 2]),
        hint: 'Subtract the amount poured out.',
        visual: { type: 'bottles', bottles: [{ label: 'Can', value: first + second }, { label: 'Out', value: first }] },
      },
      {
        prompt: `${first} L fills how many 1 L bottles?`,
        answer: first,
        choices: createChoices(first, [first + 1, first + 2, first * 2]),
        hint: 'Each small bottle holds 1 litre.',
        visual: { type: 'bottles', bottles: Array.from({ length: first }, (_, index) => ({ label: `${index + 1}`, value: 1 })) },
      },
      {
        prompt: `One jug fills ${second} cups. Two jugs fill how many cups?`,
        answer: second * 2,
        choices: createChoices(second * 2, [second, second + 2, second * 3]),
        hint: 'Two equal jugs means double.',
        visual: { type: 'groups', groups: [second, second] },
      },
      {
        prompt: `Which is more: ${first} L or ${second} L?`,
        answer: Math.max(first, second),
        choices: createChoices(Math.max(first, second), [Math.min(first, second), first + second, Math.abs(first - second)]),
        hint: 'The larger number holds more.',
        visual: { type: 'bottles', bottles: [{ label: 'A', value: first }, { label: 'B', value: second }] },
      },
    ])
  }

  if (game.id === 'tick-tock-clock') {
    const hour = n(1, 6, 2)
    const add = n(5, 3, 1)
    return withBase([
      {
        prompt: `It is ${hour}:00. After ${add} hours, what time is it?`,
        answer: hour + add,
        choices: createChoices(hour + add, [hour, hour + add + 1, hour + add + 2]),
        hint: 'Move the hour hand forward.',
        visual: { type: 'clock', hour, addHours: add },
      },
      {
        prompt: `School starts at ${hour}:00 and ends at ${hour + 4}:00. How many hours?`,
        answer: 4,
        choices: createChoices(4, [3, 5, hour + 4]),
        hint: 'Count the hours between start and end.',
        visual: { type: 'pattern', values: [hour, hour + 1, hour + 2, hour + 3, hour + 4] },
      },
      {
        prompt: `One game is ${add * 10} minutes. Another is 10 minutes. How many minutes in all?`,
        answer: add * 10 + 10,
        choices: createChoices(add * 10 + 10, [add * 10, 10, add * 10 + 20]),
        hint: 'Add the minutes.',
        visual: { type: 'bars', bars: [{ label: 'Game 1', value: add * 10 }, { label: 'Game 2', value: 10 }] },
      },
      {
        prompt: `The clock shows ${hour + 1}:00. What time was it 1 hour before?`,
        answer: hour,
        choices: createChoices(hour, [hour + 1, hour - 1, hour + 2]),
        hint: 'Move one hour back.',
        visual: { type: 'clock', hour: hour + 1, addHours: -1 },
      },
      {
        prompt: `Tara reads ${add * 5} minutes each day for 2 days. How many minutes?`,
        answer: add * 10,
        choices: createChoices(add * 10, [add * 5, add * 15, add + 10]),
        hint: 'Two days means double.',
        visual: { type: 'groups', groups: [add * 5, add * 5] },
      },
    ])
  }

  if (game.id === 'borders-boundaries') {
    const width = n(1, 5, 4)
    const height = n(4, 4, 3)
    return withBase([
      {
        prompt: `A garden is ${width} m long and ${height} m wide. What is the length around it?`,
        answer: 2 * (width + height),
        choices: createChoices(2 * (width + height), [width + height, width * height, 2 * width + height]),
        hint: 'Add all four sides.',
        visual: { type: 'perimeter', width, height },
      },
      {
        prompt: `A square side is ${height} m. What is the length around it?`,
        answer: height * 4,
        choices: createChoices(height * 4, [height * 2, height * height, height + 4]),
        hint: 'A square has 4 equal sides.',
        visual: { type: 'perimeter', width: height, height },
      },
      {
        prompt: `Two sides are ${width + height} m together. Both pairs are how many metres?`,
        answer: 2 * (width + height),
        choices: createChoices(2 * (width + height), [width + height, width * height, 4 * width]),
        hint: 'Double the two-side total.',
        visual: { type: 'bars', bars: [{ label: 'One pair', value: width + height }, { label: 'Other pair', value: width + height }] },
      },
      {
        prompt: `A rectangle has two long sides of ${width} m. What is their total?`,
        answer: width * 2,
        choices: createChoices(width * 2, [width, height * 2, width + height]),
        hint: 'Remove both widths, then the long sides remain.',
        visual: { type: 'perimeter', width, height },
      },
      {
        prompt: `Tara walks ${width} m, ${height} m, and ${width} m. How far did she walk?`,
        answer: width + height + width,
        choices: createChoices(width + height + width, [width + height, width * 2, width + height * 2]),
        hint: 'Add the three walked sides.',
        visual: { type: 'bars', bars: [{ label: 'Side 1', value: width }, { label: 'Side 2', value: height }, { label: 'Side 3', value: width }] },
      },
    ])
  }

  if (['dividing-equal-parts', 'equal-groups', 'halves-look-alike'].includes(game.id)) {
    const people = n(2, 3, 2)
    const share = n(5, 4, 2)
    const total = people * share
    return withBase([
      {
        prompt: `${total} sweets are shared by ${people} children. How many for each child?`,
        answer: share,
        choices: createChoices(share, [people, share + 1, total]),
        hint: 'Share the total into equal groups.',
        visual: { type: 'sharing', total, people },
      },
      {
        prompt: `${people} plates have ${share} fruits each. How many fruits in all?`,
        answer: total,
        choices: createChoices(total, [people + share, total + share, total - people]),
        hint: 'Equal groups can be multiplied.',
        visual: { type: 'groups', groups: Array.from({ length: people }, () => share) },
      },
      {
        prompt: `A chocolate has ${share * 2} pieces. Half are eaten. How many pieces are eaten?`,
        answer: share,
        choices: createChoices(share, [share * 2, share + 2, people]),
        hint: 'Half means one of two equal parts.',
        visual: { type: 'sharing', total: share * 2, people: 2 },
      },
      {
        prompt: `${people + 1} groups have ${share} beads each. How many beads?`,
        answer: (people + 1) * share,
        choices: createChoices((people + 1) * share, [people * share, share + people + 1, (people + 2) * share]),
        hint: 'Count the same amount in each group.',
        visual: { type: 'groups', groups: Array.from({ length: people + 1 }, () => share) },
      },
      {
        prompt: `${total + share} stickers are put in groups of ${share}. How many groups?`,
        answer: people + 1,
        choices: createChoices(people + 1, [people, share, people + 2]),
        hint: 'Find how many equal groups of the same size fit.',
        visual: { type: 'sharing', total: total + share, people: share },
      },
    ])
  }

  if (['patterns', 'smart-tables', 'ai-digital-literacy'].includes(game.id)) {
    const start = n(2, 6, 2)
    const step = n(5, 4, 2)
    return withBase([
      {
        prompt: `What comes next? ${start}, ${start + step}, ${start + step * 2}, __`,
        answer: start + step * 3,
        choices: createChoices(start + step * 3, [start + step * 2, start + step * 4, start + 3]),
        hint: `Add ${step} each time.`,
        visual: { type: 'pattern', values: [start, start + step, start + step * 2, '?'] },
      },
      {
        prompt: `Double ${step}. What do you get?`,
        answer: step * 2,
        choices: createChoices(step * 2, [step + 2, step * 3, step]),
        hint: 'Double means multiply by 2.',
        visual: { type: 'pattern', values: [step, 'x2', '?'] },
      },
      {
        prompt: `${step} x 4 = ?`,
        answer: step * 4,
        choices: createChoices(step * 4, [step + 4, step * 3, step * 5]),
        hint: `Add ${step} four times.`,
        visual: { type: 'groups', groups: [step, step, step, step] },
      },
      {
        prompt: `How many are even? ${start}, ${start + 1}, ${start + 2}, ${start + 3}`,
        answer: 2,
        choices: createChoices(2, [1, 3, 4]),
        hint: 'Even numbers can be shared into two equal groups.',
        visual: { type: 'pattern', values: [start, start + 1, start + 2, start + 3] },
      },
      {
        prompt: `Start at ${start}. Add ${step}, then add ${step} again. What is the answer?`,
        answer: start + step * 2,
        choices: createChoices(start + step * 2, [start + step, start + step * 3, step * 2]),
        hint: 'Follow both steps in order.',
        visual: { type: 'pattern', values: [start, `+${step}`, `+${step}`, '?'] },
      },
    ])
  }

  if (['how-much-more-less', 'maths-around-us'].includes(game.id)) {
    const small = n(3, 8, 5)
    const more = n(8, 5, 3)
    return withBase([
      {
        prompt: `Ravi has ${small + more} marbles. Tara has ${small}. How many more does Ravi have?`,
        answer: more,
        choices: createChoices(more, [small, small + more, more + 2]),
        hint: 'Subtract to compare.',
        visual: { type: 'bars', bars: [{ label: 'Ravi', value: small + more }, { label: 'Tara', value: small }] },
      },
      {
        prompt: `A shop has ${small + more} bananas. It sells ${more}. How many are left?`,
        answer: small,
        choices: createChoices(small, [more, small + more, small - 1]),
        hint: 'Subtract the sold bananas.',
        visual: { type: 'bars', bars: [{ label: 'Had', value: small + more }, { label: 'Sold', value: more }] },
      },
      {
        prompt: `One ticket is ${small} coins. How many coins for 2 tickets?`,
        answer: small * 2,
        choices: createChoices(small * 2, [small + 2, small * 3, small]),
        hint: 'Two tickets means double the cost.',
        visual: { type: 'groups', groups: [small, small] },
      },
      {
        prompt: `Tara walks ${small} m and then ${more} m. How far in all?`,
        answer: small + more,
        choices: createChoices(small + more, [small, more, small + more + 2]),
        hint: 'Add both distances.',
        visual: { type: 'bars', bars: [{ label: 'Morning', value: small }, { label: 'Evening', value: more }] },
      },
      {
        prompt: `A box has ${small + more} sweets. ${small} are red. How many are not red?`,
        answer: more,
        choices: createChoices(more, [small, small + more, more + small + 1]),
        hint: 'Take away the red sweets.',
        visual: { type: 'bars', bars: [{ label: 'All', value: small + more }, { label: 'Red', value: small }] },
      },
    ])
  }

  const groups = n(3, 4, 2)
  const groupSize = n(6, 4, 3)
  return withBase([
    {
      prompt: `${groups} rows have ${groupSize} objects each. How many objects?`,
      answer: groups * groupSize,
      choices: createChoices(groups * groupSize, [groups + groupSize, groups * groupSize + 2, groups * groupSize - groupSize]),
      hint: 'Multiply rows by objects in each row.',
      visual: { type: 'groups', groups: Array.from({ length: groups }, () => groupSize) },
    },
    {
      prompt: `What comes next? ${groupSize}, ${groupSize * 2}, ${groupSize * 3}, __`,
      answer: groupSize * 4,
      choices: createChoices(groupSize * 4, [groupSize * 3, groupSize * 5, groupSize + 4]),
      hint: 'Skip-count by the same number.',
      visual: { type: 'pattern', values: [groupSize, groupSize * 2, groupSize * 3, '?'] },
    },
    {
      prompt: `${groups * groupSize} objects go into ${groups} boxes equally. How many in each box?`,
      answer: groupSize,
      choices: createChoices(groupSize, [groups, groupSize + 1, groups * groupSize]),
      hint: 'Divide into equal boxes.',
      visual: { type: 'sharing', total: groups * groupSize, people: groups },
    },
    {
      prompt: `One team has ${groupSize} flags. ${groups} teams have how many flags?`,
      answer: groups * groupSize,
      choices: createChoices(groups * groupSize, [groups + groupSize, groupSize * 2, groups * groupSize + groups]),
      hint: 'Each team has the same number.',
      visual: { type: 'groups', groups: Array.from({ length: groups }, () => groupSize) },
    },
    {
      prompt: `Tara counts ${groups * groupSize} shells and gives away ${groupSize}. How many shells remain?`,
      answer: groups * groupSize - groupSize,
      choices: createChoices(groups * groupSize - groupSize, [groups * groupSize, groupSize, groups * groupSize - groups]),
      hint: 'Subtract the shells given away.',
      visual: { type: 'bars', bars: [{ label: 'Shells', value: groups * groupSize }, { label: 'Given', value: groupSize }] },
    },
  ])
}

const createQuestionDeck = (game: GameMeta) => {
  return shuffle(buildGameWarmupDeck(game)).slice(0, TOTAL_ROUNDS)
}

function QuestionVisualPanel({ visual }: { visual: QuestionVisual }) {
  if (visual.type === 'bars') {
    const max = Math.max(...visual.bars.map((bar) => bar.value), 1)

    return (
      <div className="visual-panel bars-visual" aria-label="Bar model visual">
        {visual.bars.map((bar) => (
          <div className="bar-row" key={bar.label}>
            <span>{bar.label}</span>
            <div>
              <strong style={{ width: `${Math.max(12, (bar.value / max) * 100)}%` }}>
                {bar.value}
              </strong>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (visual.type === 'pattern') {
    return (
      <div className="visual-panel pattern-visual" aria-label="Pattern visual">
        {visual.values.map((value, index) => (
          <span key={`${value}-${index}`}>{value}</span>
        ))}
      </div>
    )
  }

  if (visual.type === 'clock') {
    const hourRotation = ((visual.hour % 12) / 12) * 360
    const nextHour = visual.hour + visual.addHours
    const nextRotation = ((nextHour % 12) / 12) * 360

    return (
      <div className="visual-panel clock-visual" aria-label="Clock visual">
        <div className="clock-face">
          <span>12</span>
          <span>3</span>
          <span>6</span>
          <span>9</span>
          <i className="clock-hand current" style={{ transform: `rotate(${hourRotation}deg)` }} />
          <i className="clock-hand next" style={{ transform: `rotate(${nextRotation}deg)` }} />
        </div>
        <p>{visual.addHours >= 0 ? `+${visual.addHours}` : visual.addHours} hour</p>
      </div>
    )
  }

  if (visual.type === 'sharing') {
    const perGroup = Math.max(1, Math.floor(visual.total / visual.people))

    return (
      <div className="visual-panel sharing-visual" aria-label="Sharing visual">
        {Array.from({ length: visual.people }).map((_, groupIndex) => (
          <div className="share-box" key={groupIndex}>
            {Array.from({ length: Math.min(10, perGroup) }).map((__, itemIndex) => (
              <span key={itemIndex} />
            ))}
          </div>
        ))}
      </div>
    )
  }

  if (visual.type === 'perimeter') {
    return (
      <div className="visual-panel perimeter-visual" aria-label="Perimeter visual">
        <div className="perimeter-box">
          <span className="top">{visual.width} m</span>
          <span className="right">{visual.height} m</span>
          <span className="bottom">{visual.width} m</span>
          <span className="left">{visual.height} m</span>
        </div>
      </div>
    )
  }

  if (visual.type === 'bottles') {
    const max = Math.max(...visual.bottles.map((bottle) => bottle.value), 1)

    return (
      <div className="visual-panel bottles-visual" aria-label="Bottle visual">
        {visual.bottles.map((bottle) => (
          <div className="bottle" key={bottle.label}>
            <div>
              <span style={{ height: `${Math.max(18, (bottle.value / max) * 100)}%` }} />
            </div>
            <strong>{bottle.label}</strong>
            <small>{bottle.value} L</small>
          </div>
        ))}
      </div>
    )
  }

  if (visual.type === 'scale') {
    return (
      <div className="visual-panel scale-visual" aria-label="Scale visual">
        <div className="scale-pan">
          <strong>{visual.left} kg</strong>
        </div>
        <div className="scale-post" />
        <div className="scale-pan">
          <strong>{visual.right} kg</strong>
        </div>
      </div>
    )
  }

  if (visual.type === 'shapes') {
    return (
      <div className="visual-panel shapes-visual" aria-label="Shapes visual">
        {visual.shapes.map((shape) => (
          <div className="shape-card" key={shape.label}>
            <span className={shape.sides === 0 ? 'shape-dot circle' : 'shape-dot'}>
              {shape.sides || ''}
            </span>
            <strong>{shape.label}</strong>
            <small>{shape.sides} sides</small>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="visual-panel group-visual" aria-label="Equal groups visual">
      {visual.groups.map((groupSize, groupIndex) => (
        <div className="object-group" key={groupIndex}>
          {Array.from({ length: groupSize }).map((_, itemIndex) => (
            <span key={itemIndex} />
          ))}
        </div>
      ))}
    </div>
  )
}

function App() {
  const [screen, setScreen] = useState<Screen>('library')
  const [selectedGame, setSelectedGame] = useState<GameMeta>(gameCatalog[0])
  const [deck, setDeck] = useState<Question[]>(() => createQuestionDeck(gameCatalog[0]))
  const [round, setRound] = useState(0)
  const [score, setScore] = useState(0)
  const [coins, setCoins] = useState(0)
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null)
  const [answerState, setAnswerState] = useState<AnswerState>('idle')

  const question = deck[round]
  const isComplete = round >= TOTAL_ROUNDS

  const mastery = useMemo(() => Math.round((score / TOTAL_ROUNDS) * 100), [score])
  const stars = Math.max(1, Math.ceil(mastery / 34))
  const progress = Math.min(100, Math.round((round / TOTAL_ROUNDS) * 100))

  const resetMission = (game = selectedGame) => {
    setDeck(createQuestionDeck(game))
    setRound(0)
    setScore(0)
    setCoins(0)
    setSelectedChoice(null)
    setAnswerState('idle')
  }

  const startGame = (game: GameMeta) => {
    setSelectedGame(game)
    resetMission(game)
    setScreen('playing')
  }

  const showLibrary = () => {
    setScreen('library')
    setSelectedChoice(null)
    setAnswerState('idle')
  }

  const chooseAnswer = (choice: number) => {
    if (answerState === 'correct' || isComplete) {
      return
    }

    setSelectedChoice(choice)

    if (choice === question.answer) {
      setAnswerState('correct')
      setScore((current) => current + 1)
      setCoins((current) => current + 10)
      return
    }

    setAnswerState('incorrect')
  }

  const nextRound = () => {
    if (round + 1 >= TOTAL_ROUNDS) {
      setRound(TOTAL_ROUNDS)
      setScreen('complete')
      return
    }

    setRound((current) => current + 1)
    setSelectedChoice(null)
    setAnswerState('idle')
  }

  const restart = () => {
    resetMission()
    setScreen('playing')
  }

  if (screen === 'library') {
    return (
      <main className="library-shell">
        <section className="library-hero" aria-labelledby="library-title">
          <div>
            <p className="eyebrow">PEHCHAAN Class 4 Mathematics</p>
            <h1 id="library-title">Choose a maths game</h1>
            <p>
              Pick any game, play 5 fresh questions, and learn with clear hints.
            </p>
          </div>
          <img src={heroImg} alt="" />
        </section>

        <div className="library-toolbar" aria-label="Games summary">
          <div>
            <strong>{gameCatalog.length}</strong>
            <span>games ready</span>
          </div>
          <div>
            <strong>{TOTAL_ROUNDS}</strong>
            <span>questions per game</span>
          </div>
          <div>
            <strong>0</strong>
            <span>repeated questions</span>
          </div>
        </div>

        <section className="games-list" aria-label="Available maths games">
          {gameCatalog.map((game) => (
            <article className="game-card" key={game.id}>
              <div className="game-card-top">
                <p className="story-label">{game.topic}</p>
                <h2>{game.title}</h2>
                <p>{game.description}</p>
              </div>

              <button
                className="primary-action"
                type="button"
                onClick={() => startGame(game)}
              >
                Start
              </button>
            </article>
          ))}
        </section>
      </main>
    )
  }

  if (screen === 'complete' || isComplete) {
    return (
      <main className="app-shell">
        <section className="summary-screen" aria-labelledby="summary-title">
          <div className="summary-copy">
            <p className="eyebrow">Mission complete</p>
            <h1 id="summary-title">Great work!</h1>
            <p>
              You solved {score} of {TOTAL_ROUNDS} {selectedGame.title} missions and
              collected {coins} coins.
            </p>
          </div>

          <div className="result-grid" aria-label="Game results">
            <div>
              <span>Score</span>
              <strong>{score}/{TOTAL_ROUNDS}</strong>
            </div>
            <div>
              <span>Stars</span>
              <strong>{stars}/3</strong>
            </div>
            <div>
              <span>Progress</span>
              <strong>{mastery}%</strong>
            </div>
            <div>
              <span>Questions repeated</span>
              <strong>0</strong>
            </div>
          </div>

          <div className="summary-actions">
            <button className="secondary-action" type="button" onClick={showLibrary}>
              Home
            </button>
            <button className="primary-action" type="button" onClick={restart}>
              Play again
            </button>
          </div>
        </section>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <section className="mission-hero" aria-label="How Many Times math game">
        <img src={heroImg} alt="" />
        <div className="hero-copy">
          <p className="eyebrow">PEHCHAAN Class 4 Mathematics</p>
          <h1>{selectedGame.title}</h1>
          <p>{selectedGame.description}</p>
        </div>
      </section>

        <section className="game-board" aria-label="Current question">
        <div className="play-header">
          <button className="back-link" type="button" onClick={showLibrary}>
            Home
          </button>
        </div>

        <div className="top-bar">
          <div>
            <span>Game</span>
            <strong>{selectedGame.topic}</strong>
          </div>
          <div>
            <span>Coins</span>
            <strong>{coins}</strong>
          </div>
          <div>
            <span>Round</span>
            <strong>{round + 1}/{TOTAL_ROUNDS}</strong>
          </div>
        </div>

        <div className="progress-track" aria-label={`${progress}% complete`}>
          <span style={{ width: `${progress}%` }} />
        </div>

        <div className="mission-card">
          <div className="mission-copy">
            <p className="story-label">{question.story}</p>
            <h2>{question.prompt}</h2>
            <p className="no-repeat-note">
              Unique question {round + 1} of {TOTAL_ROUNDS}
            </p>
          </div>

          <QuestionVisualPanel visual={question.visual} />
        </div>

        <div className="choice-grid" aria-label="Answer choices">
          {question.choices.map((choice) => {
            const isSelected = selectedChoice === choice
            const isCorrect = answerState === 'correct' && isSelected
            const isWrong = answerState === 'incorrect' && isSelected

            return (
              <button
                className={[
                  'choice-button',
                  isCorrect ? 'is-correct' : '',
                  isWrong ? 'is-wrong' : '',
                ].join(' ')}
                key={choice}
                type="button"
                onClick={() => chooseAnswer(choice)}
              >
                {choice}
              </button>
            )
          })}
        </div>

        <div className={`feedback ${answerState}`}>
          {answerState === 'idle' && 'Choose the correct answer.'}
          {answerState === 'incorrect' && question.hint}
          {answerState === 'correct' && 'Great! That group count is correct.'}
        </div>

        <div className="action-row">
          <button
            className="secondary-action"
            type="button"
            onClick={() => setAnswerState('incorrect')}
          >
            Show hint
          </button>
          <button
            className="primary-action"
            type="button"
            onClick={nextRound}
            disabled={answerState !== 'correct'}
          >
            Next mission
          </button>
        </div>
      </section>
    </main>
  )
}

export default App
