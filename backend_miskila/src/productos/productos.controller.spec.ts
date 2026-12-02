import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { UpdateProductoDto } from './productos.controller.js';

describe('UpdateProductoDto', () => {
  it('transforms persisted decimal strings in nested presentations before validation', async () => {
    const body = plainToInstance(UpdateProductoDto, {
      nombre: 'Torta de Chocolate',
      categoria: 'tortas',
      presentaciones: [
        {
          idPresentacion: 8,
          nombre: 'Pequeño',
          descripcion: 'Torta pequeña',
          cantidadPersonas: '10',
          precio: '100.00',
          puntos: '100',
          activa: true,
        },
        {
          nombre: 'Mediano',
          descripcion: 'Torta mediana',
          cantidadPersonas: '20',
          precio: '150.00',
          puntos: '150',
          activa: true,
        },
      ],
    });

    expect(body.presentaciones?.map((presentacion) => presentacion.precio)).toEqual([100, 150]);
    expect(await validate(body, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);
  });
});
