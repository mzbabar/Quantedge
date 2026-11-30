// Topic lessons for /learn. Every question is original (written by MZB Academy, not taken from GMAC).
// The answers are double-checked in scripts/check-learn.js.
module.exports = [
{
  slug: 'gmat-number-properties',
  group: 'topic',
  title: 'GMAT Number Properties: Divisibility, Primes and Remainders',
  seoTitle: 'GMAT Number Properties: Divisibility, Primes, Remainders + Practice Questions',
  description: 'Learn GMAT number properties step by step: divisibility rules, prime factorization, number of factors, GCF and LCM, odd and even rules, remainders and units-digit cycles, with worked examples.',
  keywords: ['GMAT number properties', 'GMAT remainder problems', 'GMAT divisibility', 'GMAT prime factorization', 'GMAT odd even', 'GMAT units digit', 'GMAT integer properties'],
  faq: [
    ['How common are number properties on GMAT Quant?', 'Very common. Divisibility, primes, remainders and odd/even reasoning appear across the section, often inside other question types.'],
    ['Is 1 a prime number?', 'No. A prime has exactly two positive factors, 1 and itself. 2 is the only even prime.'],
  ],
  related: ['gmat-exponents-and-roots', 'gmat-algebra', 'gmat-quant-formulas'],
  body: `
Number properties questions test how integers behave: what divides what, which numbers are prime, and what is left over after division. They reward reasoning more than calculation, which makes them perfect for a no-calculator test.

## Key ideas

- **Prime:** a positive integer with exactly two factors (2, 3, 5, 7, 11, 13 ...). 1 is not prime. 2 is the only even prime.
- **Prime factorization:** write every integer as a product of primes. 72 = 2³ × 3².
- **Number of factors:** if n = p^a × q^b, n has (a + 1)(b + 1) positive factors.
- **GCF × LCM = product** of the two numbers.
- **Remainders:** Dividend = Divisor × Quotient + Remainder, with 0 ≤ Remainder < Divisor.
- **Odd and even:** odd × odd = odd; anything × even = even; odd + odd = even.

| Divisible by | Rule |
|---|---|
| 3 | Sum of digits divisible by 3 |
| 4 | Last two digits divisible by 4 |
| 6 | Divisible by both 2 and 3 |
| 9 | Sum of digits divisible by 9 |

## Worked example 1: remainders

**When the positive integer n is divided by 6, the remainder is 4. What is the remainder when n is divided by 3?**

1. Write n = 6k + 4 for some integer k ≥ 0.
2. 6k is a multiple of 3, so it leaves remainder 0.
3. 4 divided by 3 leaves remainder 1.
4. **Answer: 1.** Check with a number: n = 10 → 10 ÷ 3 leaves 1. ✓

## Worked example 2: number of factors

**How many positive factors does 72 have?**

1. Prime factorization: 72 = 2³ × 3².
2. Add 1 to each exponent and multiply: (3 + 1)(2 + 1) = 12.
3. **Answer: 12.**

## Worked example 3: odd and even

**If x and y are integers and xy + x is odd, which must be true?**

1. Factor: xy + x = x(y + 1).
2. A product is odd only if every factor is odd, so x is odd **and** y + 1 is odd.
3. y + 1 odd means y is even.
4. **Answer: x is odd and y is even.**

> **Tutor tip:** For "must be true" questions, test the smallest cases: 0, 1, 2, −1. One counterexample eliminates a choice.

## Units-digit cycles

Powers repeat their last digit in short cycles. Powers of 7 end in 7, 9, 3, 1, then repeat every 4. To find the units digit of 7^25, divide 25 by 4: remainder 1, so it ends in 7.

## Your turn

1. What is the remainder when 7^25 is divided by 5?
2. What is the greatest prime factor of 2^10 − 1?
3. What are the GCF and LCM of 12 and 18, and what is their product?

## Answers

1. **2.** 7^25 ends in 7 (see the cycle above), and any number ending in 7 leaves remainder 2 when divided by 5.
2. **31.** 2^10 − 1 = 1,023 = 3 × 11 × 31.
3. **GCF 6, LCM 36.** Their product is 216, which equals 12 × 18. ✓
`,
},
{
  slug: 'gmat-percent-problems',
  group: 'topic',
  title: 'GMAT Percent Problems: Percent Change, Discounts and Interest',
  seoTitle: 'GMAT Percent Problems: Percent Change, Successive Percents, Interest (Examples)',
  description: 'Master GMAT percent questions: percent of a number, percent change, successive increases and decreases, reverse percents, and simple versus compound interest, with step-by-step solutions.',
  keywords: ['GMAT percent problems', 'GMAT percentage questions', 'GMAT percent change', 'GMAT compound interest', 'GMAT successive percentage', 'GMAT discount problems'],
  faq: [
    ['What is the fastest way to do percent change on the GMAT?', 'Use multipliers. A 20% increase is × 1.2 and a 15% decrease is × 0.85. For successive changes, multiply the multipliers.'],
    ['Is a 20% increase followed by a 20% decrease back to the start?', 'No. 1.2 × 0.8 = 0.96, so the result is a 4% decrease overall.'],
  ],
  related: ['gmat-ratios-proportions', 'gmat-rate-work-problems', 'gmat-quant-formulas'],
  body: `
Percents appear in a large share of GMAT word problems: prices, discounts, populations, profit and interest. Think of every percent change as a multiplier and these questions get fast.

## Key ideas

- **Part = Percent × Whole.** 15% of 80 = 0.15 × 80 = 12.
- **Percent change = (New − Old) ÷ Old.** Always divide by the *original*.
- **Multipliers:** up r% → × (1 + r/100); down r% → × (1 − r/100).
- **Successive changes multiply.** They do not add.
- **Reverse percent:** if the price after a 15% discount is $68, the original is 68 ÷ 0.85.

> **Trap:** From 40 to 50 is a 25% increase, but from 50 back to 40 is a 20% decrease. The base changes.

## Worked example 1: successive changes

**A price rises 20% and then falls 20%. What is the overall percent change?**

1. Multiply the factors: 1.20 × 0.80 = 0.96.
2. 0.96 means 96% of the original.
3. **Answer: a 4% decrease.**

## Worked example 2: reverse percent

**After a 15% discount, a jacket costs $68. What was the original price?**

1. Sale price = 0.85 × Original.
2. Original = 68 ÷ 0.85 = 80.
3. **Answer: $80.** Check: 15% of 80 is 12, and 80 − 12 = 68. ✓

## Worked example 3: percent of a percent

**30% of x equals 45% of y. x is what percent of y?**

1. 0.30x = 0.45y, so x = 1.5y.
2. **Answer: 150%.**

> **Tutor tip:** When no actual amounts are given, pick 100 as the starting value. Percents of 100 are instant.

## Simple and compound interest

- **Simple:** interest = P × r × t. $1,000 at 6% for 3 years earns $180.
- **Compound (annually):** A = P(1 + r)^t. $2,000 at 5% for 2 years grows to 2,000 × 1.1025 = $2,205.

## Your turn

1. A town of 5,000 people grows 10% per year. What is its population after 2 years?
2. What percent of 80 is 30?
3. How much interest does $2,000 earn in 2 years at 5% compounded annually?

## Answers

1. **6,050.** 5,000 × 1.1 × 1.1 = 6,050.
2. **37.5%.** 30 ÷ 80 = 0.375.
3. **$205.** 2,000 × 1.05² = 2,205, so interest = 205.
`,
},
{
  slug: 'gmat-ratios-proportions',
  group: 'topic',
  title: 'GMAT Ratios and Proportions',
  seoTitle: 'GMAT Ratio Problems: Ratios, Proportions and Combined Ratios (Worked Examples)',
  description: 'Learn to solve GMAT ratio questions fast: parts of a whole, the multiplier (k) method, combining ratios with a shared term, changing ratios and proportions, with worked examples and practice.',
  keywords: ['GMAT ratio problems', 'GMAT ratios and proportions', 'GMAT combined ratios', 'GMAT ratio questions', 'GMAT proportion problems'],
  faq: [
    ['What is the multiplier method for ratios?', 'If a : b = 3 : 5, write a = 3k and b = 5k. The unknown k turns any ratio into equations you can solve.'],
  ],
  related: ['gmat-percent-problems', 'gmat-rate-work-problems', 'gmat-algebra'],
  body: `
A ratio compares quantities. The key to every GMAT ratio question is to turn the ratio into actual amounts with a multiplier, usually written k.

## Key ideas

- **Multiplier method:** a : b = 3 : 5 means a = 3k and b = 5k.
- **Parts of a total:** with ratio 3 : 5, there are 8 parts in all, so the first share is 3/8 of the total.
- **Combining ratios:** make the shared term the same in both ratios.
- **Proportion:** a/b = c/d means ad = bc (cross-multiply).

## Worked example 1: parts of a total

**A class of 40 has boys and girls in the ratio 3 : 5. How many are boys?**

1. Total parts = 3 + 5 = 8, so each part = 40 ÷ 8 = 5.
2. Boys = 3 × 5 = 15 (and girls = 25).
3. **Answer: 15.**

## Worked example 2: combining ratios

**a : b = 2 : 3 and b : c = 4 : 5. What is a : b : c?**

1. b is 3 in the first ratio and 4 in the second. Make both 12.
2. Multiply the first ratio by 4: a : b = 8 : 12.
3. Multiply the second by 3: b : c = 12 : 15.
4. **Answer: 8 : 12 : 15.**

## Worked example 3: a changing ratio

**Boys and girls in a class are in the ratio 3 : 5. After 6 more boys join, the ratio is 3 : 4. How many girls are there?**

1. Boys = 3k, girls = 5k.
2. (3k + 6) / 5k = 3/4.
3. Cross-multiply: 4(3k + 6) = 15k → 12k + 24 = 15k → k = 8.
4. Girls = 5 × 8 = 40.
5. **Answer: 40.** Check: boys go from 24 to 30, and 30 : 40 = 3 : 4. ✓

> **Tutor tip:** If the number of girls does not change, you can also match that term: girls are 5 parts before and 4 parts after, so rewrite both ratios with girls = 20 and compare boys.

## Your turn

1. $360 is shared in the ratio 2 : 3 : 4. What is the largest share?
2. If x/y = 3/4, what is (x + y)/(y − x)?
3. On a map, 1 inch represents 25 miles. How many miles do 3.4 inches represent?

## Answers

1. **$160.** 9 parts; each part is $40; the largest is 4 × 40.
2. **7.** Let x = 3 and y = 4: (3 + 4)/(4 − 3) = 7.
3. **85 miles.** 3.4 × 25 = 85.
`,
},
{
  slug: 'gmat-rate-work-problems',
  group: 'topic',
  title: 'GMAT Rate and Work Problems',
  seoTitle: 'GMAT Rate Problems and Work Problems: Formulas, Average Speed, Worked Examples',
  description: 'Solve GMAT rate, speed and work problems with one method: distance = rate × time, average speed, relative speed, combined work rates, pipes and machines, with step-by-step examples.',
  keywords: ['GMAT rate problems', 'GMAT work problems', 'GMAT speed distance time', 'GMAT average speed', 'GMAT work rate formula', 'GMAT combined work'],
  faq: [
    ['What is the formula for combined work on the GMAT?', 'Add the rates. If A finishes in a hours and B in b hours, together they do 1/a + 1/b of the job per hour, so the time together is ab ÷ (a + b).'],
    ['Why is average speed not the average of the two speeds?', 'Because you spend more time at the slower speed. Average speed is total distance divided by total time.'],
  ],
  related: ['gmat-ratios-proportions', 'gmat-algebra', 'gmat-quant-formulas'],
  body: `
Rate and work problems share one idea: **Amount = Rate × Time.** For travel, the amount is distance. For work, it is the fraction of the job done.

## Key ideas

- **Distance = Rate × Time.** Keep units consistent (miles and hours, or km and minutes).
- **Average speed = total distance ÷ total time.**
- **Equal distances at speeds a and b:** average speed = 2ab ÷ (a + b).
- **Relative speed:** toward each other, add the speeds; same direction, subtract.
- **Work:** a job done in t hours has a rate of 1/t job per hour. Rates working together add.

## Worked example 1: average speed

**A driver goes to a city at 60 mph and returns the same route at 40 mph. What is the average speed for the round trip?**

1. Pick a distance that suits both speeds: 120 miles each way.
2. Time = 120/60 + 120/40 = 2 + 3 = 5 hours.
3. Average speed = 240 ÷ 5 = 48 mph.
4. **Answer: 48 mph** (not 50). Formula check: 2 × 60 × 40 ÷ 100 = 48. ✓

## Worked example 2: working together

**Ana can paint a room in 6 hours; Ben can paint it in 12 hours. How long does it take them together?**

1. Rates: 1/6 + 1/12 = 2/12 + 1/12 = 3/12 = 1/4 room per hour.
2. Time = 1 ÷ (1/4) = 4 hours.
3. **Answer: 4 hours.**

## Worked example 3: moving toward each other

**Two trains start 300 miles apart and travel toward each other at 70 mph and 80 mph. When do they meet?**

1. The gap closes at 70 + 80 = 150 mph.
2. Time = 300 ÷ 150 = 2 hours.
3. **Answer: 2 hours.**

> **Tutor tip:** Build a small table with rows for each person or machine and columns for Rate, Time and Amount. Fill in what you know and the equation appears.

## Your turn

1. A pipe fills a tank in 4 hours; a drain empties it in 6 hours. With both open, how long does it take to fill the empty tank?
2. A car travels 150 miles in 2.5 hours. At the same speed, how many minutes does it take to travel 40 miles?
3. 5 machines make 200 parts in 4 hours. At the same rate, how many parts do 8 machines make in 3 hours?

## Answers

1. **12 hours.** 1/4 − 1/6 = 1/12 tank per hour.
2. **40 minutes.** Speed = 60 mph, which is 1 mile per minute.
3. **240 parts.** One machine makes 200 ÷ (5 × 4) = 10 parts per hour; 8 × 3 × 10 = 240.
`,
},
{
  slug: 'gmat-algebra',
  group: 'topic',
  title: 'GMAT Algebra: Equations, Quadratics and Functions',
  seoTitle: 'GMAT Algebra: Linear Equations, Quadratics, Systems and Functions (With Examples)',
  description: 'The GMAT algebra you need: solving linear equations and systems, factoring quadratics, algebraic identities, functions and word-problem translation, with worked examples and common traps.',
  keywords: ['GMAT algebra', 'GMAT quadratic equations', 'GMAT linear equations', 'GMAT functions', 'GMAT system of equations', 'GMAT algebra questions'],
  faq: [
    ['What algebra is on the GMAT Focus Edition?', 'Linear equations and systems, quadratics, inequalities, absolute value, exponents, functions, and coordinate ideas such as slope. Plane geometry is not tested.'],
    ['Can I divide both sides by x?', 'Only if you know x is not zero. Dividing by a variable can lose the solution x = 0, a common GMAT trap.'],
  ],
  related: ['gmat-inequalities-absolute-value', 'gmat-exponents-and-roots', 'gmat-rate-work-problems'],
  body: `
Algebra is the engine behind most GMAT Quant questions, including word problems. Get fast at these four skills: solving equations, solving systems, factoring quadratics and spotting identities.

## Key ideas

- **Linear equations:** do the same thing to both sides until the variable is alone.
- **Systems:** add or subtract the equations to eliminate a variable.
- **Quadratics:** get everything on one side, factor, and set each factor to 0.
- **Identities:** (a + b)² = a² + 2ab + b², and a² − b² = (a + b)(a − b).
- **Functions:** f(x) is a rule. To find f(−2), replace every x with (−2).

## Worked example 1: a linear equation

**Solve 3(x − 2) = 2x + 5.**

1. Expand: 3x − 6 = 2x + 5.
2. Subtract 2x and add 6: x = 11.
3. **Answer: x = 11.**

## Worked example 2: a system

**x + y = 10 and x − y = 4. What is xy?**

1. Add the equations: 2x = 14, so x = 7.
2. Then y = 3.
3. **Answer: xy = 21.**

## Worked example 3: a quadratic and the divide-by-x trap

**Solve x² = 4x.**

1. Do **not** divide by x. Move everything to one side: x² − 4x = 0.
2. Factor: x(x − 4) = 0.
3. **Answer: x = 0 or x = 4.** Dividing by x would have lost x = 0.

## Worked example 4: use an identity

**If a + b = 7 and ab = 10, what is a² + b²?**

1. (a + b)² = a² + 2ab + b², so 49 = a² + b² + 20.
2. **Answer: a² + b² = 29.** (Check: a = 5, b = 2 gives 25 + 4 = 29. ✓)

> **Tutor tip:** If a question asks for an expression such as 4x + 6y, look for a way to get it directly from the given equations instead of finding x and y separately.

## Your turn

1. If 2x + 3y = 12, what is 4x + 6y?
2. If x ≠ 3, what is the value of (x² − 9)/(x − 3) when x = 5?
3. If x² − 2x − 15 = 0 and x > 0, what is x?
4. If f(x) = 2x² − 3, what is f(−2)?

## Answers

1. **24.** It is exactly twice the first equation.
2. **8.** (x² − 9)/(x − 3) = x + 3 = 8.
3. **5.** (x − 5)(x + 3) = 0, and x must be positive.
4. **5.** 2 × 4 − 3 = 5.
`,
},
{
  slug: 'gmat-inequalities-absolute-value',
  group: 'topic',
  title: 'GMAT Inequalities and Absolute Value',
  seoTitle: 'GMAT Inequalities and Absolute Value: Rules, Traps and Practice Questions',
  description: 'Learn the GMAT inequality rules: flipping the sign, compound inequalities, counting integer solutions, absolute value equations and inequalities, and squared inequalities, with worked examples.',
  keywords: ['GMAT inequalities', 'GMAT absolute value', 'GMAT inequality rules', 'GMAT absolute value inequalities', 'GMAT modulus questions'],
  faq: [
    ['When do you flip the inequality sign?', 'When you multiply or divide both sides by a negative number. Never multiply by a variable unless you know its sign.'],
  ],
  related: ['gmat-algebra', 'gmat-number-properties', 'gmat-exponents-and-roots'],
  body: `
Inequalities work like equations with one big exception, and absolute value is simply distance on the number line. Learn the rules below and these questions become routine.

## Key ideas

- **Flip the sign** when you multiply or divide by a negative number.
- **Never multiply by a variable** unless you know whether it is positive or negative.
- **|x| is the distance from 0.** |x − 3| is the distance from 3.
- **|x − a| < b** means a − b < x < a + b.
- **|x − a| > b** means x < a − b or x > a + b.
- **x² < 9** means −3 < x < 3 (not just x < 3).

## Worked example 1: flipping the sign

**Solve −2x + 5 > 11.**

1. Subtract 5: −2x > 6.
2. Divide by −2 and flip: x < −3.
3. **Answer: x < −3.**

## Worked example 2: counting integer solutions

**How many integers x satisfy |x − 3| < 5?**

1. Rewrite: −5 < x − 3 < 5, so −2 < x < 8.
2. The integers are −1, 0, 1, 2, 3, 4, 5, 6, 7.
3. **Answer: 9.**

## Worked example 3: an absolute value equation

**If |2x + 1| = 7, what is the sum of all possible values of x?**

1. Case 1: 2x + 1 = 7, so x = 3.
2. Case 2: 2x + 1 = −7, so x = −4.
3. **Answer: 3 + (−4) = −1.**

> **Tutor tip:** When counting integers between two bounds, check whether each end is included (≤) or excluded (<). It changes the count by one.

## Your turn

1. How many integers n satisfy 3 ≤ 2n + 1 < 15?
2. If x < 0, what is |x| + x?
3. Solve x² < 9.

## Answers

1. **6.** 2 ≤ 2n < 14, so 1 ≤ n < 7: n = 1, 2, 3, 4, 5, 6.
2. **0.** For negative x, |x| = −x, so −x + x = 0.
3. **−3 < x < 3.**
`,
},
{
  slug: 'gmat-exponents-and-roots',
  group: 'topic',
  title: 'GMAT Exponents and Roots',
  seoTitle: 'GMAT Exponents and Roots: Rules, Same-Base Equations and Simplifying Radicals',
  description: 'All the GMAT exponent and root rules with examples: multiplying and dividing powers, negative and zero exponents, solving same-base equations, factoring powers, and simplifying square roots.',
  keywords: ['GMAT exponents', 'GMAT roots', 'GMAT exponent rules', 'GMAT square roots', 'GMAT radicals', 'GMAT exponent questions'],
  faq: [
    ['How do I solve equations like 4^x = 8^(x−1)?', 'Rewrite both sides with the same base (here, 2), then set the exponents equal: 2x = 3x − 3, so x = 3.'],
  ],
  related: ['gmat-number-properties', 'gmat-algebra', 'gmat-quant-formulas'],
  body: `
Exponent questions look scary but follow a handful of rules. The master move is to **rewrite everything with the same base**, usually a prime such as 2, 3 or 5.

## Key ideas

| Rule | Example |
|---|---|
| a^m × a^n = a^(m+n) | 2^5 × 2^3 = 2^8 = 256 |
| a^m ÷ a^n = a^(m−n) | 5^6 ÷ 5^4 = 25 |
| (a^m)^n = a^(mn) | (3^2)^3 = 3^6 = 729 |
| a^(−n) = 1/a^n | 2^(−3) = 1/8 |
| a^0 = 1 | 9^0 = 1 |
| √(ab) = √a × √b | √50 = √25 × √2 = 5√2 |

## Worked example 1: same base

**If 4^x = 8^(x − 1), what is x?**

1. Rewrite with base 2: 4^x = 2^(2x) and 8^(x − 1) = 2^(3x − 3).
2. Set the exponents equal: 2x = 3x − 3.
3. **Answer: x = 3.**

## Worked example 2: simplify roots

**What is √50 + √18?**

1. √50 = 5√2 and √18 = 3√2.
2. Add like terms: 8√2.
3. **Answer: 8√2.** (You cannot add 50 + 18 under one root.)

## Worked example 3: factor out a power

**If 2^(x + 2) − 2^x = 48, what is x?**

1. Factor out 2^x: 2^x(2² − 1) = 48, so 2^x × 3 = 48.
2. 2^x = 16 = 2^4.
3. **Answer: x = 4.**

> **Tutor tip:** When you see powers added or subtracted, factor out the smallest power. When you see them multiplied or divided, combine the exponents.

## Your turn

1. What is 9^4 ÷ 27^2?
2. Simplify 6/√3.
3. What is (0.2)^3?

## Answers

1. **9.** 9^4 = 3^8 and 27^2 = 3^6, so the quotient is 3^2.
2. **2√3.** Multiply top and bottom by √3: 6√3/3.
3. **0.008.** 0.2 × 0.2 × 0.2.
`,
},
{
  slug: 'gmat-statistics',
  group: 'topic',
  title: 'GMAT Statistics: Mean, Median, Range and Standard Deviation',
  seoTitle: 'GMAT Statistics: Mean, Median, Weighted Average and Standard Deviation (Examples)',
  description: 'GMAT statistics made simple: mean and the sum trick, median, mode, range, weighted averages, evenly spaced sets and standard deviation rules, with worked examples and practice questions.',
  keywords: ['GMAT statistics', 'GMAT mean median', 'GMAT standard deviation', 'GMAT weighted average', 'GMAT average problems', 'GMAT statistics questions'],
  faq: [
    ['Do I need to calculate standard deviation on the GMAT?', 'Rarely. You mostly need to compare spreads and know the rules: adding a constant does not change the standard deviation, and multiplying every value by k multiplies it by |k|.'],
  ],
  related: ['gmat-counting-probability', 'gmat-algebra', 'gmat-quant-formulas'],
  body: `
GMAT statistics is mostly about averages. The single most useful idea: **Sum = Mean × Count.** Convert averages to sums and most questions solve themselves.

## Key ideas

- **Mean** = sum ÷ count, so sum = mean × count.
- **Median:** the middle value in order; for an even count, the average of the middle two.
- **Mode:** the most frequent value. **Range:** largest − smallest.
- **Evenly spaced sets:** mean = median = (first + last) ÷ 2.
- **Weighted average:** total of all values ÷ total count.
- **Standard deviation** measures spread. Adding the same number to every value leaves it unchanged; multiplying every value by 3 triples it.

## Worked example 1: the sum trick

**The mean of five numbers is 12. Four of them are 8, 10, 14 and 15. What is the fifth?**

1. Sum of all five = 5 × 12 = 60.
2. Sum of the four = 47.
3. **Answer: 60 − 47 = 13.**

## Worked example 2: median of an even set

**What is the median of 3, 9, 4, 12, 7, 1?**

1. Put in order: 1, 3, 4, 7, 9, 12.
2. The middle two are 4 and 7.
3. **Answer: (4 + 7) ÷ 2 = 5.5.**

## Worked example 3: weighted average

**A class of 20 averages 70 on a test. Five new students average 80. What is the new class average?**

1. Total = 20 × 70 + 5 × 80 = 1,400 + 400 = 1,800.
2. Students = 25.
3. **Answer: 1,800 ÷ 25 = 72.**

> **Tutor tip:** A weighted average always sits closer to the larger group. Here 72 is much nearer 70 than 80, because 20 students outweigh 5.

## Your turn

1. What is the range of the set {−4, 2, 9, 3}?
2. The mean of four consecutive even integers is 15. What is the largest?
3. For {2, 3, 3, 5, 7, 7, 7}, what are the median and the mode?

## Answers

1. **13.** 9 − (−4) = 13.
2. **18.** The set is 12, 14, 16, 18 (evenly spaced, centered on 15).
3. **Median 5, mode 7.**
`,
},
{
  slug: 'gmat-counting-probability',
  group: 'topic',
  title: 'GMAT Counting and Probability (Combinatorics)',
  seoTitle: 'GMAT Probability and Combinatorics: Permutations, Combinations, Practice Questions',
  description: 'Learn GMAT counting and probability: the multiplication principle, permutations vs combinations, arrangements with repeats, independent events, without-replacement draws and "at least one" problems.',
  keywords: ['GMAT probability', 'GMAT combinatorics', 'GMAT permutations and combinations', 'GMAT counting problems', 'GMAT probability questions', 'GMAT at least one probability'],
  faq: [
    ['How do I know whether order matters?', 'Ask whether swapping two chosen items creates a different outcome. Picking a president and a treasurer: order matters (permutation). Picking a 2-person committee: it does not (combination).'],
    ['What is the trick for "at least one" probability?', 'Use the complement: P(at least one) = 1 − P(none). It is almost always faster.'],
  ],
  related: ['gmat-statistics', 'gmat-number-properties', 'gmat-quant-formulas'],
  body: `
Counting and probability questions are few but predictable. Decide whether **order matters**, count carefully, and use the complement whenever you see "at least".

## Key ideas

- **Multiplication principle:** 4 shirts and 3 pairs of trousers make 4 × 3 = 12 outfits.
- **Permutations** (order matters): nPr = n! ÷ (n − r)!
- **Combinations** (order does not matter): nCr = n! ÷ (r!(n − r)!). 7C3 = 35.
- **Arrangements with repeated items:** n! ÷ (a! b! ...). LEVEL has 5!/(2! 2!) = 30 arrangements.
- **Probability** = favorable ÷ total.
- **Independent events:** multiply. **"At least one":** 1 − P(none).

## Worked example 1: combinations

**How many ways can a 3-person team be chosen from 7 people?**

1. Order does not matter, so use combinations.
2. 7C3 = (7 × 6 × 5) ÷ (3 × 2 × 1) = 35.
3. **Answer: 35.**

## Worked example 2: at least one

**A fair coin is tossed 3 times. What is the probability of at least one head?**

1. P(no heads) = (1/2)³ = 1/8.
2. **Answer: 1 − 1/8 = 7/8.**

## Worked example 3: without replacement

**A bag has 4 red and 6 blue marbles. Two are drawn without replacement. What is the probability both are red?**

1. First red: 4/10. Second red (one red gone): 3/9.
2. Multiply: 4/10 × 3/9 = 12/90 = 2/15.
3. **Answer: 2/15.**

## Worked example 4: dice

**Two fair dice are rolled. What is the probability that the sum is 7?**

1. Total outcomes: 6 × 6 = 36.
2. Sums of 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1), which is 6 outcomes.
3. **Answer: 6/36 = 1/6.**

> **Tutor tip:** For "must sit together" problems, glue the items into one block, arrange the blocks, then multiply by the ways to arrange inside the block.

## Your turn

1. A committee needs 2 men chosen from 5 and 2 women chosen from 4. How many committees are possible?
2. A number is chosen at random from 1 to 10. What is the probability it is prime?
3. In how many ways can 5 people sit in a row if Amir and Bea must sit together?

## Answers

1. **60.** 5C2 × 4C2 = 10 × 6.
2. **2/5.** The primes are 2, 3, 5 and 7: 4 out of 10.
3. **48.** Treat Amir and Bea as one block: 4! arrangements × 2 orders inside the block = 48.
`,
},
];
