# AGENTS.md — Sistema web de pedidos y reportes de la Pastelería Miskila

> Este archivo es la **fuente de verdad** del proyecto. Codex debe leerlo completo al inicio de CADA sesión, respetar sus reglas y actualizar la sección **"7. Estado Actual del Proyecto"** al terminar cada fase aprobada.
> Origen: documento de proyecto de la materia INF 231 (análisis y diseño) y proyecto de la materia SIS 257 (construcción). Los códigos RN, RF, RNF, CU, P, S y R de este archivo corresponden al documento de análisis y diseño.
> Si algo de este archivo se contradice, o falta información para programar algo, Codex debe **detenerse y preguntar**. No inventar reglas.

---

## 1. Resumen del proyecto y stack tecnológico

### 1.1 Resumen

**Miskila** es una pastelería de Sucre (Bolivia) que elabora y vende masitas, rollos y queques, empanadas, pays, cupcakes y tortas (entre ellas tortas 3 leches y tortas personalizadas). No tiene tienda física abierta al público:

- La producción es **solo bajo pedido** (no hay stock ni control de insumos).
- El pago es **únicamente por QR** (el mismo QR para todos los clientes; no hay efectivo).
- La entrega es a domicilio (13 Bs) o retiro en el área de producción de Miskila (el sistema la llama "local" o "lugar de retiro").
- Hoy los pedidos llegan por WhatsApp y la información queda dispersa. La aplicación web centraliza el registro y la gestión de clientes y pedidos, y genera reportes de ventas.
- Para no pasar la capacidad de producción, cada producto o presentación consume **puntos** y cada día tiene un **límite de puntos** (500 por defecto). Los puntos son de uso interno: el cliente nunca los ve.
- WhatsApp es un canal **manual** fuera del sistema (comprobante opcional, tortas personalizadas, pedidos que superan la capacidad, avisos de sanciones). No hay integración automática con WhatsApp ni con el banco.

**Actores:** Cliente, Cliente suspendido, Empleado, Administrador, WhatsApp (externo), Entidad financiera / QR (externo).

### 1.2 Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | Vue 3 + Vite + TypeScript, Vue Router, Pinia, Axios |
| Backend | NestJS (TypeScript) con API REST, prefijo global `/api` |
| ORM | TypeORM |
| Base de datos | PostgreSQL |
| Autenticación | JWT (passport-jwt), contraseñas cifradas con bcrypt |
| Validación | class-validator + class-transformer (DTOs) |
| Editor | Visual Studio Code |
| Contenedores | Docker + docker-compose (postgres, backend, frontend con nginx) |
| Calidad | oxlint, prettier, jest (igual que el proyecto de ejemplo) |

Arquitectura cliente-servidor de 3 capas: presentación (Vue), lógica de negocio (NestJS) y datos (PostgreSQL).

### 1.3 Convenciones de código y estructura

El proyecto debe seguir la **misma estructura, nombres y estilo** del proyecto de ejemplo (`demo_nest` y `demo_vue`). Si la carpeta del ejemplo está en el repositorio (por ejemplo `/ejemplo`), Codex debe **leerla antes de la Fase 1** y copiar sus patrones (configuración, estilo de controladores, servicios, DTOs, entidades, interceptores, manejo de errores, componentes Vue, etc.). Lo siguiente se dedujo de los nombres de archivo del ejemplo y se debe verificar contra el código real:

**Backend (`/backend` o `demo_nest` renombrado a `backend`):**

```
backend/
  .dockerignore  .env.prod  .env.sample  .gitignore  .prettierrc
  Dockerfile  jest.config.ts  nest-cli.json  oxlint.json
  package.json  tsconfig.json  tsconfig.build.json  README.md
  src/
    main.ts  app.module.ts  app.controller.ts  app.service.ts
    common/dto/pagination-query.dto.ts
    auth/
      auth.controller.ts  auth.module.ts  auth.service.ts
      decorators/auth-public.decorator.ts
      dto/auth-login.dto.ts
      guards/jwt-auth.guard.ts
      interfaces/jwt-payload.interface.ts
      strategies/jwt.strategy.ts
    <modulo>/            (usuarios, sanciones, productos, presentaciones,
                          capacidad, pedidos, pagos, reembolsos, reportes)
      <modulo>.controller.ts  <modulo>.module.ts  <modulo>.service.ts
      <modulo>.controller.spec.ts  <modulo>.service.spec.ts
      dto/create-<entidad>.dto.ts  dto/update-<entidad>.dto.ts
      entities/<entidad>.entity.ts
  test/app.e2e-spec.ts  test/jest-e2e.json
```

- Carpetas de módulo en **español, plural, minúsculas** (`usuarios`, `productos`, `pedidos`). Clases de entidad en **singular, PascalCase** (`Usuario`, `Producto`, `Pedido`).
- Archivos en minúsculas con puntos (`pedidos.service.ts`, `create-pedido.dto.ts`).
- Variables, propiedades de clases/DTOs y funciones en **camelCase**. Clases en PascalCase. Constantes en MAYUSCULAS_CON_GUION_BAJO.
- Paginación con `common/dto/pagination-query.dto.ts` en los listados.
- Rutas públicas marcadas con el decorador `@AuthPublic()`. El resto exige JWT.

**Frontend (`/frontend` o `demo_vue` renombrado a `frontend`):**

```
frontend/
  .dockerignore  .editorconfig  .env.sample  .gitattributes  .gitignore
  .oxlintrc.json  .prettierrc.json  Dockerfile  nginx.conf  env.d.ts
  eslint.config.ts  index.html  package.json  vite.config.ts
  tsconfig.json  tsconfig.app.json  tsconfig.node.json
  public/  (favicon e imágenes, incluida la imagen del QR de Miskila)
  src/
    main.ts  App.vue
    assets/  (css, fuentes, logo)
    components/<entidad>/<Entidad>List.vue  <Entidad>Save.vue
    components/MainHeader.vue  MainFooter.vue
    helpers/index.ts
    models/<entidad>.ts
    plugins/axios.ts
    router/index.ts
    stores/index.ts
    views/<Nombre>View.vue
```

- Componentes por entidad con el patrón `XxxList.vue` y `XxxSave.vue` (como `ArtistaList.vue` y `ArtistaSave.vue`).
- Vistas terminan en `View` (`LoginView.vue`). Modelos TypeScript en `src/models/<entidad>.ts` (singular, minúscula). Axios configurado en `src/plugins/axios.ts` (URL del backend desde `.env`).
- Todo el código (variables, funciones, propiedades de objetos JSON de la API) en **camelCase**. Los textos visibles para el usuario van en español.

**Raíz del repositorio:** `docker-compose.yml`, `AGENTS.md`, `.gitignore`, `README.md`.

**Nombres de base de datos:** las tablas y columnas de la sección 2 usan `snake_case` (así están en el diseño). En las entidades TypeORM, las propiedades se escriben en camelCase y se mapean al nombre de columna de la sección 2 con `@Column({ name: 'nombre_columna' })` y `@Entity('nombre_tabla')`. **Confirmar con el usuario si el ejemplo usa otra convención** (ver 3.9).

---

## 2. Diseño completo de la base de datos (PostgreSQL)

Notación: PK = clave primaria, FK = clave foránea, UQ = valor único. Todos los `id_*` son `INT` autoincrementales (`GENERATED ... AS IDENTITY` o `SERIAL`), salvo `capacidad_dia.fecha`.

### 2.1 Entidades y relaciones (MER)

- USUARIO: persona que usa el sistema; el rol (cliente, empleado, administrador) está en la misma tabla.
- SANCION: suspensión o baneo aplicado a un usuario.
- PRODUCTO: postre que ofrece Miskila.
- PRESENTACION: variante de un producto (unidad, tamaño de torta por cantidad de personas), con descripción propia, precio y puntos.
- CAPACIDAD_DIA: límite y consumo de puntos de un día.
- PEDIDO: venta registrada al presionar Comprar o creada por un empleado (personalizado).
- DETALLE_PEDIDO: cada presentación incluida en un pedido.
- PAGO: verificación del pago por QR de un pedido.
- REEMBOLSO: devolución de dinero de un pedido cuyo pago ya fue verificado.

Cardinalidades:

- Un USUARIO (cliente) realiza de 0 a N PEDIDOS; cada pedido pertenece a un solo cliente.
- Un USUARIO (empleado o administrador) crea de 0 a N PEDIDOS personalizados; cada pedido tiene como máximo un creador.
- Un USUARIO recibe de 0 a N SANCIONES; cada sanción es de un solo usuario (la aplica un administrador o el sistema).
- Un PRODUCTO tiene de 1 a N PRESENTACIONES; cada presentación pertenece a un solo producto.
- Un PEDIDO contiene de 1 a N DETALLE_PEDIDO (composición); cada detalle pertenece a un solo pedido.
- Una PRESENTACION aparece en 0 a N DETALLE_PEDIDO; cada detalle corresponde a una sola presentación.
- Un PEDIDO tiene 0 o 1 PAGO; cada pago corresponde a un solo pedido.
- Un PEDIDO genera 0 o 1 REEMBOLSO; cada reembolso corresponde a un solo pedido.
- Un PEDIDO consume puntos de 1 CAPACIDAD_DIA (la de su fecha de entrega); un día tiene muchos pedidos.

### 2.2 Modelo relacional

```
usuario (PK id_usuario, UQ celular, nombre_completo, contrasena, rol, estado, fecha_registro)
sancion (PK id_sancion, FK id_usuario -> usuario, FK id_pedido -> pedido [opcional], FK id_administrador -> usuario [opcional], tipo, motivo, fecha_inicio, fecha_fin, activa)
producto (PK id_producto, nombre, descripcion, categoria, imagen, pausado)
presentacion (PK id_presentacion, FK id_producto -> producto, nombre, descripcion, cantidad_personas, precio, puntos, activa)
capacidad_dia (PK fecha, puntos_limite, puntos_usados)
pedido (PK id_pedido, FK id_cliente -> usuario, FK id_creador -> usuario [opcional], tipo, fecha_compra, fecha_entrega -> capacidad_dia.fecha, hora_entrega, modalidad, direccion_entrega, costo_domicilio, total, puntos_total, estado, limite_pago, listo, fecha_cancelacion)
detalle_pedido (PK id_detalle, FK id_pedido -> pedido, FK id_presentacion -> presentacion, cantidad, precio_unitario, puntos_unitario, subtotal, descripcion_personalizada)
pago (PK id_pago, UQ FK id_pedido -> pedido, monto, comprobante_recibido, fecha_comprobante, estado, fecha_verificacion, FK id_verificador -> usuario, observacion)
reembolso (PK id_reembolso, FK id_pedido -> pedido, monto, estado, fecha_solicitud, fecha_realizado, FK id_gestor -> usuario, observacion)
```

### 2.3 Diccionario de datos

**Tabla `usuario`** (clientes, empleados y administradores)

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_usuario | INT | PK, autoincremental | Identificador del usuario |
| celular | VARCHAR(15) | UQ, NOT NULL | Número de celular; es el usuario de acceso |
| nombre_completo | VARCHAR(100) | NULL hasta el primer ingreso | Nombre completo del usuario |
| contrasena | VARCHAR(255) | NOT NULL | Contraseña cifrada (bcrypt) |
| rol | VARCHAR(15) | NOT NULL, CHECK en (`cliente`,`empleado`,`administrador`) | Rol del usuario |
| estado | VARCHAR(15) | NOT NULL, DEFAULT `activo`, CHECK en (`activo`,`suspendido`,`baneado`) | Estado de la cuenta |
| fecha_registro | TIMESTAMP | NOT NULL, DEFAULT now | Fecha y hora de creación de la cuenta |

**Tabla `sancion`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_sancion | INT | PK, autoincremental | Identificador de la sanción |
| id_usuario | INT | FK usuario, NOT NULL | Usuario sancionado |
| id_pedido | INT | FK pedido, NULL | Pedido que originó la sanción |
| id_administrador | INT | FK usuario, NULL | Administrador que la aplicó (NULL si la aplicó el sistema, por ejemplo la suspensión por dos cancelaciones) |
| tipo | VARCHAR(20) | NOT NULL, CHECK en (`suspension`,`baneo`) | Tipo de sanción |
| motivo | VARCHAR(200) | NOT NULL | Motivo de la sanción |
| fecha_inicio | TIMESTAMP | NOT NULL | Inicio de la sanción |
| fecha_fin | TIMESTAMP | NULL | Fin de la sanción (NULL en el baneo permanente) |
| activa | BOOLEAN | NOT NULL | Indica si la sanción continúa activa |

**Tabla `producto`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_producto | INT | PK, autoincremental | Identificador del producto |
| nombre | VARCHAR(100) | NOT NULL | Nombre del producto |
| descripcion | VARCHAR(255) | NULL | Descripción del producto |
| categoria | VARCHAR(50) | NOT NULL | tortas, masitas, rollos, empanadas, pays, cupcakes |
| imagen | VARCHAR(255) | NULL | Ruta de la imagen |
| pausado | BOOLEAN | NOT NULL, DEFAULT false | Indica si el administrador lo pausó |

**Tabla `presentacion`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_presentacion | INT | PK, autoincremental | Identificador de la presentación |
| id_producto | INT | FK producto, NOT NULL | Producto al que pertenece |
| nombre | VARCHAR(50) | NOT NULL | Unidad, pequeña, mediana, grande, etc. |
| descripcion | VARCHAR(255) | NULL | Descripción específica de esta presentación o tamaño |
| cantidad_personas | INT | NULL | Cantidad de personas (para tortas) |
| precio | DECIMAL(10,2) | NULL | Precio en Bs (NULL en tortas personalizadas, cuyo precio se acuerda por pedido) |
| puntos | INT | NOT NULL, CHECK >= 0 | Puntos de capacidad que consume |
| activa | BOOLEAN | NOT NULL | Indica si está disponible en el catálogo |

**Tabla `capacidad_dia`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| fecha | DATE | PK | Día de producción y entrega |
| puntos_limite | INT | NOT NULL | Puntos disponibles para ese día (500 por defecto) |
| puntos_usados | INT | NOT NULL, DEFAULT 0, CHECK >= 0 | Puntos consumidos por los pedidos del día |

**Tabla `pedido`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_pedido | INT | PK, autoincremental | Identificador del pedido |
| id_cliente | INT | FK usuario, NOT NULL | Cliente dueño del pedido |
| id_creador | INT | FK usuario, NULL | Empleado o administrador que lo creó (pedidos personalizados) |
| tipo | VARCHAR(15) | NOT NULL, CHECK en (`normal`,`personalizado`) | Tipo de pedido |
| fecha_compra | TIMESTAMP | NOT NULL | Fecha y hora en que se registró la venta |
| fecha_entrega | DATE | FK capacidad_dia(fecha), NOT NULL | Día de entrega o retiro (desde 24 horas hasta 5 días después del pedido) |
| hora_entrega | TIME | NOT NULL | Hora de entrega o retiro (entre 07:00 y 20:00) |
| modalidad | VARCHAR(10) | NOT NULL, CHECK en (`domicilio`,`retiro`) | Modalidad de entrega (campo de texto, no es tabla) |
| direccion_entrega | VARCHAR(255) | NULL | Dirección (obligatoria solo a domicilio) |
| costo_domicilio | DECIMAL(10,2) | NOT NULL, DEFAULT 0 | 13 Bs a domicilio; 0 en retiro |
| total | DECIMAL(10,2) | NOT NULL, CHECK >= 0 | Total del pedido |
| puntos_total | INT | NOT NULL | Puntos consumidos por el pedido |
| estado | VARCHAR(25) | NOT NULL, CHECK en (`pendiente_pago`,`pagado`,`no_pagado`,`cancelado`,`reembolso_solicitado`,`reembolsado`,`entregado`) | Estado del pedido |
| limite_pago | TIMESTAMP | NOT NULL | Fin del plazo de 8 horas para pagar, cancelar o solicitar reembolso (fecha_compra + 8 horas) |
| listo | BOOLEAN | NOT NULL, DEFAULT false | Marca interna de pedido listo (no visible al cliente) |
| fecha_cancelacion | TIMESTAMP | NULL | Fecha de cancelación (para contar las cancelaciones del día) |

**Tabla `detalle_pedido`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_detalle | INT | PK, autoincremental | Identificador del detalle |
| id_pedido | INT | FK pedido, NOT NULL | Pedido al que pertenece |
| id_presentacion | INT | FK presentacion, NOT NULL | Presentación comprada |
| cantidad | INT | NOT NULL, CHECK > 0 | Cantidad comprada |
| precio_unitario | DECIMAL(10,2) | NOT NULL | Precio al momento de la compra |
| puntos_unitario | INT | NOT NULL | Puntos al momento de la compra |
| subtotal | DECIMAL(10,2) | NOT NULL | cantidad x precio_unitario |
| descripcion_personalizada | VARCHAR(255) | NULL | Descripción de la torta personalizada |

**Tabla `pago`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_pago | INT | PK, autoincremental | Identificador del pago |
| id_pedido | INT | FK pedido, UQ, NOT NULL | Pedido pagado |
| monto | DECIMAL(10,2) | NOT NULL | Monto que debe llegar por QR |
| comprobante_recibido | BOOLEAN | NOT NULL, DEFAULT false | Indica si llegó el comprobante por WhatsApp (opcional) |
| fecha_comprobante | TIMESTAMP | NULL | Fecha en que se registró el comprobante |
| estado | VARCHAR(15) | NOT NULL, CHECK en (`pendiente`,`verificado`,`no_llego`) | Estado del pago |
| fecha_verificacion | TIMESTAMP | NULL | Fecha y hora de la verificación |
| id_verificador | INT | FK usuario, NULL | Administrador que verificó |
| observacion | VARCHAR(255) | NULL | Aclaraciones (por ejemplo, monto distinto) |

**Tabla `reembolso`**

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| id_reembolso | INT | PK, autoincremental | Identificador del reembolso |
| id_pedido | INT | FK pedido, NOT NULL | Pedido reembolsado |
| monto | DECIMAL(10,2) | NOT NULL | Monto devuelto |
| estado | VARCHAR(15) | NOT NULL, CHECK en (`solicitado`,`realizado`) | Estado del reembolso |
| fecha_solicitud | TIMESTAMP | NOT NULL | Fecha de la solicitud |
| fecha_realizado | TIMESTAMP | NULL | Fecha en que se devolvió el dinero |
| id_gestor | INT | FK usuario, NULL | Administrador que gestionó el reembolso |
| observacion | VARCHAR(255) | NULL | Observaciones |

### 2.4 Índices recomendados

- `usuario(celular)` único.
- `pedido(id_cliente)`, `pedido(fecha_entrega)`, `pedido(estado, limite_pago)`, `pedido(id_cliente, fecha_cancelacion)`.
- `detalle_pedido(id_pedido)`, `presentacion(id_producto)`, `sancion(id_usuario, activa)`.

### 2.5 Datos iniciales (seed)

- Un usuario administrador inicial (celular y contraseña tomados de variables de entorno `SEED_ADMIN_CELULAR` y `SEED_ADMIN_CONTRASENA`, definidas en `.env.sample`).
- Productos de ejemplo por categoría (masitas, rollos, empanadas, pays, cupcakes, tortas 3 leches y torta personalizada) con presentaciones, precios y puntos de prueba. Las tortas tienen presentaciones por cantidad de personas. La torta personalizada tiene presentaciones con `precio = NULL`.
- Las filas de `capacidad_dia` se crean **bajo demanda** (al primer pedido o al configurar el límite) con `puntos_limite = 500`.

---

## 3. Reglas de negocio detalladas

### 3.1 Parámetros fijos del negocio (constantes en el código, no en la base de datos)

Centralizar en un único archivo (por ejemplo `backend/src/common/config/negocio.config.ts`) y exponer al frontend los que necesite mediante `GET /api/configuracion/publica`. Según RNF-06 estos parámetros quedan **fijos en el código**:

| Constante | Valor |
|---|---|
| Zona horaria del negocio | America/La_Paz (la hora del servidor es la única fuente de tiempo) |
| Horario de compra | Lunes a viernes, 09:00 a 18:00 |
| Horario de entrega y retiro | Todos los días, 07:00 a 20:00 |
| Anticipación mínima de la entrega | 24 horas exactas desde fecha_compra |
| Anticipación máxima de la entrega | 5 días |
| Costo de domicilio | 13 Bs |
| Plazo para pagar, cancelar o solicitar reembolso | 8 horas desde fecha_compra |
| Suspensión por pago no recibido | 7 días |
| Suspensión por 2 cancelaciones en el mismo día | 24 horas |
| Horario de atención de reembolsos | 09:00 a 18:00 |
| Límite diario de puntos por defecto | 500 (editable por el administrador desde el sistema, por día) |
| Los puntos por presentación | Se editan desde el sistema (campo `presentacion.puntos`) |

### 3.2 Reglas del negocio (RN-01 a RN-34, versión final)

**Registro y cuentas**

- **RN-01.** Los pedidos solo se realizan mediante la aplicación web y únicamente para clientes registrados; no existe atención presencial ni venta sin registro. Los pedidos personalizados los crea el empleado a nombre de un cliente registrado.
- **RN-02.** El registro público es solo para clientes y requiere número de celular y contraseña. En el primer ingreso se pide obligatoriamente el nombre completo. No se solicita correo electrónico.
- **RN-03.** El número de celular es único. Si ya existe, se muestra un mensaje indicando que ya está registrado y que, si olvidó su contraseña, debe escribir a soporte de Miskila.
- **RN-04.** Las cuentas de empleado y de administrador las crea Miskila; no existe registro público para esos roles.

**Horarios, fechas y entrega**

- **RN-05.** Los pedidos se realizan de lunes a viernes de 9:00 a 18:00, incluidos los personalizados. Fuera de ese horario el catálogo se puede ver, pero la compra está deshabilitada.
- **RN-06.** La entrega o el retiro debe programarse con un mínimo de 24 horas exactas desde el momento del pedido y hasta 5 días hacia adelante. Ejemplo: si el pedido se hace el lunes a las 17:00, lo más pronto que se puede elegir es el martes a las 17:00. No se puede elegir el mismo día.
- **RN-07.** Las entregas a domicilio y los retiros se realizan todos los días, de 7:00 a 20:00.
- **RN-08.** El cliente elige al hacer el pedido entre domicilio o retiro. El domicilio cuesta 13 Bs en toda la ciudad y se suma al total. El retiro no tiene costo y la dirección del lugar de retiro (el área de producción de Miskila) la envía Miskila al cliente.

**Productos y capacidad**

- **RN-09.** Los productos se elaboran por pedido; no se maneja una tabla de ingredientes ni un control de insumos. **No existe stock de inventario**: la capacidad se controla solo con puntos.
- **RN-10.** Cada producto o presentación tiene un valor en puntos acorde con la capacidad de producción de Miskila. Cada día tiene un límite de puntos configurable. Los puntos son de uso interno: solo los ven el administrador y los empleados.
- **RN-11.** Los puntos se descuentan del día de entrega en el momento en que el cliente presiona Comprar, y se devuelven si el pedido se cancela o si el administrador marca "No llegó el pago". Si los puntos no alcanzan, se muestra un mensaje al cliente (por ejemplo, que ya no hay cupo para ese tipo de producto, que solo quedan unidades de productos pequeños o que la fecha está agotada) y se recomienda elegir otro día.
- **RN-12.** Si el pedido supera la capacidad máxima del día, se bloquea la compra y se muestra un mensaje indicando que, si desea más, se contacte con Miskila por WhatsApp.
- **RN-13.** Las tortas se muestran al cliente por tamaño según la cantidad de personas.
- **RN-14.** El administrador puede pausar productos.

**Pago, verificación y sanciones**

- **RN-15.** El pago es únicamente por QR; el QR es el mismo para todos los clientes y no existe pago en efectivo.
- **RN-16.** La venta se registra al presionar Comprar: se muestra el QR y se descuentan los puntos. No hay cronómetro; se muestra el mensaje: "Realiza tu pago lo antes posible. Tienes 8 horas desde tu pedido para pagar, cancelar o solicitar reembolso. Pasado ese tiempo sin recibir tu pago, tu cuenta se suspenderá por 7 días."
- **RN-17.** El comprobante por WhatsApp es opcional; lo que cuenta es que el dinero llegue. El administrador verifica en su cuenta que el dinero llegó, de quién es y que el monto sea correcto, y marca el pedido como verificado.
- **RN-18.** Si el monto es incorrecto, se aclara con el cliente por WhatsApp.
- **RN-19.** El cliente tiene 8 horas desde que registra la compra para que su pago llegue. Si pasado ese tiempo el administrador no ve el pago, marca "No llegó el pago": se liberan los puntos y la cuenta se suspende por 7 días. Los puntos no se liberan automáticamente, solo cuando el administrador marca el pedido. El panel del administrador muestra siempre primero los pedidos por confirmar, y el administrador revisa los pedidos también fuera del horario de compra.
- **RN-20.** Si el pago llega después de las 8 horas, el administrador puede reactivar el pedido (si todavía hay puntos) y levantar la suspensión.
- **RN-21.** Si un cliente envía un comprobante falso (el pago no llega), su cuenta se banea de forma permanente y no podrá registrarse de nuevo con el mismo número.
- **RN-22.** Un cliente suspendido no puede comprar; solo puede ver sus pedidos anteriores o contactar a soporte.
- **RN-23.** Un pedido ya pagado y verificado sigue en pie aunque la cuenta del cliente sea suspendida o baneada después.
- **RN-24.** Los pedidos pendientes que superan las 8 horas sin verificar se resaltan en rojo en el panel del administrador.

**Cancelaciones y reembolsos**

- **RN-25.** El cliente puede cancelar su pedido mientras el pago no esté verificado y no hayan pasado 8 horas desde la compra; los puntos vuelven al día. Si el cliente ya pagó, el administrador primero verifica el pago y luego el cliente puede solicitar el reembolso (RN-26).
- **RN-26.** El reembolso solo se habilita cuando el administrador verificó que el pago llegó, y únicamente dentro de las 8 horas desde la compra. El pedido pasa a "reembolso solicitado" y luego a "reembolsado" cuando el administrador devuelve el dinero. Pasadas las 8 horas, no se puede cancelar ni solicitar reembolso.
- **RN-27.** Los reembolsos se atienden solo de 9:00 a 18:00. Si la solicitud entra fuera de horario, se gestiona a primera hora del día siguiente.
- **RN-28.** Si un cliente cancela dos pedidos en el mismo día, su cuenta se suspende por 24 horas. Los reembolsos no cuentan como cancelación.

**Estados, pedidos personalizados y reportes**

- **RN-29.** El cliente ve su historial de compras con los estados pendiente, no pagado, pagado, cancelado, reembolso solicitado, reembolsado y entregado, y un mensaje del tipo "Tu pedido estará listo en X", donde X es el tiempo restante hasta la fecha y hora de entrega elegidas. Las marcas internas como "listo" son solo para el administrador y los empleados.
- **RN-30.** El empleado y el administrador pueden marcar un pedido como entregado.
- **RN-31.** Los pedidos personalizados tienen el mismo trato que cualquier otro producto (horario, 24 horas, plazo de 8 horas y puntos); solo cambia que los crea el empleado, porque el cliente debe indicar lo que quiere. El precio se dialoga con el cliente por WhatsApp y se registra quién creó el pedido.
- **RN-32.** Si hacen falta repartidores adicionales, Miskila les paga y lo gestiona el administrador; esa tarifa se maneja aparte del sistema (no se programa).
- **RN-33.** No se emite factura; el sistema solo presenta los detalles de la venta en una sección aparte.
- **RN-34.** El reporte muestra el total cobrado, los reembolsos y el neto.

### 3.3 Cálculos y validaciones al registrar una compra (RF-09 a RF-15)

Todo en **una sola transacción** de base de datos. El descuento de puntos usa bloqueo pesimista (`SELECT ... FOR UPDATE`) sobre la fila de `capacidad_dia` para que dos compras simultáneas no superen la capacidad (RNF-03). Orden de validaciones:

1. Usuario autenticado con rol `cliente`, estado `activo` y con `nombre_completo` completado. Si está suspendido o baneado, rechazar (RN-22).
2. Horario de compra: lunes a viernes, 09:00 a 18:00 hora del servidor (RN-05).
3. Carrito no vacío; cada presentación existe y está `activa`; su producto no está `pausado` (RN-14); cantidades enteras mayores a 0.
4. Modalidad `domicilio` o `retiro`. Si es `domicilio`, `direccionEntrega` es obligatoria.
5. Fecha y hora de entrega (RN-06, RN-07): `fechaEntrega + horaEntrega >= ahora + 24 horas exactas`, `fechaEntrega <= fechaDeHoy + 5 días`, hora entre 07:00 y 20:00.
6. Se crea la fila de `capacidad_dia` de `fechaEntrega` si no existe (`puntos_limite = 500`).
7. Cálculos:
   - `puntos_unitario = presentacion.puntos` y `precio_unitario = presentacion.precio` (se guardan como foto del momento).
   - `subtotal = cantidad × precio_unitario`.
   - `puntos_total = Σ (cantidad × puntos_unitario)`.
   - `costo_domicilio = 13` si es domicilio, `0` si es retiro.
   - `total = Σ subtotal + costo_domicilio`.
8. Capacidad:
   - Si `puntos_total > puntos_limite` del día, rechazar con el mensaje de contactar a Miskila por WhatsApp (RN-12, error `PEDIDO_EXCEDE_CAPACIDAD`).
   - Si `puntos_usados + puntos_total > puntos_limite`, rechazar con el mensaje de cupo que corresponda (RN-11): no quedan puntos para esa fecha o solo cabe una presentación pequeña (ver 3.9 para el algoritmo confirmado).
9. Si todo pasa: insertar `pedido` (`estado = pendiente_pago`, `limite_pago = fecha_compra + 8 horas`, `listo = false`), sus `detalle_pedido` y el `pago` (`estado = pendiente`, `monto = total`), y hacer `puntos_usados += puntos_total`.
10. Responder con el pedido creado para mostrar la pantalla de pago por QR (P-07) con el mensaje de las 8 horas.

### 3.4 Pago y verificación

- El administrador **verifica** un pedido en `pendiente_pago`: `pago.estado = verificado`, se guarda `id_verificador`, `fecha_verificacion` y `observacion`; el comprobante es **opcional** (`comprobante_recibido` y `fecha_comprobante` se registran solo si el administrador marca la casilla); `pedido.estado = pagado`.
- Se puede verificar con o sin comprobante. Lo que cuenta es que el dinero llegó.
- Si el monto es incorrecto, no se verifica: se aclara por WhatsApp (fuera del sistema) y se puede dejar una `observacion`.
- **"No llegó el pago":** solo es válido si `ahora > limite_pago` y el pedido sigue en `pendiente_pago`. Efecto: `pago.estado = no_llego`, `pedido.estado = no_pagado`, se devuelven los puntos al día (`puntos_usados -= puntos_total`), se crea una sanción `suspension` de 7 días (`id_pedido`, `id_administrador`, `motivo`) y `usuario.estado = suspendido`. **No es automático:** solo ocurre cuando el administrador lo marca.
- **Reactivar pedido** (pago tardío, RN-20): solo desde `no_pagado`. Requiere puntos disponibles en `capacidad_dia` de `fecha_entrega` (si no hay, rechazar). Efecto: se vuelven a descontar los puntos, `pedido.estado = pagado`, `pago.estado = verificado`, se desactiva la sanción de ese pedido (`activa = false`) y `usuario.estado = activo` si no tiene otras sanciones activas.
- **Comprobante falso (RN-21):** el administrador puede **banear** (sanción `baneo`, `fecha_fin = NULL`, `usuario.estado = baneado`). El celular queda registrado (es UQ), por lo que no puede registrarse otra vez con ese número.
- Los pedidos pendientes que superan `limite_pago` se resaltan en rojo (RN-24).

### 3.5 Cancelaciones y reembolsos

- **Cancelar (RN-25):** solo cliente dueño; `estado = pendiente_pago` y `ahora <= limite_pago`. Efecto: `estado = cancelado`, `fecha_cancelacion = ahora`, puntos devueltos al día.
- **Dos cancelaciones el mismo día (RN-28):** después de cancelar, si el cliente tiene 2 o más pedidos con `fecha_cancelacion` en el día de hoy (hora del servidor), el sistema crea una sanción `suspension` de 24 horas (`id_administrador = NULL`) y `usuario.estado = suspendido`. Los reembolsos **no** cuentan.
- **Solicitar reembolso (RN-26):** solo cliente dueño; `estado = pagado` (pago verificado) y `ahora <= limite_pago`. Efecto: `pedido.estado = reembolso_solicitado`, se crea `reembolso` (`estado = solicitado`, `monto = total`, `fecha_solicitud = ahora`).
- **Atención de reembolsos (RN-27):** de 9:00 a 18:00. Si la solicitud entra fuera de ese horario, la respuesta incluye el aviso "se atenderá a primera hora del día siguiente".
- **Registrar reembolso realizado:** solo administrador; `reembolso.estado = realizado`, `fecha_realizado = ahora`, `id_gestor`; `pedido.estado = reembolsado`.
- Pasadas las 8 horas desde `fecha_compra` no se puede cancelar ni solicitar reembolso (mensaje: "Ya pasaron 8 horas desde tu compra, por lo que no se puede cancelar ni solicitar reembolso.").
- **Ya no existe** el cambio de domicilio a retiro con reembolso de 13 Bs: la modalidad se elige una sola vez al comprar.

### 3.6 Sanciones y estado de la cuenta

| Sanción | Cuándo | Duración | Quién la aplica |
|---|---|---|---|
| Suspensión | El pago no llegó en 8 horas | 7 días | Administrador ("No llegó el pago") |
| Suspensión | 2 cancelaciones el mismo día | 24 horas | Sistema (automática) |
| Baneo | Comprobante falso | Permanente | Administrador |

- El administrador también puede **levantar** una suspensión manualmente.
- Un cliente suspendido o baneado: solo puede ver sus pedidos anteriores y contactar a soporte por WhatsApp (pantalla P-10). No puede comprar.
- **Vencimiento de suspensiones:** cuando `fecha_fin < ahora`, la sanción pasa a `activa = false` y `usuario.estado = activo`. Implementar con una verificación al iniciar sesión y en cada petición de un cliente suspendido (o con `@nestjs/schedule`).
- RN-23: un pedido ya pagado y verificado sigue en pie aunque la cuenta se suspenda o banee después.

### 3.7 Requerimientos funcionales (RF-01 a RF-32)

**Usuarios**
- RF-01. Registro de clientes con número de celular y contraseña.
- RF-02. Solicitar el nombre completo en el primer ingreso del cliente.
- RF-03. Iniciar y cerrar sesión para todos los roles.
- RF-04. El administrador crea cuentas de empleado y de administrador.
- RF-05. El administrador consulta clientes y sus pedidos (nombre, celular y detalle).

**Catálogo**
- RF-06. Mostrar el catálogo con descripción, imagen, precio y presentaciones (las tortas por tamaño y cantidad de personas, cada una con su propia descripción).
- RF-07. El administrador crea, edita y pausa productos y presentaciones, y define sus puntos.

**Pedidos**
- RF-08. El cliente arma un carrito con productos y cantidades.
- RF-09. Elegir modalidad (domicilio o retiro), fecha y hora de entrega, con un mínimo de 24 horas exactas desde el pedido y un máximo de 5 días.
- RF-10. Deshabilitar la compra fuera de lunes a viernes de 9:00 a 18:00.
- RF-11. Validar la capacidad diaria y mostrar el mensaje correspondiente si no hay cupo.
- RF-12. Registrar la venta al presionar Comprar y descontar los puntos del día.
- RF-13. Mostrar el QR de pago (el mismo para todos los clientes) y el mensaje del plazo de 8 horas.
- RF-14. Calcular el total, sumando 13 Bs si es a domicilio.
- RF-15. Bloquear los pedidos que superen la capacidad diaria y mostrar el mensaje para contactar a Miskila por WhatsApp.
- RF-16. Mostrar al cliente su historial con los estados de RN-29 y el detalle de cada pedido.
- RF-17. El empleado y el administrador crean pedidos personalizados, registrando quién los creó.

**Pagos**
- RF-18. El administrador verifica el pago de un pedido; el comprobante es opcional.
- RF-19. Marcar "No llegó el pago": libera los puntos y suspende la cuenta 7 días.
- RF-20. Reactivar un pedido con pago tardío si aún hay puntos disponibles.
- RF-21. Mostrar primero los pedidos por confirmar y resaltar en rojo los que superen las 8 horas.

**Cancelaciones y reembolsos**
- RF-22. El cliente cancela mientras el pago no esté verificado y no hayan pasado 8 horas desde la compra; los puntos vuelven al día.
- RF-23. El cliente solicita reembolso solo con pago verificado y dentro de las 8 horas; el administrador lo registra de 9:00 a 18:00.
- RF-24. Suspender la cuenta por 24 horas tras 2 cancelaciones el mismo día.

**Sanciones**
- RF-25. Suspender por 7 días y permitir al administrador levantar la suspensión.
- RF-26. Banear de forma permanente por comprobante falso e impedir un nuevo registro con el mismo número.
- RF-27. El cliente suspendido solo puede ver sus pedidos anteriores y contactar a soporte.

**Capacidad y entregas**
- RF-28. Configurar el límite de puntos por día y consultar puntos usados y disponibles (solo administrador y empleados).
- RF-29. Marcar un pedido como listo (marca interna) y como entregado.
- RF-30. Mostrar la lista de pedidos al empleado y al administrador.

**Reportes**
- RF-31. Reporte de total cobrado, reembolsos y neto.
- RF-32. Detalle de cada venta en una sección aparte.

### 3.8 Requerimientos no funcionales (RNF-01 a RNF-10)

- RNF-01 Usabilidad: interfaz sencilla y adaptable a pantallas de celular (diseño mobile-first).
- RNF-02 Seguridad: contraseñas cifradas (bcrypt) y control de acceso a cada función según el rol.
- RNF-03 Integridad: el descuento y la liberación de puntos son operaciones atómicas (transacción + bloqueo), para que dos compras simultáneas no superen la capacidad del día.
- RNF-04 Disponibilidad: el catálogo está disponible todos los días; la compra se restringe solo por las reglas de horario.
- RNF-05 Rendimiento: las operaciones habituales (catálogo, comprar, verificar pago) responden en pocos segundos.
- RNF-06 Mantenibilidad: el sistema se organiza en capas y mantiene los parámetros fijos del negocio (costo de domicilio, horarios y plazos de 8 horas y de 7 días) en un solo lugar del código. Los puntos por presentación y el límite diario los edita el administrador desde el sistema.
- RNF-07 Trazabilidad: registrar quién verifica un pago, quién crea un pedido personalizado y quién aplica o levanta una sanción (o si la aplicó el sistema).
- RNF-08 Confiabilidad de tiempos: los plazos (24 horas, 8 horas y suspensiones) se calculan con la hora del servidor, no con la del dispositivo del cliente.
- RNF-09 Privacidad: solo se solicitan los datos mínimos (celular, nombre completo y contraseña); no se pide correo electrónico.
- RNF-10 Compatibilidad: funciona en los navegadores web modernos.

### 3.9 Supuestos de implementación confirmados

Donde el diseño no definió algo, se establecen las siguientes decisiones confirmadas por el usuario:

1. **Convención de nombres:** se respetan los nombres y tablas definidos en este archivo; las propiedades TypeScript usan camelCase y se mapean con `@Column({ name })` a las columnas `snake_case` de la sección 2. Se adopta el estilo del proyecto de ejemplo cuando no contradice este diseño.
2. **Fila de `pago`:** se crea al registrar la compra con `estado = pendiente` y `monto = total` (así el panel de verificación ya tiene el monto esperado).
3. **Horario de compra:** de 09:00 a 17:59 (la hora 18:00 exacta ya no permite comprar).
4. **Algoritmo de mensajes de cupo (RN-11):** disponibles = límite − usados. Si disponibles ≤ 0 → "Nos quedamos sin manos para esta fecha. Vuelve mañana a comprar." Si el pedido no cabe y alguna presentación del carrito tiene puntos ≤ disponibles → "Solo puedes escoger productos más pequeños. Si quieres más, contacta a Miskila a través de WhatsApp." No se utiliza un tercer mensaje: los productos se elaboran bajo pedido y solo se aceptan cuando existen puntos disponibles.
5. **Devolución de puntos en reembolso:** al solicitar el reembolso (pedido pagado → reembolso solicitado) los puntos del día también se devuelven.
6. **Reembolsos fuera de horario:** el cliente puede solicitarlos en cualquier momento dentro de las 8 horas (se le informa que se atiende a primera hora del día siguiente); el endpoint del administrador no se bloquea por horario.
7. **Reportes:** el rango de fechas filtra por `fecha_compra` del pedido. Total cobrado = suma de `total` de pedidos cuyo pago fue verificado (estados `pagado`, `entregado`, `reembolso_solicitado`, `reembolsado`). Reembolsos = suma de `monto` de reembolsos con `estado = realizado` de esos pedidos. Neto = cobrado − reembolsos.
8. **Cliente que paga y cancela antes de la verificación:** no se crea un flujo especial. La pantalla P-09 muestra un aviso antes de confirmar la cancelación: "Si ya pagaste, espera a que verifiquemos tu pago y luego solicita el reembolso."
9. **QR y WhatsApp:** se utilizará la imagen QR enviada por el usuario en `frontend/public/images/qr-miskila.png`. El enlace de WhatsApp del negocio es `https://wa.link/m0juem`.
10. **Pedido personalizado:** el empleado indica el precio en la petición (porque `presentacion.precio` es NULL en esas presentaciones) y la `descripcionPersonalizada`. El cliente paga desde P-09, que muestra el QR mientras el pedido esté `pendiente_pago`.
11. **Estado `no_pagado` visible al cliente** como "No pagado".
12. **Tamaños de torta:** una torta es un solo producto con varias presentaciones por tamaño; cada presentación guarda su propia descripción, precio y puntos. La imagen se mantiene en el producto y es compartida por todos sus tamaños.

---

## 4. Flujos de usuario y estados del pedido

### 4.1 Estados del pedido

| Estado (código) | Descripción | Visible para el cliente como |
|---|---|---|
| `pendiente_pago` | El cliente presionó Comprar | Pendiente |
| `pagado` | El administrador confirmó que el dinero llegó | Pagado |
| `no_pagado` | Pasaron 8 horas y el administrador marcó "No llegó el pago": se liberan los puntos y se suspende la cuenta | No pagado |
| `cancelado` | El cliente canceló antes de que el pago fuera verificado; los puntos vuelven al día | Cancelado |
| `reembolso_solicitado` | El cliente solicitó el reembolso con el pago ya verificado y espera la devolución | Reembolso solicitado |
| `reembolsado` | El administrador registró la devolución del dinero | Reembolsado |
| `entregado` | El pedido fue entregado (a domicilio o en retiro) | Entregado |

**Transiciones permitidas (todas las demás se rechazan):**

```
pendiente_pago  -> pagado                (admin verifica el pago)
pendiente_pago  -> no_pagado             (pasaron 8 horas; admin marca "No llegó el pago")
pendiente_pago  -> cancelado             (cliente cancela dentro de las 8 horas)
no_pagado       -> pagado                (pago tardío; admin reactiva el pedido si hay puntos)
pagado          -> reembolso_solicitado  (cliente lo solicita dentro de las 8 horas desde la compra)
reembolso_solicitado -> reembolsado      (admin registra el reembolso)
pagado          -> entregado             (empleado o admin marca la entrega)
```

La marca interna `listo` (booleano) **no es un estado**: solo la ven el administrador y los empleados.

### 4.2 Flujo del cliente (de punta a punta)

1. Entra al catálogo (P-01) sin iniciar sesión. Puede ver productos, precios, imágenes y presentaciones. Fuera del horario de compra los botones de compra están deshabilitados con el aviso del horario. Los productos pausados no se pueden comprar.
2. Se registra (P-02: celular, contraseña, confirmación) o inicia sesión (P-03). Si el celular ya existe, se le avisa que contacte a soporte si olvidó su contraseña.
3. En su primer ingreso completa el nombre completo (P-04, obligatorio).
4. Abre un producto (P-05), elige presentación (tortas por cantidad de personas) y cantidad, y lo agrega al carrito.
5. En el carrito (P-06) elige modalidad (domicilio o retiro), fecha y hora de entrega (mínimo 24 horas exactas, máximo 5 días) y, si es domicilio, la dirección. Ve el total (más 13 Bs si es domicilio) y presiona **Comprar**.
6. El sistema valida horario, cuenta y capacidad:
   - Sin cupo: mensaje correspondiente y recomendación de elegir otro día.
   - Pedido que supera la capacidad máxima del día: Comprar bloqueado y mensaje para contactar a Miskila por WhatsApp.
   - Todo bien: registra el pedido (`pendiente_pago`), descuenta los puntos y muestra la pantalla de pago por QR (P-07) con el mensaje de las 8 horas. No hay cronómetro.
7. El cliente paga por QR lo antes posible. Puede enviar el comprobante por WhatsApp (opcional).
8. El administrador verifica el pago y el pedido pasa a `pagado`.
9. Dentro de las 8 horas desde la compra el cliente puede:
   - Cancelar (si el pago no está verificado) → `cancelado`, puntos devueltos.
   - Solicitar reembolso (si el pago está verificado) → `reembolso_solicitado` → el admin registra el reembolso → `reembolsado`.
10. Si en 8 horas no llega el pago, el administrador marca "No llegó el pago": el pedido pasa a `no_pagado` y la cuenta se suspende 7 días.
11. Si cancela dos pedidos el mismo día, su cuenta se suspende 24 horas.
12. El cliente sigue su pedido en Mis pedidos (P-08) y Detalle (P-09), donde ve el estado y el mensaje "Tu pedido estará listo en X".
13. Se elabora el pedido (marca interna `listo`) y se entrega a domicilio o en retiro → `entregado`.

### 4.3 Flujo del empleado

- Entra al panel de pedidos (P-11), ve la lista, filtra por fecha y estado.
- Crea pedidos personalizados (P-13) a nombre de un cliente registrado (se busca por celular).
- Consulta los puntos del día (P-14).
- Marca pedidos como **listos** (marca interna) y como **entregados**.

### 4.4 Flujo del administrador

- Panel de pedidos (P-11): ve **primero** los pedidos por confirmar; los que superan las 8 horas aparecen en rojo.
- Verificación de pago (P-12): verifica con o sin comprobante, marca "No llegó el pago", reactiva un pedido con pago tardío, o aplica baneo por comprobante falso.
- Gestiona reembolsos (P-15), productos y presentaciones (P-16), capacidad diaria (P-17), clientes, sanciones y usuarios (P-18) y reportes (P-19).
- Crea cuentas de empleado y de administrador.

### 4.5 Diagrama de secuencia: compra

1. El cliente arma su carrito, elige modalidad, fecha y hora de entrega, y presiona Comprar.
2. El sistema valida el horario, el estado de la cuenta y la capacidad del día en la base de datos.
3. El sistema registra el pedido (estado pendiente de pago) y descuenta los puntos.
4. El sistema muestra al cliente el QR y el mensaje de las 8 horas.
5. El cliente paga por QR; el comprobante por WhatsApp es opcional.
6. El administrador comprueba que el dinero llegó y verifica el pago.
7. El sistema cambia el estado del pedido a pagado.

### 4.6 Diagrama de actividades: verificación de pagos del administrador

1. Inicio: el administrador abre la lista de pedidos por confirmar (se muestran primero).
2. ¿Llegó el dinero?
   - Sí: ¿el monto es correcto?
     - Sí: marca el pedido como verificado.
     - No: aclara con el cliente por WhatsApp.
   - No: ¿pasaron 8 horas desde la compra?
     - Sí: marca "No llegó el pago", se liberan los puntos y se suspende la cuenta 7 días.
     - No: el pedido sigue pendiente.
3. Fin.

### 4.7 Casos de uso

| ID | Caso de uso | Actores |
|---|---|---|
| CU-01 | Registrarse | Cliente |
| CU-02 | Iniciar sesión | Cliente, Empleado, Administrador |
| CU-03 | Consultar catálogo | Cliente |
| CU-04 | Armar pedido (carrito, modalidad, fecha y hora) | Cliente |
| CU-05 | Realizar compra | Cliente |
| CU-06 | Consultar historial y detalle de pedidos | Cliente |
| CU-07 | Cancelar pedido / solicitar reembolso | Cliente |
| CU-08 | Consultar lista de pedidos | Empleado, Administrador |
| CU-09 | Crear pedido personalizado | Empleado, Administrador |
| CU-10 | Consultar puntos del día | Empleado, Administrador |
| CU-11 | Marcar pedido como listo | Empleado, Administrador |
| CU-12 | Marcar pedido como entregado | Empleado, Administrador |
| CU-13 | Verificar pago | Administrador |
| CU-14 | Marcar "No llegó el pago" | Administrador |
| CU-15 | Reactivar pedido por pago tardío | Administrador |
| CU-16 | Gestionar reembolsos | Administrador |
| CU-17 | Gestionar sanciones (suspender, banear, levantar) | Administrador |
| CU-18 | Gestionar productos y presentaciones | Administrador |
| CU-19 | Gestionar capacidad diaria | Administrador |
| CU-20 | Gestionar usuarios y consultar clientes | Administrador |
| CU-21 | Generar reportes de ventas | Administrador |

---

## 5. Endpoints de la API y vistas/componentes de Vue.js

### 5.1 Convenciones de la API

- Prefijo global `/api`. Cuerpos y respuestas JSON con propiedades en **camelCase**.
- Autenticación `Authorization: Bearer <accessToken>`. Rutas públicas con `@AuthPublic()`.
- Códigos HTTP: 200/201 éxito, 400 validación, 401 sin sesión, 403 sin permiso o cuenta suspendida/baneada, 404 no existe, 409 conflicto de estado, 422 regla de negocio.
- Errores de negocio con cuerpo `{ "statusCode": 422, "codigo": "NOMBRE_DEL_CODIGO", "message": "Texto para el usuario" }`.
- Los listados usan `PaginationQueryDto` (`limit`, `offset`).
- Por rol: **P** = público, **C** = cliente, **E** = empleado, **A** = administrador.

### 5.2 Endpoints

**Autenticación y cuenta**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | P | Registro de cliente (`celular`, `contrasena`). Error `CELULAR_YA_REGISTRADO` si existe |
| POST | `/api/auth/login` | P | Inicio de sesión (`celular`, `contrasena`) → `accessToken` y datos del usuario (incluye `rol`, `estado`, `nombreCompleto`) |
| GET | `/api/auth/me` | C/E/A | Datos del usuario autenticado |
| PATCH | `/api/auth/nombre` | C | Completa el nombre completo (primer ingreso) |

**Configuración y capacidad pública**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/configuracion/publica` | P | Costo de domicilio, horarios de compra y entrega, plazos y si la compra está abierta ahora, más la hora actual del servidor |
| GET | `/api/capacidad/disponibilidad?desde=&hasta=` | C | Por fecha solo `disponible: true/false` (sin mostrar puntos) para deshabilitar fechas agotadas en el calendario |

**Catálogo**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/productos?categoria=` | P | Catálogo con presentaciones activas (incluye indicador `pausado`) |
| GET | `/api/productos/:id` | P | Detalle de producto con presentaciones |
| POST | `/api/productos` | A | Crear producto con presentaciones iniciales (nombre, descripción, personas, precio y puntos por tamaño) |
| PATCH | `/api/productos/:id` | A | Editar producto |
| PATCH | `/api/productos/:id/pausar` | A | Pausar producto |
| PATCH | `/api/productos/:id/reactivar` | A | Reactivar producto |
| POST | `/api/productos/:id/presentaciones` | A | Crear presentación (nombre, descripción, cantidadPersonas, precio y puntos) |
| PATCH | `/api/presentaciones/:id` | A | Editar presentación (incluye descripción, puntos y `activa`) |

**Pedidos del cliente**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/pedidos` | C | Comprar (ver 3.3). Body: `modalidad`, `direccionEntrega?`, `fechaEntrega`, `horaEntrega`, `detalles: [{ idPresentacion, cantidad }]` |
| GET | `/api/pedidos/mis` | C (también suspendido) | Historial del cliente con estado visible y mensaje de tiempo |
| GET | `/api/pedidos/mis/:id` | C (también suspendido) | Detalle del pedido (sin puntos ni marca `listo`) |
| POST | `/api/pedidos/:id/cancelar` | C | Cancelar (ver 3.5) |
| POST | `/api/pedidos/:id/reembolso` | C | Solicitar reembolso (ver 3.5) |

**Pedidos del personal**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/pedidos?fechaEntrega=&estado=` | E/A | Lista de pedidos: primero los pendientes de verificar (por `limitePago` ascendente), luego por fecha y hora de entrega. Incluye tiempo restante, marca `listo` y puntos |
| GET | `/api/pedidos/:id` | E/A | Detalle completo |
| POST | `/api/pedidos/personalizado` | E/A | Crear pedido personalizado (`idCliente` o `celularCliente`, `descripcionPersonalizada`, `idPresentacion`, `precio`, `fechaEntrega`, `horaEntrega`, `modalidad`, `direccionEntrega?`). Registra `idCreador` |
| PATCH | `/api/pedidos/:id/listo` | E/A | Marca interna "listo" |
| PATCH | `/api/pedidos/:id/entregado` | E/A | Marca como entregado (solo desde `pagado`) |

**Pagos y reembolsos (administrador)**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/api/pedidos/:id/pago/verificar` | A | Verifica el pago. Body: `comprobanteRecibido?`, `observacion?` |
| POST | `/api/pedidos/:id/pago/no-llego` | A | Marca "No llegó el pago" (solo si pasó `limitePago`) |
| POST | `/api/pedidos/:id/reactivar` | A | Reactiva un pedido con pago tardío (si hay puntos) y levanta la suspensión |
| GET | `/api/reembolsos?estado=` | A | Lista de reembolsos |
| POST | `/api/reembolsos/:id/realizar` | A | Registra el reembolso realizado |

**Capacidad (interno)**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/capacidad?desde=&hasta=` | E/A | Puntos de cada fecha: límite, usados y disponibles |
| PUT | `/api/capacidad/:fecha` | A | Configura el límite de puntos del día (`puntosLimite`) |

**Usuarios y sanciones (administrador)**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/usuarios?buscar=&rol=` | E/A | Buscar clientes por nombre o celular y ver el estado de su cuenta. El empleado solo recibe clientes; el administrador puede filtrar todos los roles. |
| GET | `/api/usuarios/:id` | A | Detalle del usuario |
| GET | `/api/usuarios/:id/pedidos` | E/A | Historial de pedidos del cliente; el empleado solo puede consultar clientes. |
| POST | `/api/usuarios` | A | Crear cuenta de empleado o administrador |
| POST | `/api/usuarios/:id/suspender` | A | Suspensión de 7 días (`motivo`) |
| POST | `/api/usuarios/:id/banear` | A | Baneo permanente por comprobante falso (`motivo`, `idPedido?`) |
| POST | `/api/usuarios/:id/levantar-suspension` | A | Levanta la suspensión activa |

**Reportes (administrador)**

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/reportes/ventas?desde=&hasta=` | A | R-01: `totalCobrado`, `totalReembolsos`, `neto` |
| GET | `/api/reportes/ventas/detalle?desde=&hasta=&estado=&idCliente=` | A | R-02: detalle por pedido |

### 5.3 Códigos de error de negocio

| Código | Cuándo | Mensaje al usuario |
|---|---|---|
| `CELULAR_YA_REGISTRADO` | Registro con celular existente | Este número ya está registrado. Si olvidaste tu contraseña, escribe a soporte de Miskila. |
| `FUERA_DE_HORARIO_COMPRA` | Compra fuera de lunes a viernes 9:00 a 18:00 | Las compras se realizan de lunes a viernes de 9:00 a 18:00. |
| `CUENTA_SUSPENDIDA` | Compra con cuenta suspendida o baneada | Tu cuenta está suspendida. Puedes ver tus pedidos anteriores o contactar a soporte. |
| `NOMBRE_PENDIENTE` | Compra sin nombre completo | Completa tu nombre para continuar. |
| `FECHA_ENTREGA_INVALIDA` | Fecha u hora fuera de rango (menos de 24 horas, más de 5 días, fuera de 7:00 a 20:00) | La fecha u hora de entrega elegida no es válida. |
| `PRODUCTO_NO_DISPONIBLE` | Presentación inactiva o producto pausado | Este producto no está disponible por ahora. |
| `PEDIDO_EXCEDE_CAPACIDAD` | Puntos del pedido mayores al límite del día | Tu pedido es muy grande para hacerlo desde la página. Si deseas más, contacta a Miskila por WhatsApp. |
| `FECHA_AGOTADA` | Disponibles ≤ 0 | Nos quedamos sin manos para esta fecha. Vuelve mañana a comprar. |
| `SOLO_PRODUCTOS_PEQUENOS` | No cabe el pedido pero sí productos pequeños | Solo puedes escoger productos más pequeños. Si quieres más, contacta a Miskila a través de WhatsApp. |
| `PLAZO_VENCIDO` | Cancelar o reembolsar pasadas 8 horas | Ya pasaron 8 horas desde tu compra, por lo que no se puede cancelar ni solicitar reembolso. |
| `ESTADO_INVALIDO` | Transición no permitida | Esta acción no está permitida para el estado actual del pedido. |
| `PAGO_NO_VERIFICADO` | Reembolso sin pago verificado | El reembolso solo se habilita cuando el pago fue verificado. |
| `PLAZO_NO_VENCIDO` | "No llegó el pago" antes de las 8 horas | Aún no pasaron 8 horas desde la compra. |
| `SIN_PUNTOS_PARA_REACTIVAR` | Reactivar sin puntos disponibles | No hay puntos disponibles en la fecha de entrega para reactivar el pedido. |
| `CUENTA_SUSPENDIDA_CANCELACIONES` | Se aplica la suspensión de 24 horas | Cancelaste dos pedidos hoy. Tu cuenta está suspendida por 24 horas. Puedes ver tus pedidos anteriores o contactar a soporte. |

### 5.4 Vistas y componentes de Vue.js

**Router (`src/router/index.ts`)** con guardias por rol (leer el rol del store). Un cliente suspendido o baneado es redirigido a P-10 al intentar comprar.

| Ruta | Vista | Pantalla | Acceso |
|---|---|---|---|
| `/` | `HomeView.vue` | P-01 Inicio y catálogo | Público |
| `/registro` | `RegistroView.vue` | P-02 Registro | Público |
| `/login` | `LoginView.vue` | P-03 Inicio de sesión | Público |
| `/completar-nombre` | `CompletarNombreView.vue` | P-04 Completar nombre | Cliente |
| `/producto/:id` | `ProductoDetalleView.vue` | P-05 Detalle de producto | Público |
| `/carrito` | `CarritoView.vue` | P-06 Carrito y datos de entrega | Cliente |
| `/pago/:id` | `PagoQrView.vue` | P-07 Pago por QR | Cliente |
| `/mis-pedidos` | `MisPedidosView.vue` | P-08 Mis pedidos | Cliente |
| `/mis-pedidos/:id` | `PedidoDetalleView.vue` | P-09 Detalle del pedido | Cliente |
| `/cuenta-suspendida` | `CuentaSuspendidaView.vue` | P-10 Cuenta suspendida | Cliente |
| `/panel` | `PanelPedidosView.vue` | P-11 Panel de pedidos | Empleado, Administrador |
| `/panel/personalizado` | `PedidoPersonalizadoView.vue` | P-13 Crear pedido personalizado | Empleado, Administrador |
| `/panel/puntos` | `PuntosDiaView.vue` | P-14 Puntos del día | Empleado, Administrador |
| `/admin/pedidos/:id/pago` | `VerificacionPagoView.vue` | P-12 Verificación de pago | Administrador |
| `/admin/reembolsos` | `ReembolsosView.vue` | P-15 Reembolsos | Administrador |
| `/admin/productos/nuevo` | `NuevoProductoAdminView.vue` | P-16 Creación de producto | Administrador |
| `/admin/productos/:id/editar` | `NuevoProductoAdminView.vue` | P-16 Edición de producto | Administrador |
| `/admin/capacidad` | `CapacidadView.vue` | P-17 Capacidad diaria | Administrador |
| `/admin/clientes` | `ClientesView.vue` | P-18 Clientes, sanciones y usuarios | Empleado (solo lectura de clientes y pedidos), Administrador |
| `/admin/reportes` | `ReportesView.vue` | P-19 Reportes de ventas | Administrador |

**Componentes (patrón del ejemplo: `components/<entidad>/<Entidad>List.vue` y `<Entidad>Save.vue`):**

- `components/producto/ProductoList.vue` (tarjetas del catálogo).
- `components/pedido/PedidoList.vue` y `PedidoSave.vue` (lista/panel de pedidos, y formulario de pedido personalizado).
- `components/usuario/UsuarioList.vue` y `UsuarioSave.vue` (clientes y creación de cuentas de empleado/administrador).
- `components/reembolso/ReembolsoList.vue`.
- `components/capacidad/CapacidadList.vue`.
- `components/MainHeader.vue` (nombre Miskila, Ingresar/Registrarse o menú de usuario según rol, ícono de carrito) y `MainFooter.vue`.

**Modelos TypeScript (`src/models/`):** `usuario.ts`, `producto.ts`, `presentacion.ts`, `pedido.ts`, `detallePedido.ts`, `pago.ts`, `reembolso.ts`, `sancion.ts`, `capacidad.ts`.
**Stores (Pinia, `src/stores/index.ts`):** sesión (token, usuario, rol), carrito (productos, cantidades, modalidad, fecha, hora) y configuración pública del negocio.
**Plugin:** `src/plugins/axios.ts` con la URL base del backend y el token en el encabezado; ante 401 cierra sesión; ante `CUENTA_SUSPENDIDA` redirige a P-10.

### 5.5 Descripción de las pantallas

Diseño **mobile-first**: la mayoría de los clientes compra desde el celular. Cada restricción se explica con un mensaje y, cuando corresponde, con una acción alternativa (otro día o contacto por WhatsApp). La información interna (puntos y marca "listo") solo se muestra al administrador y al empleado. Los menús cambian según el rol.

**P-01 Inicio y catálogo.** Encabezado con el nombre de Miskila, botones Ingresar y Registrarse (o el menú del usuario si ya inició sesión; los clientes tienen acceso a Mis pedidos) e ícono de carrito; categorías (masitas, rollos y queques, empanadas, pays, cupcakes y tortas); tarjetas de producto con imagen, nombre y precio; aviso del horario de compra (lunes a viernes de 9:00 a 18:00); botón de WhatsApp para consultar tortas personalizadas. Fuera del horario el catálogo se ve pero los botones de compra están deshabilitados con el aviso. Los productos pausados no se pueden comprar.

**P-02 Registro.** Campos de celular, contraseña y confirmación de contraseña; botón Crear cuenta; enlace a Iniciar sesión. No se pide correo. Si el celular ya existe, muestra el mensaje de que ya está registrado y que contacte a soporte si olvidó su contraseña.

**P-03 Inicio de sesión.** Campos de celular y contraseña; botón Ingresar; enlace a Registrarse. Dirige a cada usuario a la pantalla de su rol.

**P-04 Completar nombre (primer ingreso).** Campo de nombre completo (obligatorio) y botón Continuar. Solo en el primer ingreso del cliente.

**P-05 Detalle de producto.** Imagen, nombre, descripción, selector de presentación (en las tortas, por cantidad de personas), precio, selector de cantidad y botón Agregar al carrito.

**P-06 Carrito y datos de entrega.** Lista de productos con cantidad y subtotal; selector de modalidad (domicilio o retiro); calendario para la fecha de entrega; selector de hora de entrega; campo de dirección (solo a domicilio); costo de domicilio (13 Bs); total; botón Comprar.
- El calendario solo habilita fechas desde 24 horas exactas después del momento del pedido hasta 5 días hacia adelante; las fechas agotadas aparecen deshabilitadas. Ejemplo: pedido el lunes a las 17:00 → lo primero que se puede elegir es el martes a las 17:00.
- La hora se elige entre 7:00 y 20:00; el primer día disponible solo se habilitan las horas desde la misma hora del pedido.
- Si el cupo no alcanza se muestra el mensaje correspondiente (no quedan puntos para la fecha o solo caben productos pequeños) y se recomienda volver a comprar al día siguiente o contactar a Miskila por WhatsApp.
- Si el pedido supera la capacidad diaria, Comprar se bloquea y se muestra el mensaje con botón para contactar a Miskila por WhatsApp.
- Si la cuenta está suspendida o es fuera del horario de compra, Comprar está deshabilitado con el motivo.

**P-07 Pago por QR.** Resumen del pedido, total a pagar, código QR de Miskila (el mismo para todos), estado "Pendiente", el mensaje del plazo de 8 horas e instrucciones de pago. Indica que el pago es solo por QR, que debe hacerse lo antes posible y que el comprobante por WhatsApp es opcional; Miskila confirma el pago cuando el dinero llega. **No muestra cronómetro.** Mensaje: "Realiza tu pago lo antes posible. Tienes 8 horas desde tu pedido para pagar, cancelar o solicitar reembolso. Pasado ese tiempo sin recibir tu pago, tu cuenta se suspenderá por 7 días."

**P-08 Mis pedidos.** Lista con número, fecha de entrega, total y estado (pendiente, no pagado, pagado, cancelado, reembolso solicitado, reembolsado o entregado). Al tocar un pedido se abre P-09. Las marcas internas como "listo" no se muestran. Disponible también para el cliente suspendido.

**P-09 Detalle del pedido.** Productos, cantidades, precios, modalidad, fecha y hora de entrega, costo de domicilio, reembolsos (si hay), total y estado; botones de acción:
- Botón **Cancelar pedido**: visible solo mientras el pago no esté verificado y no hayan pasado 8 horas desde la compra (con el aviso del punto 8 de 3.9 antes de confirmar).
- Botón **Solicitar reembolso**: visible solo cuando el pago ya fue verificado y no han pasado 8 horas desde la compra. Si la solicitud se hace fuera de 9:00 a 18:00, informa que se atenderá a primera hora del día siguiente.
- Pasadas las 8 horas, ambos botones desaparecen y se informa que ya no se puede cancelar ni solicitar reembolso.
- Mientras esté `pendiente_pago` muestra el QR para pagar (útil en pedidos personalizados).
- Mensaje "Tu pedido estará listo en X" (tiempo restante hasta la fecha y hora de entrega).

**P-10 Cuenta suspendida.** Mensaje con el motivo (suspensión de 7 días por pago no recibido, o de 24 horas por dos cancelaciones), acceso a Mis pedidos y botón para contactar a soporte por WhatsApp. El cliente suspendido no puede comprar.

**P-11 Panel de pedidos (empleado y administrador).** Tabla con número, cliente, productos, entrega (domicilio o retiro), estado, tiempo restante y marca de listo; filtros por fecha y estado; botón Nuevo pedido personalizado. Los pedidos por confirmar se muestran siempre primero; los que superan las 8 horas sin verificar se resaltan en rojo. El empleado y el administrador pueden marcar un pedido como listo y como entregado.

**P-12 Verificación de pago (solo administrador).** Datos del pedido y del cliente, monto esperado, tiempo restante (dentro de las 8 horas), casilla opcional "Comprobante recibido" y botones Verificar pago, Marcar "No llegó el pago" y Reactivar pedido. Permite aplicar el baneo cuando el cliente envía un comprobante falso. Reactivar pedido solo aparece si el pago llegó tarde y todavía hay puntos.

**P-13 Crear pedido personalizado.** Buscador de cliente por celular, descripción de la torta, tamaño, precio acordado por WhatsApp, fecha y hora de entrega, modalidad, puntos que consume y botón Crear pedido. Registra quién lo creó, valida la capacidad y aplica las mismas reglas que a cualquier otro pedido (horario, 24 horas, plazo de 8 horas).

**P-14 Puntos del día (uso interno).** Calendario o lista de fechas con puntos usados, límite del día y puntos disponibles. El cliente no la ve.

**P-15 Reembolsos (solo administrador).** Lista de solicitudes con pedido, cliente, monto, estado y botón Registrar reembolso realizado. Solo existen reembolsos de pedidos con pago verificado, dentro de las 8 horas, y se atienden de 9:00 a 18:00.

**P-16 Creación y edición de producto (solo administrador).** Formulario para crear productos en una de las seis categorías del catálogo y editar los existentes desde el botón "Editar" de su tarjeta. La edición reutiliza el formulario de creación, precarga los datos y permite actualizar el producto y sus presentaciones. Una torta se registra como un producto con varios tamaños; cada tamaño tiene descripción, precio y puntos propios, mientras que la imagen es común al producto. Al guardar, se abre el catálogo filtrado por la categoría seleccionada.

**P-17 Capacidad diaria (solo administrador).** Campo para configurar el límite de puntos por día (500 por defecto). No hay cierre de fechas ni de franjas horarias (se eliminó del diseño).

**P-18 Clientes, sanciones y usuarios.** Administrador: busca usuarios por nombre o celular, consulta su estado e historial, aplica o levanta sanciones y crea cuentas de personal. Empleado: solo lectura de clientes, estado de cuenta e historial de pedidos; no puede gestionar sanciones ni cuentas de personal.

**P-19 Reportes de ventas (solo administrador).** Filtro por rango de fechas, reporte de ventas (R-01) y detalle de ventas (R-02).

**Flujos de navegación.**
- Cliente: Inicio y catálogo → Detalle de producto → Carrito y datos de entrega → Pago por QR → Mis pedidos → Detalle del pedido.
- Registro: Registro → Completar nombre → Inicio y catálogo.
- Empleado: Panel de pedidos → Crear pedido personalizado / Puntos del día.
- Administrador: Panel de pedidos → Verificación de pago / Reembolsos / Productos / Capacidad diaria / Clientes y sanciones / Reportes.

### 5.6 Mensajes principales del sistema

| Situación | Mensaje al usuario |
|---|---|
| Fuera del horario de compra | Las compras se realizan de lunes a viernes de 9:00 a 18:00. |
| Celular ya registrado | Este número ya está registrado. Si olvidaste tu contraseña, escribe a soporte de Miskila. |
| Sin cupo para el producto | Ya no hay cupo para este tipo de producto en la fecha elegida. Elige otro día. |
| Solo quedan productos pequeños | En esta fecha solo quedan unidades de productos pequeños. Elige otro día o cambia tu pedido. |
| Fecha agotada | Esta fecha ya no tiene disponibilidad. Elige otro día. |
| Pedido que supera la capacidad | Tu pedido es muy grande para hacerlo desde la página. Si deseas más, contacta a Miskila por WhatsApp. |
| Cuenta suspendida | Tu cuenta está suspendida. Puedes ver tus pedidos anteriores o contactar a soporte. |
| Cuenta suspendida por cancelaciones | Cancelaste dos pedidos hoy. Tu cuenta está suspendida por 24 horas. Puedes ver tus pedidos anteriores o contactar a soporte. |
| Pedido sin pago confirmado | Tu pedido está pendiente. Realiza tu pago lo antes posible; pasadas 8 horas desde tu pedido sin recibir tu pago, tu cuenta se suspenderá por 7 días. |
| Cancelación o reembolso fuera del plazo | Ya pasaron 8 horas desde tu compra, por lo que no se puede cancelar ni solicitar reembolso. |

### 5.7 Salidas y reportes

El sistema muestra las salidas en pantalla. **No se emite factura ni se exportan reportes a PDF o Excel.**

| Código | Salida / Reporte | Usuario |
|---|---|---|
| S-01 | Pantalla de pago por QR | Cliente |
| S-02 | Historial y detalle de pedido | Cliente |
| S-03 | Lista de pedidos por entregar | Empleado, Administrador |
| S-04 | Puntos del día | Empleado, Administrador |
| R-01 | Reporte de ventas (cobrado, reembolsos y neto) | Administrador |
| R-02 | Detalle de ventas | Administrador |

- **S-01.** Número de pedido, resumen de productos, modalidad, fecha y hora de entrega, total a pagar, código QR de Miskila, mensaje del plazo de 8 horas e instrucciones de pago. Objetivo: que el cliente pague y sepa que el pedido queda pendiente hasta que Miskila confirme el pago.
- **S-02.** Historial: número de pedido, fecha de entrega, total y estado. Detalle: número de pedido, fecha y hora de la compra, productos con cantidad y precio, costo de domicilio, reembolsos realizados, total, modalidad, fecha y hora de entrega, estado y el mensaje "Tu pedido estará listo en X". No es una factura.
- **S-03.** Número de pedido, cliente, productos y cantidades, modalidad, dirección (si es a domicilio), fecha y hora de entrega, estado, tiempo restante para confirmar el pago y marca de listo. Filtros: fecha de entrega y estado. Los pedidos fuera de tiempo se resaltan en rojo.
- **S-04.** Fecha, límite de puntos, puntos usados y puntos disponibles. Uso interno.
- **R-01.** Filtro: rango de fechas. Contenido: total cobrado (suma de pedidos con pago confirmado), reembolsos (suma de reembolsos realizados) y neto (cobrado menos reembolsos). Objetivo: conocer lo que Miskila realmente ganó en el periodo.
- **R-02 (sección aparte).** Filtros: rango de fechas, estado y cliente. Contenido por pedido: número, fecha de compra, cliente, productos, total, reembolso (si hubo), neto y estado.

---

## 6. Instrucciones de trabajo estrictas para Codex

### 6.1 Reglas generales

1. **Lee este archivo completo al inicio de cada sesión**, empezando por la sección 7 (Estado Actual del Proyecto) para saber en qué fase estás. No dependas de la memoria de la conversación anterior.
2. Este archivo es la fuente de verdad. No inventes reglas, campos, endpoints ni pantallas. Si algo falta, es ambiguo o se contradice, **detente y pregunta**.
3. Sigue las convenciones de la sección 1.3 y el proyecto de ejemplo (`demo_nest` y `demo_vue`): estructura de carpetas, camelCase, nombres en español, patrón `List`/`Save`, DTOs, guardias, etc.
4. Todos los textos visibles al usuario van en español, con los mensajes exactos de las secciones 3, 5.3 y 5.6.
5. Las constantes del negocio (13 Bs, horarios, 8 horas, 7 días, 24 horas, 500 puntos) van en un solo archivo de configuración, nunca repartidas por el código. Todo el cálculo de tiempo usa la hora del servidor.
6. No toques archivos de una fase posterior. No instales librerías que no sean necesarias para la fase actual.
7. No hagas `git commit`, `git push` ni cambies ramas: el usuario hace sus propios commits. Al terminar cada fase, **sugiere** un mensaje de commit (estilo Conventional Commits, por ejemplo `feat(db): entidades y migraciones iniciales`).
8. Antes de empezar la Fase 1, presenta al usuario los supuestos de la sección 3.9 y pide que los confirme o corrija.

### 6.2 Fases (estrictamente en este orden)

**Fase 1 — Base de datos y modelos.**
- Estructura del proyecto backend según 1.3 (NestJS, TypeORM, PostgreSQL), `docker-compose.yml` con PostgreSQL, `.env.sample`, `.gitignore`.
- Entidades TypeORM de las 9 tablas de la sección 2 con todos los tipos, claves primarias y foráneas, restricciones únicas y CHECK, valores por defecto e índices.
- Migraciones (preferible a `synchronize`) y seed de la sección 2.5.
- Archivo de constantes del negocio (3.1).
- Criterio de salida: el proyecto compila, las migraciones corren sobre una base limpia, el seed inserta datos y las tablas coinciden exactamente con el diccionario de datos.

**Fase 2 — Backend (API).**
- Módulos: `auth`, `usuarios`, `sanciones`, `productos`, `presentaciones`, `capacidad`, `pedidos`, `pagos`, `reembolsos`, `reportes`, `common`. Cada módulo con controller, service, module, dto y entities, como en el ejemplo.
- Implementa todos los endpoints de 5.2, las reglas de 3.2 a 3.6, las transiciones de estado de 4.1 y los códigos de error de 5.3.
- Transacciones y bloqueo pesimista en el descuento y la liberación de puntos (RNF-03). Guardias de JWT y de rol. Contraseñas con bcrypt. Validación con class-validator.
- Pruebas unitarias (jest) de las reglas críticas: horario de compra, 24 horas, capacidad, descuento y devolución de puntos, plazo de 8 horas, sanciones y las transiciones de estado.
- Criterio de salida: todos los endpoints responden según lo especificado y pasan las pruebas.

**Fase 3 — Frontend (Vue 3).**
- Estructura del proyecto frontend según 1.3, router con guardias de rol, stores, plugin axios, modelos.
- Todas las vistas y componentes de 5.4 con el comportamiento de 5.5 y los mensajes de 5.6. Diseño mobile-first.
- Carrito, calendario y selector de hora con las restricciones de RN-06 y RN-07, fechas agotadas deshabilitadas, panel de pedidos con orden y alertas en rojo, y reportes.
- Criterio de salida: el flujo completo funciona de punta a punta contra la API (cliente, empleado y administrador).

**Fase 4 — Cierre (solo si el usuario la pide).**
- Dockerfiles y `docker-compose` completos, `README.md` con instrucciones de instalación y ejecución, `.env.sample` actualizados.

### 6.3 Protocolo obligatorio en cada fase

1. **Al empezar:** lee la sección 7, indica qué fase vas a ejecutar y lista brevemente lo que vas a construir.
2. **Mientras trabajas:** hazlo en pasos pequeños y verificables. Ejecuta compilación, lint y pruebas de esa fase.
3. **Al terminar:** presenta un resumen con (a) archivos creados y modificados, (b) comandos exactos para probar, (c) qué debe ver el usuario si todo está bien, (d) problemas o dudas pendientes, y (e) un mensaje de commit sugerido.
4. **DETENTE.** No continúes con la siguiente fase. Termina con la pregunta literal: **"¿Apruebas la Fase N? Responde `CONFIRMO FASE N` para continuar o dime qué corregir."**
5. Si el usuario pide correcciones, aplícalas dentro de la misma fase y vuelve a pedir confirmación.
6. **Solo después de recibir `CONFIRMO FASE N`:** actualiza automáticamente la sección **"7. Estado Actual del Proyecto"** de este archivo (fase completada, fecha, qué se hizo, archivos clave, comandos de prueba, decisiones tomadas, pendientes), y recién entonces anuncia la siguiente fase y pide la señal para empezarla si el usuario no la dio.
7. Si una sesión se corta a mitad de una fase, anota en la sección 7 el avance parcial ("Fase N en progreso: …") para retomarlo sin perder contexto.

---

## 7. Estado Actual del Proyecto

**Fase actual: Fase 4 completada; siguiente solicitud: ajuste de diseño**

| Fase | Descripción | Estado |
|---|---|---|
| Fase 0 | Lectura de AGENTS.md, revisión del proyecto de ejemplo y confirmación de supuestos (3.9) | Completada |
| Fase 1 | Base de datos y modelos | Completada |
| Fase 2 | Backend (API) | Completada |
| Fase 3 | Frontend (Vue) | Completada |
| Fase 4 | Cierre (Docker y README) | Completada |

**Fecha de última actualización:** 2026-12-01
**Archivos clave creados:** `backend_miskila/src/database/`, `backend_miskila/src/common/config/negocio.config.ts`, `backend_miskila/.env.example`, `docker-compose.yml`, `backend_miskila/Dockerfile`, `frontend_miskila/Dockerfile`, `frontend_miskila/nginx.conf`, `README.md`
**Comandos de prueba disponibles:** `npm.cmd run build`, `npm.cmd run lint`, `npm.cmd test`, `docker compose up -d database`, `npm.cmd run migration:run`, `npm.cmd run seed`
**Decisiones tomadas y supuestos confirmados por el usuario:**
- Se respetan los nombres y tablas definidos en este archivo; se usa camelCase en TypeScript y snake_case en las columnas de la base de datos, adoptando el estilo del proyecto de ejemplo cuando no contradiga el diseño.
- El pago pendiente se crea junto con el pedido.
- La compra está permitida de 09:00 a 17:59.
- Cuando no quedan puntos se muestra: "Nos quedamos sin manos para esta fecha. Vuelve mañana a comprar."
- Cuando solo caben presentaciones pequeñas se muestra: "Solo puedes escoger productos más pequeños. Si quieres más, contacta a Miskila a través de WhatsApp."
- No existe un tercer mensaje de cupo para el tipo de producto.
- Los puntos se devuelven al solicitar el reembolso.
- Los reembolsos se pueden solicitar fuera de horario y se atienden al siguiente día.
- Los reportes se filtran por fecha de compra y no se exportan a PDF ni Excel.
- Se usará el QR enviado por el usuario y el enlace de WhatsApp `https://wa.link/m0juem`.
- El estado interno `no_pagado` se muestra al cliente como "No pagado".
**Pendientes y dudas abiertas:**
- Completar módulos de pedidos, pagos, reembolsos, capacidad, sanciones y reportes.
- Añadir las pruebas unitarias de las reglas críticas del negocio.

**Registro de avances por fase** (Codex agrega aquí una entrada por cada fase aprobada):

### Fase 1 completada — 2026-11-24

- Se crearon las nueve entidades oficiales, la configuración de negocio, la migración inicial y el seed.
- Se desactivó `synchronize` y se configuró la ejecución de migraciones.
- El backend compila, lint pasa y las 9 pruebas existentes pasan.
- La prueba de PostgreSQL queda pendiente porque Docker Desktop no tenía iniciado el daemon al validar.
- Mensaje de commit sugerido: `feat(db): entidades migracion y seed inicial de Miskila`.

### Fase 2 en progreso — 2026-11-24

- Se integró autenticación JWT para registro, login, `/auth/me` y completar nombre.
- Se añadieron guardias de JWT, roles y decorador de rutas públicas.
- Se añadieron endpoints públicos y administrativos para productos y presentaciones.
- Se añadieron configuración pública, capacidad diaria, compra normal y personalizada, creación transaccional del pago pendiente y descuento de puntos.
- Se añadieron cancelación, solicitud y gestión de reembolsos, verificación de pagos, "No llegó el pago", reactivación, sanciones, administración de usuarios y reportes.
- Se corrigió el prefijo para que las rutas sean `/api/...`, sin versionado URI adicional, según la especificación.
- Se validó el arranque real de NestJS, el login del administrador y la respuesta de configuración pública.
- `npm.cmd run build` y `npm.cmd test` pasan; las 9 pruebas existentes continúan correctas. `npm.cmd run lint` pasa con una advertencia menor en la conversión de precio del controlador de productos.
- Pendiente antes de cerrar la Fase 2: pruebas unitarias específicas de las reglas críticas y revisión de los flujos completos con pedidos reales.

### Fase 4 en progreso — 2026-12-01

- Los Dockerfiles, nginx, Docker Compose, archivos de entorno y README ya estaban creados.
- Se validó una instalación limpia de Docker Compose con PostgreSQL 17, migraciones y seed.
- Se verificaron el frontend, el backend, el proxy `/api`, las nueve tablas y el login del administrador sembrado.
- Se hicieron coherentes las credenciales documentadas y las variables configurables de Compose.

### Fase 4 completada — 2026-12-01

- Docker Compose levantó exitosamente PostgreSQL, backend y frontend desde una base limpia.
- Se verificaron las migraciones, las tablas, el seed y el login del administrador.
- Backend, frontend y lint fueron validados con comandos locales.
- Las 9 pruebas existentes del backend pasan.
- `docker-compose.yml`, `.env.sample`, `.env.example` y `README.md` quedaron documentados y coherentes.
