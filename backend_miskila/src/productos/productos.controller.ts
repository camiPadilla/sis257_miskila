import { Body, BadRequestException, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { AuthPublic } from '../auth/decorators/auth-public.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { RolUsuario } from '../database/entities/usuario.entity.js';
import { ProductosService } from './productos.service.js';

const CATEGORIAS_VALIDAS = ['tortas', 'masitas', 'rollos', 'empanadas', 'pays', 'cupcakes'];

class PresentacionDto { @IsOptional() @Type(() => Number) @IsInt() idPresentacion?: number; @IsString() @MaxLength(50) nombre!: string; @IsOptional() @IsString() @MaxLength(255) descripcion?: string; @IsOptional() @Type(() => Number) @IsInt() @Min(1) cantidadPersonas?: number; @IsOptional() @Transform(({ value }) => value == null || value === '' ? value : Number(value)) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) precio?: number | null; @Type(() => Number) @IsInt() @Min(0) puntos!: number; @IsOptional() @IsBoolean() activa?: boolean; }
class ProductoDto { @IsString() @MaxLength(100) nombre!: string; @IsOptional() @IsString() @MaxLength(255) descripcion?: string; @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value) @IsIn(CATEGORIAS_VALIDAS) categoria!: string; @IsOptional() @IsString() @MaxLength(255) imagen?: string; @IsOptional() @IsBoolean() pausado?: boolean; @IsOptional() @IsBoolean() esTortaPersonalizada?: boolean; @IsOptional() @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => PresentacionDto) presentaciones?: PresentacionDto[]; }
export class UpdateProductoDto extends PartialType(ProductoDto) {}

@Controller('productos')
export class ProductosController {
  constructor(private readonly service: ProductosService) {}
  @Get() @AuthPublic() list(@Query('categoria') categoria?: string) { return this.service.list(categoria); }
  @Get(':id') @AuthPublic() one(@Param('id', ParseIntPipe) id: number) { return this.service.findOne(id); }
  @Get(':id/presentaciones') @AuthPublic() presentations(@Param('id', ParseIntPipe) id: number) { return this.service.listPresentaciones(id); }
  @Post() @UseGuards(JwtAuthGuard, RolesGuard) @Roles(RolUsuario.ADMINISTRADOR) create(@Body() body: ProductoDto) {
    const { presentaciones, esTortaPersonalizada, ...producto } = body;
    if (esTortaPersonalizada && body.categoria.toLocaleUpperCase() !== 'TORTAS') {
      throw new BadRequestException('Solo una torta puede marcarse como personalizada.');
    }
    if (presentaciones?.some(({ precio }) => precio == null) && !esTortaPersonalizada) {
      throw new BadRequestException('El precio solo puede quedar vacío para una torta personalizada.');
    }
    const presentacionesConPrecio = presentaciones?.map((presentacion) => ({
      nombre: presentacion.nombre,
      descripcion: presentacion.descripcion,
      cantidadPersonas: presentacion.cantidadPersonas,
      precio: esTortaPersonalizada ? null : presentacion.precio?.toFixed(2),
      puntos: presentacion.puntos,
      activa: presentacion.activa,
    }));
    return this.service.create(producto, presentacionesConPrecio);
  }
  @Patch(':id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(RolUsuario.ADMINISTRADOR) update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateProductoDto) {
    const { presentaciones, esTortaPersonalizada, ...datosProducto } = body;
    const categoria = typeof datosProducto.categoria === 'string' ? datosProducto.categoria.trim().toLowerCase() : datosProducto.categoria;
    if (categoria !== undefined && !CATEGORIAS_VALIDAS.includes(categoria)) {
      throw new BadRequestException('Selecciona una categoría válida del catálogo.');
    }
    if (esTortaPersonalizada && categoria !== undefined && categoria !== 'tortas') {
      throw new BadRequestException('Solo una torta puede marcarse como personalizada.');
    }
    if (presentaciones?.some(({ precio }) => precio == null) && !esTortaPersonalizada) {
      throw new BadRequestException('El precio solo puede quedar vacío para una torta personalizada.');
    }
    const presentacionesActualizadas = presentaciones?.map((presentacion) => ({
      idPresentacion: presentacion.idPresentacion,
      nombre: presentacion.nombre,
      descripcion: presentacion.descripcion,
      cantidadPersonas: presentacion.cantidadPersonas,
      precio: esTortaPersonalizada ? null : presentacion.precio?.toFixed(2),
      puntos: presentacion.puntos,
      activa: presentacion.activa,
    }));
    return this.service.update(id, { ...datosProducto, categoria }, presentacionesActualizadas);
  }
  @Patch(':id/pausar') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(RolUsuario.ADMINISTRADOR) pause(@Param('id', ParseIntPipe) id: number) { return this.service.update(id, { pausado: true }); }
  @Patch(':id/reactivar') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(RolUsuario.ADMINISTRADOR) activate(@Param('id', ParseIntPipe) id: number) { return this.service.update(id, { pausado: false }); }
  @Post(':id/presentaciones') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(RolUsuario.ADMINISTRADOR) createPresentation(@Param('id', ParseIntPipe) id: number, @Body() body: PresentacionDto) { return this.service.createPresentacion(id, Object.assign({}, body, { precio: body.precio == null ? body.precio : body.precio.toFixed(2) })); }
  @Patch('/presentaciones/:id') @UseGuards(JwtAuthGuard, RolesGuard) @Roles(RolUsuario.ADMINISTRADOR) updatePresentation(@Param('id', ParseIntPipe) id: number, @Body() body: Partial<PresentacionDto>) { return this.service.updatePresentacion(id, Object.assign({}, body, { precio: body.precio == null ? body.precio : body.precio.toFixed(2) })); }
}
