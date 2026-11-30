const { z } = require('zod');

const discoverSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, 'Describe what you are looking for')
    .max(200, 'Keep your request under 200 characters'),
});

module.exports = { discoverSchema };