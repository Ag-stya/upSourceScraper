/**
 * UpSource — Naukri Selector Config
 * 
 * To update selectors: open Naukri profile → Inspect → find stable selector → update below → reload extension
 */
const UPSOURCE_CONFIG = {
  serverUrl: 'http://localhost:3000',

  profileUrlPatterns: [
    /resdex\.naukri\.com\/v\d+\/.*preview/i,
    /resdex\.naukri\.com\/v\d+\/.*profile/i,
    /resdex\.naukri\.com\/.*candidate/i,
    /resdex\.naukri\.com\/.*\/preview/i,
    /naukri\.com\/.*resdex/i,
    /naukri\.com\/.*\/profile/i,
  ],

  selectors: {
    name: ['h1', '[class*="name" i] h1', '[class*="candidateName"]'],
    email: ['a[href^="mailto:"]'],
    mobile: ['a[href^="tel:"]'],
    currentDesignation: [],
    currentEmployer: [],
    totalExperience: [],
    currentCtc: [],
    expectedCtc: [],
    currentLocation: ['[class*="location" i]'],
    highestDegree: [],
    noticePeriod: [],
    gender: [],
    skills: ['[class*="chip"]', '[class*="skill"] span'],
  },

  fieldLabels: {
    currentCtc: ['Current CTC', 'CTC', 'Current Salary'],
    expectedCtc: ['Expected CTC', 'Expected Salary'],
    totalExperience: ['Experience', 'Total Experience'],
    noticePeriod: ['Notice Period', 'Availability'],
    currentLocation: ['Location', 'Current Location'],
    highestDegree: ['Highest degree', 'Education', 'Qualification'],
    gender: ['Gender'],
  },
};

if (typeof window !== 'undefined') window.UPSOURCE_CONFIG = UPSOURCE_CONFIG;
