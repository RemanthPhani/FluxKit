import { validateVehiclePartsConfig } from '../../src/config/vehicle-config-loader';

let mockExit: jest.SpyInstance;
let mockConsoleError: jest.SpyInstance;

beforeEach(() => {
  mockExit = jest.spyOn(process, 'exit').mockImplementation((_code?: string | number | null): never => { throw new Error('process.exit(1)'); });
  mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => { mockExit.mockRestore(); mockConsoleError.mockRestore(); });

function validStyleType(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return { styleId: 'style-1', styleName: 'Standard', colors: ['#FF0000'], ...overrides };
}
function validPart(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return { partName: 'Body', styleTypes: [validStyleType()], ...overrides };
}
function validPayload(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return { vehicleType: 'car', parts: [validPart()], ...overrides };
}
function expectExit(fn: () => void): void { expect(fn).toThrow('process.exit(1)'); expect(mockExit).toHaveBeenCalledWith(1); }

describe('validateVehiclePartsConfig — valid input', () => {
  it('returns typed config for valid car config', () => {
    const result = validateVehiclePartsConfig('test.json', validPayload());
    expect(result.vehicleType).toBe('car');
    expect(result.parts[0].partName).toBe('Body');
  });
  it('accepts vehicleType "bike"', () => { expect(validateVehiclePartsConfig('test.json', validPayload({ vehicleType: 'bike' })).vehicleType).toBe('bike'); });
});

describe('validateVehiclePartsConfig — vehicleType', () => {
  it('calls process.exit for unrecognised vehicleType', () => { expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ vehicleType: 'truck' }))); });
  it('calls process.exit for missing vehicleType', () => { const p = validPayload(); delete p['vehicleType']; expectExit(() => validateVehiclePartsConfig('test.json', p)); });
});

describe('validateVehiclePartsConfig — parts', () => {
  it('calls process.exit for empty parts array', () => { expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts: [] }))); });
  it('calls process.exit when parts has 21 items', () => { const parts = Array.from({ length: 21 }, (_, i) => validPart({ partName: `Part ${i + 1}` })); expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts }))); });
});

describe('validateVehiclePartsConfig — colors', () => {
  it('calls process.exit for color missing # prefix', () => { expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts: [validPart({ styleTypes: [validStyleType({ colors: ['FF0000'] })] })] }))); });
  it('calls process.exit for empty colors array', () => { expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts: [validPart({ styleTypes: [validStyleType({ colors: [] })] })] }))); });
  it('accepts lowercase hex', () => {
    const result = validateVehiclePartsConfig('test.json', validPayload({ parts: [validPart({ styleTypes: [validStyleType({ colors: ['#aabbcc'] })] })] }));
    expect(result.parts[0].styleTypes[0].colors[0]).toBe('#aabbcc');
  });
});

describe('validateVehiclePartsConfig — duplicate styleId', () => {
  it('calls process.exit for duplicate styleId within a part', () => {
    const dup = [validStyleType({ styleId: 'dup' }), validStyleType({ styleId: 'dup' })];
    expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts: [validPart({ styleTypes: dup })] })));
  });
});
