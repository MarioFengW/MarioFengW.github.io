export const profile = {
  name: 'Mario Feng Wu',
  role: 'Computer Science student & AI/ML engineer',
  summary: 'I build machine-learning models and the full-stack, cloud-deployed products around them.',
  status: 'Open to internships & research collaborations',
  proof: 'Two simulated robots that never met carry a bar together in 83% of trips · 100 m driven by a small autonomous car · GPA 97/100',
  resume: '/Mario_Feng_Wu_Resume.pdf',
  intro: "I'm Mario, a Computer Science student at Tec de Monterrey (GPA 97/100), back from an exchange semester at National Taiwan University (CSIE) in Taipei. I train machine-learning and robotics models, then build and deploy the products around them.",
  location: 'Guadalajara, Mexico',
  email: 'mario.fengw@gmail.com',
};

// Shown as a `key  value` block in the About section.
export const facts = [
  { key: 'education', value: 'B.S. Computer Science · Tec de Monterrey · GPA 97/100' },
  { key: 'exchange', value: 'National Taiwan University, Taipei · fall 2026' },
  { key: 'based_in', value: 'Guadalajara, MX' },
  { key: 'focus', value: 'AI/ML · GPU systems · robotics · full-stack · cloud' },
  { key: 'leadership', value: 'Board of Directors · PawnGuard & Guadalahacks / TECoding' },
  { key: 'now', value: 'MultiView IoT paper submitted to a journal · open to AI/ML & systems internships' },
  { key: 'offline', value: 'gaming · reading · music' },
];

// Fixed location for the live ASCII weather widget (no geolocation prompt).
export const currentCity = {
  name: 'Guadalajara',
  latitude: 20.6597,
  longitude: -103.3496,
  timeZone: 'America/Mexico_City',
};

// `primary` links appear in the hero; all of them appear in the contact footer.
export const socials = [
  { label: 'email', href: 'mailto:mario.fengw@gmail.com', handle: 'mario.fengw@gmail.com', primary: true },
  { label: 'github', href: 'https://github.com/MarioFengW', handle: 'MarioFengW', primary: true },
  { label: 'linkedin', href: 'https://www.linkedin.com/in/mariofengwu/', handle: 'mariofengwu', primary: true },
  { label: 'discord', href: 'https://discord.com/users/1162141976813117490', handle: 'say hi' },
];

export const expertise = [
  {
    node: 'model',
    title: 'Machine Learning & Robotics',
    description: 'Applied ML and robotics research from ablations to evaluation.',
    tag: 'Python · Scikit-learn · MuJoCo · PyTorch · Mask R-CNN',
    shape: 'water lilies forming clusters',
    evidence: [
      'MultiView IoT intrusion detection: 82.56% F1-Macro across 27.8M+ flows (20/20 partitions)',
      'Who Leads?: in simulation, two robots that never met carry a bar together in 83% of trips with one obstacle',
      'Mask R-CNN tomato defect detection (90% detection rate)',
    ],
  },
  {
    node: 'app',
    title: 'Full Stack Development',
    description: 'Web and mobile products end-to-end, from realtime UI to relational & vector databases.',
    tag: 'React · Next.js · Spring Boot · React Native · Supabase',
    shape: 'moonlit peaks & lake mirror',
    evidence: [
      'ForgeTask: Spring Boot + Next.js + Oracle Autonomous DB vector RAG on OKE',
      'In & Out: 7-state realtime logistics for Banco de Alimentos Jalisco',
      'Connect the Schools: matching 3,000+ schools for Mexicanos Primero Jalisco',
    ],
  },
  {
    node: 'deploy',
    title: 'Cloud, GPU & Autonomous Systems',
    description: 'GPU inference systems, autonomous vehicle pipelines, blue-green CI/CD and E2E testing.',
    tag: 'CUDA / FlashInfer · ROS 2 / Autoware · OCI / OKE · Docker · Selenium',
    shape: 'lanterns rising in the mist',
    evidence: [
      'Copy or Keep?: attention 1.66-3.73x faster at 64 steps after compacting the KV cache (RTX 4090)',
      'ForgeTask: blue-green CI/CD on OCI/OKE with Docker & Selenium E2E · EPAM Cloud & DevOps',
      'AutoSDV: a small real car drove 100 m on its own in 111 s with ROS 2 & Autoware',
    ],
  },
];

// Reverse-chronological experience timeline.
export const experience = [
  {
    period: 'Jan 2026 - Ongoing',
    title: 'ML Research — IoT Intrusion Detection',
    figure: 'views',
    big: ['82.56%', 'macro F1, with four small models'],
    short: 'Four small models find attacks on connected devices better than a single one.',
    points: [
      'Find attacks on connected devices with four small models that each see one part of the traffic, and a last one that combines them.',
      'Prepared 27.8 million network flows, with some attacks far rarer than others.',
      'Repeated the comparison on 20 random splits: 82.56% macro F1 against 80.79% for a single model, ahead in all of them.',
      'Corresponding author of the paper, now submitted to a journal.',
    ],
    page: '/work/multiview/',
    organization: 'Tecnológico de Monterrey',
    location: 'Remote',
    link: 'https://nextgenscientist.mx/',
    linkLabel: 'nextgenscientist.mx',
    metric: '82.56% F1-Macro',
    shape: 'four currents merging into one stream',
    description: 'MultiView Stacking on CIC IoT-DIAD 2024 (27.8M+ flows): four semantic feature views, one Random Forest each, Random Forest meta-learner with 3-fold CV and undersampling + SMOTE inside the folds. Beats the single-model baseline in all 20 paired partitions (82.56% vs 80.79% F1-Macro, 90.18% accuracy), with ablations and LightGBM/stacking controls. Paper submitted to a journal.',
    stack: ['Python', 'Scikit-learn', 'Random Forest', 'SMOTE'],
  },
  {
    period: 'Dec 2025 - Mar 2026',
    title: 'NextGen University Program Trainee',
    figure: 'pipeline',
    big: ['4', 'months of cloud and DevOps'],
    short: 'A change is tested, packed and scanned before it goes out on its own.',
    points: [
      'Four months of cloud and DevOps with a mentor, finished with a certificate.',
      'Built a Jenkins pipeline that tests a web app, packs it with Docker, scans the image for known vulnerabilities and deploys one version for development and another for production.',
      'Set up a GitHub Actions workflow that deploys an app to a Kubernetes cluster.',
      'Practised Linux, Bash and Python scripting, GitHub and GitLab along the way.',
    ],
    organization: 'EPAM Systems',
    link: 'https://www.linkedin.com/in/mariofengwu/details/certifications/',
    linkLabel: 'certifications',
    shape: 'lighthouse beam across night swells',
    description: 'Four-month, mentor-led Cloud & DevOps training program: Linux administration and Bash/Python scripting, containerized applications with Docker, and CI/CD pipelines built with Jenkins, GitHub and GitLab, plus software development methodologies in team exercises.',
    stack: ['Linux', 'Bash', 'Python', 'Docker', 'Jenkins', 'CI/CD'],
  },
  {
    period: 'Nov 2024 - May 2025',
    title: 'Data Analyst Intern',
    figure: 'letters',
    big: ['45,000+', 'contacts reached'],
    short: 'Automatic documents, content and campaigns for client events.',
    points: [
      'Kept and extended an automatic flow of documents in Make.com for 10 client events that repeat.',
      'Tuned a ChatGPT workflow that turned each brief into more than 10 pieces per event.',
      'Scheduled Mailchimp campaigns for more than 45,000 contacts, split by audience.',
    ],
    organization: 'Amco International',
    location: 'Hybrid',
    link: 'https://www.amco.me/',
    linkLabel: 'amco.me',
    metric: '45,000+ contacts',
    shape: 'one campaign, thousands of letters',
    description: 'Maintained and scaled a Make.com document pipeline across 10 recurring client events, built a tuned ChatGPT workflow producing 10+ assets per event, and automated segmented Mailchimp campaigns reaching 45,000+ contacts.',
    stack: ['Make.com', 'ChatGPT', 'Mailchimp'],
  },
  {
    period: 'Sep 2024 - Nov 2024',
    title: 'CV Research — Tomato Defect Detection',
    figure: 'defects',
    big: ['90%', 'of the defects found'],
    short: 'A model that looks at fresh tomatoes while they are graded.',
    points: [
      'Trained Mask R-CNN to find defects in fresh tomatoes while they are graded, with a 90% detection rate in the tests.',
      'Labelled more than 250 images and made variations of them, so the model would not depend on a few.',
    ],
    organization: 'Tecnológico de Monterrey',
    location: 'Remote',
    metric: '90% detection',
    shape: 'inspecting one fruit at a time',
    description: 'Real-time defect detection for fresh tomatoes using Mask R-CNN (research led by Dr. Saul Cuen Rochin), reaching a 90% detection rate during grading tests. Annotated and augmented 250+ tomato images to improve model generalization.',
    stack: ['Python', 'Mask R-CNN', 'Google Colab'],
  },
];

// Selected projects in strict reverse-chronological order (most recent first).
export const projects = [
  {
    title: 'Who Leads?',
    period: 'Aug 2026 - Dec 2026',
    context: 'Simulation study by a team of four · National Taiwan University',
    metric: '83% on first meeting',
    role: 'Handover study: an arm trained with varied partners takes the object 95% of the time when they wait, up from 7%',
    description: 'Two robots carry a 1.8 m bar without messages and without a chosen leader: each one feels its partner only through the bar. Two training methods were built apart, one that learns both roles and one that practises with many partners, and then put together for the first time: they complete 83% of trips with one obstacle. Success falls to 66% with four obstacles and 44% with eight. All of it is simulation.',
    stack: ['Python', 'MuJoCo', 'PPO', 'Imitation Learning'],
    link: 'https://github.com/MarioFengW/who-leads',
    scene: 'carry',
    shape: 'two robots, one bar, no leader',
    figure: { name: 'carry', label: 'Success of two robots carrying a bar: 83, 66 and 44% with 1, 4 and 8 obstacles, and each training method against its control' },
  },
  {
    title: 'Copy or Keep?',
    period: 'Aug 2026 - Dec 2026',
    context: 'Team paper on GPU systems · National Taiwan University',
    metric: '1.66-3.73x faster',
    role: 'Benchmarks, hardware analysis and the paper',
    description: "When a language model drops old tokens to save memory, the rest can be copied together or left in place behind a mask. On 36 traces, copying pays off within eight steps and is 1.66-3.73x faster at 64 steps (RTX 4090). This times the attention step alone: in a full Qwen3-8B decode the gain is 1.03 to 1.18x.",
    stack: ['Python', 'CUDA', 'FlashInfer', 'PyTorch', 'LaTeX'],
    link: 'https://github.com/squarejellyfish/pp-final',
    scene: 'pages',
    shape: 'memory pages packing together',
    figure: { name: 'layout', label: '36 traces: time with a mask divided by time after copying, from 1 to 64 steps' },
  },
  {
    title: 'AutoSDV',
    period: 'Aug 2026 - Dec 2026',
    context: 'Real vehicle, team of four · National Taiwan University',
    metric: '100 m in 111 s',
    role: 'Team lead; built the map and the lanes',
    description: 'A small self-driving car parks, turns around, waits for a box and sprints in one run: 100 m in 111 s, with no restart. The line is the path it recorded, thicker where it went faster. It waits for the obstacle until someone removes it; it does not steer around it.',
    stack: ['ROS 2', 'Autoware', 'LiDAR', 'C++', 'Python'],
    link: 'https://github.com/MarioFengW/AutoSDV',
    scene: 'drive',
    shape: 'the path the car recorded',
    figure: { name: 'drive', label: 'Recorded path of the car with its manoeuvres: parks, U-turn, waits for a box, sprint' },
  },
  {
    title: 'ForgeTask',
    period: 'Feb 2026 - Jun 2026',
    context: 'Tec de Monterrey · Development & Deployment of Software Systems',
    metric: '35% under est.',
    role: 'Blue-green OCI/OKE CI/CD pipelines, Selenium E2E & full-stack KPI/PDF reporting',
    description: 'Full-stack AI project management platform (Spring Boot, Next.js, JWT) deployed on Oracle Kubernetes Engine with a RAG reporting pipeline over Oracle Autonomous DB vector search and Selenium E2E tests. Reached 71% sprint completion while cutting actual hours 35% below estimates across 4 sprints.',
    stack: ['Next.js', 'Spring Boot', 'Oracle ADB', 'OKE', 'Docker', 'Selenium'],
    link: 'https://github.com/JRV-XVI/oci-chatbot',
    scene: 'board',
    shape: 'one task moves to done',
  },
  {
    title: 'Hack2Dawn',
    period: 'Feb 2026 - May 2026',
    context: 'PawnGuard · Board of Directors',
    metric: '70 participants',
    role: 'UX design & frontend co-development for PawnGuard CTF',
    description: "Co-developed the UX and frontend for PawnGuard's Capture The Flag competition website serving 70 participants across web exploitation, reverse engineering and cryptography challenges.",
    stack: ['Next.js', 'React', 'TailwindCSS', 'TypeScript'],
    link: 'https://hack.pawnguard.org',
    scene: 'pawn',
    shape: 'a pawn at dawn',
  },
  {
    title: 'In & Out',
    period: 'Aug 2025 - Dec 2025',
    context: 'Tec de Monterrey · Cybersecurity & Software System',
    metric: '7-state realtime',
    role: 'App architecture, persistent auth, role views, CSV export & cross-user notifications',
    description: 'Donation logistics platform for Banco de Alimentos Jalisco with a 7-state realtime lifecycle (Supabase Realtime), role-scoped action cards for donors, transport operators and admins, and automatic vehicle assignment matching availability, weight and load type.',
    stack: ['React Native', 'Expo', 'TypeScript', 'Supabase'],
    link: 'https://github.com/JRV-XVI/in-and-out',
    scene: 'truck',
    shape: 'boxes on their way',
  },
  {
    title: 'Connect the Schools',
    period: 'Feb 2025 - Jun 2025',
    context: 'Tec de Monterrey · Software Construction & Decision Making',
    metric: '3,000+ schools',
    role: 'DB schema & Knex migrations, REST APIs, matching/approval flows & notifications',
    description: 'Scalable web platform for Mexicanos Primero Jalisco connecting 3,000+ schools with partners through a comprehensive needs-assessment system and similarity-based matching across 8+ categories of educational support.',
    stack: ['React', 'Node.js', 'PostgreSQL', 'Knex'],
    link: 'https://github.com/JRV-XVI/connect-the-schools',
    scene: 'school',
    shape: 'help reaches the school',
  },
];

// Coursework grouped cleanly by university so visitors scan NTU exchange and Tec work in seconds.
export const courseworkGroups = [
  {
    institution: 'National Taiwan University · exchange, fall 2026',
    items: [
      {
        title: 'Machine Learning',
        course: 'Graduate course',
        detail: 'Classical ML, deep learning, CNNs, GNNs, generative models (GANs, Normalizing Flows, VAEs) and reinforcement learning.',
        stack: 'Python · PyTorch · Deep Learning · RL',
      },
    ],
  },
  {
    institution: 'Tec de Monterrey · B.S. Computer Science (GPA 97/100)',
    items: [
      {
        title: 'Route Planning & Emergency Voronoi',
        course: 'Algorithms & AI Search',
        detail: 'KD-Tree spatial indexing, BFS/DFS/UCS/IDDFS/A* on OpenStreetMap (OSMnx + SimpleAI) and Voronoi hospital emergency routing.',
        stack: 'Python · Flask · Vue 3 · SciPy',
        link: 'https://github.com/MarioFengW/route-planning',
      },
      {
        title: 'Data Structures & Algorithms (C++)',
        course: 'Data Structures & Algorithms',
        detail: '20 consolidated C++17 repos (AVL trees, graphs, BFS/DFS, hash tables, load balancer, sorting) + SFML interactive visualizer.',
        stack: 'C++17 · SFML',
        link: 'https://github.com/MarioFengW/data-structures-algorithms',
      },
      {
        title: 'Submerged Territories',
        course: 'Interactive Web & 3D',
        detail: 'Interactive 3D virtual museum for the Mexican axolotl and mangroves with live taxonomic APIs.',
        stack: 'Vue 3 · Three.js · Express',
        link: 'https://github.com/MarioFengW/submerged-territories',
      },
    ],
  },
];

// The path of the experience section: one square per month.
// [name, first month, last month, colour, detail, figure of the job in `experience`, or null and another figure]
export const timeline = [
  ['Computer Science degree', '2023-08', '2027-06', 'cream', 'Tec de Monterrey, Guadalajara. GPA 97/100.', null, 'degree'],
  ['Guadalahacks & TECoding', '2024-06', '2025-12', 'olive', 'On the board. Sessions to prepare students for hackathons: ideas, teams and code.', null, 'workshop'],
  ['Tomato defects, research', '2024-09', '2024-11', 'blue', 'Computer vision for fresh tomatoes.', 'defects'],
  ['Amco International', '2024-11', '2025-05', 'amber', 'Data Analyst Intern.', 'letters'],
  ['PawnGuard', '2025-09', '2026-06', 'olive', 'On the board. We organised the Hack2Dawn security competition, with 70 participants.', null, 'flag'],
  ['EPAM Systems', '2025-12', '2026-03', 'amber', 'Cloud and DevOps program, with a certificate.', 'pipeline'],
  ['MultiView, research', '2026-01', '2026-12', 'blue', 'Attacks on connected devices. It is still going on.', 'views'],
  ['National Taiwan University', '2026-08', '2026-12', 'cream', 'Exchange semester in Taipei.', null, 'flight'],
];

export const education = [
  { title: 'B.S. Computer Science', place: 'Tecnológico de Monterrey, Guadalajara', period: 'Aug 2023 - Jun 2027', metric: 'GPA 97/100' },
  { title: 'Exchange semester', place: 'National Taiwan University, Taipei', period: 'Aug 2026 - Dec 2026' },
];

export const certificates = [
  ['GPU-Accelerated Workflows with CUDA Python', 'NVIDIA, Nov 2026'],
  ['Cloud & DevOps, NextGen University Program', 'EPAM Systems, Mar 2026'],
  ['OCI Foundations Associate', 'Oracle, Mar 2026'],
];

export const community = [
  {
    org: 'PawnGuard',
    role: 'Board of Directors',
    period: 'Sep 2025 - Jun 2026',
    detail: 'Co-organized Hack2Dawn CTF (70 participants) and shared cybersecurity resources & challenges.',
  },
  {
    org: 'Guadalahacks & TECoding',
    role: 'Board of Directors',
    period: 'Jun 2024 - Dec 2025',
    detail: 'Led hackathon prep workshops on project ideation, team formation and coding practices.',
  },
];

export const academicLinks = [
  { label: 'notes on the maths & research', href: '/research/', internal: true },
  { label: 'ITESM CS curriculum', href: 'https://samp.itesm.mx/Programas/VistaPrograma?clave=ITC19&modoVista=Default&idioma=EN&cols=0' },
  { label: 'certifications', href: 'https://www.linkedin.com/in/mariofengwu/details/certifications/' },
];
