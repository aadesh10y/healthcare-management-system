import { z } from 'zod';

/**
 * Middleware to validate request data against a Zod schema
 * @param {z.ZodSchema} schema - Zod validation schema
 * @returns {Function} Express middleware function
 */
export function validateRequest(schema) {
  return async (req, res, next) => {
    try {
      // Validate request body against schema
      const validated = await schema.parseAsync(req.body);

      // Replace request body with validated data
      req.body = validated;

      next();
    } catch (error) {
      // Handle Zod validation errors
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request data',
            details: error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
            })),
          },
        });
      }

      // Handle other errors
      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Validation failed',
        },
      });
    }
  };
}

/**
 * Middleware to validate query parameters
 * @param {z.ZodSchema} schema - Zod validation schema
 * @returns {Function} Express middleware function
 */
export function validateQuery(schema) {
  return async (req, res, next) => {
    try {
      const validated = await schema.parseAsync(req.query);
      req.query = validated;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid query parameters',
            details: error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
            })),
          },
        });
      }

      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Validation failed',
        },
      });
    }
  };
}

/**
 * Middleware to validate route parameters
 * @param {z.ZodSchema} schema - Zod validation schema
 * @returns {Function} Express middleware function
 */
export function validateParams(schema) {
  return async (req, res, next) => {
    try {
      const validated = await schema.parseAsync(req.params);
      req.params = validated;
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid route parameters',
            details: error.errors.map(err => ({
              field: err.path.join('.'),
              message: err.message,
            })),
          },
        });
      }

      return res.status(500).json({
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: 'Validation failed',
        },
      });
    }
  };
}

export default {
  validateRequest,
  validateQuery,
  validateParams,
};
