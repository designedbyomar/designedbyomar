import { FIELDS, emptyValues, validateFields } from './inquiry-fields.mjs';
import { RATE_CARD } from './rate-card.mjs';

export const INQUIRY_FIELDS = [
  FIELDS.name,
  FIELDS.email,
  FIELDS.goals,
  FIELDS.timing,
  { name: 'budget', placeholder: 'Choose a budget range', label: 'Budget in USD', required: true, options: ['Under $2,500', '$2,500–$5,000', '$5,000–$10,000', '$10,000–$20,000', '$20,000+', 'Not sure yet'] },
  { name: 'budgetBasis', placeholder: 'Choose project or monthly', label: 'Budget basis', required: true, options: ['Project total', 'Monthly', 'Not sure yet'] },
  FIELDS.company,
  FIELDS.website,
  { name: 'service', placeholder: 'Choose a service', label: 'Service interest', options: ['Help me choose', ...RATE_CARD.groups.flatMap(group => group.services.map(service => service.name))] },
];
export const emptyInquiry = () => emptyValues(INQUIRY_FIELDS);
export const validateInquiry = input => validateFields(input, INQUIRY_FIELDS);
