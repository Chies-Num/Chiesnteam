import express from 'express';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { AppState, PdfMaterial } from './src/types.ts';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'scholaria-db.json');

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsCache = new Map<string, { audioBase64: string; script: string; mimeType: string }>();

function createInitialState(): AppState {
  const defaultStudent = {
    id: 'stu-maya',
    name: 'Maya Lin',
    handle: 'mayalin',
    email: 'maya.lin@ed.ac.uk',
    dateOfBirth: '2004-04-18',
    university: 'University of Edinburgh',
    major: 'Computational Biology & CS',
    year: 'Junior (Year 3)',
    interests: ['Computational Biology', 'Graph Algorithms', 'Neuroscience'],
    avatarUrl: '/src/assets/images/avatar_student_maya_1796382141773.jpg',
    bio: 'Synthesizing wet-lab cellular dynamics with graph algorithms. Turning lecture decks into audio commutes.',
  };

  return {
    isAuthenticated: false,
    currentUser: defaultStudent,
    registeredStudents: [defaultStudent],
    peers: [
      {
        id: 'stu-devon',
        name: 'Devon Brooks',
        handle: 'dbrooks',
        major: 'Computer Science',
        university: 'University of Edinburgh',
        year: 'Senior (Year 4)',
        statusNote: 'Reviewing CS 451 amortized heap proofs',
      },
      {
        id: 'stu-daniel',
        name: 'Daniel Okafor',
        handle: 'dokafor',
        major: 'Biochemistry',
        university: 'University of Edinburgh',
        year: 'Junior (Year 3)',
        statusNote: 'Recording BIO 302 enzyme glossary',
      },
      {
        id: 'stu-arjun',
        name: 'Arjun Mehta',
        handle: 'amehta',
        major: 'Economics & Public Policy',
        university: 'University of Edinburgh',
        year: 'Junior (Year 3)',
        statusNote: 'Drafting ECON 380 difference-in-differences',
      },
      {
        id: 'stu-sofia',
        name: 'Sofia Alvarez',
        handle: 'salvarez',
        major: 'Pre-Med & Neuroscience',
        university: 'University of Edinburgh',
        year: 'Sophomore (Year 2)',
        statusNote: 'Preparing NEUR 310 synaptic plasticity deck',
      },
    ],
    conversations: [
      {
        id: 'conv-dm-devon',
        kind: 'dm',
        title: 'Devon Brooks',
        subtitle: 'Computer Science · CS 451',
        participantIds: ['stu-maya', 'stu-devon'],
        unreadCount: 1,
        messages: [
          {
            id: 'm-1',
            senderId: 'stu-devon',
            senderName: 'Devon Brooks',
            content: 'Hey Maya, did you get a chance to test the Dijkstra binary heap vs Fibonacci heap notes?',
            createdAt: '10:15 AM',
          },
          {
            id: 'm-2',
            senderId: 'stu-maya',
            senderName: 'Maya Lin',
            content: 'Yes! I converted the graph algorithms PDF to audio for my morning walk—super clear.',
            attachmentTitle: 'Dynamic Programming & Graph Algorithms.pdf',
            createdAt: '10:22 AM',
          },
          {
            id: 'm-3',
            senderId: 'stu-devon',
            senderName: 'Devon Brooks',
            content: 'Nice! Want to pair on the lab benchmark tonight at 7 PM?',
            createdAt: '10:24 AM',
          },
        ],
      },
      {
        id: 'conv-dm-daniel',
        kind: 'dm',
        title: 'Daniel Okafor',
        subtitle: 'Biochemistry · OpenMed Project',
        participantIds: ['stu-maya', 'stu-daniel'],
        unreadCount: 0,
        messages: [
          {
            id: 'm-4',
            senderId: 'stu-daniel',
            senderName: 'Daniel Okafor',
            content: 'Uploaded the ATP synthase pronunciation list to our shared project task board.',
            createdAt: 'Yesterday',
          },
        ],
      },
      {
        id: 'conv-grp-bio',
        kind: 'group',
        title: 'BIO 302 Midterm Study Group',
        subtitle: '4 students · Cellular Bioenergetics',
        participantIds: ['stu-maya', 'stu-daniel', 'stu-sofia'],
        unreadCount: 2,
        messages: [
          {
            id: 'm-5',
            senderId: 'stu-sofia',
            senderName: 'Sofia Alvarez',
            content: 'Anyone free to quiz each other on Complex I–IV electron carriers before Friday?',
            createdAt: '9:40 AM',
          },
          {
            id: 'm-6',
            senderId: 'stu-daniel',
            senderName: 'Daniel Okafor',
            content: 'Count me in—let us use Maya’s proton gradient summary and walk through DNP uncoupling.',
            attachmentTitle: 'Cellular Bioenergetics & ATP Synthesis.pdf',
            createdAt: '9:52 AM',
          },
        ],
      },
      {
        id: 'conv-grp-schol',
        kind: 'group',
        title: 'Fellowship & Career Peer Review',
        subtitle: '4 students · Scholarship drafts',
        participantIds: ['stu-maya', 'stu-arjun', 'stu-devon'],
        unreadCount: 0,
        messages: [
          {
            id: 'm-7',
            senderId: 'stu-arjun',
            senderName: 'Arjun Mehta',
            content: 'Happy to swap feedback on research proposals for the Meridian STEM Fellowship this week.',
            createdAt: '2d ago',
          },
        ],
      },
    ],
    notes: [
      {
        id: 'note-1',
        authorId: 'stu-maya',
        authorName: 'Maya Lin',
        authorHandle: 'mayalin',
        authorMajor: 'Computational Biology',
        authorAvatar: '/src/assets/images/avatar_student_maya_1796382141773.jpg',
        course: 'BIO 302',
        subject: 'Biology',
        title: 'Mitochondrial Proton Gradients & Chemiosmotic ATP Synthesis',
        summary: 'Concise breakdown of Complexes I–IV, ubiquinone shuttling, and F1F0 ATP synthase rotational catalysis for exam review.',
        body: 'In oxidative phosphorylation, NADH donates two high-energy electrons to Complex I (NADH dehydrogenase), driving four protons across the inner mitochondrial membrane into the intermembrane space. FADH2 bypasses Complex I and enters at Complex II (succinate dehydrogenase), explaining its lower ~1.5 ATP yield compared to ~2.5 ATP per NADH.\n\nUbiquinone (CoQ) shuttles electrons to Complex III, which executes the Q-cycle before passing electrons via cytochrome c to Complex IV (cytochrome c oxidase), reducing O2 to H2O. The resulting electrochemical proton-motive force drives the c-ring rotor of ATP synthase, inducing conformational changes (Open, Loose, Tight) in the beta subunits.',
        keyTakeaways: [
          'NADH yields ~2.5 ATP; FADH2 yields ~1.5 ATP due to Complex II skipping proton pumping.',
          'Cyanide and CO inhibit Complex IV by binding the heme a3-CuB center.',
          'Uncouplers like DNP dissipate the proton gradient as heat while oxygen consumption accelerates.',
        ],
        attachedMaterialId: 'pdf-bio-atp',
        attachedMaterialTitle: 'Cellular Bioenergetics & ATP Synthesis.pdf',
        readTimeMinutes: 5,
        likes: 42,
        likedByUser: false,
        bookmarkedByUser: true,
        comments: [
          {
            id: 'c-101',
            authorName: 'Daniel Okafor',
            authorMajor: 'Biochemistry',
            content: 'The distinction on why FADH2 yields fewer protons during the Q-cycle finally clicked. Added your PDF to my audio queue.',
            createdAt: '1h ago',
          },
          {
            id: 'c-102',
            authorName: 'Sofia Alvarez',
            authorMajor: 'Pre-Med',
            content: 'Great summary for Friday’s midterm—do you have a diagram for the Boyer binding-change mechanism too?',
            createdAt: '35m ago',
          },
        ],
        createdAt: '2h ago',
      },
      {
        id: 'note-2',
        authorId: 'stu-devon',
        authorName: 'Devon Brooks',
        authorHandle: 'dbrooks',
        authorMajor: 'Computer Science',
        course: 'CS 451',
        subject: 'Computer Science',
        title: 'Amortized Analysis of Fibonacci Heaps vs. Binary Heaps in Dijkstra',
        summary: 'Why decrease-key in O(1) amortized time transforms dense graph shortest-path bounds from O((V+E) log V) to O(E + V log V).',
        body: 'Standard binary heaps support extract-min and decrease-key in O(log V) worst-case time. When running Dijkstra’s algorithm on dense graphs where E approaches V^2, E calls to decrease-key dominate runtime.\n\nFibonacci heaps defer structural work using lazy consolidation: insert and decrease-key run in O(1) amortized time via cascading cuts, keeping trees relatively flat via potential function Phi = t(H) + 2m(H), where t(H) counts root trees and m(H) counts marked nodes.',
        keyTakeaways: [
          'Lazy meld and cascading cuts give O(1) amortized decrease-key.',
          'Extract-min remains O(log V) amortized by consolidating equal-degree roots.',
          'In practice, cache locality often makes 4-ary heaps competitive on sparse road networks.',
        ],
        attachedMaterialId: 'pdf-cs-graphs',
        attachedMaterialTitle: 'Dynamic Programming & Graph Algorithms.pdf',
        readTimeMinutes: 4,
        likes: 37,
        likedByUser: true,
        bookmarkedByUser: false,
        comments: [
          {
            id: 'c-103',
            authorName: 'Maya Lin',
            authorMajor: 'Computational Biology',
            content: 'That potential function explanation helped our sequence-alignment project team debug our runtime proof.',
            createdAt: '3h ago',
          },
        ],
        createdAt: '5h ago',
      },
      {
        id: 'note-3',
        authorId: 'stu-arjun',
        authorName: 'Arjun Mehta',
        authorHandle: 'amehta',
        authorMajor: 'Economics & Public Policy',
        course: 'ECON 214',
        subject: 'Economics',
        title: 'Taylor Rule Mechanics & Zero Lower Bound Transmission Channels',
        summary: 'Comparing nominal rate targeting against forward guidance and quantitative easing when policy rates hit the effective lower bound.',
        body: 'The Taylor Rule models central bank target rates as i = r* + pi + 0.5(pi - pi*) + 0.5(y - y*). When inflation rises 1% above target, the central bank raises nominal rates by 1.5% so the real interest rate increases—satisfying the Taylor Principle.\n\nWhen severe recessions push the prescribed rate negative, conventional open-market operations stall at the Zero Lower Bound. Central banks shift toward forward guidance (committing to lower-for-longer paths) and large-scale asset purchases to compress term premia.',
        keyTakeaways: [
          'Taylor Principle requires nominal rate response > 1.0 to inflation changes.',
          'Forward guidance anchors long-term expectations even when overnight rates are near zero.',
          'Duration risk extraction lowers yields on 10-year Treasuries and corporate debt.',
        ],
        attachedMaterialId: 'pdf-econ-policy',
        attachedMaterialTitle: 'Macroeconomic Policy & Central Banking.pdf',
        readTimeMinutes: 6,
        likes: 29,
        likedByUser: false,
        bookmarkedByUser: false,
        comments: [],
        createdAt: 'Yesterday',
      },
    ],
    projects: [
      {
        id: 'proj-1',
        title: 'OpenMed Audio Study Pipeline',
        course: 'BIO 302 / CS 451',
        discipline: 'Health & CS',
        description: 'Building an open-source curriculum reader that converts lab protocols and biology PDFs into timestamped audio briefings for visually impaired students.',
        leadName: 'Maya Lin',
        members: ['Maya Lin', 'Daniel Okafor', 'Priya Nair'],
        joinedByUser: true,
        targetDate: 'Dec 18, 2026',
        tasks: [
          { id: 't-1', title: 'Benchmark PDF multi-column text extraction accuracy', assignee: 'Maya Lin', status: 'done', dueDate: 'Dec 06' },
          { id: 't-2', title: 'Record medical pronunciation glossary for enzyme names', assignee: 'Daniel Okafor', status: 'in_progress', dueDate: 'Dec 10' },
          { id: 't-3', title: 'Conduct 5 usability listening tests with BIO 302 cohort', assignee: 'Priya Nair', status: 'todo', dueDate: 'Dec 15' },
        ],
        updates: [
          { id: 'u-1', authorName: 'Daniel Okafor', message: 'Finished validating 40 biochemical terms in the narration dictionary.', createdAt: '4h ago' },
          { id: 'u-2', authorName: 'Maya Lin', message: 'Connected the WAV download export for offline commute listening.', createdAt: 'Yesterday' },
        ],
      },
      {
        id: 'proj-2',
        title: 'Urban Heat Island Sensor Network',
        course: 'ENV 240',
        discipline: 'Engineering',
        description: 'Deploying low-power LoRaWAN temperature nodes across campus courtyards and publishing live CSV datasets for urban forestry modeling.',
        leadName: 'Lucas Meyer',
        members: ['Lucas Meyer', 'Hannah Cho'],
        joinedByUser: false,
        targetDate: 'Jan 22, 2027',
        tasks: [
          { id: 't-4', title: 'Calibrate BME280 weather shields in wind tunnel', assignee: 'Lucas Meyer', status: 'done', dueDate: 'Dec 08' },
          { id: 't-5', title: 'Draft campus facilities rooftop mounting proposal', assignee: 'Hannah Cho', status: 'in_progress', dueDate: 'Dec 14' },
          { id: 't-6', title: 'Write Python spatial kriging notebook for heat maps', assignee: 'Open Role', status: 'todo', dueDate: 'Jan 05' },
        ],
        updates: [
          { id: 'u-3', authorName: 'Lucas Meyer', message: 'Looking for one CS or Geography student to help with spatial interpolation.', createdAt: '1d ago' },
        ],
      },
      {
        id: 'proj-3',
        title: 'Microfinance Impact Econometrics Paper',
        course: 'ECON 380',
        discipline: 'Economics',
        description: 'Co-authoring a difference-in-differences empirical study on mobile savings cooperatives and student entrepreneurship retention.',
        leadName: 'Arjun Mehta',
        members: ['Arjun Mehta', 'Sofia Alvarez', 'Liam Grant'],
        joinedByUser: false,
        targetDate: 'Feb 10, 2027',
        tasks: [
          { id: 't-7', title: 'Clean 2019–2025 panel survey responses in R', assignee: 'Arjun Mehta', status: 'in_progress', dueDate: 'Dec 19' },
          { id: 't-8', title: 'Verify parallel trends assumption plots', assignee: 'Liam Grant', status: 'todo', dueDate: 'Jan 12' },
        ],
        updates: [
          { id: 'u-4', authorName: 'Arjun Mehta', message: 'Uploaded the robustness check bibliography to the Library tab.', createdAt: '2d ago' },
        ],
      },
    ],
    scholarships: [
      {
        id: 'sch-1',
        title: 'Global STEM Undergraduate Research Fellowship',
        provider: 'Meridian Science Foundation',
        category: 'STEM',
        amount: '$12,000 + Lab Stipend',
        deadline: 'Jan 15, 2027',
        daysLeft: 42,
        eligibility: '2nd & 3rd year STEM undergraduates with GPA >= 3.4 and a faculty sponsor.',
        summary: 'Supports summer and semester-long independent research in computational biology, clean energy, or distributed systems with conference travel funding.',
        checklist: ['Unofficial transcript', '2-page research proposal', '1 faculty recommendation letter'],
        applyUrl: 'https://example.edu/scholarships/meridian-stem',
        bookmarked: true,
        status: 'open',
      },
      {
        id: 'sch-2',
        title: 'First-Generation Scholars Academic Award',
        provider: 'Commonwealth Education Trust',
        category: 'Need-Based',
        amount: '$7,500 / year',
        deadline: 'Dec 20, 2026',
        daysLeft: 16,
        eligibility: 'First-generation university students enrolled full-time across any degree discipline.',
        summary: 'Covers tuition, textbooks, and study hardware while pairing recipients with alumni career mentors.',
        checklist: ['Financial aid summary', '500-word personal statement', 'Enrollment verification'],
        applyUrl: 'https://example.edu/scholarships/first-gen-award',
        bookmarked: false,
        status: 'closing_soon',
      },
      {
        id: 'sch-3',
        title: 'Cross-Border Exchange & Language Grant',
        provider: 'North Atlantic Academic Consortium',
        category: 'International',
        amount: '$9,200 Travel + Living',
        deadline: 'Feb 28, 2027',
        daysLeft: 86,
        eligibility: 'Undergraduate or master’s students accepted into a partner semester abroad program.',
        summary: 'Offsets airfare, visa fees, and housing for interdisciplinary exchange semesters in Europe, East Asia, or Latin America.',
        checklist: ['Host university letter', 'Language proficiency note', 'Budget worksheet'],
        applyUrl: 'https://example.edu/scholarships/exchange-grant',
        bookmarked: false,
        status: 'open',
      },
      {
        id: 'sch-4',
        title: 'Civic Data & Public Policy Merit Prize',
        provider: 'Brookfield Policy Institute',
        category: 'Merit',
        amount: '$5,000 + Paid Internship',
        deadline: 'Jan 31, 2027',
        daysLeft: 58,
        eligibility: 'Students demonstrating applied quantitative or qualitative civic research.',
        summary: 'Combines a merit tuition award with a guaranteed 10-week summer policy analyst placement.',
        checklist: ['Writing or data portfolio sample', 'CV (1–2 pages)', 'Short video or essay pitch'],
        applyUrl: 'https://example.edu/scholarships/civic-data',
        bookmarked: true,
        status: 'applied',
      },
    ],
    careerGuides: [
      {
        id: 'cg-1',
        title: 'How to Turn Class Projects into Credible Portfolio Case Studies',
        topic: 'Internships',
        authorName: 'Dr. Elena Vance',
        authorRole: 'Career Advisor · Engineering & Sciences',
        readTimeMinutes: 5,
        summary: 'Recruiters scan for clear problem framing, trade-offs, and measurable outcomes rather than generic feature lists.',
        actionSteps: [
          'Lead with the constraint you solved (latency, lab accuracy, user drop-off) in one crisp sentence.',
          'Document one technical decision where you compared two approaches and chose one with evidence.',
          'Include reproducible instructions, sample outputs, or an audio/visual walkthrough.',
        ],
        publishedAt: 'Nov 28, 2026',
      },
      {
        id: 'cg-2',
        title: 'Cold-Emailing Professors for Paid Undergraduate Research',
        topic: 'Research & CVs',
        authorName: 'Prof. Marcus Reid',
        authorRole: 'Principal Investigator · Systems Biology',
        readTimeMinutes: 4,
        summary: 'A 150-word email referencing one recent lab paper beats a generic 4-paragraph cover letter every time.',
        actionSteps: [
          'Read the abstract and figures of one paper the lab published in the last 18 months.',
          'Mention one specific skill you bring (Python data cleaning, wet-lab assays, literature synthesis).',
          'Attach a 1-page academic CV and propose a 15-minute office-hours chat.',
        ],
        publishedAt: 'Nov 21, 2026',
      },
      {
        id: 'cg-3',
        title: 'Structured Framework for Graduate School Statements of Purpose',
        topic: 'Grad School',
        authorName: 'Nadia Al-Mansoor',
        authorRole: 'Doctoral Fellow & Admissions Mentor',
        readTimeMinutes: 7,
        summary: 'Connect your past preparation, current intellectual question, and why three specific faculty advisors fit your trajectory.',
        actionSteps: [
          'Open with a concrete research question rather than a childhood anecdote.',
          'Dedicate 50% of the essay to what you built, tested, or analyzed independently.',
          'Tailor the closing paragraph to the department’s labs, centers, and coursework.',
        ],
        publishedAt: 'Nov 14, 2026',
      },
    ],
    pdfMaterials: [
      {
        id: 'pdf-bio-atp',
        type: 'pdf',
        title: 'Cellular Bioenergetics & ATP Synthesis',
        course: 'BIO 302',
        subject: 'Biology',
        author: 'Dr. Hannah Sato',
        pagesCount: 3,
        durationMinutes: 6,
        description: 'Lecture packet covering electron transport complexes, chemiosmotic coupling, and metabolic inhibitors.',
        pdfUrl: '/api/materials/pdf-bio-atp/pdf',
        completed: true,
        audioReady: true,
        lastReadPage: 3,
        pagesRead: [1, 2, 3],
        readingPercent: 100,
        sections: [
          {
            page: 1,
            heading: '1. Free Energy & Redox Potentials in Oxidative Phosphorylation',
            content:
              'Cellular respiration extracts chemical free energy from reduced coenzymes NADH and FADH2. Electrons flow spontaneously from carriers with more negative standard reduction potentials toward molecular oxygen, which holds the highest reduction potential in the chain. This stepwise transfer prevents thermal damage and channels energy into transmembrane proton pumping across the inner mitochondrial membrane.',
          },
          {
            page: 2,
            heading: '2. Respiratory Complexes I through IV and the Q-Cycle',
            content:
              'Complex I oxidizes NADH and pumps four protons per electron pair into the intermembrane space. Complex II oxidizes succinate to fumarate without translocating protons, transferring electrons directly to ubiquinone. At Complex III, the two-step Q-cycle couples ubiquinol oxidation to cytochrome c reduction while moving four protons. Finally, Complex IV transfers electrons to oxygen to form water while pumping two additional protons.',
          },
          {
            page: 3,
            heading: '3. Chemiosmotic Coupling & F1F0 ATP Synthase',
            content:
              'Peter Mitchell’s chemiosmotic hypothesis establishes that the electrochemical proton gradient—composed of both a pH difference and membrane voltage—drives ATP synthesis. Protons flow down their gradient through the F0 membrane rotor, rotating the asymmetric gamma stalk inside the F1 catalytic head. Each 120-degree rotation cycles the three beta subunits through Open, Loose, and Tight conformations to synthesize and release ATP.',
          },
        ],
      },
      {
        id: 'pdf-cs-graphs',
        type: 'pdf',
        title: 'Dynamic Programming & Graph Algorithms',
        course: 'CS 451',
        subject: 'Computer Science',
        author: 'Prof. Kieran Patel',
        pagesCount: 3,
        durationMinutes: 5,
        description: 'Core proofs for Bellman-Ford relaxation, Dijkstra priority queues, and DAG shortest paths.',
        pdfUrl: '/api/materials/pdf-cs-graphs/pdf',
        completed: false,
        audioReady: true,
        lastReadPage: 2,
        pagesRead: [1, 2],
        readingPercent: 67,
        sections: [
          {
            page: 1,
            heading: '1. Optimal Substructure & Edge Relaxation Invariants',
            content:
              'Every subpath of a shortest path is itself a shortest path, provided the graph contains no negative-weight cycles. Edge relaxation maintains an upper-bound distance estimate d[v] for each vertex. When testing edge (u, v) of weight w, if d[u] + w is strictly less than d[v], we update d[v] and record u as the predecessor of v.',
          },
          {
            page: 2,
            heading: '2. Dijkstra’s Greedy Choice & Non-Negative Edge Weights',
            content:
              'Dijkstra’s algorithm partitions vertices into a settled set S and an unsettled priority queue Q. Because all edge weights are non-negative, the unsettled vertex with the minimum distance estimate cannot be improved by routing through any other unsettled vertex. Using a binary heap yields O((V + E) log V) runtime, whereas a Fibonacci heap improves decrease-key to O(1) amortized time.',
          },
          {
            page: 3,
            heading: '3. Bellman-Ford & Negative Cycle Detection',
            content:
              'When graphs include negative edge weights, Bellman-Ford relaxes every edge across V minus 1 passes in O(VE) time. By the path-relaxation property, all shortest paths of at most V minus 1 edges converge after V minus 1 iterations. A final V-th pass that still reduces any distance estimate proves the presence of a reachable negative-weight cycle.',
          },
        ],
      },
      {
        id: 'pdf-econ-policy',
        type: 'pdf',
        title: 'Macroeconomic Policy & Central Banking',
        course: 'ECON 214',
        subject: 'Economics',
        author: 'Dr. Clara Lindqvist',
        pagesCount: 2,
        durationMinutes: 4,
        description: 'Monetary transmission mechanisms, Taylor rule calibration, and inflation expectations.',
        pdfUrl: '/api/materials/pdf-econ-policy/pdf',
        completed: false,
        audioReady: false,
        lastReadPage: 1,
        pagesRead: [1],
        readingPercent: 50,
        sections: [
          {
            page: 1,
            heading: '1. Interest Rate Channels & Real Borrowing Costs',
            content:
              'Central banks steer short-term nominal interest rates to stabilize inflation and employment. Because prices adjust sluggishly in the short run, changes in nominal policy rates alter real interest rates, influencing corporate capital expenditure, residential housing demand, and household saving incentives.',
          },
          {
            page: 2,
            heading: '2. Anchoring Expectations & Unconventional Policy',
            content:
              'Long-run inflation stability relies heavily on central bank credibility. When private-sector wage and price setters trust a two percent inflation anchor, temporary supply shocks fade without triggering self-fulfilling price spirals. During severe liquidity traps, forward guidance and balance-sheet asset purchases extend stimulus across longer maturities.',
          },
        ],
      },
      {
        id: 'pdf-neuro-ltp',
        type: 'pdf',
        title: 'Synaptic Plasticity, NMDA Receptors & Memory Consolidation',
        course: 'NEUR 310',
        subject: 'Neuroscience',
        author: 'Prof. Anna Chen',
        pagesCount: 3,
        durationMinutes: 7,
        description:
          'Deep-dive course packet on difficult synaptic signaling pathways—linked directly to explanatory video chapters for rapid visual review.',
        pdfUrl: '/api/materials/pdf-neuro-ltp/pdf',
        completed: false,
        audioReady: true,
        lastReadPage: 1,
        pagesRead: [1],
        readingPercent: 33,
        recommendedVideoId: 'vid-neuro-1',
        sections: [
          {
            page: 1,
            heading: '1. Resting Synapse, Glutamate Exocytosis & AMPA Depolarization',
            content:
              'At rest, dendritic spines maintain a resting membrane potential near minus 70 millivolts. Presynaptic action potentials open voltage-gated calcium channels, driving vesicular glutamate release across the 20-nanometer synaptic cleft. Glutamate binds both AMPA and NMDA ionotropic receptors, though AMPA sodium influx initiates the initial excitatory postsynaptic potential.',
          },
          {
            page: 2,
            heading: '2. NMDA Coincidence Detection & Voltage-Dependent Mg2+ Unblock',
            content:
              'Unlike AMPA channels, NMDA receptors function as molecular coincidence detectors requiring two simultaneous conditions: presynaptic glutamate binding and strong postsynaptic depolarization. Only when AMPA-mediated sodium entry depolarizes the spine does electrostatic repulsion expel the extracellular magnesium ion blocking the NMDA pore, permitting calcium influx.',
          },
          {
            page: 3,
            heading: '3. CaMKII Autophosphorylation, AMPA Trafficking & Late-Phase LTP',
            content:
              'Intracellular calcium binds calmodulin to activate CaMKII, which autophosphorylates at Thr286 to remain persistently active after calcium levels fall. CaMKII phosphorylates stargazin and promotes insertion of new AMPA receptors into the postsynaptic density, while CREB-driven transcription consolidates structural spine enlargement.',
          },
        ],
      },
    ],
    videoLectures: [
      {
        id: 'vid-neuro-1',
        type: 'video',
        title: 'Synaptic Plasticity, LTP & Memory Consolidation',
        course: 'NEUR 310',
        subject: 'Neuroscience',
        instructor: 'Prof. Anna Chen',
        durationSec: 270,
        coverImage: '/src/assets/images/lecture_neuroscience_1796382140934.jpg',
        description: 'Visual walkthrough of NMDA receptor coincidence detection, calcium influx, and AMPA receptor trafficking.',
        watchedSec: 180,
        completed: false,
        transcript:
          'Long-term potentiation strengthens synaptic transmission after high-frequency stimulation. Glutamate binds both AMPA and NMDA receptors, but NMDA channels remain blocked by magnesium ions until postsynaptic depolarization expels the magnesium block. Calcium then enters and activates CaMKII, inserting additional AMPA receptors into the postsynaptic membrane.',
        chapters: [
          {
            id: 'ch-1',
            title: '01. Resting Synapse & Glutamate Release',
            startSec: 0,
            endSec: 85,
            summary: 'Presynaptic action potentials trigger voltage-gated calcium channels and vesicular glutamate exocytosis into the 20nm cleft.',
            keyFormula: 'V_m = -70 mV (Resting)',
          },
          {
            id: 'ch-2',
            title: '02. NMDA Coincidence Detection & Mg2+ Unblock',
            startSec: 85,
            endSec: 175,
            summary: 'AMPA sodium influx depolarizes the dendritic spine, removing the voltage-dependent Mg2+ block from NMDA pores.',
            keyFormula: 'Glutamate + Depolarization -> Ca2+ Influx',
          },
          {
            id: 'ch-3',
            title: '03. CaMKII Cascade & Late-Phase Protein Synthesis',
            startSec: 175,
            endSec: 270,
            summary: 'CaMKII phosphorylation drives AMPA receptor insertion and CREB-mediated structural spine growth.',
            keyFormula: 'Ca2+ / Calmodulin -> CaMKII*',
          },
        ],
      },
      {
        id: 'vid-cs-2',
        type: 'video',
        title: 'Distributed Consensus & Raft Leader Election',
        course: 'CS 451',
        subject: 'Computer Science',
        instructor: 'Prof. Kieran Patel',
        durationSec: 240,
        coverImage: '/src/assets/images/lecture_algorithms_1796382140841.jpg',
        description: 'Step-by-step state machine replication, randomized election timeouts, and log matching guarantees.',
        watchedSec: 240,
        completed: true,
        transcript:
          'Distributed consensus ensures replicated logs agree even when nodes crash or packets drop. Raft decomposes consensus into leader election, log replication, and safety. Randomized election timeouts between 150 and 300 milliseconds break split-vote ties cleanly so a single leader wins a majority quorum.',
        chapters: [
          {
            id: 'ch-4',
            title: '01. Follower, Candidate & Leader States',
            startSec: 0,
            endSec: 80,
            summary: 'Every node operates in one of three states and advances logical clocks via monotonically increasing term numbers.',
            keyFormula: 'Quorum = floor(N / 2) + 1',
          },
          {
            id: 'ch-5',
            title: '02. Randomized Timeouts & RequestVote RPC',
            startSec: 80,
            endSec: 160,
            summary: 'Randomized timers prevent synchronized elections; candidates must hold at least as up-to-date logs as voters.',
            keyFormula: 'T_election in [150ms, 300ms]',
          },
          {
            id: 'ch-6',
            title: '03. AppendEntries & Commit Index Safety',
            startSec: 160,
            endSec: 240,
            summary: 'Entries are marked committed once replicated on a majority of followers during the leader’s current term.',
            keyFormula: 'Log Matching Property',
          },
        ],
      },
      {
        id: 'vid-econ-3',
        type: 'video',
        title: 'Yield Curves, Term Premia & Sovereign Bond Pricing',
        course: 'ECON 214',
        subject: 'Economics',
        instructor: 'Dr. Clara Lindqvist',
        durationSec: 210,
        coverImage: '/src/assets/images/lecture_macroeconomics_1796382142909.jpg',
        description: 'How bond markets price future rate expectations and why inverted yield curves signal tightening cycles.',
        watchedSec: 45,
        completed: false,
        transcript:
          'A sovereign yield curve plots bond yields across maturities from three months to thirty years. Under the expectations hypothesis, long-term yields reflect the average of expected future short-term policy rates plus a term premium. When investors anticipate future rate cuts due to slowing growth, the curve inverts.',
        chapters: [
          {
            id: 'ch-7',
            title: '01. Spot Rates & Discount Factors',
            startSec: 0,
            endSec: 70,
            summary: 'Zero-coupon bond pricing translates future cash flows into present value across continuous maturity buckets.',
            keyFormula: 'P(t) = 1 / (1 + y_t)^t',
          },
          {
            id: 'ch-8',
            title: '02. Expectations Hypothesis & Term Premia',
            startSec: 70,
            endSec: 140,
            summary: 'Decomposing 10-year yields into expected average policy paths and compensation for duration risk.',
            keyFormula: 'y_n = avg(E[i]) + TP_n',
          },
          {
            id: 'ch-9',
            title: '03. Interpreting 2s10s Spread Inversions',
            startSec: 140,
            endSec: 210,
            summary: 'Why negative 10-year minus 2-year spreads historically reflect restrictive monetary stances.',
            keyFormula: 'Spread = y_10Y - y_2Y',
          },
        ],
      },
      {
        id: 'vid-bio-4',
        type: 'video',
        title: 'Mitochondrial Proton Gradients & ATP Synthase Walkthrough',
        course: 'BIO 302',
        subject: 'Biology',
        instructor: 'Dr. Hannah Sato',
        durationSec: 240,
        coverImage: '/src/assets/images/lecture_neuroscience_1796382140934.jpg',
        description: 'Step-by-step explanatory lecture clarifying electron transport Complexes I–IV, the Q-cycle, and F1F0 rotational catalysis.',
        watchedSec: 0,
        completed: false,
        transcript:
          'Oxidative phosphorylation couples NADH and FADH2 oxidation to transmembrane proton pumping. Complex I pumps four protons, Complex II bypasses proton pumping via succinate dehydrogenase, and the Q-cycle at Complex III delivers electrons to cytochrome c before ATP synthase rotates its c-ring to synthesize ATP.',
        chapters: [
          {
            id: 'ch-10',
            title: '01. Redox Potentials & Complex I vs. II Yield',
            startSec: 0,
            endSec: 80,
            summary: 'Why NADH yields ~2.5 ATP while FADH2 yields ~1.5 ATP by entering downstream at Complex II.',
            keyFormula: 'Delta G = -n F Delta E',
          },
          {
            id: 'ch-11',
            title: '02. Complex III Q-Cycle & Cytochrome c',
            startSec: 80,
            endSec: 160,
            summary: 'Tracing two-electron ubiquinol oxidation into one-electron cytochrome c reductions.',
            keyFormula: 'CoQH2 + 2 Cyt c(ox) -> CoQ + 2 Cyt c(red) + 4 H+',
          },
          {
            id: 'ch-12',
            title: '03. Chemiosmotic Coupling & F1F0 Rotor',
            startSec: 160,
            endSec: 240,
            summary: 'How proton-motive force drives 120-degree Open/Loose/Tight conformational catalysis.',
            keyFormula: 'Delta p = Delta psi - (2.3RT/F) Delta pH',
          },
        ],
      },
    ],
    progress: {
      streakDays: 11,
      weeklyHours: 14.5,
      weeklyGoalHours: 18,
      notesPublished: 4,
      lecturesCompleted: 1,
      pdfsConvertedToAudio: 3,
      totalPagesRead: 6,
      weeklyActivity: [
        { day: 'Mon', hours: 2.0, notesReviewed: 3 },
        { day: 'Tue', hours: 2.5, notesReviewed: 4 },
        { day: 'Wed', hours: 1.5, notesReviewed: 2 },
        { day: 'Thu', hours: 3.0, notesReviewed: 5 },
        { day: 'Fri', hours: 2.2, notesReviewed: 3 },
        { day: 'Sat', hours: 1.8, notesReviewed: 2 },
        { day: 'Sun', hours: 1.5, notesReviewed: 2 },
      ],
      goals: [
        {
          id: 'g-1',
          title: 'Convert BIO 302 proton-gradient packet to audio for commute review',
          category: 'Reading & Audio',
          targetDay: 'Mon',
          completed: true,
        },
        {
          id: 'g-2',
          title: 'Complete all 3 chapters of Synaptic Plasticity lecture',
          category: 'Video Lecture',
          targetDay: 'Thu',
          completed: false,
        },
        {
          id: 'g-3',
          title: 'Submit Global STEM Fellowship draft proposal before Jan 15',
          category: 'Scholarship',
          targetDay: 'Fri',
          completed: false,
        },
        {
          id: 'g-4',
          title: 'Finish enzyme pronunciation milestone in OpenMed Pipeline',
          category: 'Project',
          targetDay: 'Wed',
          completed: true,
        },
      ],
      achievements: [
        {
          id: 'ach-1',
          title: 'Peer Educator',
          description: 'Published 3+ verified study notes with community bookmarks.',
          category: 'Community',
          unlocked: true,
          progress: 4,
          target: 3,
          unlockedAt: 'Nov 29, 2026',
        },
        {
          id: 'ach-2',
          title: 'Audio Scholar',
          description: 'Converted 3+ PDF study packets into audio briefings.',
          category: 'Study Media',
          unlocked: true,
          progress: 3,
          target: 3,
          unlockedAt: 'Dec 02, 2026',
        },
        {
          id: 'ach-3',
          title: 'Ten-Day Consistency',
          description: 'Maintained a continuous 10-day active study streak.',
          category: 'Habit',
          unlocked: true,
          progress: 11,
          target: 10,
          unlockedAt: 'Dec 03, 2026',
        },
        {
          id: 'ach-4',
          title: 'Course Completionist',
          description: 'Complete 3 full video lecture series with chapter checks.',
          category: 'Lectures',
          unlocked: false,
          progress: 1,
          target: 3,
        },
      ],
    },
    seminars: [
      {
        id: 'sem-math-412',
        course: 'MATH 412',
        discipline: 'Pure Mathematics',
        rigorLevel: 'Honours Seminar',
        title: 'Uniform Convergence, Cauchy Criterion & the Weierstrass M-Test',
        primaryCitation: 'W. Rudin, Principles of Mathematical Analysis, Ch. 7 (3rd ed.)',
        abstract:
          'Pointwise convergence of function sequences fails to preserve continuity, integrability, or differentiability. Uniform convergence tightens the quantifier order so a single N(epsilon) holds simultaneously across the entire domain E.',
        formalFramework: [
          {
            heading: 'Uniform Cauchy Criterion',
            statement:
              'A sequence of functions {f_n} defined on E converges uniformly on E if and only if for every epsilon > 0 there exists an integer N such that m, n >= N implies |f_n(x) - f_m(x)| <= epsilon for all x in E simultaneously.',
            formula: 'forall eps > 0, exists N : (n, m >= N) => sup_{x in E} |f_n(x) - f_m(x)| <= eps',
          },
          {
            heading: 'Interchange of Limit and Integration',
            statement:
              'If f_n -> f uniformly on [a, b] and each f_n is Riemann-integrable, then f is Riemann-integrable on [a, b] and the limit of integrals equals the integral of the limit.',
            formula: 'lim_{n->inf} int_a^b f_n(x) dx = int_a^b (lim_{n->inf} f_n(x)) dx',
          },
          {
            heading: 'Weierstrass M-Test',
            statement:
              'Suppose |f_n(x)| <= M_n for all x in E and n >= 1. If the scalar series sum M_n converges, then sum f_n(x) converges uniformly and absolutely on E.',
            formula: 'sum_{n=1}^inf M_n < inf  =>  sum_{n=1}^inf f_n(x) converges uniformly',
          },
        ],
        problems: [
          {
            id: 'prob-math-1',
            prompt:
              'Let f_n(x) = x^n on [0, 1]. Which statement rigorously explains why {f_n} fails to converge uniformly on [0, 1]?',
            options: [
              'Each f_n is discontinuous at x = 1.',
              'The pointwise limit f(x) is discontinuous at x = 1, contradicting uniform limit preservation of continuity.',
              'The integral of f_n(x) on [0, 1] diverges as n grows.',
            ],
            correctIndex: 1,
            derivation:
              'For x in [0, 1), lim x^n = 0, whereas f_n(1) = 1 for all n, so the pointwise limit f(x) jumps from 0 to 1 at x = 1. Since every f_n is continuous on [0, 1] and uniform limits of continuous functions must be continuous, convergence cannot be uniform (sup |f_n(x) - f(x)| = 1 for all n).',
            solvedByUser: false,
          },
          {
            id: 'prob-math-2',
            prompt:
              'Using the Weierstrass M-Test, does sum_{n=1}^inf (cos(nx) / n^2) converge uniformly on all of R?',
            options: [
              'Yes, bounded by M_n = 1/n^2 whose p-series (p = 2 > 1) converges.',
              'Only on bounded intervals [-R, R], not on all of R.',
              'No, because cos(nx) oscillates infinitely often as x -> infinity.',
            ],
            correctIndex: 0,
            derivation:
              'For every real x and every n >= 1, |cos(nx) / n^2| <= 1 / n^2 = M_n. Because sum (1 / n^2) = pi^2 / 6 < infinity, the Weierstrass M-Test guarantees uniform convergence across the entire real line R.',
            solvedByUser: false,
          },
        ],
        mastered: false,
      },
      {
        id: 'sem-cs-482',
        course: 'CS 482',
        discipline: 'Systems & CS',
        rigorLevel: 'Advanced Monograph',
        title: 'Linearizability, Sequential Consistency & Wait-Free Consensus Numbers',
        primaryCitation: 'M. Herlihy & J. Wing, ACM TOPLAS (1990); Herlihy (1991)',
        abstract:
          'Shared-memory concurrent data structures require safety guarantees stronger than sequential consistency so independently linearizable components compose without global synchronization.',
        formalFramework: [
          {
            heading: 'Linearizability Compositionality',
            statement:
              'A history H is linearizable if every method call appears to take effect atomically at a single linearization point between its invocation and response. Unlike sequential consistency, linearizability is a local property: a system is linearizable iff each individual object is linearizable.',
            formula: 'op1 precedes op2 in real-time (res(op1) < inv(op2))  =>  op1 <_{S} op2',
          },
          {
            heading: 'Wait-Free Consensus Hierarchy',
            statement:
              'An object has consensus number n if it can solve wait-free binary consensus among at most n threads using only itself and atomic read/write registers. Atomic registers have consensus number 1; Compare-And-Swap (CAS) has consensus number infinity.',
            formula: 'CN(Read/Write) = 1 < CN(FIFO Queue) = 2 < CN(CAS / LL-SC) = inf',
          },
        ],
        problems: [
          {
            id: 'prob-cs-1',
            prompt:
              'Why can two separately sequentially consistent queues P and Q fail to remain sequentially consistent when composed into a single program?',
            options: [
              'Sequential consistency does not preserve real-time ordering across independent objects.',
              'Sequential consistency requires hardware memory barriers on every instruction.',
              'FIFO queues have consensus number 1.',
            ],
            correctIndex: 0,
            derivation:
              'Sequential consistency only guarantees some valid interleaving per execution; two threads can observe valid sequential orders on P and Q individually whose combined history contains a cycle incompatible with any single global order. Linearizability avoids this via real-time precedence.',
            solvedByUser: false,
          },
        ],
        mastered: false,
      },
      {
        id: 'sem-bio-415',
        course: 'BIO 415',
        discipline: 'Quantitative Biology',
        rigorLevel: 'Honours Seminar',
        title: 'Quasi-Steady-State Enzyme Kinetics & Hill Ultrasensitivity',
        primaryCitation: 'U. Alon, An Introduction to Systems Biology, Ch. 2–3',
        abstract:
          'Deriving macroscopic biochemical response curves from mass-action differential equations reveals how cooperative binding converts graded signals into sharp switch-like cellular decisions.',
        formalFramework: [
          {
            heading: 'Briggs-Haldane Quasi-Steady-State Approximation',
            statement:
              'When initial substrate concentration S0 far exceeds total enzyme concentration E0, the enzyme-substrate complex ES reaches rapid dynamic equilibrium (d[ES]/dt approx 0), yielding the Michaelis constant Km = (k_off + k_cat) / k_on.',
            formula: 'v_0 = (V_max * [S]) / (K_m + [S]),   where V_max = k_cat * [E]_total',
          },
          {
            heading: 'Hill Function & Ultrasensitive Switching',
            statement:
              'Cooperative binding of n ligands sharpens the response curve around half-maximal activation K_0.5. At n = 1, the curve is hyperbolic; for n >= 4, small fold-changes in input trigger decisive transcriptional activation.',
            formula: 'theta([L]) = [L]^n / (K_d + [L]^n)',
          },
        ],
        problems: [
          {
            id: 'prob-bio-1',
            prompt:
              'A competitive inhibitor binds reversibly only to the free enzyme E (not ES). How do V_max and apparent K_m behave as inhibitor concentration [I] increases?',
            options: [
              'V_max decreases; apparent K_m stays unchanged.',
              'V_max stays unchanged; apparent K_m increases by factor (1 + [I]/K_i).',
              'Both V_max and apparent K_m decrease proportionally.',
            ],
            correctIndex: 1,
            derivation:
              'Because high substrate concentrations outcompete the inhibitor for the active site, V_max at saturating [S] is unchanged. However, more substrate is needed to reach half-maximal velocity, scaling K_m^{app} = K_m (1 + [I]/K_i).',
            solvedByUser: false,
          },
        ],
        mastered: false,
      },
      {
        id: 'sem-econ-405',
        course: 'ECON 405',
        discipline: 'Economic Theory',
        rigorLevel: 'Pre-Doctoral Seminar',
        title: 'Walrasian Equilibrium, Excess Demand & Welfare Theorems',
        primaryCitation: 'Mas-Colell, Whinston & Green, Microeconomic Theory, Ch. 16–17',
        abstract:
          'General equilibrium theory proves that under local nonsatiation and convex preferences, decentralized price vectors clear all markets simultaneously and achieve Pareto optimality.',
        formalFramework: [
          {
            heading: 'Walras’ Law',
            statement:
              'When all consumers satisfy local nonsatiation, every budget constraint binds with equality. Summing across households yields the identity that the inner product of any positive price vector p and aggregate excess demand z(p) equals zero.',
            formula: 'p · z(p) = 0  for all p >> 0',
          },
          {
            heading: 'First Fundamental Theorem of Welfare Economics',
            statement:
              'If every consumer exhibits locally nonsatiated preferences and (x*, y*, p*) is a Walrasian equilibrium with transfers, then the allocation (x*, y*) is Pareto optimal—no feasible reallocation can make one agent strictly better off without harming another.',
            formula: 'Walrasian Equilibrium + Local Nonsatiation  =>  Pareto Efficiency',
          },
        ],
        problems: [
          {
            id: 'prob-econ-1',
            prompt:
              'In a two-good pure exchange economy, if excess demand for Good 1 is zero at price vector p >> 0 and preferences are locally nonsatiated, what must hold for Good 2?',
            options: [
              'Excess demand for Good 2 must also be zero.',
              'Good 2 must be in excess supply unless p_2 = 1.',
              'Preferences must be homothetic for Good 2 to clear.',
            ],
            correctIndex: 0,
            derivation:
              'By Walras’ Law, p_1 z_1(p) + p_2 z_2(p) = 0. Since z_1(p) = 0 and p_2 > 0, it follows immediately that z_2(p) = 0. Thus clearing L - 1 markets automatically clears the L-th market.',
            solvedByUser: false,
          },
        ],
        mastered: false,
      },
    ],
    musicCompositions: [
      {
        id: 'comp-baroque',
        title: 'Baroque C-Major Study Etude',
        authorName: 'Maya Lin',
        bpm: 88,
        waveform: 'triangle',
        grid: [
          [true, false, false, false, true, false, false, false],
          [false, false, true, false, false, false, true, false],
          [false, true, false, true, false, true, false, true],
          [true, false, false, false, true, false, false, false],
        ],
        createdAt: 'Dec 02, 2026',
      },
      {
        id: 'comp-focus',
        title: 'Minimalist Alpha Focus Pulse',
        authorName: 'Devon Brooks',
        bpm: 72,
        waveform: 'sine',
        grid: [
          [true, false, false, false, false, false, false, false],
          [false, false, false, true, false, false, false, true],
          [false, true, false, false, true, false, true, false],
          [true, false, true, false, true, false, true, false],
        ],
        createdAt: 'Dec 03, 2026',
      },
    ],
    musicDrills: [
      {
        id: 'drill-p5',
        title: 'Pythagorean Consonance & Frequency Ratio',
        topic: 'Harmonic Intervals',
        prompt: 'Listen to the two-note dyad. Which interval corresponds to the fundamental frequency ratio 3 : 2?',
        frequencies: [261.63, 392.0],
        playbackMode: 'harmonic',
        options: ['Major Third (5:4)', 'Perfect Fifth (3:2)', 'Tritone (sqrt(2):1)'],
        correctIndex: 1,
        explanation:
          'A Perfect Fifth (C4 at 261.63 Hz to G4 at 392.00 Hz) locks closely to the 3:2 integer harmonic ratio, producing minimal acoustic beating.',
        solvedByUser: false,
      },
      {
        id: 'drill-tritone',
        title: 'Dissonance & Acoustic Beating',
        topic: 'Interval Recognition',
        prompt: 'Listen to this melodic pair. Which six-semitone interval divides the octave symmetrically in 12-TET?',
        frequencies: [261.63, 369.99],
        playbackMode: 'melodic',
        options: ['Perfect Fourth', 'Tritone (Augmented Fourth)', 'Minor Sixth'],
        correctIndex: 1,
        explanation:
          'C4 (261.63 Hz) to F#4 (369.99 Hz) spans 6 semitones—exactly half an octave in 12-tone equal temperament (ratio 2^(6/12) = sqrt(2)).',
        solvedByUser: false,
      },
      {
        id: 'drill-dom7',
        title: 'Harmonic Tension & Triad Extensions',
        topic: 'Chord Voicing',
        prompt: 'Audition this four-note chord voicing built on C4. Which chord quality does it represent?',
        frequencies: [261.63, 329.63, 392.0, 466.16],
        playbackMode: 'harmonic',
        options: ['Major Seventh (C-E-G-B)', 'Dominant Seventh (C-E-G-Bb)', 'Minor Seventh (C-Eb-G-Bb)'],
        correctIndex: 1,
        explanation:
          'Stacking a major triad (C-E-G) with a minor seventh (Bb4 at 466.16 Hz) creates a Dominant Seventh chord whose E–Bb tritone resolves naturally inward to F major.',
        solvedByUser: false,
      },
    ],
  };
}

function loadDb(): AppState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    const existingPdfs = parsed.pdfMaterials ?? defaults.pdfMaterials;
    const missingDefaultPdfs = defaults.pdfMaterials.filter(
      (dp) => !existingPdfs.some((ep) => ep.id === dp.id)
    );
    const mergedPdfs = [...existingPdfs, ...missingDefaultPdfs].map((p) => {
      const total = Math.max(1, p.pagesCount || p.sections?.length || 1);
      const pagesRead = Array.isArray(p.pagesRead)
        ? Array.from(new Set(p.pagesRead.filter((n) => n >= 1 && n <= total))).sort((a, b) => a - b)
        : p.completed
          ? Array.from({ length: total }, (_, i) => i + 1)
          : [1];
      const lastReadPage = Math.min(
        total,
        Math.max(1, p.lastReadPage ?? pagesRead[pagesRead.length - 1] ?? 1)
      );
      const readingPercent = Math.min(100, Math.round((pagesRead.length / total) * 100));
      return {
        ...p,
        pagesCount: total,
        pagesRead,
        lastReadPage,
        readingPercent,
      };
    });

    const existingVideos = parsed.videoLectures ?? defaults.videoLectures;
    const missingDefaultVideos = defaults.videoLectures.filter(
      (dv) => !existingVideos.some((ev) => ev.id === dv.id)
    );
    const mergedVideos = [...existingVideos, ...missingDefaultVideos];

    return {
      ...defaults,
      ...parsed,
      isAuthenticated: parsed.isAuthenticated ?? defaults.isAuthenticated,
      currentUser: {
        ...defaults.currentUser,
        ...(parsed.currentUser || {}),
      },
      registeredStudents: parsed.registeredStudents ?? defaults.registeredStudents,
      peers: parsed.peers ?? defaults.peers,
      conversations: parsed.conversations ?? defaults.conversations,
      seminars: parsed.seminars ?? defaults.seminars,
      musicCompositions: parsed.musicCompositions ?? defaults.musicCompositions,
      musicDrills: parsed.musicDrills ?? defaults.musicDrills,
      videoLectures: mergedVideos,
      pdfMaterials: mergedPdfs,
      progress: {
        ...defaults.progress,
        ...(parsed.progress || {}),
        totalPagesRead: mergedPdfs.reduce((sum, p) => sum + p.pagesRead.length, 0),
      },
    };
  } catch {
    const initial = createInitialState();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
}

function saveDb(state: AppState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2));
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function generateMaterialPdfBuffer(material: PdfMaterial): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const titleFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const bodyFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (const section of material.sections) {
    const page = pdfDoc.addPage([612, 792]);
    const { height } = page.getSize();

    page.drawText(`${material.course}  |  ${material.subject}  |  ${material.author}`, {
      x: 54,
      y: height - 56,
      size: 10,
      font: bodyFont,
      color: rgb(0.39, 0.45, 0.54),
    });

    page.drawText(material.title, {
      x: 54,
      y: height - 86,
      size: 18,
      font: titleFont,
      color: rgb(0.06, 0.09, 0.16),
    });

    page.drawLine({
      start: { x: 54, y: height - 102 },
      end: { x: 558, y: height - 102 },
      thickness: 1,
      color: rgb(0.88, 0.91, 0.94),
    });

    page.drawText(section.heading, {
      x: 54,
      y: height - 134,
      size: 14,
      font: titleFont,
      color: rgb(0.11, 0.31, 0.85),
    });

    const lines = wrapText(section.content, 76);
    let y = height - 166;
    for (const line of lines) {
      page.drawText(line, {
        x: 54,
        y,
        size: 11.5,
        font: bodyFont,
        color: rgb(0.12, 0.16, 0.23),
      });
      y -= 20;
    }

    page.drawText(`Scholaria Study Packet  —  Page ${section.page} of ${material.sections.length}`, {
      x: 54,
      y: 44,
      size: 9.5,
      font: bodyFont,
      color: rgb(0.45, 0.51, 0.6),
    });
  }

  return pdfDoc.save();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  let state = loadDb();

  app.get('/api/state', (_req, res) => {
    res.json(state);
  });

  app.post('/api/auth/login', (req, res) => {
    const { fullName, dateOfBirth, email, university, interest } = req.body as {
      fullName?: string;
      dateOfBirth?: string;
      email?: string;
      university?: string;
      interest?: string;
    };

    if (
      !fullName?.trim() ||
      !dateOfBirth?.trim() ||
      !email?.trim() ||
      !university?.trim() ||
      !interest?.trim()
    ) {
      res.status(400).json({
        error: 'Full name, date of birth, email, university name, and interest are all required.',
      });
      return;
    }

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanUni = university.trim();
    const parsedInterests = interest
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const existing = state.registeredStudents.find(
      (s) => s.email.toLowerCase() === cleanEmail
    );

    const handle = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '')
      .slice(0, 18) || 'scholar';

    const student = existing
      ? {
          ...existing,
          name: cleanName,
          dateOfBirth: dateOfBirth.trim(),
          email: cleanEmail,
          university: cleanUni,
          interests: parsedInterests,
          major: parsedInterests[0] || existing.major,
        }
      : {
          id: `stu-${Date.now()}`,
          name: cleanName,
          handle,
          email: cleanEmail,
          dateOfBirth: dateOfBirth.trim(),
          university: cleanUni,
          major: parsedInterests[0] || 'Interdisciplinary Studies',
          year: 'Undergraduate',
          interests: parsedInterests,
          bio: `Studying ${parsedInterests.join(', ')} at ${cleanUni}.`,
        };

    if (!existing) {
      state.registeredStudents = [student, ...state.registeredStudents];
    } else {
      state.registeredStudents = state.registeredStudents.map((s) =>
        s.id === student.id ? student : s
      );
    }

    state.currentUser = student;
    state.isAuthenticated = true;
    saveDb(state);
    res.json({ isAuthenticated: state.isAuthenticated, currentUser: state.currentUser, registeredStudents: state.registeredStudents });
  });

  app.post('/api/auth/logout', (_req, res) => {
    state.isAuthenticated = false;
    saveDb(state);
    res.json({ isAuthenticated: false });
  });

  app.get('/api/materials/:id/pdf', async (req, res) => {
    const material = state.pdfMaterials.find((m) => m.id === req.params.id);
    if (!material) {
      res.status(404).json({ error: 'PDF material not found' });
      return;
    }
    try {
      const pdfBytes = await generateMaterialPdfBuffer(material);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${material.id}.pdf"`);
      res.send(Buffer.from(pdfBytes));
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to build PDF' });
    }
  });

  app.post('/api/materials/pdf', (req, res) => {
    const { title, course, subject, author, sections, pagesCount } = req.body as {
      title?: string;
      course?: string;
      subject?: string;
      author?: string;
      sections?: { page: number; heading: string; content: string }[];
      pagesCount?: number;
    };
    if (!title || !sections || !Array.isArray(sections) || sections.length === 0) {
      res.status(400).json({ error: 'Title and extracted PDF sections are required.' });
      return;
    }
    const id = `pdf-${Date.now()}`;
    const totalWords = sections.reduce((sum, s) => sum + s.content.split(/\s+/).length, 0);
    const count = pagesCount || sections.length;
    const newMaterial: PdfMaterial = {
      id,
      type: 'pdf',
      title: title.trim(),
      course: (course || 'SELF-STUDY').trim(),
      subject: (subject || 'General').trim(),
      author: (author || state.currentUser.name).trim(),
      pagesCount: count,
      durationMinutes: Math.max(1, Math.ceil(totalWords / 150)),
      description: `Uploaded PDF study material (${count} pages) ready for reading and audio conversion.`,
      pdfUrl: '',
      completed: count <= 1,
      audioReady: false,
      lastReadPage: 1,
      pagesRead: [1],
      readingPercent: Math.min(100, Math.round((1 / Math.max(1, count)) * 100)),
      sections,
    };
    state.pdfMaterials = [newMaterial, ...state.pdfMaterials];
    state.progress.totalPagesRead = state.pdfMaterials.reduce(
      (sum, p) => sum + p.pagesRead.length,
      0
    );
    saveDb(state);
    res.status(201).json(newMaterial);
  });

  app.post('/api/notes', (req, res) => {
    const { title, course, subject, summary, body, keyTakeaways, attachedMaterialTitle } = req.body as {
      title?: string;
      course?: string;
      subject?: string;
      summary?: string;
      body?: string;
      keyTakeaways?: string[];
      attachedMaterialTitle?: string;
    };
    if (!title?.trim() || !body?.trim()) {
      res.status(400).json({ error: 'Title and study note body are required.' });
      return;
    }
    const words = body.trim().split(/\s+/).length;
    const newNote = {
      id: `note-${Date.now()}`,
      authorId: state.currentUser.id,
      authorName: state.currentUser.name,
      authorHandle: state.currentUser.handle,
      authorMajor: state.currentUser.major,
      authorAvatar: state.currentUser.avatarUrl,
      course: (course || 'STUDY 101').trim(),
      subject: (subject || 'General').trim(),
      title: title.trim(),
      summary: (summary || body.trim().slice(0, 140)).trim(),
      body: body.trim(),
      keyTakeaways: Array.isArray(keyTakeaways) && keyTakeaways.length > 0 ? keyTakeaways : ['Key review note shared with peers.'],
      attachedMaterialTitle: attachedMaterialTitle?.trim() || undefined,
      readTimeMinutes: Math.max(1, Math.ceil(words / 180)),
      likes: 1,
      likedByUser: true,
      bookmarkedByUser: false,
      comments: [],
      createdAt: 'Just now',
    };
    state.notes = [newNote, ...state.notes];
    state.progress.notesPublished += 1;
    state.progress.weeklyHours = Number((state.progress.weeklyHours + 0.3).toFixed(1));
    saveDb(state);
    res.status(201).json({ note: newNote, progress: state.progress });
  });

  app.post('/api/notes/:id/like', (req, res) => {
    const note = state.notes.find((n) => n.id === req.params.id);
    if (!note) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }
    note.likedByUser = !note.likedByUser;
    note.likes += note.likedByUser ? 1 : -1;
    saveDb(state);
    res.json(note);
  });

  app.post('/api/notes/:id/bookmark', (req, res) => {
    const note = state.notes.find((n) => n.id === req.params.id);
    if (!note) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }
    note.bookmarkedByUser = !note.bookmarkedByUser;
    saveDb(state);
    res.json(note);
  });

  app.post('/api/notes/:id/comments', (req, res) => {
    const note = state.notes.find((n) => n.id === req.params.id);
    if (!note) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }
    const { content } = req.body as { content?: string };
    if (!content?.trim()) {
      res.status(400).json({ error: 'Comment content is required.' });
      return;
    }
    const comment = {
      id: `c-${Date.now()}`,
      authorName: state.currentUser.name,
      authorMajor: state.currentUser.major,
      content: content.trim(),
      createdAt: 'Just now',
    };
    note.comments.push(comment);
    saveDb(state);
    res.status(201).json(note);
  });

  app.post('/api/projects', (req, res) => {
    const { title, course, discipline, description, targetDate } = req.body as {
      title?: string;
      course?: string;
      discipline?: string;
      description?: string;
      targetDate?: string;
    };
    if (!title?.trim() || !description?.trim()) {
      res.status(400).json({ error: 'Project title and description are required.' });
      return;
    }
    const newProject = {
      id: `proj-${Date.now()}`,
      title: title.trim(),
      course: (course || 'TEAM 101').trim(),
      discipline: (discipline || 'Interdisciplinary').trim(),
      description: description.trim(),
      leadName: state.currentUser.name,
      members: [state.currentUser.name],
      joinedByUser: true,
      targetDate: (targetDate || 'Jan 30, 2027').trim(),
      tasks: [
        {
          id: `t-${Date.now()}`,
          title: 'Define research scope and milestone schedule',
          assignee: state.currentUser.name,
          status: 'todo' as const,
          dueDate: 'Dec 20',
        },
      ],
      updates: [
        {
          id: `u-${Date.now()}`,
          authorName: state.currentUser.name,
          message: 'Project workspace opened for student collaborators.',
          createdAt: 'Just now',
        },
      ],
    };
    state.projects = [newProject, ...state.projects];
    saveDb(state);
    res.status(201).json(newProject);
  });

  app.post('/api/projects/:id/join', (req, res) => {
    const project = state.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    project.joinedByUser = !project.joinedByUser;
    if (project.joinedByUser && !project.members.includes(state.currentUser.name)) {
      project.members.push(state.currentUser.name);
    } else if (!project.joinedByUser) {
      project.members = project.members.filter((m) => m !== state.currentUser.name);
    }
    saveDb(state);
    res.json(project);
  });

  app.post('/api/projects/:id/tasks', (req, res) => {
    const project = state.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const { title, assignee, dueDate } = req.body as { title?: string; assignee?: string; dueDate?: string };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }
    project.tasks.push({
      id: `t-${Date.now()}`,
      title: title.trim(),
      assignee: (assignee || state.currentUser.name).trim(),
      status: 'todo',
      dueDate: (dueDate || 'TBD').trim(),
    });
    saveDb(state);
    res.status(201).json(project);
  });

  app.patch('/api/projects/:id/tasks/:taskId', (req, res) => {
    const project = state.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const task = project.tasks.find((t) => t.id === req.params.taskId);
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    const { status } = req.body as { status: 'todo' | 'in_progress' | 'done' };
    task.status = status;
    saveDb(state);
    res.json(project);
  });

  app.post('/api/projects/:id/updates', (req, res) => {
    const project = state.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const { message } = req.body as { message?: string };
    if (!message?.trim()) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }
    project.updates.unshift({
      id: `u-${Date.now()}`,
      authorName: state.currentUser.name,
      message: message.trim(),
      createdAt: 'Just now',
    });
    saveDb(state);
    res.status(201).json(project);
  });

  app.post('/api/opportunities/:id/bookmark', (req, res) => {
    const sch = state.scholarships.find((s) => s.id === req.params.id);
    if (!sch) {
      res.status(404).json({ error: 'Scholarship not found' });
      return;
    }
    sch.bookmarked = !sch.bookmarked;
    saveDb(state);
    res.json(sch);
  });

  app.post('/api/opportunities/:id/apply', (req, res) => {
    const sch = state.scholarships.find((s) => s.id === req.params.id);
    if (!sch) {
      res.status(404).json({ error: 'Scholarship not found' });
      return;
    }
    sch.status = sch.status === 'applied' ? 'open' : 'applied';
    sch.bookmarked = true;
    saveDb(state);
    res.json(sch);
  });

  app.post('/api/progress/goals', (req, res) => {
    const { title, category, targetDay } = req.body as {
      title?: string;
      category?: string;
      targetDay?: string;
    };
    if (!title?.trim()) {
      res.status(400).json({ error: 'Goal title is required.' });
      return;
    }
    state.progress.goals.unshift({
      id: `g-${Date.now()}`,
      title: title.trim(),
      category: (category || 'Study').trim(),
      targetDay: (targetDay || 'This Week').trim(),
      completed: false,
    });
    saveDb(state);
    res.status(201).json(state.progress);
  });

  app.patch('/api/progress/goals/:goalId', (req, res) => {
    const goal = state.progress.goals.find((g) => g.id === req.params.goalId);
    if (!goal) {
      res.status(404).json({ error: 'Goal not found' });
      return;
    }
    goal.completed = !goal.completed;
    saveDb(state);
    res.json(state.progress);
  });

  app.delete('/api/progress/goals/:goalId', (req, res) => {
    state.progress.goals = state.progress.goals.filter((g) => g.id !== req.params.goalId);
    saveDb(state);
    res.json(state.progress);
  });

  app.patch('/api/progress/weekly-goal', (req, res) => {
    const { weeklyGoalHours } = req.body as { weeklyGoalHours?: number };
    const parsed = Number(weeklyGoalHours);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 80) {
      res.status(400).json({ error: 'Weekly hour target must be between 1 and 80 hours.' });
      return;
    }
    state.progress.weeklyGoalHours = Math.round(parsed * 2) / 2;
    saveDb(state);
    res.json(state.progress);
  });

  app.post('/api/progress/hours', (req, res) => {
    const { hours, day } = req.body as { hours?: number; day?: string };
    const added = Number(hours);
    if (!Number.isFinite(added) || added <= 0 || added > 12) {
      res.status(400).json({ error: 'Study session hours must be between 0.25 and 12.' });
      return;
    }
    state.progress.weeklyHours = Number((state.progress.weeklyHours + added).toFixed(1));
    const targetDayEntry =
      state.progress.weeklyActivity.find((d) => d.day === day) ||
      state.progress.weeklyActivity[state.progress.weeklyActivity.length - 1];
    if (targetDayEntry) {
      targetDayEntry.hours = Number((targetDayEntry.hours + added).toFixed(1));
    }
    saveDb(state);
    res.json(state.progress);
  });

  app.post('/api/materials/videos/:id/complete', (req, res) => {
    const video = state.videoLectures.find((v) => v.id === req.params.id);
    if (!video) {
      res.status(404).json({ error: 'Video lecture not found' });
      return;
    }
    const wasCompleted = video.completed;
    video.completed = !video.completed;
    video.watchedSec = video.completed ? video.durationSec : 0;
    if (!wasCompleted && video.completed) {
      state.progress.lecturesCompleted += 1;
      state.progress.weeklyHours = Number((state.progress.weeklyHours + 0.5).toFixed(1));
    } else if (wasCompleted && !video.completed) {
      state.progress.lecturesCompleted = Math.max(0, state.progress.lecturesCompleted - 1);
    }
    const courseAch = state.progress.achievements.find((a) => a.id === 'ach-4');
    if (courseAch) {
      courseAch.progress = state.progress.lecturesCompleted;
      if (courseAch.progress >= courseAch.target) {
        courseAch.unlocked = true;
        courseAch.unlockedAt = 'Today';
      }
    }
    saveDb(state);
    res.json({ video, progress: state.progress });
  });

  app.get('/api/materials/videos/search', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const course = String(req.query.course || '').trim().toLowerCase();
    const tokens = q.split(/\s+/).filter((t) => t.length > 1);

    const ranked = state.videoLectures
      .map((video) => {
        let score = 0;
        const haystack = [
          video.title,
          video.course,
          video.subject,
          video.description,
          video.transcript,
        ]
          .join(' ')
          .toLowerCase();

        if (course && video.course.toLowerCase() === course) score += 8;
        if (q && haystack.includes(q)) score += 10;
        for (const token of tokens) {
          if (haystack.includes(token)) score += 3;
        }

        let bestChapter = video.chapters[0];
        let bestChapterScore = -1;
        for (const ch of video.chapters) {
          const chText = `${ch.title} ${ch.summary} ${ch.keyFormula || ''}`.toLowerCase();
          let chScore = 0;
          if (q && chText.includes(q)) chScore += 10;
          for (const token of tokens) {
            if (chText.includes(token)) chScore += 4;
          }
          if (chScore > bestChapterScore) {
            bestChapterScore = chScore;
            bestChapter = ch;
          }
        }
        score += Math.max(0, bestChapterScore);

        return {
          video,
          matchedChapter: bestChapter,
          score,
        };
      })
      .filter((item) => (!q && !course) || item.score > 0)
      .sort((a, b) => b.score - a.score);

    res.json({ results: ranked });
  });

  app.post('/api/materials/pdfs/:id/progress', (req, res) => {
    const pdf = state.pdfMaterials.find((p) => p.id === req.params.id);
    if (!pdf) {
      res.status(404).json({ error: 'PDF material not found' });
      return;
    }
    const { page } = req.body as { page?: number };
    const total = Math.max(1, pdf.pagesCount || pdf.sections.length || 1);
    const targetPage = Math.min(total, Math.max(1, Math.round(Number(page) || 1)));
    const existingSet = new Set(Array.isArray(pdf.pagesRead) ? pdf.pagesRead : []);
    const isNewPage = !existingSet.has(targetPage);
    existingSet.add(targetPage);

    pdf.pagesRead = Array.from(existingSet).sort((a, b) => a - b);
    pdf.lastReadPage = targetPage;
    pdf.readingPercent = Math.min(100, Math.round((pdf.pagesRead.length / total) * 100));
    if (pdf.readingPercent >= 100) {
      pdf.completed = true;
    }
    if (isNewPage) {
      state.progress.weeklyHours = Number((state.progress.weeklyHours + 0.1).toFixed(1));
    }
    state.progress.totalPagesRead = state.pdfMaterials.reduce(
      (sum, p) => sum + p.pagesRead.length,
      0
    );
    saveDb(state);
    res.json({ pdf, progress: state.progress });
  });

  app.post('/api/materials/pdfs/:id/complete', (req, res) => {
    const pdf = state.pdfMaterials.find((p) => p.id === req.params.id);
    if (!pdf) {
      res.status(404).json({ error: 'PDF material not found' });
      return;
    }
    const total = Math.max(1, pdf.pagesCount || pdf.sections.length || 1);
    pdf.completed = !pdf.completed;
    if (pdf.completed) {
      pdf.pagesRead = Array.from({ length: total }, (_, i) => i + 1);
      pdf.lastReadPage = total;
      pdf.readingPercent = 100;
      state.progress.weeklyHours = Number((state.progress.weeklyHours + 0.4).toFixed(1));
    } else {
      pdf.pagesRead = [];
      pdf.lastReadPage = 1;
      pdf.readingPercent = 0;
    }
    state.progress.totalPagesRead = state.pdfMaterials.reduce(
      (sum, p) => sum + p.pagesRead.length,
      0
    );
    saveDb(state);
    res.json({ pdf, progress: state.progress });
  });

  app.post('/api/conversations/dm', (req, res) => {
    const { peerId } = req.body as { peerId?: string };
    const peer = state.peers.find((p) => p.id === peerId);
    if (!peer) {
      res.status(404).json({ error: 'Student peer not found' });
      return;
    }
    let existing = state.conversations.find(
      (c) => c.kind === 'dm' && c.participantIds.includes(peer.id)
    );
    if (!existing) {
      existing = {
        id: `conv-dm-${peer.id}`,
        kind: 'dm',
        title: peer.name,
        subtitle: `${peer.major} · ${peer.year}`,
        participantIds: [state.currentUser.id, peer.id],
        unreadCount: 0,
        messages: [],
      };
      state.conversations = [existing, ...state.conversations];
      saveDb(state);
    }
    res.json(existing);
  });

  app.post('/api/conversations/:id/messages', (req, res) => {
    const conv = state.conversations.find((c) => c.id === req.params.id);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const { content, attachmentTitle } = req.body as {
      content?: string;
      attachmentTitle?: string;
    };
    if (!content?.trim()) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }
    const msg = {
      id: `m-${Date.now()}`,
      senderId: state.currentUser.id,
      senderName: state.currentUser.name,
      content: content.trim(),
      attachmentTitle: attachmentTitle?.trim() || undefined,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    conv.messages.push(msg);
    conv.unreadCount = 0;
    saveDb(state);
    res.status(201).json(conv);
  });

  app.post('/api/conversations/:id/read', (req, res) => {
    const conv = state.conversations.find((c) => c.id === req.params.id);
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    conv.unreadCount = 0;
    saveDb(state);
    res.json(conv);
  });

  app.post('/api/seminars/:id/complete', (req, res) => {
    const seminar = state.seminars.find((s) => s.id === req.params.id);
    if (!seminar) {
      res.status(404).json({ error: 'Seminar not found' });
      return;
    }
    seminar.mastered = !seminar.mastered;
    if (seminar.mastered) {
      state.progress.weeklyHours = Number((state.progress.weeklyHours + 0.8).toFixed(1));
    }
    saveDb(state);
    res.json({ seminar, progress: state.progress });
  });

  app.post('/api/seminars/:id/problems/:probId/solve', (req, res) => {
    const seminar = state.seminars.find((s) => s.id === req.params.id);
    if (!seminar) {
      res.status(404).json({ error: 'Seminar not found' });
      return;
    }
    const prob = seminar.problems.find((p) => p.id === req.params.probId);
    if (!prob) {
      res.status(404).json({ error: 'Problem not found' });
      return;
    }
    prob.solvedByUser = true;
    saveDb(state);
    res.json(seminar);
  });

  app.post('/api/music-lab/compositions', (req, res) => {
    if (!state.isAuthenticated) {
      res.status(401).json({ error: 'To use the music lab, you have to log in as a student.' });
      return;
    }
    const { title, bpm, waveform, grid } = req.body as {
      title?: string;
      bpm?: number;
      waveform?: 'sine' | 'triangle' | 'warm-organ';
      grid?: boolean[][];
    };
    if (!title?.trim() || !Array.isArray(grid)) {
      res.status(400).json({ error: 'Composition title and step grid are required.' });
      return;
    }
    const created = {
      id: `comp-${Date.now()}`,
      title: title.trim(),
      authorName: state.currentUser.name,
      bpm: Math.min(180, Math.max(50, Math.round(Number(bpm) || 88))),
      waveform: waveform || 'triangle',
      grid,
      createdAt: 'Just now',
    };
    state.musicCompositions = [created, ...state.musicCompositions];
    state.progress.weeklyHours = Number((state.progress.weeklyHours + 0.2).toFixed(1));
    saveDb(state);
    res.status(201).json({ composition: created, progress: state.progress });
  });

  app.delete('/api/music-lab/compositions/:id', (req, res) => {
    if (!state.isAuthenticated) {
      res.status(401).json({ error: 'To use the music lab, you have to log in as a student.' });
      return;
    }
    state.musicCompositions = state.musicCompositions.filter((c) => c.id !== req.params.id);
    saveDb(state);
    res.json({ compositions: state.musicCompositions });
  });

  app.post('/api/music-lab/drills/:id/solve', (req, res) => {
    if (!state.isAuthenticated) {
      res.status(401).json({ error: 'To use the music lab, you have to log in as a student.' });
      return;
    }
    const drill = state.musicDrills.find((d) => d.id === req.params.id);
    if (!drill) {
      res.status(404).json({ error: 'Music theory drill not found.' });
      return;
    }
    drill.solvedByUser = true;
    saveDb(state);
    res.json(drill);
  });

  app.post('/api/tts', async (req, res) => {
    const { text, voiceName = 'Kore', mode = 'verbatim', materialId } = req.body as {
      text?: string;
      voiceName?: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
      mode?: 'verbatim' | 'lecture-summary';
      materialId?: string;
    };

    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Text content is required for audio conversion.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Secrets. Use Instant Browser Speech or configure GEMINI_API_KEY.',
      });
      return;
    }

    const cleanedInput = text.replace(/\s+/g, ' ').trim().slice(0, 6000);
    const cacheKey = `${mode}:${voiceName}:${cleanedInput.slice(0, 120)}:${cleanedInput.length}`;
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({ ...cached, cached: true });
      return;
    }

    try {
      let narrationScript = cleanedInput;

      if (mode === 'lecture-summary') {
        const summaryResponse = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Convert this academic PDF text into a clear, engaging spoken study narration (200 to 320 words). Do not read page numbers, URLs, or formatting symbols aloud. Use crisp transitions and emphasize key concepts:\n\n${cleanedInput}`,
          config: {
            systemInstruction:
              'You are an academic audio narrator converting dense textbook and lecture PDFs into natural, easy-to-follow spoken study briefings.',
          },
        });
        if (summaryResponse.text?.trim()) {
          narrationScript = summaryResponse.text.trim();
        }
      } else {
        narrationScript = cleanedInput.slice(0, 2600);
      }

      const ttsResponse = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: narrationScript,
                speechMetadata: {
                  style: 'Clear, articulate university study narrator',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = ttsResponse.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'Audio synthesis returned an empty payload.' });
        return;
      }

      if (materialId) {
        const mat = state.pdfMaterials.find((m) => m.id === materialId);
        if (mat) {
          mat.audioReady = true;
        }
      }
      state.progress.pdfsConvertedToAudio += 1;
      const audioAch = state.progress.achievements.find((a) => a.id === 'ach-2');
      if (audioAch) {
        audioAch.progress = state.progress.pdfsConvertedToAudio;
        if (audioAch.progress >= audioAch.target) {
          audioAch.unlocked = true;
          audioAch.unlockedAt = audioAch.unlockedAt || 'Today';
        }
      }
      saveDb(state);

      const result = {
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        script: narrationScript,
      };
      ttsCache.set(cacheKey, result);
      res.json({ ...result, progress: state.progress });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TTS generation failed';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Scholaria server listening on http://localhost:${PORT}`);
  });
}

startServer();
