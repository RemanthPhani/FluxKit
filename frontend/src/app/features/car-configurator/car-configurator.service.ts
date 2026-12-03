import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import type { VehicleConfig } from '../../shared/models/vehicle-config.model';
import type { Order } from '../../shared/models/order.model';

interface ApiDataResponse<T> { readonly data: T; }

@Injectable({ providedIn: 'root' })
export class CarConfiguratorService {
  private readonly http = inject(HttpClient);

  loadVehicleConfig(): Observable<VehicleConfig> {
    return this.http.get<ApiDataResponse<VehicleConfig>>('/api/v1/vehicle-config').pipe(map((r) => r.data));
  }

  placeOrder(designId?: string): Observable<{ orderId: string }> {
    return this.http.post<ApiDataResponse<Order>>('/api/v1/orders', designId ? { designId } : {}).pipe(map((r) => ({ orderId: r.data.id })));
  }

  loadOrders(): Observable<Order[]> {
    return this.http.get<ApiDataResponse<Order[]>>('/api/v1/orders').pipe(map((r) => r.data));
  }
}
