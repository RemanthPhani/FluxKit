import { validateVehiclePartsConfig } from '../../src/config/vehicle-config-loader';

let mockExit: jest.SpyInstance;
let mockConsoleError: jest.SpyInstance;

beforeEach(() => {
  mockExit = jest.spyOn(process, 'exit').mockImplementation((_code?: string | number | null): never => { throw new Error('process.exit(1)'); });
  mockConsoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { mockExit.mockRestore(); mockConsoleError.mockRestore(); });

function validStyleType(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> { return { styleId: 'style-1', styleName: 'Standard', colors: ['#FF0000'], ...overrides }; }
function validPart(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> { return { partName: 'Body', styleTypes: [validStyleType()], ...overrides }; }
function validPayload(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> { return { vehicleType: 'car', parts: [validPart()], ...overrides }; }
function expectExit(fn: () => void): void { expect(fn).toThrow('process.exit(1)'); expect(mockExit).toHaveBeenCalledWith(1); }

describe('validateVehiclePartsConfig — valid input', () => {
  it('returns a typed VehiclePartsConfig for a minimal valid car config', () => {
    const result = validateVehiclePartsConfig('test.json', validPayload());
    expect(result.vehicleType).toBe('car');
    expect(result.parts[0].partName).toBe('Body');
  });
  it('accepts vehicleType "bike"', () => {
    expect(validateVehiclePartsConfig('test.json', validPayload({ vehicleType: 'bike' })).vehicleType).toBe('bike');
  });
});

describe('validateVehiclePartsConfig — vehicleType', () => {
  it('calls process.exit when vehicleType is missing', () => { const p = validPayload(); delete p['vehicleType']; expectExit(() => validateVehiclePartsConfig('test.json', p)); });
  it('calls process.exit when vehicleType is unrecognised', () => { expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ vehicleType: 'truck' }))); });
});

describe('validateVehiclePartsConfig — parts array', () => {
  it('calls process.exit when parts is empty', () => { expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts: [] }))); });
  it('calls process.exit when parts has 21 items', () => {
    const parts = Array.from({ length: 21 }, (_, i) => validPart({ partName: `Part ${i + 1}` }));
    expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts })));
  });
  it('accepts exactly 20 parts', () => {
    const parts = Array.from({ length: 20 }, (_, i) => validPart({ partName: `Part ${i + 1}` }));
    expect(validateVehiclePartsConfig('test.json', validPayload({ parts })).parts).toHaveLength(20);
  });
});

describe('validateVehiclePartsConfig — styleId uniqueness', () => {
  it('calls process.exit when two styleTypes in the same part share a styleId', () => {
    const dups = [validStyleType({ styleId: 'dup' }), validStyleType({ styleId: 'dup' })];
    expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts: [validPart({ styleTypes: dups })] })));
  });
  it('allows the same styleId in different parts', () => {
    const parts = [
      validPart({ partName: 'Body', styleTypes: [validStyleType({ styleId: 'shared' })] }),
      validPart({ partName: 'Wheels', styleTypes: [validStyleType({ styleId: 'shared' })] }),
    ];
    expect(validateVehiclePartsConfig('test.json', validPayload({ parts })).parts).toHaveLength(2);
  });
});

describe('validateVehiclePartsConfig — colors', () => {
  it('calls process.exit for a color missing the # prefix', () => {
    expectExit(() => validateVehiclePartsConfig('test.json', validPayload({ parts: [validPart({ styleTypes: [validStyleType({ colors: ['FF0000'] })] })] })));
  });
  it('accepts lowercase hex digits', () => {
    expect(validateVehiclePartsConfig('test.json', validPayload({ parts: [validPart({ styleTypes: [validStyleType({ colors: ['#aabbcc'] })] })] })).parts[0].styleTypes[0].colors[0]).toBe('#aabbcc');
  });
});
