// One entry per project page. Sources of the measured numbers: src/data/README.md and each
// project's own repository. `big` is the giant number, with one value per button.
import results from './results.json';

const median = (values) => {
  const v = [...values].sort((a, b) => a - b);
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.ceil((v.length - 1) / 2)]) / 2;
};
const copySpeed = results.layout.steps.map((steps, i) => ({ steps, ratio: median(results.layout.lines.map((l) => l[i])) }));

export const cases = {
  'who-leads': {
    title: 'Who Leads?', kind: 'research', tone: 'blue',
    line: 'Two robots that never met carry a bar together, with no messages and nobody in charge.',
    description: 'Two simulated robots that never met carry a bar together in 83% of trips with one obstacle, with no messages and no chosen leader.',
    facts: [['When', 'August to December 2026'], ['Team', 'Four people, National Taiwan University'], ['My part', 'The handover study'], ['Tools', 'Python, MuJoCo, PPO, imitation learning']],
    intro: ['The question', [
      'Each robot holds one end of a bar and feels its partner only through it. If both lead, the bar is torn loose. If both wait, nothing moves.',
    ]],
    big: { scene: 'trips', heading: 'How often they arrive', label: 'Number of obstacles', choices: [
      ['1 obstacle', '83%', 'Mean of the simulated trips, ± 4 points.'],
      ['4 obstacles', '66%', 'Mean of the simulated trips, ± 6 points.'],
      ['8 obstacles', '44%', 'Mean of the simulated trips, ± 2 points.'],
    ] },
    sections: [
      { heading: 'The rules', scene: 'sense', text: ['It succeeds if the bar rests at the goal within 45 seconds. It fails if a grip lets go, something collides or time runs out.'] },
      { heading: 'The problem with copies', scene: 'partner', text: ['In training, the partner of a robot is usually its own copy. That does not prepare it for anybody else.'] },
      { heading: 'Two ways to train', text: ['The first method practises with partners that change role in the middle of a trip. Some lead firmly, some gently, some do nothing and some hesitate. It is charged for fighting a leader and for idling when nobody leads.', 'The second method practises with its own copies, with older robots and with a script. It also learns to guess what its partner does next, and it remembers the last five seconds.', 'We tried them apart from each other, and then put them together for the first time.'] },
      { heading: 'Each method alone', text: ['Before they met, each method was tested with partners it had never seen, next to a control trained without its idea.'],
        table: { caption: 'Trips completed with partners never met in training', head: ['The method', 'Control', 'Method'], rows: [['Learns both roles', '12–14%', '49%', 1], ['Practises with many', '28%', '41%', 1]] } },
      { heading: 'Who gives way', scene: 'carry', text: ['The front seat matters. With eight obstacles they arrive in 66% of trips with the first robot in front, and in 29% with the second. What is still missing is steering.'] },
      { heading: 'What I built', scene: 'handover', text: ['A smaller version of the same question: one arm holds a block and the other has to take it. Trained with a single kind of partner, the receiver stalls when the other arm behaves differently. I trained it with several.'],
        table: { caption: 'Success of the receiver, 900 simulated trials per number', head: ['The partner', 'One kind', 'Several'], rows: [['Waits', '7%', '95%', 1], ['Comes closer', '31%', '91%', 1], ['Lets go too early', '28%', '56%', 1], ['Lets go late', '90%', '78%'], ['As in training', '96%', '95%']] } },
      { heading: 'What it does not show', text: ['All of it is simulation. Nobody has tested it with people or with real robots yet.', 'Practising with several partners is not free: with one that is late to let go, success fell from 90% to 78%.'] },
    ],
    links: [['Code and data', 'https://github.com/MarioFengW/who-leads']],
  },
  'copy-or-keep': {
    title: 'Copy or Keep?', kind: 'research', tone: 'mist',
    line: 'A language model drops old tokens to save memory. Is it worth tidying what is left?',
    description: 'After a language model drops old tokens, copying the rest together pays for itself within eight steps. Measured on 36 traces with an RTX 4090.',
    facts: [['When', 'August to December 2026'], ['Team', 'Team paper, National Taiwan University'], ['My part', 'Benchmarks, hardware analysis and the paper'], ['Tools', 'Python, CUDA, FlashInfer, PyTorch']],
    intro: ['The question', [
      'The tokens that survive are scattered in memory. You can copy them together, which costs time once, or leave them in place behind a mask, which costs a little at every step.',
    ]],
    figure: { scene: 'memory', heading: 'The memory of the model' },
    big: { heading: 'Speed of copying against the mask', label: 'Steps after the copy', start: 3, choices: copySpeed.filter(({ steps }) => [1, 4, 8, 64].includes(steps)).map(({ steps, ratio }) => [
      `${steps} ${steps === 1 ? 'step' : 'steps'}`, `${ratio.toFixed(1)}×`, 'Median of 36 traces on an RTX 4090: time with a mask divided by time after copying. Below 1×, the mask wins.',
    ]) },
    sections: [
      { heading: 'How we measured it', scene: 'cards', text: ['The memory has the shape that Qwen3-8B uses. A slower and more exact calculation on the processor checked that the answers were right.'] },
      { heading: 'What came out', text: ['From eight steps on, copying was faster in every setting we tried. At 64 steps it was between 1.66 and 3.73 times faster. The mask is reliably faster only in the first two steps.'],
        table: { caption: 'How much faster copying is at 64 steps', head: ['The card', 'Least', 'Most'], rows: [['RTX 4090', '1.66×', '3.73×', 1], ['RTX 3090', '1.18×', '3.70×', 1], ['RTX 5070 Ti', '1.79×', '3.79×', 1]] } },
      { heading: 'What it costs', scene: 'peak', text: ['With very little memory left, sometimes only the mask fits. A small controller chooses between the two. It takes about half a millisecond to decide.'] },
      { heading: 'What it does not show', text: ['These numbers time the attention step alone. In a complete run of Qwen3-8B the gain is smaller, from 1.03 to 1.18 times.', 'There is a third way: read the survivors through an index of tokens. It avoids the copy and is as fast.'] },
    ],
    links: [['Paper and code', 'https://github.com/squarejellyfish/pp-final']],
  },
  'next-checkup': {
    title: 'The Next Checkup', kind: 'research', tone: 'frost',
    line: 'After a clear liver scan, who should repeat it, and when?',
    description: 'A model that estimates the risk of a first detection of fatty liver at the next health checkup. It finds 72% of them by flagging 34% of the checkups.',
    facts: [['When', 'September to December 2026'], ['Team', 'Five people, National Taiwan University'], ['My part', 'The experiments'], ['Tools', 'Python, PyTorch, TabM, MambaTab, LightGBM']],
    intro: ['The question', [
      'An ultrasound shows no fatty liver today. Nothing tells that person when to scan again. We estimate the risk that it appears at the next checkup, from the measurements of the last one.',
    ]],
    big: { scene: 'checkups', heading: 'One test, on later years', label: 'Step', choices: [
      ['The test', '19,677', 'Checkups from 2011 on. The models learned only from earlier years.'],
      ['Flagged', '34%', 'Of those checkups have an estimated risk of 10% or more.'],
      ['Found', '72%', 'Of the first detections are among the flagged ones. The other 28% are missed.'],
    ] },
    sections: [
      { heading: 'The data', scene: 'years', text: ['Health checkups of 62,660 adults in Taiwan, from 1996 to 2016, with the air pollution of the area where they lived. This page shows only totals: there are no records or details of any person.'] },
      { heading: 'Three models', scene: 'anydate', text: ['All of them saw the same checkups. TabM, a neural network for tables, had the lowest error, by a small margin. We also taught it to give a risk for any date, and not only for the next visit.'],
        table: { caption: 'In the final test: first the ranking (AUROC), then the error (Brier)', words: true, head: ['The model', 'Ranking (AUROC, higher is better)', 'Error (Brier, lower is better)'], rows: [['TabM', '0.780', '0.0776', 1], ['LightGBM', '0.777', '0.0781'], ['MambaTab', '0.775', '0.0780']] } },
      { heading: 'What helps', text: ['Adding an older checkup to the latest one gave no clear gain. Body mass index and the time since the last checkup weigh the most.'],
        table: { caption: 'Gain in ranking with TabM (AUROC)', head: ['', 'Gain'], rows: [['The latest checkup, instead of the one before', '0.023'], ['Adding air pollution', '0.010']] } },
      { heading: 'What it does not show', text: ['It is a study and not medical advice. The limit of 10% was our choice and no clinic has validated it.', 'The ranking is weaker in men and in people with a body mass index of 24 or more. It has not been tested outside this group of people.'] },
      { heading: 'Credit', text: ['This work was done at National Taiwan University, by a team of five, in its course on artificial intelligence and medicine. We had access to the data through the university.'] },
    ],
    links: [],
  },
  autosdv: {
    title: 'AutoSDV', kind: 'research', tone: 'olive',
    line: 'A small real car parks, turns around, waits and sprints, all in one run.',
    description: 'A small self-driving car drove 100 m on its own in 111 seconds, with four manoeuvres and no restart.',
    facts: [['When', 'August to December 2026'], ['Team', 'Four people, National Taiwan University'], ['My part', 'Team lead; the map and the lanes'], ['Tools', 'ROS 2, Autoware, C++, LiDAR, Python']],
    intro: ['The task', ['The car has to go around a corridor of the building in lanes about one metre wide, do four manoeuvres and stop at the goal, without a restart.']],
    figure: { scene: 'car', heading: 'The run' },
    big: { heading: 'One run, no restart', label: 'Measurement', choices: [
      ['Distance', '100 m', 'Driven on its own, from start to finish.'],
      ['Time', '111 s', 'For the whole run, with the wait included.'],
      ['Top speed', '3.4 m/s', 'By its own position estimate. The wheels say 3.9 m/s, but they slip.'],
    ] },
    sections: [
      { heading: 'The map and the lanes', scene: 'mapping', text: ['Autoware, the software that drives it, was made for full-size cars. Most of the work was making it behave in a corridor. When a lane had to move, we changed a number and drew them all again.'] },
      { heading: 'What went wrong first', scene: 'mistakes', steps: ['The car hit a doorway while it was still turning. We made the loop tighter and moved it deeper into the room.', 'After the U-turn it lost its place on the map, because one sensor arrived late. A teammate found the delay and corrected it.', 'It crept forward when the box flickered out of its view. It now keeps waiting for 2.5 seconds before it believes the way is clear.'] },
      { heading: 'What it does not do', text: ['The car waits for an obstacle. It does not steer around it. We tried that in the simulator, and the result changed from one run to the next, so we chose to stop and wait.'] },
    ],
    links: [['Code', 'https://github.com/MarioFengW/AutoSDV']],
  },
  multiview: {
    title: 'MultiView', kind: 'research', tone: 'blue',
    line: 'Four small models find attacks on connected devices better than one that sees everything.',
    description: 'Four small models combined reach 82.56% macro F1 against 80.79% for a single one, ahead in all 20 random splits.',
    facts: [['When', 'Since January 2026'], ['Team', 'Research group, Tecnológico de Monterrey'], ['Status', 'Paper submitted to a journal'], ['Tools', 'Python, Scikit-learn, Random Forest, SMOTE']],
    intro: ['The idea', ['A camera, a light bulb or a lock at home can be attacked through the network. The traffic leaves traces: how long it lasts, how much it carries, which signals it sends.', 'A single model looks at all the traces at once. We split them into four views, with one model each, and a last model learns how to combine what they say.']],
    big: { scene: 'views', heading: 'Macro F1', label: 'Model', choices: [
      ['Four views', '82.56%', 'Macro F1 gives every kind of attack the same weight, common or rare.'],
      ['One model', '80.79%', 'The same data, with all the features at once.'],
    ] },
    sections: [
      { heading: 'The data', scene: 'balance', text: ['A public dataset with 27.8 million network flows. The synthetic examples are made inside each training fold, so that none of them leaks into the test.'] },
      { heading: 'How sure it is', scene: 'splits', text: ['Accuracy went from 89.02% to 90.18%.', 'Most of the gain is in rare attacks. For brute-force attacks the F1 score rises by 8 points, mainly because there are fewer false alarms.'] },
      { heading: 'What it does not show', text: ['All 20 splits come from one dataset, so this does not show how it would do on another network. When we test on recordings that no model saw in training, every model falls to about 50%.'] },
    ],
    links: [['Research program', 'https://nextgenscientist.mx/']],
  },
  forgetask: {
    title: 'ForgeTask', kind: 'software', tone: 'amber',
    line: 'Project management with an AI assistant, running on Oracle Cloud.',
    description: 'A project management platform with an AI assistant on Oracle Cloud. The team completed 293 tasks with 17% fewer hours than estimated.',
    facts: [['When', 'February to June 2026'], ['Where', 'Tecnológico de Monterrey'], ['My part', 'Deployment, browser tests and reports'], ['Tools', 'Next.js, Spring Boot, Oracle ADB, OKE, Docker, Selenium']],
    intro: ['What it does', ['A team plans its sprints and moves its tasks on the web or through Telegram. When someone moves a task, everyone sees it at once.']],
    figure: { scene: 'release', heading: 'How a version goes out' },
    big: { heading: 'The whole project', label: 'Measurement', choices: [
      ['Hours', '17%', 'Fewer hours than estimated.'],
      ['Finished', '293', 'Tasks completed by the team of five, all that it planned.'],
    ] },
    sections: [
      { heading: 'The report of a sprint', scene: 'sprints', text: ['When a sprint ends, the assistant writes its report.'] },
      { heading: 'What I built', scene: 'wall3', steps: ['Most of that release process, on Oracle Cloud with Kubernetes and Docker.', 'The Selenium tests that run inside it.', 'The charts and filters of the team’s indicators, and their PDF report.'] },
    ],
    links: [['Code', 'https://github.com/JRV-XVI/oci-chatbot']],
  },
  hack2dawn: {
    title: 'Hack2Dawn', kind: 'software', tone: 'green',
    line: 'The website of a capture-the-flag security competition.',
    description: 'UX and frontend for the website of Hack2Dawn, a capture-the-flag security competition with 70 participants.',
    facts: [['When', 'February to May 2026'], ['For', 'PawnGuard, where I was on the board'], ['My part', 'UX design and frontend, with others'], ['Tools', 'Next.js, React, Tailwind CSS, TypeScript']],
    intro: ['What it is', ['In a capture-the-flag, each challenge hides a short text. Whoever breaks the challenge finds the text and scores.', 'The site takes a team through the whole event: it explains the rules, registers people, shows the challenges and keeps the scoreboard.']],
    figure: { scene: 'flag', heading: 'What a challenge hides' },
    big: { heading: 'Who came', choices: [['', '70', 'People competing.']] },
    sections: [
      { heading: 'What I built', scene: 'wall5', steps: ['The look of the site: the colours, the background, the noise and the glitch effect.', 'The home page, the questions and support section and the text about the event.', 'The page of challenges.', 'The profile and the view to join a team.', 'The phone version of those pages.'] },
      { heading: 'The challenges', scene: 'kinds', text: ['They covered three areas.'] },
    ],
    links: [['Visit the site', 'https://hack.pawnguard.org']],
  },
  'in-and-out': {
    title: 'In & Out', kind: 'software', tone: 'cream',
    line: 'Food donations, from the donor to the food bank.',
    description: 'A mobile app for Banco de Alimentos Jalisco that follows each food donation live, from the donor to the food bank.',
    facts: [['When', 'August to December 2025'], ['For', 'Banco de Alimentos Jalisco'], ['My part', 'Architecture, sessions, views by role, CSV export and notifications'], ['Tools', 'React Native, Expo, TypeScript, Supabase']],
    intro: ['What it does', ['The food bank kept track of its donations by hand. The app was designed to replace that with one place for donors, drivers and staff, and each of them sees only what they need.', 'A donor writes down what they give, with its weight, the address and a photo. From then on they can follow it.']],
    figure: { scene: 'donation', heading: 'The way of a donation' },
    big: { heading: 'The states of a donation', choices: [['', '7', 'Everyone sees the change as it happens.']] },
    sections: [
      { heading: 'Which vehicle goes', scene: 'fleet', text: ['When a driver accepts a donation, the app chooses among their vehicles.'] },
      { heading: 'What I built', scene: 'wall5', steps: ['The structure of the app, from the first screen to the sign-up.', 'The session that stays open between visits.', 'The cards that move a donation forward, different for each role.', 'Notifications from one person to another.', 'The export to CSV: donors get their own donations and staff get all of them.'] },
      { heading: 'What it lacks', text: ['It has no automated tests, and the search screen still shows sample data.'] },
    ],
    links: [['Code', 'https://github.com/JRV-XVI/in-and-out']],
  },
  'connect-the-schools': {
    title: 'Connect the Schools', kind: 'software', tone: 'sky',
    line: 'Matches what a school needs with someone who can give it.',
    description: 'A web platform for Mexicanos Primero Jalisco designed to connect up to 3,000 schools with people who can help.',
    facts: [['When', 'February to June 2025'], ['For', 'Mexicanos Primero Jalisco'], ['My part', 'Database, APIs, matching, approvals and notifications'], ['Tools', 'React, Node.js, PostgreSQL, Knex']],
    intro: ['What it does', ['A school says what it needs and a partner says what they offer. The platform compares both, proposes the closest matches and follows the project until it ends.']],
    figure: { scene: 'match', heading: 'From a need to a project' },
    big: { heading: 'Who it is for', label: 'Measurement', choices: [
      ['Schools', '3,000', 'Schools at most: the size it was designed for.'],
      ['Kinds of help', '8+', 'Categories of educational support.'],
    ] },
    sections: [
      { heading: 'The database', scene: 'stairs', text: ['It is created step by step, so anybody can build the same one from nothing.'] },
      { heading: 'What I built', scene: 'wall5', steps: ['The database and its migrations.', 'The models and the routes of the server.', 'The forms to register, to ask for help and to offer it.', 'The screens of the matches, with their approval and rejection.', 'Notifications for the three kinds of user: school, partner and administrator.'] },
    ],
    links: [['Code', 'https://github.com/JRV-XVI/connect-the-schools']],
  },
};

export const caseOrder = ['who-leads', 'copy-or-keep', 'next-checkup', 'autosdv', 'multiview', 'forgetask', 'hack2dawn', 'in-and-out', 'connect-the-schools'];
