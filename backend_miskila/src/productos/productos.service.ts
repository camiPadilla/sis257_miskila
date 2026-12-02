import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { PresentacionModelo } from '../database/entities/presentacion.entity.js';
import { ProductoModelo } from '../database/entities/producto.entity.js';

@Injectable()
export class ProductosService {
  constructor(@InjectRepository(ProductoModelo) private readonly productos: Repository<ProductoModelo>, @InjectRepository(PresentacionModelo) private readonly presentaciones: Repository<PresentacionModelo>) {}
  list(categoria?: string) { return this.productos.find({ where: categoria ? { categoria: ILike(categoria.trim()) } : {}, relations: { } as never }); }
  async findOne(idProducto: number) { const producto = await this.productos.findOneBy({ idProducto }); if (!producto) throw new NotFoundException('El producto no existe.'); return producto; }
  create(data: Partial<ProductoModelo>, presentaciones?: Partial<PresentacionModelo>[]) {
    if (!presentaciones) return this.productos.save(this.productos.create(data));

    return this.productos.manager.transaction(async (manager) => {
      const productos = manager.getRepository(ProductoModelo);
      const presentacionesRepository = manager.getRepository(PresentacionModelo);
      const producto = await productos.save(productos.create(data));
      const entidades = presentaciones.map((presentacion) =>
        presentacionesRepository.create({ ...presentacion, producto }),
      );
      await presentacionesRepository.save(entidades);
      return producto;
    });
  }
  async update(idProducto: number, data: Partial<ProductoModelo>, presentaciones?: Partial<PresentacionModelo>[]) {
    if (!presentaciones) {
      const producto = await this.findOne(idProducto);
      Object.assign(producto, data);
      return this.productos.save(producto);
    }

    return this.productos.manager.transaction(async (manager) => {
      const productos = manager.getRepository(ProductoModelo);
      const presentacionesRepository = manager.getRepository(PresentacionModelo);
      const producto = await productos.findOneBy({ idProducto });
      if (!producto) throw new NotFoundException('El producto no existe.');

      Object.assign(producto, data);
      await productos.save(producto);

      const actuales = await presentacionesRepository.find({ where: { producto: { idProducto } } });
      const porId = new Map(actuales.map((presentacion) => [presentacion.idPresentacion, presentacion]));
      const idsActualizados = new Set<number>();
      const entidades = presentaciones.map(({ idPresentacion, ...datos }) => {
        if (idPresentacion === undefined) {
          return presentacionesRepository.create({ ...datos, producto });
        }

        const presentacion = porId.get(idPresentacion);
        if (!presentacion || idsActualizados.has(idPresentacion)) {
          throw new NotFoundException('Una de las presentaciones no pertenece a este producto.');
        }
        idsActualizados.add(idPresentacion);
        Object.assign(presentacion, datos);
        return presentacion;
      });

      await presentacionesRepository.save(entidades);
      return producto;
    });
  }
  async listPresentaciones(idProducto: number) { await this.findOne(idProducto); return this.presentaciones.find({ where: { producto: { idProducto } }, relations: { producto: true } }); }
  async createPresentacion(idProducto: number, data: Partial<PresentacionModelo>) { const producto = await this.findOne(idProducto); return this.presentaciones.save(this.presentaciones.create({ ...data, producto })); }
  async updatePresentacion(idPresentacion: number, data: Partial<PresentacionModelo>) { const item = await this.presentaciones.findOneBy({ idPresentacion }); if (!item) throw new NotFoundException('La presentación no existe.'); Object.assign(item, data); return this.presentaciones.save(item); }
}
