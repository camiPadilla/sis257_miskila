import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ILike } from 'typeorm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProductoModelo } from '../database/entities/producto.entity.js';
import { PresentacionModelo } from '../database/entities/presentacion.entity.js';
import { ProductosService } from './productos.service.js';

describe('ProductosService', () => {
  const productosRepository = {
    find: vi.fn(),
    findOneBy: vi.fn(),
    create: vi.fn(),
    save: vi.fn(),
    manager: { transaction: vi.fn() },
  };
  const presentacionesRepository = { find: vi.fn(), findOneBy: vi.fn(), create: vi.fn(), save: vi.fn() };
  const productosTransaccionales = { create: vi.fn(), save: vi.fn(), findOneBy: vi.fn() };
  const presentacionesTransaccionales = { create: vi.fn(), save: vi.fn(), find: vi.fn() };
  const managerTransaccional = { getRepository: vi.fn() };
  let service: ProductosService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductosService,
        {
          provide: getRepositoryToken(ProductoModelo),
          useValue: productosRepository,
        },
        {
          provide: getRepositoryToken(PresentacionModelo),
          useValue: presentacionesRepository,
        },
      ],
    }).compile();
    service = moduleRef.get(ProductosService);
  });

  it('creates a product with the new catalog model', async () => {
    productosRepository.create.mockImplementation((value) => value);
    productosRepository.save.mockImplementation(async (value) => value);

    await expect(service.create({ nombre: 'Torta de chocolate', categoria: 'tortas', pausado: false })).resolves.toMatchObject({
      nombre: 'Torta de chocolate',
    });
  });

  it('filters products by category without depending on letter case', async () => {
    productosRepository.find.mockResolvedValue([]);

    await service.list('Rollos');

    expect(productosRepository.find).toHaveBeenCalledWith({
      where: { categoria: ILike('Rollos') },
      relations: {} as never,
    });
  });

  it('creates the product and its presentations in one transaction', async () => {
    productosTransaccionales.create.mockImplementation((value) => value);
    productosTransaccionales.save.mockImplementation(async (value) => ({ ...value, idProducto: 1 }));
    presentacionesTransaccionales.create.mockImplementation((value) => value);
    presentacionesTransaccionales.save.mockImplementation(async (value) => value);
    managerTransaccional.getRepository.mockImplementation((entity) =>
      entity === ProductoModelo ? productosTransaccionales : presentacionesTransaccionales,
    );
    productosRepository.manager.transaction.mockImplementation(async (operation) =>
      operation(managerTransaccional),
    );

    await service.create(
      { nombre: 'Torta de chocolate' },
      [{ nombre: 'Pequeña', descripcion: 'Alcanza para 8 personas', precio: '25.00', puntos: 20 }],
    );

    expect(productosRepository.manager.transaction).toHaveBeenCalledOnce();
    expect(presentacionesTransaccionales.save).toHaveBeenCalledWith([
      expect.objectContaining({
        nombre: 'Pequeña',
        descripcion: 'Alcanza para 8 personas',
        producto: expect.objectContaining({ idProducto: 1 }),
      }),
    ]);
  });

  it('pauses a product instead of deleting it', async () => {
    const producto = {
      idProducto: 1,
      nombre: 'Torta de chocolate',
      pausado: false,
    };
    productosRepository.findOneBy.mockResolvedValue(producto);
    productosRepository.save.mockImplementation(async (value) => value);

    await expect(service.update(1, { pausado: true })).resolves.toMatchObject({
      pausado: true,
    });
  });

  it('updates a product and its presentations atomically, adding new sizes when needed', async () => {
    const producto = { idProducto: 1, nombre: 'Torta de chocolate' };
    const presentacionExistente = {
      idPresentacion: 10,
      nombre: 'Pequeño',
      precio: '25.00',
      producto,
    };
    productosTransaccionales.findOneBy.mockResolvedValue(producto);
    productosTransaccionales.save.mockImplementation(async (value) => value);
    presentacionesTransaccionales.find.mockResolvedValue([presentacionExistente]);
    presentacionesTransaccionales.create.mockImplementation((value) => value);
    presentacionesTransaccionales.save.mockImplementation(async (value) => value);
    managerTransaccional.getRepository.mockImplementation((entity) =>
      entity === ProductoModelo ? productosTransaccionales : presentacionesTransaccionales,
    );
    productosRepository.manager.transaction.mockImplementation(async (operation) =>
      operation(managerTransaccional),
    );

    await service.update(
      1,
      { nombre: 'Torta de chocolate especial' },
      [
        { idPresentacion: 10, nombre: 'Pequeño', precio: '30.00' },
        { nombre: 'Mediano', precio: '50.00' },
      ],
    );

    expect(productosRepository.manager.transaction).toHaveBeenCalledOnce();
    expect(presentacionesTransaccionales.save).toHaveBeenCalledWith([
      expect.objectContaining({ idPresentacion: 10, precio: '30.00' }),
      expect.objectContaining({
        nombre: 'Mediano',
        precio: '50.00',
        producto: expect.objectContaining({ idProducto: 1 }),
      }),
    ]);
  });
});
