const Logger = require('@adobe/aio-lib-core-logging')
const { errorResponse, stringParameters } = require('../utils')

/**
 * Sample Adobe I/O Runtime web action.
 *
 * @param {object} params Action input parameters.
 * @returns {Promise<object>} HTTP response object.
 */
async function main (params = {}) {
  const logger = Logger('goodbye', { level: params.LOG_LEVEL || 'info' })

  try {
    logger.info('Calling the goodbye action')
    logger.debug(stringParameters(params))

    const rawName = typeof params.name === 'string' ? params.name.trim() : ''
    const name = rawName || 'App Builder'

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        message: `Goodbye, ${name}!`,
        runtime: 'Adobe I/O Runtime (Node.js)',
        timestamp: new Date().toISOString()
      }
    }
  } catch (error) {
    logger.error(error)
    return errorResponse(500, 'server error', logger)
  }
}

exports.main = main
