import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RolUsuario } from '../database/entities/usuario.entity.js';
import { UsuariosController } from './usuarios.controller.js';

describe('UsuariosController', () => {
  const service = {
    list: vi.fn(),
    orders: vi.fn(),
  };
  let controller: UsuariosController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new UsuariosController(service as never);
  });

  it('forces employee searches to return only clients', async () => {
    await controller.list(
      { user: { rol: RolUsuario.EMPLEADO } },
      'buscar',
      RolUsuario.ADMINISTRADOR,
    );

    expect(service.list).toHaveBeenCalledWith('buscar', RolUsuario.CLIENTE);
  });

  it('preserves the administrator role filter', async () => {
    await controller.list(
      { user: { rol: RolUsuario.ADMINISTRADOR } },
      'buscar',
      RolUsuario.EMPLEADO,
    );

    expect(service.list).toHaveBeenCalledWith('buscar', RolUsuario.EMPLEADO);
  });

  it('passes the caller role when retrieving a customer order history', async () => {
    await controller.orders({ user: { rol: RolUsuario.EMPLEADO } }, 8);

    expect(service.orders).toHaveBeenCalledWith(8, RolUsuario.EMPLEADO);
  });
});
