import { orderService } from '../../src/services/order.service';
import { designService } from '../../src/services/design.service';
import { orderRepository } from '../../src/repositories/order.repository';
import * as vehicleConfigLoader from '../../src/config/vehicle-config-loader';
import { AppError, NotFoundError } from '../../src/utils/errors';
import type { VehicleDesign, PartSelection } from '../../src/models/vehicle-design.model';
import type { Order } from '../../src/models/order.model';
import type { VehiclePartsConfig } from '../../src/models/vehicle-parts-config.model';

jest.mock('../../src/services/design.service', () => ({ designService: { getDesign: jest.fn(), getDesignById: jest.fn() } }));
jest.mock('../../src/repositories/order.repository', () => ({ orderRepository: { create: jest.fn(), findByUser: jest.fn() } }));

const mockedGetDesign = designService.getDesign as jest.MockedFunction<typeof designService.getDesign>;
const mockedGetDesignById = designService.getDesignById as jest.MockedFunction<typeof designService.getDesignById>;
const mockedCreate = orderRepository.create as jest.MockedFunction<typeof orderRepository.create>;
const mockedFindByUser = orderRepository.findByUser as jest.MockedFunction<typeof orderRepository.findByUser>;

const SAMPLE_PARTS: PartSelection[] = [
  { partName: 'body', styleId: 'sport', color: '#ff0000' },
  { partName: 'wheels', styleId: 'alloy', color: '#cccccc' },
];

function makeDesign(userId: string, parts: PartSelection[] = SAMPLE_PARTS, id = 'design-1'): VehicleDesign {
  return { id, userId, name: 'Test design', parts, savedAt: '2024-01-01T00:00:00.000Z' };
}

function makeOrder(userId: string, designSnapshot: PartSelection[], id = 'order-1'): Order {
  return { id, userId, designSnapshot, lines: [], totalPriceEur: 0, weightKg: 0, powerHp: 0, createdAt: '2024-06-01T12:00:00.000Z' };
}

const TEST_CONFIG: VehiclePartsConfig = {
  vehicleType: 'car',
  parts: [
    { partName: 'body', styleTypes: [{ styleId: 'sport', styleName: 'Sport', colors: ['#ff0000'], price: 100 }] },
    { partName: 'wheels', styleTypes: [{ styleId: 'alloy', styleName: 'Alloy', colors: ['#cccccc'], price: 50 }] },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
  (vehicleConfigLoader as unknown as Record<string, unknown>)['vehicleConfig'] = TEST_CONFIG;
});

describe('orderService.placeOrder', () => {
  it('calls designService.getDesign with correct userId', async () => {
    mockedGetDesign.mockResolvedValue(makeDesign('user-1'));
    mockedCreate.mockReturnValue(makeOrder('user-1', SAMPLE_PARTS));
    await orderService.placeOrder('user-1');
    expect(mockedGetDesign).toHaveBeenCalledWith('user-1');
  });

  it('returns the Order from the repository', async () => {
    const order = makeOrder('user-1', SAMPLE_PARTS);
    mockedGetDesign.mockResolvedValue(makeDesign('user-1'));
    mockedCreate.mockReturnValue(order);
    const result = await orderService.placeOrder('user-1');
    expect(result).toBe(order);
  });

  it('snapshots parts so later mutations do not affect the order', async () => {
    const mutableParts: PartSelection[] = [{ partName: 'body', styleId: 'sport', color: '#ff0000' }];
    const design = makeDesign('user-1', mutableParts);
    mockedGetDesign.mockResolvedValue(design);
    mockedCreate.mockImplementation((data) => ({ id: 'order-1', ...data }));
    const order = await orderService.placeOrder('user-1');
    mutableParts[0].color = '#000000';
    expect(order.designSnapshot[0].color).toBe('#ff0000');
  });

  it('throws AppError when repository create throws', async () => {
    mockedGetDesign.mockResolvedValue(makeDesign('user-1'));
    mockedCreate.mockImplementation(() => { throw new Error('DB error'); });
    await expect(orderService.placeOrder('user-1')).rejects.toBeInstanceOf(AppError);
  });

  it('orders chosen design when designId provided', async () => {
    mockedGetDesignById.mockResolvedValue(makeDesign('user-1', [{ partName: 'body', styleId: 'sport', color: '#ff0000' }], 'design-old'));
    mockedCreate.mockImplementation((data) => ({ id: 'order-1', ...data }));
    const order = await orderService.placeOrder('user-1', 'design-old');
    expect(mockedGetDesignById).toHaveBeenCalledWith('user-1', 'design-old');
    expect(order.totalPriceEur).toBe(100);
  });

  it('propagates NotFoundError for another user design', async () => {
    mockedGetDesignById.mockRejectedValue(new NotFoundError('Design not found.'));
    await expect(orderService.placeOrder('user-2', 'design-1')).rejects.toBeInstanceOf(NotFoundError);
    expect(mockedCreate).not.toHaveBeenCalled();
  });
});

describe('orderService.listOrders', () => {
  it('calls findByUser and returns sorted orders', async () => {
    const orders = [makeOrder('user-1', SAMPLE_PARTS)];
    mockedFindByUser.mockReturnValue(orders);
    const result = await orderService.listOrders('user-1');
    expect(result).toEqual(orders);
  });

  it('returns empty array when no orders', async () => {
    mockedFindByUser.mockReturnValue([]);
    expect(await orderService.listOrders('user-99')).toEqual([]);
  });
});
