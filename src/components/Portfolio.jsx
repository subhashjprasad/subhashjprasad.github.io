import React from 'react';
import './Portfolio.css';
import { imcExperience, stripeExperience, zipExperience, verizonExperience } from '../data/experiences.js';

const industryExperiences = [
  {
    logo: 'images/openai.jpg',
    company: 'OpenAI',
    companyColor: '#ffffffff',
    role: 'Member of Technical Staff',
    period: 'Incoming Jan 2027',
    location: 'San Francisco, CA',
    bullets: [],
    skills: [],
  },
  imcExperience,
  stripeExperience,
  zipExperience,
  verizonExperience,
  {
    logo: 'images/berkeleytime.png',
    company: 'Berkeleytime',
    companyColor: '#14C47E',
    role: 'ML Applications Pod Lead & Backend Developer',
    period: 'Feb 2024 – Present',
    location: 'Berkeley, CA',
    bullets: [
      "Infrastructure & Machine Learning",
    ],
    skills: ['Apollo GraphQL', 'MongoDB', 'Kubernetes', 'Docker', 'TypeScript', 'Python', 'Machine Learning'],
  },
];

const academiaExperiences = [
  {
    logo: 'images/berkeley.jpeg',
    company: 'UC Berkeley',
    companyColor: '#FDB515',
    role: 'Course Staff',
    period: 'Aug 2025 – Dec 2025, Aug 2026 - Present',
    location: 'Berkeley, CA',
    bullets: [
      "CS 170 - Efficient Algorithms & Intractable Problems (Regular + LeetCode Discussion)",
    ],
    skills: ['Teaching', 'Programming', 'Algorithms', 'Mathematics'],
  },
  {
    logo: 'images/redwood.jpg',
    company: 'Redwood Center for Theoretical Neuroscience (BAIR)',
    companyColor: '#e07b39',
    role: 'Researcher',
    period: 'Aug 2024 – Jan 2025',
    location: 'Berkeley, CA',
    bullets: [
      'Combinatorial Optimization',
    ],
    skills: ['Google JAX', 'Machine Learning', 'Optimization', 'Python'],
  },
  {
    logo: 'images/berkeley.jpeg',
    company: 'UC Berkeley',
    companyColor: '#FDB515',
    role: 'Instructor',
    period: 'Jan 2025 – May 2025',
    location: 'Berkeley, CA',
    bullets: [
      'CS 198 - Esoteric Programming Languages',
    ],
    skills: ['Teaching', 'Programming', 'Algorithms'],
  },
  {
    logo: 'images/berkeley.jpeg',
    company: 'UC Berkeley',
    companyColor: '#FDB515',
    role: 'Course Staff',
    period: 'Aug 2024 – May 2025',
    location: 'Berkeley, CA',
    bullets: [
      'CS 70 - Discrete Mathematics & Probability Theory',
    ],
    skills: ['Teaching', 'Mathematics', 'Algorithms'],
  },
];

const projects = [
  {
    title: 'Berkeley Room Finder',
    description: "An easy-to-use web app that helps students find empty study rooms on campus. Pulls availability directly from Berkeley's course listing website.",
    image: 'images/brf.png',
    url: 'https://github.com/subhashjprasad/room-finder',
    skills: ['Python', 'Selenium', 'MongoDB', 'Leaflet.js'],
  },
  {
    title: 'Bop',
    description: 'An esoteric programming language where code is "written" by pressing inputs according to predetermined rhythms. Final project for CS 198.',
    image: 'images/bop.png',
    url: 'https://github.com/subhashjprasad/bop',
    skills: ['Java', 'Programming'],
  },
  {
    title: 'Graversal',
    description: 'A rage-inducing, gravity-switching, eye-popping mobile platformer game.',
    image: 'images/grav.png',
    url: 'https://github.com/subhashjprasad/graversal',
    skills: ['GML (GameMakerLanguage)', 'Game Development'],
  },
  {
    title: 'Lecturix',
    description: 'An LLM pipeline to convert lecture notes into full-fledged animated lectures.',
    image: 'images/lecturix.png',
    url: 'https://github.com/subhashjprasad/lecturix',
    skills: ['Python'],
  },
];

function LogoAvatar({ logo, logoText, logoColor }) {
  if (logo) {
    return <img src={logo} alt="logo" className="exp-logo" />;
  }
  return (
    <div className="exp-logo-avatar" style={{ background: logoColor }}>
      {logoText}
    </div>
  );
}

function ExperienceCard({ exp }) {
  return (
    <div className="exp-card">
      <div className="exp-card-header">
        <LogoAvatar logo={exp.logo} logoText={exp.logoText} logoColor={exp.logoColor} />
        <div className="exp-card-title">
          <span className="exp-role">{exp.role}</span>
          <span className="exp-company">{exp.company}</span>
          {exp.period && <span className="exp-period">{exp.period}</span>}
          {exp.location && <span className="exp-location">{exp.location}</span>}
        </div>
      </div>
      {exp.bullets.length > 0 && (
        <div className="exp-bullets">
          {exp.bullets.map((b, i) => <p key={i}>{b}</p>)}
        </div>
      )}
      {exp.skills.length > 0 && (
        <div className="exp-skills">
          {exp.skills.map(s => <span className="skill-tag" key={s}>{s}</span>)}
        </div>
      )}
    </div>
  );
}

function ProjectCard({ proj }) {
  return (
    <div className="proj-card" onClick={() => window.open(proj.url, '_blank', 'noopener,noreferrer')}>
      <div className="proj-card-header">
        <img src={proj.image} alt={proj.title} className="proj-icon" />
        <h3 className="proj-title">{proj.title}</h3>
      </div>
      <p className="proj-desc">{proj.description}</p>
      <div className="exp-skills">
        {proj.skills.map(s => <span className="skill-tag" key={s}>{s}</span>)}
      </div>
    </div>
  );
}

export default function Portfolio({ launch3D, preload3D }) {
  return (
    <div className="portfolio">

      {/* Nav */}
      <nav className="port-nav">
        <button className="btn-3d" onClick={launch3D} onPointerEnter={preload3D} onFocus={preload3D}>
          Enter 3D Experience ↗
        </button>
      </nav>

      {/* Hero */}
      <header className="port-hero">
        <div className="port-hero-left">
          <h1 className="port-name">Subhash Prasad</h1>
          <p className="port-subtitle">EECS @ UC Berkeley</p>
          <div className="port-links">
            <a href="https://linkedin.com/in/subhash-j-prasad" target="_blank" rel="noreferrer">
              <img src="images/linkedin.png" alt="LinkedIn" className="social-icon" />
            </a>
            <a href="https://github.com/subhashjprasad" target="_blank" rel="noreferrer">
              <img src="images/github.png" alt="GitHub" className="social-icon" />
            </a>
          </div>
        </div>
        <img src="images/pfp-face.jpg" alt="Subhash Prasad" className="port-pfp" />
      </header>

      {/* Education */}
      <section className="port-section">
        <h2 className="section-title">Education</h2>
        <div className="section-accent" />
        <div className="exp-card">
          <div className="exp-card-header">
            <img src="images/berkeley.jpeg" alt="UC Berkeley" className="exp-logo" />
            <div className="exp-card-title">
              <span className="exp-role">B.S. Electrical Engineering and Computer Sciences</span>
              <span className="exp-company">University of California, Berkeley</span>
              <span className="exp-period">Aug 2023 – Dec 2026 · GPA: 3.92</span>
              <span className="exp-location">Eta Kappa Nu (HKN) &nbsp;·&nbsp; IEEE &nbsp;·&nbsp; CSUA</span>
            </div>
          </div>
        </div>
      </section>

      {/* Experience */}
      <section className="port-section">
        <div className="port-columns">
          <div className="port-col">
            <h2 className="section-title">Industry</h2>
            <div className="section-accent" />
            {industryExperiences.map((exp, i) => <ExperienceCard key={i} exp={exp} />)}
          </div>
          <div className="port-col">
            <h2 className="section-title">Academia</h2>
            <div className="section-accent" />
            {academiaExperiences.map((exp, i) => <ExperienceCard key={i} exp={exp} />)}
          </div>
        </div>
      </section>

      {/* Projects */}
      <section className="port-section">
        <h2 className="section-title">Projects</h2>
        <div className="section-accent" />
        <div className="proj-grid">
          {projects.map((proj, i) => <ProjectCard key={i} proj={proj} />)}
        </div>
      </section>

      <footer className="port-footer">
        <p>© 2026 Subhash Prasad</p>
      </footer>

    </div>
  );
}
