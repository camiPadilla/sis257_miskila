import { ForbiddenException } from '@nestjs/common';
import { Like } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolUsuario } from '../database/entities/usuario.entity.js';
import { UsuariosAdminService } from './usuarios-admin.service.js';

describe('UsuariosAdminService', () => {
  const usuarios = {
    find: vi.fn(),
    findOne: vi.fn(),
  };
  const pedidos = { find: vi.fn() };
  const sanciones = {};
  let service: UsuariosAdminService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new UsuariosAdminService(usuarios as never, pedidos as never, sanciones as never);
  });

  it('applies the client role to every search condition and omits password hashes', async () => {
    usuarios.find.mockResolvedValue([]);

    await service.list('ana', RolUsuario.CLIENTE);

    expect(usuarios.find).toHaveBeenCalledWith({
      where: [
        { celular: Like('%ana%'), rol: RolUsuario.CLIENTE },
        { nombreCompleto: Like('%ana%'), rol: RolUsuario.CLIENTE },
      ],
      select: {
        idUsuario: true,
        celular: true,
        nombreCompleto: true,
        rol: true,
        estado: true,
      },
      order: { idUsuario: 'DESC' },
    });
  });

  it('prevents employees from retrieving orders for staff accounts', async () => {
    usuarios.findOne.mockResolvedValue({ idUsuario: 4, rol: RolUsuario.EMPLEADO });

    await expect(service.orders(4, RolUsuario.EMPLEADO)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(pedidos.find).not.toHaveBeenCalled();
  });

  it('returns a read-only order summary without internal capacity data', async () => {
    usuarios.findOne.mockResolvedValue({ idUsuario: 4, rol: RolUsuario.CLIENTE });
    pedidos.find.mockResolvedValue([
      {
        idPedido: 8,
        fechaCompra: new Date('2026-12-01T10:00:00Z'),
        capacidadDia: { fecha: '2026-12-03' },
        horaEntrega: '11:00',
        modalidad: 'retiro',
        total: '100.00',
        estado: 'pagado',
        puntosTotal: 20,
        listo: false,
        detalles: [
          {
            cantidad: 1,
            presentacion: { nombre: 'Pequeño' },
            subtotal: '100.00',
          },
        ],
      },
    ]);

    await expect(service.orders(4, RolUsuario.EMPLEADO)).resolves.toEqual([
      {
        idPedido: 8,
        fechaCompra: new Date('2026-12-01T10:00:00Z'),
        fechaEntrega: '2026-12-03',
        horaEntrega: '11:00',
        modalidad: 'retiro',
        total: '100.00',
        estado: 'pagado',
        detalles: [
          { cantidad: 1, nombrePresentacion: 'Pequeño', subtotal: '100.00' },
        ],
      },
    ]);
  });
});
