import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import { OpcionesSimulacionApi, ResultadoSimulacion, SolicitudSimulacion } from './simulacion-api';

/** Simulación de escenarios (RF-8): GET /api/simulation/options y POST /api/simulation. Requiere analisis.ver. */
@Injectable({ providedIn: 'root' })
export class SimulacionApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_CONFIG.baseUrl}/simulation`;

  opciones(): Promise<OpcionesSimulacionApi> {
    return firstValueFrom(this.http.get<OpcionesSimulacionApi>(`${this.base}/options`));
  }

  simular(solicitud: SolicitudSimulacion): Promise<ResultadoSimulacion> {
    return firstValueFrom(this.http.post<ResultadoSimulacion>(this.base, solicitud));
  }
}
