// Static game data: difficulty, departments, buildings, roads, prices, dialogue.

export const TIME_SCALE = 1.5;        // game minutes per real second while exploring
export const SEM_DAYS = 21;           // 2 weeks of lectures + 1 week of exams, Mon to Sun
export const SLOT_STARTS = [8 * 60, 10 * 60, 12 * 60, 14 * 60];
export const SAVE_KEY = 'permsite-campus-save-v1';

export const DIFFICULTIES = {
  easy: {
    label: 'Easy', blurb: 'Comfortable family support. VIP hostel, steady light and water.',
    cash: 60000, bank: 90000, allowance: 90000, delay: 0.05, hostel: 'vip', rent: 45000,
    power: 0.95, water: 1, events: 0.6, prices: 1, roommate: false
  },
  normal: {
    label: 'Normal', blurb: 'An average student. Shared room, regular outages, tight budget.',
    cash: 25000, bank: 30000, allowance: 45000, delay: 0.15, hostel: 'regular', rent: 12000,
    power: 0.7, water: 0.7, events: 1, prices: 1, roommate: true
  },
  hard: {
    label: 'Hard', blurb: 'Limited money, shared room, water and light often missing.',
    cash: 12000, bank: 10000, allowance: 30000, delay: 0.25, hostel: 'regular', rent: 12000,
    power: 0.55, water: 0.55, events: 1.25, prices: 1.05, roommate: true
  },
  survival: {
    label: 'Survival', blurb: 'Serious financial pressure. Allowance comes late. Hustle to stay in school.',
    cash: 6000, bank: 3000, allowance: 18000, delay: 0.4, hostel: 'regular', rent: 12000,
    power: 0.5, water: 0.4, events: 1.4, prices: 1.1, roommate: true
  }
};

export const FEES = 20000;

export const GST = ['Use of English', 'Logic and Critical Thinking', 'Nigerian Peoples and Culture', 'Entrepreneurship Skills',
  'ICT Skills', 'Peace and Conflict Studies', 'Citizenship Studies', 'Communication Skills'];
export const LEVEL_WORD = { 100: 'Introduction to', 200: 'Principles of', 300: 'Applied', 400: 'Advanced' };

export const DEPTS = {
  micro: {
    name: 'Microbiology', prefix: 'MCB', venue: 'science',
    topics: ['General Microbiology', 'Bacteriology', 'Virology', 'Mycology', 'Food Microbiology', 'Immunology', 'Microbial Physiology', 'Industrial Microbiology'],
    practical: { title: 'Culture media preparation', steps: ['Weigh the agar powder', 'Dissolve it in distilled water', 'Sterilise in the autoclave', 'Pour the plates near a flame', 'Label and incubate the plates'] },
    hustle: { name: 'Run samples for a final-year student', pay: 3500, mins: 150 }
  },
  bio: {
    name: 'Biochemistry', prefix: 'BCH', venue: 'science',
    topics: ['General Biochemistry', 'Enzymology', 'Metabolism', 'Molecular Biology', 'Clinical Biochemistry', 'Nutrition', 'Protein Chemistry', 'Bioenergetics'],
    practical: { title: 'Titration practical', steps: ['Rinse the burette', 'Fill it with the standard solution', 'Pipette the sample into the flask', 'Add the indicator', 'Titrate to the end point and record'] },
    hustle: { name: 'Tutor chemistry to SS3 students', pay: 3000, mins: 150 }
  },
  med: {
    name: 'Medicine and Surgery', prefix: 'MED', venue: 'science',
    topics: ['Human Anatomy', 'Physiology', 'Pathology', 'Pharmacology', 'Community Medicine', 'Medical Ethics', 'Histology', 'Clinical Skills'],
    practical: { title: 'Patient assessment', steps: ['Greet the patient and take consent', 'Take the history', 'Check vital signs', 'Examine the patient', 'Explain the plan and document'] },
    hustle: { name: 'Sell printed revision handouts', pay: 3000, mins: 120 }
  },
  nurse: {
    name: 'Nursing Science', prefix: 'NSC', venue: 'science',
    topics: ['Fundamentals of Nursing', 'Anatomy for Nurses', 'Community Health Nursing', 'Medical-Surgical Nursing', 'Maternal Health', 'Paediatric Nursing', 'Mental Health Nursing', 'Nursing Research'],
    practical: { title: 'Hand hygiene and vital signs', steps: ['Wash hands properly', 'Greet and identify the patient', 'Measure the pulse', 'Measure blood pressure', 'Record the readings'] },
    hustle: { name: 'Home-care shift', pay: 4000, mins: 180 }
  },
  cs: {
    name: 'Computer Science', prefix: 'CSC', venue: 'cyber',
    topics: ['Programming Basics', 'Data Structures', 'Databases', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Algorithms', 'Web Development'],
    practical: { title: 'Debugging a program', steps: ['Read the error message', 'Find the failing line', 'Form a guess about the cause', 'Fix the code', 'Test with new input'] },
    hustle: { name: 'Freelance web design gig', pay: 4500, mins: 180 }
  },
  eng: {
    name: 'Engineering', prefix: 'ENG', venue: 'workshop',
    topics: ['Engineering Drawing', 'Workshop Practice', 'Engineering Mathematics', 'Applied Mechanics', 'Thermodynamics', 'Electrical Circuits', 'Materials Science', 'Fluid Mechanics'],
    practical: { title: 'Workshop fabrication', steps: ['Put on safety gear', 'Read the technical drawing', 'Mark out the metal', 'Cut and file to size', 'Measure and check tolerance'] },
    hustle: { name: 'Fix phones and gadgets', pay: 3500, mins: 150 }
  },
  law: {
    name: 'Law', prefix: 'LAW', venue: 'lt',
    topics: ['Legal Methods', 'Constitutional Law', 'Law of Contract', 'Law of Torts', 'Criminal Law', 'Land Law', 'Commercial Law', 'Jurisprudence'],
    practical: { title: 'Moot court preparation', steps: ['Read the facts of the case', 'Identify the legal issues', 'Find the authorities', 'Draft your submissions', 'Present to the court'] },
    hustle: { name: 'Draft agreements for small shops', pay: 3500, mins: 150 }
  },
  econ: {
    name: 'Economics', prefix: 'ECO', venue: 'lt',
    topics: ['Microeconomics', 'Macroeconomics', 'Statistics for Economists', 'Development Economics', 'Public Finance', 'Econometrics', 'Money and Banking', 'International Trade'],
    practical: { title: 'Data analysis tutorial', steps: ['State the research question', 'Collect the data', 'Clean the data', 'Run the analysis', 'Interpret and report'] },
    hustle: { name: 'Data entry and spreadsheets', pay: 3000, mins: 150 }
  },
  edu: {
    name: 'Education', prefix: 'EDU', venue: 'lt',
    topics: ['Foundations of Education', 'Curriculum Studies', 'Educational Psychology', 'Teaching Methods', 'Guidance and Counselling', 'Educational Technology', 'Measurement and Evaluation', 'School Administration'],
    practical: { title: 'Micro-teaching', steps: ['Set the lesson objective', 'Prepare the lesson plan', 'Introduce the lesson', 'Teach with examples', 'Assess the class'] },
    hustle: { name: 'Teach private lessons', pay: 3000, mins: 150 }
  },
  mass: {
    name: 'Mass Communication', prefix: 'MAC', venue: 'lt',
    topics: ['Mass Communication Theory', 'News Writing', 'Broadcasting', 'Public Relations', 'Photojournalism', 'Media Law and Ethics', 'Advertising', 'Media Research'],
    practical: { title: 'News writing exercise', steps: ['Confirm the facts', 'Write the headline', 'Write the lead paragraph', 'Add quotes and details', 'Edit and submit'] },
    hustle: { name: 'Event photography', pay: 4000, mins: 180 }
  },
  poli: {
    name: 'Political Science', prefix: 'POS', venue: 'lt',
    topics: ['Introduction to Politics', 'Nigerian Government', 'Political Theory', 'International Relations', 'Public Administration', 'Comparative Politics', 'Research Methods', 'Local Government'],
    practical: { title: 'Policy research seminar', steps: ['Pick a policy question', 'Review the literature', 'Collect evidence', 'Draft your argument', 'Present at the seminar'] },
    hustle: { name: 'Design posters for events', pay: 3000, mins: 150 }
  },
  math: {
    name: 'Mathematics', prefix: 'MTH', venue: 'lt',
    topics: ['Calculus', 'Linear Algebra', 'Real Analysis', 'Differential Equations', 'Probability', 'Numerical Analysis', 'Abstract Algebra', 'Mathematical Methods'],
    practical: { title: 'Writing a proof', steps: ['State what is given', 'State what you must prove', 'Choose a method', 'Work through the steps', 'Conclude clearly'] },
    hustle: { name: 'Maths lessons for SS3 students', pay: 3000, mins: 150 }
  }
};

export const PERSONAS = [
  { id: 'supportive', label: 'Supportive', late: 0.1, cancel: 0.06, surprise: 0.05, gain: 1.2, bio: 'Explains patiently and shares slides.' },
  { id: 'strict', label: 'Strict', late: 0.02, cancel: 0.02, surprise: 0.2, gain: 1.05, bio: 'Starts on time. Attendance counts.' },
  { id: 'funny', label: 'Funny', late: 0.15, cancel: 0.1, surprise: 0.05, gain: 1.1, bio: 'Jokes a lot, but the exam is no joke.' },
  { id: 'unpredictable', label: 'Unpredictable', late: 0.25, cancel: 0.2, surprise: 0.25, gain: 1, bio: 'You never know what to expect.' },
  { id: 'late', label: 'Always late', late: 0.7, cancel: 0.1, surprise: 0.05, gain: 1, bio: 'Arrives when the class is almost over.' },
  { id: 'travels', label: 'Often travelling', late: 0.1, cancel: 0.35, surprise: 0.05, gain: 1, bio: 'Classes get cancelled often.' },
  { id: 'demanding', label: 'Demanding', late: 0.05, cancel: 0.03, surprise: 0.15, gain: 0.95, bio: 'Hard assignments and long notes.' }
];
export const LECTURER_NAMES = ['Dr. Etim', 'Prof. Akpan', 'Mrs. Okon', 'Dr. Bassey', 'Dr. Ibanga', 'Prof. Effiong', 'Mr. Umoh', 'Dr. Nkanga', 'Prof. Essien', 'Mrs. Inyang', 'Dr. Udo', 'Mr. Ekong'];

export const STUDENT_NAMES = ['Emem', 'Mfon', 'Idongesit', 'Ekemini', 'Aniekan', 'Ime', 'Nsikak', 'Uduak', 'Itoro', 'Utibe', 'Ubong', 'Imaobong',
  'Chidi', 'Tolu', 'Amina', 'Bisi', 'Kelechi', 'Obinna', 'Fatima', 'Segun', 'Ngozi', 'Tunde', 'Blessing', 'Chioma'];

// ---------- map ----------
export const BOUNDS = { x0: -145, x1: 145, z0: -110, z1: 110 };

// Roads: 'h' runs along x at a fixed z, 'v' runs along z at a fixed x.
export const ROADS = [
  { a: 'h', c: -60, from: -140, to: 140 },
  { a: 'h', c: 0, from: -140, to: 140 },
  { a: 'h', c: 60, from: -140, to: 140 },
  { a: 'v', c: -100, from: -106, to: 106 },
  { a: 'v', c: 0, from: -106, to: 106 },
  { a: 'v', c: 100, from: -106, to: 106 }
];
export const ROAD_HALF = 4;

// kind: hostel/vip/canteen/shop/library/admin/lt/cyber/bank/science/workshop/clinic/chapel/sug
export const BUILDINGS = [
  { id: 'hostelA', name: 'Hostel Block A', kind: 'hostel', x: -70, z: 92, w: 36, d: 16, h: 12, color: '#c98b5b', door: [-70, 82], interior: true },
  { id: 'hostelB', name: 'Hostel Block B', kind: 'hostel', x: -30, z: 92, w: 28, d: 16, h: 12, color: '#b9805a', door: [-30, 82], interior: true },
  { id: 'canteen', name: 'Mama Put Food Court', kind: 'canteen', x: 28, z: 92, w: 26, d: 14, h: 6, color: '#d9a441', door: [28, 83], interior: true },
  { id: 'vip', name: 'Executive Lodge (VIP Hostel)', kind: 'vip', x: 70, z: 92, w: 34, d: 18, h: 14, color: '#e9e4d8', door: [70, 81], interior: true },
  { id: 'shop', name: 'Provision Store', kind: 'shop', x: -122, z: 30, w: 14, d: 16, h: 5, color: '#6aa38d', door: [-113, 30], interior: true },
  { id: 'library', name: 'Library', kind: 'library', x: -62, z: 32, w: 34, d: 22, h: 10, color: '#7d93b2', door: [-62, 19], interior: true },
  { id: 'admin', name: 'Admin Block', kind: 'admin', x: -26, z: 32, w: 28, d: 20, h: 10, color: '#b7bcc7', door: [-26, 20], interior: true },
  { id: 'lt', name: 'Lecture Theatres', kind: 'lt', x: 50, z: 32, w: 42, d: 24, h: 11, color: '#c9ccd3', door: [50, 18], interior: true },
  { id: 'cyber', name: 'Cyber and Print', kind: 'cyber', x: -20, z: -30, w: 18, d: 12, h: 5, color: '#7aa6c2', door: [-20, -22], interior: true },
  { id: 'bank', name: 'Campus Bank and ATM', kind: 'bank', x: 22, z: -30, w: 14, d: 12, h: 6, color: '#5d8f6a', door: [22, -22], interior: true },
  { id: 'science', name: 'Science Complex', kind: 'science', x: -62, z: -32, w: 38, d: 22, h: 11, color: '#a8b8a0', door: [-62, -19], interior: true },
  { id: 'workshop', name: 'Engineering Workshop', kind: 'workshop', x: 62, z: -32, w: 36, d: 22, h: 8, color: '#9aa0a8', door: [62, -19], interior: true },
  { id: 'clinic', name: 'Medical Centre', kind: 'clinic', x: 124, z: -30, w: 22, d: 16, h: 6, color: '#e4ecef', door: [111, -30], interior: true },
  { id: 'chapel', name: 'Chapel and Fellowship Hall', kind: 'chapel', x: 124, z: 32, w: 22, d: 18, h: 9, color: '#d8cfc0', door: [111, 32], interior: true },
  { id: 'sug', name: 'Students Union Building', kind: 'sug', x: 40, z: -88, w: 30, d: 16, h: 7, color: '#a77f9c', door: [40, -78], interior: true }
];
// Open-air places (no building body)
export const OPEN_POIS = [
  { id: 'borehole', name: 'Borehole Water Point', kind: 'borehole', x: -12, z: 72, door: [-12, 68], r: 6 },
  { id: 'keke', name: 'Keke Park', kind: 'keke', x: 9, z: 72, door: [9, 70], r: 6 },
  { id: 'pitch', name: 'Football Pitch', kind: 'pitch', x: -50, z: -86, door: [-50, -70], r: 10 },
  { id: 'gate', name: 'Main Gate', kind: 'gate', x: 6, z: 103, door: [6, 100], r: 6 },
  { id: 'bus1', name: 'Shuttle Stop (Hostels)', kind: 'bus', x: 8, z: 53, door: [8, 52], r: 5 },
  { id: 'bus2', name: 'Shuttle Stop (Lecture Theatres)', kind: 'bus', x: 50, z: -8, door: [50, -8], r: 5 },
  { id: 'bus3', name: 'Shuttle Stop (Labs)', kind: 'bus', x: -62, z: -8, door: [-62, -8], r: 5 }
];

// ---------- prices (before difficulty multiplier) ----------
export const MENU = [
  { id: 'jollof', label: 'Jollof rice and chicken', price: 1800, hunger: 50, energy: 4, stress: -3 },
  { id: 'beans', label: 'Beans and plantain', price: 1000, hunger: 38, energy: 2, stress: 0 },
  { id: 'garri', label: 'Garri and soup', price: 700, hunger: 30, energy: 1, stress: 0 },
  { id: 'suya', label: 'Suya and bread', price: 1200, hunger: 28, energy: 1, stress: -2 }
];
export const SHOP = [
  { id: 'food', label: 'Raw food pack (5 meals)', price: 2500, note: 'Cook it in your room. Cheaper than eating out.' },
  { id: 'sachet', label: 'Bag of sachet water', price: 400, note: 'Gives you one bucket of water for the room.' },
  { id: 'lamp', label: 'Rechargeable lamp', price: 3500, note: 'Study during a power cut without draining your phone.', once: true },
  { id: 'powerbank', label: 'Power bank', price: 6000, note: 'Your phone battery drains much slower.', once: true }
];
export const FARES = { keke: 200, kekeNight: 400, bus: 100 };

export const DIALOGUE = {
  poor: ['I walked from the hostel because I have no transport money.', 'I have been in this water queue since morning.', 'My allowance has not entered. I am managing garri till then.',
    'We are six in one room. Reading at night is a battle.', 'If you see any hustle that pays small, tell me.'],
  mid: ['Today has been busy. I have two lectures and one assignment.', 'Light went off again. Thank God for my power bank.', 'Have you registered your courses yet?',
    'I am trying to save so I can rent a better room next session.', 'Past questions are the real textbook, you know.'],
  rich: ['I drove in this morning. The road near the gate is terrible, my car suffers.', 'My hostel has a generator, so I read comfortably at night.', 'I do not queue for water, thankfully. But I get lonely sometimes.',
    'Money is not everything. I still failed that course last semester.', 'Let me know if you need to borrow my notes.'],
  lecturer: ['Attendance will be checked. Please come on time.', 'The projector is faulty again. We continue with the board.', 'Read ahead. The test will not be easy.'],
  security: ['Stay safe at night, the lamps on that road are not working.', 'Please walk on the pavement when it rains. The road floods.', 'No vehicles after 10 PM without a pass.'],
  cleaner: ['The drainage here is blocked again. The water will not go.', 'People throw rubbish everywhere. We try our best.'],
  vendor: ['Food is ready. The price of rice has gone up, I am not lying.', 'Eat well. Hungry students fail exams.']
};
