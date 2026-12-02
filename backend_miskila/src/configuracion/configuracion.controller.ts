import { Controller, Get } from '@nestjs/common';
import { AuthPublic } from '../auth/decorators/auth-public.decorator.js';
import { NEGOCIO_CONFIG } from '../common/config/negocio.config.js';

@Controller('configuracion')
export class ConfiguracionController {
  @Get('publica')
  @AuthPublic()
  public() {
    const now = new Date();
    return { ...NEGOCIO_CONFIG, compraAbiertaAhora: this.isPurchaseOpen(now), ahoraServidor: now.toISOString() };
  }

  private isPurchaseOpen(date: Date) {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: NEGOCIO_CONFIG.zonaHoraria, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
    const weekday = parts.find((part) => part.type === 'weekday')?.value;
    const hour = parts.find((part) => part.type === 'hour')?.value?.padStart(2, '0');
    const minute = parts.find((part) => part.type === 'minute')?.value?.padStart(2, '0');
    const time = `${hour}:${minute}`;
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(weekday ?? '')
      && time >= NEGOCIO_CONFIG.horaCompraInicio
      && time < NEGOCIO_CONFIG.horaCompraFin;
  }
}
