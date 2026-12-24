jest.mock('@adobe/aio-lib-core-logging', () => jest.fn())

const Logger = require('@adobe/aio-lib-core-logging')
const action = require('../actions/hello/index.js')

const mockLogger = { info: jest.fn(), debug: jest.fn(), error: jest.fn() }

beforeEach(() => {
  Logger.mockReturnValue(mockLogger)
  mockLogger.info.mockClear()
  mockLogger.debug.mockClear()
  mockLogger.error.mockClear()
})

describe('hello action', () => {
  test('main should be defined', () => {
    expect(action.main).toBeInstanceOf(Function)
  })

  test('returns default greeting when name is omitted', async () => {
    const response = await action.main({})
    expect(response.statusCode).toBe(200)
    expect(response.body.message).toBe('Hello, App Builder!')
    expect(response.body.runtime).toBe('Adobe I/O Runtime (Node.js)')
    expect(typeof response.body.timestamp).toBe('string')
  })

  test('greets the provided name and trims whitespace', async () => {
    const response = await action.main({ name: '  Dipak  ' })
    expect(response.statusCode).toBe(200)
    expect(response.body.message).toBe('Hello, Dipak!')
  })

  test('falls back to default greeting when name is blank', async () => {
    const response = await action.main({ name: '   ' })
    expect(response.statusCode).toBe(200)
    expect(response.body.message).toBe('Hello, App Builder!')
  })
})
