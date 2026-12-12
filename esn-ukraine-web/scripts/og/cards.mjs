/**
 * Social sharing cards: one per page, saved as public/og/<file>.jpg.
 * A page picks its card with `image: ogImage('<file>')` in buildMetadata (lib/seo.ts).
 *
 * eyebrow: the menu section · title: the page's own name · sub: one short line from the page.
 * The title shrinks to fit two lines and the sub line two lines; longer text is reported as an error.
 */
export const OG_CARDS = [
  // Home is also the site-wide default (root layout, 404 pages)
  { file: 'home', path: '/', eyebrow: 'Erasmus Student Network', title: 'ESN Ukraine',
    sub: 'Education, mobility and opportunities for Ukrainian youth across Europe.' },

  // About Us
  { file: 'about-us', path: '/about-us', eyebrow: 'ESN Ukraine', title: 'About Us',
    sub: 'A youth NGO and part of one of the largest student networks in Europe.' },
  { file: 'national-board', path: '/national-board', eyebrow: 'About Us', title: 'National Board',
    sub: 'Meet the volunteers who lead ESN Ukraine.' },
  { file: 'former-boards', path: '/about-us/former-boards', eyebrow: 'About Us', title: 'Former Boards',
    sub: 'The people who have shaped ESN Ukraine over the years.' },
  { file: 'our-sections', path: '/our-sections', eyebrow: 'About Us', title: 'Our Sections',
    sub: 'Find your local ESN section across Ukraine.' },

  // For Students
  { file: 'esncard', path: '/for-students/esncard', eyebrow: 'For Students', title: 'ESNcard',
    sub: 'Your membership card of the Erasmus Student Network.' },
  { file: 'buddy', path: '/for-students/buddy', eyebrow: 'For Students', title: 'Buddy System',
    sub: 'How the ESN Buddy System works.' },
  { file: 'housing', path: '/for-students/housing', eyebrow: 'For Students', title: 'Housing',
    sub: 'Housing resources and tips for students.' },
  { file: 'survival-guide', path: '/for-students/survival-guide', eyebrow: 'For Students', title: 'Survival Guide',
    sub: 'Everything you need to settle in and thrive.' },

  // Erasmus+
  { file: 'erasmus', path: '/erasmus', eyebrow: 'Erasmus+', title: 'Erasmus+',
    sub: 'Your gateway to studying, volunteering and growing abroad.' },
  { file: 'academic-mobility', path: '/erasmus/academic-mobility', eyebrow: 'Erasmus+', title: 'Academic Mobility',
    sub: 'Study or intern abroad at Erasmus+ partner universities, with EU support.' },
  { file: 'erasmus-mundus', path: '/erasmus/erasmus-mundus', eyebrow: 'Erasmus+', title: 'Erasmus Mundus Master Programmes',
    sub: 'Fully funded joint Master’s degrees at top European universities.' },
  { file: 'trainings-and-exchanges', path: '/erasmus/trainings-and-exchanges', eyebrow: 'Erasmus+', title: 'Trainings and Youth Exchanges',
    sub: 'Youth exchanges and training courses across Europe and beyond.' },
  { file: 'european-solidarity-corps', path: '/erasmus/european-solidarity-corps', eyebrow: 'Erasmus+', title: 'European Solidarity Corps',
    sub: 'Volunteer, work or run a solidarity project across Europe.' },
  { file: 'national-erasmus-office', path: '/erasmus/national-erasmus-office', eyebrow: 'Erasmus+', title: 'National Erasmus+ Office',
    sub: 'Supporting the Erasmus+ programme across Ukraine.' },

  // Projects
  { file: 'projects', path: '/projects', eyebrow: 'ESN Ukraine', title: 'Projects',
    sub: 'Projects for international mobility and student development.' },

  // News & Events
  { file: 'news', path: '/news', eyebrow: 'News & Events', title: 'News',
    sub: 'Updates, stories and opportunities from ESN Ukraine.' },
  { file: 'upcoming-events', path: '/upcoming-events', eyebrow: 'News & Events', title: 'Upcoming Events',
    sub: 'See what is coming up next at ESN Ukraine and save the date.' },
  { file: 'past-events', path: '/events', eyebrow: 'News & Events', title: 'Past Events',
    sub: 'The moments that shaped our network.' },
  { file: 'blog', path: '/blog', eyebrow: 'News & Events', title: 'Blog',
    sub: 'Personal stories from our volunteers about studying abroad.' },
  // Fallback for an event page whose document has no card image (it may be upcoming or past)
  { file: 'event', path: '/events/[slug]', eyebrow: 'News & Events', title: 'Events',
    sub: 'Events by ESN Ukraine and its local sections.' },

  // Contact and legal
  { file: 'contact', path: '/contact', eyebrow: 'ESN Ukraine', title: 'Contact Us',
    sub: 'Questions, ideas or a new section? We’d love to hear from you.' },
  { file: 'privacy', path: '/privacy', eyebrow: 'Legal', title: 'Privacy Policy',
    sub: 'How we collect, use and protect your personal data.' },
  { file: 'cookies', path: '/cookies', eyebrow: 'Legal', title: 'Cookie Policy',
    sub: 'Which cookies we use and how to manage them.' },
];
