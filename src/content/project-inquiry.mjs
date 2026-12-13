import { FIELDS } from './inquiry-fields.mjs';
import { SERVICE_GROUPS } from './services.mjs';

export const PROJECT_FIELDS = [
  FIELDS.name,
  { ...FIELDS.email, label: 'Work email' },
  { ...FIELDS.company, required: true },
  FIELDS.website,
  { name: 'service', label: 'Service needed', placeholder: 'Choose a service', required: true,
    options: ['Help me choose', ...SERVICE_GROUPS.flatMap(group => group.items.map(item => item.name))] },
  { ...FIELDS.timing, label: 'Desired timeline' },
  { name: 'budget', label: 'Project budget in USD', placeholder: 'Choose a range', wide: true,
    options: ['Under $5,000', '$5,000–$10,000', '$10,000–$25,000', '$25,000–$50,000', '$50,000+', 'Ongoing monthly engagement', 'Let’s discuss'] },
  { ...FIELDS.goals, label: 'Project description', placeholder: 'What are you working on? Where are you stuck?' },
];
