export const profile = {
  name: 'Mario Feng Wu',
  role: 'Computer Science student & AI/ML engineer',
  summary: 'I build machine-learning models and the full-stack, cloud-deployed products around them.',
  status: 'Open to internships & research collaborations',
  proof: 'MultiView IoT: 82.56% F1-Macro · NTU GPU & Robotics · GPA 97/100',
  resume: '/Mario_Feng_Wu_Resume.pdf',
  intro: "I'm Mario, a Computer Science student at Tec de Monterrey (GPA 97/100), back from an exchange semester at National Taiwan University (CSIE) in Taipei. I train machine-learning and robotics models, then build and deploy the products around them.",
  location: 'Guadalajara, Mexico',
  email: 'mario.fengw@gmail.com',
};

// Shown as a `key  value` block in the About section.
export const facts = [
  { key: 'education', value: 'B.S. Computer Science · Tec de Monterrey · GPA 97/100' },
  { key: 'exchange', value: 'NTU CSIE, Taipei · fall 2026 (PP · RPL · MSDV · AIIM · ML)' },
  { key: 'based_in', value: 'Guadalajara, MX' },
  { key: 'focus', value: 'AI/ML · GPU systems · robotics · full-stack · cloud' },
  { key: 'leadership', value: 'Board of Directors · PawnGuard & Guadalahacks / TECoding' },
  { key: 'now', value: 'preparing MultiView IoT journal paper · open to AI/ML & systems internships' },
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
    description: 'Applied ML, clinical risk modeling and robotics research from ablations to evaluation.',
    tag: 'Python · Scikit-learn · MuJoCo · PyTorch · Mask R-CNN',
    shape: 'water lilies forming clusters',
    evidence: [
      'MultiView IoT intrusion detection: 82.56% F1-Macro across 27.8M+ flows (20/20 partitions)',
      'NTU RPL (Who Leads?): imitation-learning handover 7% -> 95% across 900 trials',
      'NTU AIIM (NAFLD) & Mask R-CNN tomato defect detection (90% detection rate)',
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
      'NTU PP (Copy or Keep?): KV-cache compaction up to 3.73x faster on RTX 4090 / 5070 Ti',
      'ForgeTask: blue-green CI/CD on OCI/OKE with Docker & Selenium E2E · EPAM Cloud & DevOps',
      'NTU MSDV (AutoSDV): ROS 2 & Autoware GLIM 3D mapping, NDT localization & PID control',
    ],
  },
];

// Reverse-chronological experience timeline.
export const experience = [
  {
    period: 'Jan 2026 - Ongoing',
    title: 'ML Research — IoT Intrusion Detection',
    organization: 'Tecnológico de Monterrey',
    location: 'Remote',
    link: 'https://nextgenscientist.mx/',
    linkLabel: 'nextgenscientist.mx',
    metric: '82.56% F1-Macro',
    shape: 'four currents merging into one stream',
    description: 'MultiView Stacking on CIC IoT-DIAD 2024 (27.8M+ flows): four semantic feature views, one Random Forest each, Random Forest meta-learner with 3-fold CV and undersampling + SMOTE inside the folds. Beats the single-model baseline in all 20 paired partitions (82.56% vs 80.79% F1-Macro, 90.18% accuracy), with ablations and LightGBM/stacking controls. Preparing a paper for a journal.',
    stack: ['Python', 'Scikit-learn', 'Random Forest', 'SMOTE'],
  },
  {
    period: 'Dec 2025 - Mar 2026',
    title: 'NextGen University Program Trainee',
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
    organization: 'Amco International',
    location: 'Hybrid',
    link: 'https://www.amco.me/',
    linkLabel: 'amco.me',
    metric: '45,000+ contacts',
    shape: 'ripples across night water',
    description: 'Maintained and scaled a Make.com document pipeline across 10 recurring client events, built a tuned ChatGPT workflow producing 10+ assets per event, and automated segmented Mailchimp campaigns reaching 45,000+ contacts.',
    stack: ['Make.com', 'ChatGPT', 'Mailchimp'],
  },
  {
    period: 'Sep 2024 - Nov 2024',
    title: 'CV Research — Tomato Defect Detection',
    organization: 'Tecnológico de Monterrey',
    location: 'Remote',
    metric: '90% detection',
    shape: 'botanical study, one fruit at a time',
    description: 'Real-time defect detection for fresh tomatoes using Mask R-CNN (research led by Dr. Saul Cuen Rochin), reaching a 90% detection rate during grading tests. Annotated and augmented 250+ tomato images to improve model generalization.',
    stack: ['Python', 'Mask R-CNN', 'Google Colab'],
  },
];

// Selected projects in strict reverse-chronological order (most recent first).
export const projects = [
  {
    title: 'Copy or Keep?',
    period: 'Aug 2026 - Dec 2026',
    context: 'NTU CSIE · Parallel Programming (MiniConf Paper 35)',
    metric: '3.73x faster',
    role: 'Benchmarking, hardware/environment analysis & 10-page camera-ready paper',
    description: 'Cost-aware KV-cache compaction study on Qwen3-8B (FlashInfer FA2) across RTX 3090, 4090 and 5070 Ti GPUs. Compact beats masked attention 1.66-3.73x faster at H=64, Keep-Indexed avoids copying at 0.43x time at H=1, and a 0.47 ms cost controller transfers across GPUs with 94.4%-98.1% scaling on 2x RTX 3090.',
    stack: ['Python', 'CUDA', 'FlashInfer', 'PyTorch', 'LaTeX'],
    link: 'https://github.com/squarejellyfish/pp-final',
    shape: 'memory pages compacting into clear reflections',
  },
  {
    title: 'Who Leads?',
    period: 'Aug 2026 - Dec 2026',
    context: 'NTU CSIE · Robot Perception & Learning',
    metric: '95% handover',
    role: 'Imitation-learning StateACT handover policy & partner-rigidity analysis (900 trials/condition)',
    description: 'Zero-shot two-robot coordination in 3D MuJoCo simulation at National Taiwan University. Built the imitation-learning handover study showing varied givers lift success from 7% to 95% (waiting) and 31% to 91% (approaching) across 900 trials, alongside 83% zero-shot cooperative carrying.',
    stack: ['Python', 'Imitation Learning', 'MuJoCo', 'PPO'],
    link: 'https://github.com/MarioFengW/who-leads',
    shape: 'twin pines framing full moonrise',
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
    shape: 'light distilled into clear lines',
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
    shape: 'billowing sail in twilight wind',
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
    shape: 'harbor light, routes across water',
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
    shape: 'bridge arching over reflections',
  },
];

// Coursework grouped cleanly by university so visitors scan NTU exchange and Tec work in seconds.
export const courseworkGroups = [
  {
    institution: 'NTU CSIE Exchange · Fall 2026',
    items: [
      {
        title: 'AutoSDV — Software-Defined Vehicles (MSDV)',
        course: 'NEWSLab NTU · ROS 2 & Autoware',
        detail: 'Small-scale autonomous vehicle labs: LiDAR-camera calibration, Bayes/Kalman filtering, ArUco & NDT localization, GLIM 3D point-cloud mapping, Speed PID control and autonomous laps.',
        stack: 'ROS 2 · Autoware · GLIM · NDT · C++ / Python',
        link: 'https://github.com/MarioFengW/AutoSDV',
      },
      {
        title: 'NAFLD Checkup Risk Modeling (AIIM)',
        course: 'Artificial Intelligence & Intelligent Medicine · NDA cohort',
        detail: 'Longitudinal clinical ML pipeline predicting first NAFLD detection at next checkup: leakage-guarded patient-disjoint & temporal splits, prior air-pollution lags (k=1..5), paired bootstrap AUROC/AUPRC/Brier calibration and automated privacy CI hooks.',
        stack: 'Python · Scikit-learn · Clinical ML · CI Privacy Guard',
      },
      {
        title: 'Machine Learning (EE5184)',
        course: 'NTU Graduate / Advanced ML',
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
  { label: 'ML & research notebook', href: '/research/', internal: true },
  { label: 'ITESM CS curriculum', href: 'https://samp.itesm.mx/Programas/VistaPrograma?clave=ITC19&modoVista=Default&idioma=EN&cols=0' },
  { label: 'certifications', href: 'https://www.linkedin.com/in/mariofengwu/details/certifications/' },
];
