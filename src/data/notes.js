// Short, technical engineering notes written directly from Mario's shipped work.
// Every metric and architectural detail is grounded in real code & research.

export const notes = [
  {
    slug: 'ascii-engine',
    date: '2026',
    readTime: '3 min',
    tag: 'Graphics · Canvas / WebGL2',
    title: 'An ASCII Nebula & Swaying Willow at 24fps (Zero Animation Libraries)',
    summary: 'How this site renders a procedural willow, domain-warped ASCII nebula, and interactive project illustrations with a pre-baked glyph atlas and zero runtime dependencies.',
    diagram: [
      'noise + shape --> [ glyph shader ] --> [ sprite atlas ] --> 1 draw call',
      '                         ^',
      '                         |',
      '                 [ clearing mask ]',
    ],
    paragraphs: [
      'Most animated portfolios ship megabytes of WebGL frameworks or DOM-heavy particle libraries. Here the entire visual layer is pure math writing two small Uint8Arrays per frame — a glyph index and a colour swatch index — blitted from a single pre-baked sprite atlas in one WebGL2 draw call (with an automatic Canvas 2D fallback).',
      'For the hero willow (src/lib/willow.js), the wind repeats cleanly every 12 seconds at 12fps. Instead of recomputing bezier boughs and hanging strands forever, each frame of the 12s cycle is cached into memory on first play, turning steady-state animation into a zero-math buffer handoff.',
      'Behind every section sits one fixed PageNebula canvas with no seams between bands. Copy opens soft clearings around itself ([data-clearing]) measured lazily on scroll or layout changes — keeping text crisp while project cards on the left leave an unobstructed right-hand stage for each project illustration.',
    ],
  },
  {
    slug: 'multiview-iot',
    date: '2026',
    readTime: '4 min',
    tag: 'AI/ML · Intrusion Detection',
    title: 'Why Four Semantic Views Beat One Random Forest on IoT Traffic',
    summary: 'MultiView Stacking on CIC IoT-DIAD 2024: +1.77 pp F1-Macro over the single-model baseline across 20/20 paired partitions (90.18% accuracy).',
    cta: { label: 'open interactive MultiView lab', href: '/research/multiview' },
    diagram: [
      'volume + timing + flags + rates --> [ 4x RF views ] --> [ meta-learner ]',
    ],
    paragraphs: [
      'In IoT intrusion detection (CIC IoT-DIAD 2024), class imbalance and heterogeneous attack signatures punish monolithic models. Volumetric floods dominate raw feature importance, causing a single flat Random Forest to under-detect subtler timing or flag-level anomalies — which hurts F1-Macro.',
      'Splitting the feature space into four coherent semantic views forces four separate Random Forests to specialize without drowning each other out. A learned stacking layer then combines their class probability vectors, paired with SMOTE for minority-class balance and verified against ablations and LightGBM/stacking controls.',
      'Across all 20 paired train/test partitions, MultiView Stacking outperforms the single-model baseline every single time: 82.56% vs 80.79% F1-Macro (+1.77 pp) and 90.18% overall accuracy. Currently preparing the manuscript for journal submission.',
    ],
  },
  {
    slug: 'forgetask-oci',
    date: '2026',
    readTime: '3 min',
    tag: 'Cloud · OCI / CI/CD',
    title: 'Shipping ForgeTask on OCI/OKE with Automated CI/CD and Selenium E2E',
    summary: 'Lessons from building a Spring Boot + React + RAG reporting platform on Oracle Cloud with OCIR container builds, OKE manifests and automated end-to-end tests.',
    diagram: [
      'git push --> [ OCIR build ] --> [ OKE deploy ] --> [ Selenium E2E ]',
    ],
    paragraphs: [
      'Building a course project locally is easy; keeping a multi-service Spring Boot, React, Oracle DB and RAG reporting stack healthy through continuous deploys on Oracle Cloud Infrastructure (OCI) is where real engineering friction shows up.',
      'We migrated image builds to Oracle Cloud Infrastructure Registry (OCIR) for linux/amd64, templated Kubernetes manifests for OKE, and wired automated build/deploy pipelines with environment isolation so long-polling jobs stay scoped to a single namespace.',
      'Automated Selenium end-to-end suites caught real regressions (auth timeouts, task deletion states, and KPI/PDF report formatting) before demos — turning deployment night from manual firefighting into a repeatable pipeline.',
    ],
  },
];
