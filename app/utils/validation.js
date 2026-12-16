'use strict';

const REPORT_TYPES = Object.freeze(['Lost', 'Found']);
const CATEGORIES = Object.freeze([
  'Electronics',
  'Personal Items',
  'Documents',
  'Books',
  'Clothing',
  'Accessories',
  'Other'
]);
const STATUSES = Object.freeze(['Open', 'Claimed', 'Returned']);

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function isValidCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validateNewItem(body) {
  const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const value = {
    itemName: cleanText(input.itemName),
    type: cleanText(input.type),
    category: cleanText(input.category),
    description: cleanText(input.description),
    location: cleanText(input.location),
    itemDate: cleanText(input.itemDate),
    contactInfo: cleanText(input.contactInfo)
  };
  const errors = {};

  if (value.itemName.length < 2 || value.itemName.length > 80) errors.itemName = 'Item name must be between 2 and 80 characters.';
  if (!REPORT_TYPES.includes(value.type)) errors.type = 'Choose Lost or Found.';
  if (!CATEGORIES.includes(value.category)) errors.category = 'Choose a supported category.';
  if (value.description.length < 10 || value.description.length > 1000) errors.description = 'Description must be between 10 and 1000 characters.';
  if (value.location.length < 2 || value.location.length > 120) errors.location = 'Location must be between 2 and 120 characters.';
  if (!isValidCalendarDate(value.itemDate)) errors.itemDate = 'Enter a valid date in YYYY-MM-DD format.';
  if (value.contactInfo.length < 3 || value.contactInfo.length > 160) errors.contactInfo = 'Contact information must be between 3 and 160 characters.';

  return { valid: Object.keys(errors).length === 0, value, errors };
}

function validateListQuery(query) {
  const filters = {
    search: cleanText(query.search),
    type: cleanText(query.type),
    category: cleanText(query.category),
    status: cleanText(query.status)
  };
  const errors = {};
  if (filters.search.length > 80) errors.search = 'Search must not exceed 80 characters.';
  if (filters.type && !REPORT_TYPES.includes(filters.type)) errors.type = 'Type must be Lost or Found.';
  if (filters.category && !CATEGORIES.includes(filters.category)) errors.category = 'Unsupported category.';
  if (filters.status && !STATUSES.includes(filters.status)) errors.status = 'Unsupported status.';
  return { valid: Object.keys(errors).length === 0, filters, errors };
}

function validateStatus(body) {
  const status = cleanText(body && body.status);
  return STATUSES.includes(status)
    ? { valid: true, status, errors: {} }
    : { valid: false, status, errors: { status: 'Status must be Open, Claimed, or Returned.' } };
}

module.exports = {
  REPORT_TYPES,
  CATEGORIES,
  STATUSES,
  cleanText,
  isValidCalendarDate,
  validateNewItem,
  validateListQuery,
  validateStatus
};
