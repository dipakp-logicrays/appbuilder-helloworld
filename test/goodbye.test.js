jest.mock('@adobe/aio-lib-core-logging', () => jest.fn())

const Logger = require('@adobe/aio-lib-core-logging')
const action = require('../actions/goodbye/index.js')

const mockLogger = { info: jest.fn(), debug: jest.fn(), error: jest.fn() }

beforeEach(() => {
  Logger.mockReturnValue(mockLogger)
  mockLogger.info.mockClear()
  mockLogger.debug.mockClear()
  mockLogger.error.mockClear()
})

describe('goodbye action', () => {
  test('main should be defined', () => {
    expect(action.main).toBeInstanceOf(Function)
  })

  test('returns default farewell when name is omitted', async () => {
    const response = await action.main({})
    expect(response.statusCode).toBe(200)
    expect(response.body.message).toBe('Goodbye, App Builder!')
    expect(response.body.runtime).toBe('Adobe I/O Runtime (Node.js)')
    expect(typeof response.body.timestamp).toBe('string')
  })

  test('bids farewell to the provided name and trims whitespace', async () => {
    const response = await action.main({ name: '  Dipak  ' })
    expect(response.statusCode).toBe(200)
    expect(response.body.message).toBe('Goodbye, Dipak!')
  })

  test('falls back to default farewell when name is blank', async () => {
    const response = await action.main({ name: '   ' })
    expect(response.statusCode).toBe(200)
    expect(response.body.message).toBe('Goodbye, App Builder!')
  })
})
