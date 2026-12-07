import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import { ComparacionHotspots, ExclusionApi, ResultadoHotspot, SolicitudHotspots } from './hotspots-api';

/** Puntos calientes (RF-6): POST /api/hotspots/classify, /compare y /excluded. Requiere analisis.ver. */
@Injectable({ providedIn: 'root' })
export class HotspotsApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_CONFIG.baseUrl}/hotspots`;

  clasificar(s: SolicitudHotspots): Promise<ResultadoHotspot[]> {
    return firstValueFrom(this.http.post<ResultadoHotspot[]>(`${this.base}/classify`, s));
  }

  comparar(s: SolicitudHotspots): Promise<ComparacionHotspots> {
    return firstValueFrom(this.http.post<ComparacionHotspots>(`${this.base}/compare`, s));
  }

  /** Registros que no pudieron agruparse (incompletos o sin distrito) con los mismos filtros. */
  excluidos(s: SolicitudHotspots): Promise<ExclusionApi> {
    return firstValueFrom(this.http.post<ExclusionApi>(`${this.base}/excluded`, s));
  }
}
